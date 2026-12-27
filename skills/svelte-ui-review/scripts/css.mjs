// Reads CSS just far enough to list its declarations with the rule they are in and the line
// they start on. It is not a full parser: it splits on `;`, `{` and `}` outside brackets and
// strings, which is enough for declarations that wrap over lines and for nested rules.

const blank = (match) => match.replace(/[^\n]/g, ' ');

/** The text with its CSS comments replaced by spaces, so line numbers stay the same. */
export function blankCssComments(text) {
	return text.replace(/\/\*[\s\S]*?\*\//g, blank);
}

/** The text with its HTML comments replaced by spaces, so line numbers stay the same. */
export function blankHtmlComments(text) {
	return text.replace(/<!--[\s\S]*?-->/g, blank);
}

function toDeclaration(chunk, selectors, line) {
	const text = chunk.trim();
	if (text === '' || text.startsWith('@')) return null;
	const match = /^([\w-]+)\s*:\s*([\s\S]+)$/.exec(text);
	if (!match) return null;
	return {
		property: match[1].toLowerCase(),
		value: match[2].replace(/\s+/g, ' ').trim(),
		selector: selectors.join(' '),
		line
	};
}

/**
 * The declarations of a piece of CSS (comments already blanked), each with the selectors of
 * the rules around it and the line it starts on, counted from 0.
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
		const declaration = toDeclaration(chunk, selectors, chunkLine);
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
