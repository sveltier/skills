// Reads CSS just far enough to list its declarations with the rule they are in and the line
// they start on. It is not a full parser: it splits on `;`, `{` and `}` outside brackets and
// strings, which is enough for declarations that wrap over lines and for nested rules.

const blank = (match) => match.replace(/[^\n]/g, ' ');

/**
 * The text with every stretch from an `open` to the next `close` passed through `replace`.
 * An `open` with no `close` after it is left as it is. It reads the text once; a lazy
 * pattern for the same job starts over at every `open` that never closes.
 */
export function replaceBetween(text, open, close, replace) {
	let result = '';
	let last = 0;
	for (let start = text.indexOf(open); start !== -1; start = text.indexOf(open, last)) {
		const end = text.indexOf(close, start + open.length);
		if (end === -1) break;
		result += text.slice(last, start) + replace(text.slice(start, end + close.length));
		last = end + close.length;
	}
	return result + text.slice(last);
}

/** The text with its CSS comments replaced by spaces, so line numbers stay the same. */
export function blankCssComments(text) {
	return replaceBetween(text, '/*', '*/', blank);
}

/** The text with its HTML comments replaced by spaces, so line numbers stay the same. */
export function blankHtmlComments(text) {
	return replaceBetween(text, '<!--', '-->', blank);
}

/**
 * The text with the `//` comments of Sass, Less and Stylus replaced by spaces. An address
 * (`https://…`), and a `//` inside a string, a url() or a block comment, is not a comment;
 * neither does a block comment start inside a line comment.
 */
export function blankLineComments(text) {
	let result = '';
	let last = 0;
	let quote = null;
	let inUrl = false;
	for (let at = 0; at < text.length; at += 1) {
		const char = text[at];
		if (quote) {
			if (char === quote || char === '\n') quote = null;
		} else if (char === '"' || char === "'") quote = char;
		else if (char === '(' && text.slice(at - 3, at) === 'url') inUrl = true;
		else if (char === ')' || char === '\n') inUrl = false;
		else if (char === '/' && text[at + 1] === '*' && !inUrl) {
			const end = text.indexOf('*/', at + 2);
			at = end === -1 ? text.length : end + 1;
		} else if (char === '/' && text[at + 1] === '/' && text[at - 1] !== ':' && !inUrl) {
			const end = text.indexOf('\n', at);
			const stop = end === -1 ? text.length : end;
			result += text.slice(last, at) + blank(text.slice(at, stop));
			last = stop;
			at = stop - 1;
		}
	}
	return result + text.slice(last);
}

function toDeclaration(chunk, selectors, line, endLine) {
	const text = chunk.trim();
	if (text === '') return null;
	// Utilities and mixins brought into a rule say what it does, as a declaration would.
	const match = /^(@apply|@include)\s+([\s\S]+)$/.exec(text) ?? (text.startsWith('@') ? null : /^([\w-]+)\s*:\s*([\s\S]+)$/.exec(text));
	if (!match) return null;
	return {
		property: match[1].toLowerCase(),
		value: match[2].replace(/\s+/g, ' ').trim(),
		selector: selectors.join(' '),
		// The selectors alone, without the @media, @supports or @layer around them.
		scope: selectors.filter((each) => !each.startsWith('@')).join(' '),
		line,
		endLine
	};
}

/**
 * The declarations of a piece of CSS (comments already blanked), each with the selectors of
 * the rules around it and the lines it starts and ends on, counted from 0.
 */
export function parseCss(text) {
	const declarations = [];
	const selectors = [];
	let hasKeyframes = false;
	let chunk = '';
	let hasText = false;
	let chunkLine = 0;
	let line = 0;
	let depth = 0;
	let quote = null;
	const reset = () => {
		chunk = '';
		hasText = false;
	};
	const flush = () => {
		const declaration = toDeclaration(chunk, selectors, chunkLine, line);
		if (declaration) declarations.push(declaration);
		reset();
	};

	for (let index = 0; index < text.length; index += 1) {
		const char = text[index];
		if (char === '\n') line += 1;
		if (!hasText && char.trim() !== '') {
			chunkLine = line;
			hasText = true;
		}
		if (quote) {
			if (char === quote && text[index - 1] !== '\\') quote = null;
		} else if (char === '"' || char === "'") quote = char;
		else if (char === '(') depth += 1;
		else if (char === ')') depth = Math.max(0, depth - 1);
		else if (depth === 0 && char === '{') {
			const selector = chunk.trim();
			if (/^@(?:-[a-z]+-)?keyframes\b/.test(selector)) hasKeyframes = true;
			selectors.push(selector);
			reset();
			continue;
		} else if (depth === 0 && char === '}') {
			flush();
			selectors.pop();
			continue;
		} else if (depth === 0 && char === ';') {
			flush();
			continue;
		}
		chunk += char;
	}
	flush();
	return { declarations, hasKeyframes };
}
