// The rules of the source scan. A style rule looks at one CSS declaration; a markup or
// script rule looks at one line. Each returns a detail string for every thing it finds.

import { replaceBetween } from './css.mjs';

const HEX = /#[0-9a-fA-F]{3,8}\b/;
const COLOR_FUNCTION = /(?<![\w$@.-])(?:rgba?|hsla?|oklch|oklab|lab|lch|hwb|color)\(/gi;
const NAMES =
	'white|black|red|blue|green|gr[ae]y|orange|purple|yellow|pink|silver|navy|teal|gold|tomato|crimson|maroon|olive|lime|aqua|cyan|magenta|fuchsia|brown|beige|ivory|coral|salmon|indigo|violet|turquoise|whitesmoke|(?:light|dark|dim)gr[ae]y';
// A name after `.`, `$` or `@` is a variable of a script, of Sass or of Less, not a colour.
const COLOR_NAME = new RegExp(String.raw`(?<![\w$@.-])(?:${NAMES})(?![\w(.-])`, 'i');
const COLOR_PROPERTY =
	/^(?:color|background(?:-color|-image)?|border(?:-[a-z-]+)?|outline(?:-color)?|fill|stroke|stop-color|flood-color|box-shadow|text-shadow|caret-color|accent-color|scrollbar-color|column-rule(?:-color)?|text-decoration(?:-color)?|-webkit-text-fill-color|-webkit-text-stroke(?:-color)?|filter|backdrop-filter)$/;
/** Where a colour is not paint: the alpha of a mask, the text of content, a registered default. */
const NOT_PAINT = /^(?:(?:-webkit-)?mask(?:-[a-z-]+)?|content|initial-value)$/;
const PAINT_ATTRIBUTE = new RegExp(
	String.raw`(?<![\w-])(?:(?:fill|stroke|color|stop-color|flood-color)\s*=\s*["'](?:#[0-9a-fA-F]{3,8}\b|(?:rgba?|hsla?|oklch|oklab|lab|lch|hwb)\()|(?:fill|stroke|stop-color|flood-color)\s*=\s*["'](?:${NAMES})["'])`,
	'i'
);
const ARBITRARY_COLOR_CLASS = /-\[(?:color:)?(?:#[0-9a-fA-F]{3,8}\]|(?:rgba?|hsla?|oklch|oklab)\((?!var\(|from_))/;
/** style:color="#fff" or style:color={on ? '#fff' : '#000'}; style:--token declares a token. */
const STYLE_DIRECTIVE = /\sstyle:(?!--)([\w-]+)=(["{])/g;
const STYLE_ATTRIBUTE = /(?<![\w-])style\s*=\s*(?:"([^"]*)"|'([^']*)')/g;
const SPACE_PROPERTY = /^(?:(?:margin|padding)(?:-[a-z-]+)?|(?:row-|column-|grid-)?gap)$/;
// The number is written so that it can match in one way only; `\d*\.?\d+` takes quadratic
// time on a long run of digits.
const NUMBER = String.raw`(?:\d+(?:\.\d+)?|\.\d+)`;
const LENGTH = new RegExp(String.raw`(?<![\w.-])(${NUMBER})(px|rem)\b`, 'g');
const BORDER_WIDTH = new RegExp(String.raw`(?:^|\s)(${NUMBER})(px|rem)\b`);
const INSET_BAR = new RegExp(String.raw`\binset\s+(${NUMBER})(px|rem)\s+0(?:px)?\s+0(?![\w.])`);
const LAYOUT_PROPERTY =
	/(?<![\w-])(?:(?:max-|min-)?(?:width|height|block-size|inline-size)|top|right|bottom|left|inset(?:-[a-z-]+)?|margin(?:-[a-z-]+)?|padding(?:-[a-z-]+)?|flex-basis|font-size)(?![\w-])/;
/** What a transition can name without anything moving: a fade or a change of colour. */
const STILL_PROPERTY =
	/^(?:color|background(?:-color)?|border(?:-[a-z]+)*-color|border-color|outline(?:-color|-offset)?|opacity|box-shadow|text-shadow|fill|stroke|filter|backdrop-filter|text-decoration(?:-color)?|visibility|display|overlay)$/;
const TIMING_WORD = /^(?:ease(?:-in|-out|-in-out)?|linear|cubic-bezier|steps|step-start|step-end|allow-discrete|normal)$/;
const NO_TRANSITION = /^(?:none|inherit|initial|unset|revert)\b/;
const TIME = new RegExp(String.raw`^-?${NUMBER}m?s$`);
const EMOJI = /[\u{1F000}-\u{1FAFF}\u2728\u26A1\u2705\u274C\u2B50]/u;
const HIGH_Z_INDEX = 100;
const THICK_BAR_PX = 3;
const PX_PER_REM = 16;

const when = (found) => (found ? [''] : []);
const isToken = (property) => property.startsWith('--');

/** The index of the bracket that closes the one opened just before `from`, or the end. */
function closing(text, from, open = '(', close = ')') {
	let depth = 1;
	for (let index = from; index < text.length; index += 1) {
		if (text[index] === open) depth += 1;
		else if (text[index] === close && --depth === 0) return index;
	}
	return text.length;
}

/**
 * A value with the fallback of every var() taken out: var(--muted, #9aa4b2) reads the token,
 * and its second argument is only what applies where the token is missing.
 */
export function withoutFallbacks(value) {
	let result = '';
	let last = 0;
	for (let start = value.indexOf('var('); start !== -1; start = value.indexOf('var(', last)) {
		const end = closing(value, start + 4);
		const inside = value.slice(start + 4, end);
		const comma = inside.indexOf(',');
		result += `${value.slice(last, start)}var(${comma === -1 ? inside : inside.slice(0, comma)})`;
		last = Math.min(end + 1, value.length);
	}
	return result + value.slice(last);
}

/** A value without what its url() holds, which is an address and never a colour. */
const withoutUrls = (value) => replaceBetween(value, 'url(', ')', () => 'url()');

/** True where a colour function is given numbers, not a variable to work from. */
function colorFunctionByHand(value) {
	COLOR_FUNCTION.lastIndex = 0;
	for (let match = COLOR_FUNCTION.exec(value); match; match = COLOR_FUNCTION.exec(value)) {
		const end = closing(value, COLOR_FUNCTION.lastIndex);
		// rgb(var(--ink) / 0.5) works from a token; rgb(0 0 0 / var(--alpha)) is typed by hand.
		if (!/^\s*(?:var\(|from\s)/.test(value.slice(COLOR_FUNCTION.lastIndex, end))) return true;
		COLOR_FUNCTION.lastIndex = end;
	}
	return false;
}

function colorIn(value, namesToo) {
	const plain = withoutUrls(withoutFallbacks(value));
	return HEX.test(plain) || colorFunctionByHand(plain) || (namesToo && COLOR_NAME.test(plain));
}

function colorByHand({ property, value }) {
	if (isToken(property) || NOT_PAINT.test(property)) return [];
	return when(colorIn(value, COLOR_PROPERTY.test(property)));
}

/** The string literals of a script expression, which is where a value typed by hand is. */
function literalsOf(expression) {
	return [...expression.matchAll(/'([^'\n]*)'|"([^"\n]*)"|`([^`\n]*)`/g)].map((match) => match[1] ?? match[2] ?? match[3]).join(' ');
}

/**
 * Whether a style directive holds a colour typed by hand. Only the directive's own value is
 * read, and the line is read once however many directives it holds.
 */
function styleDirectiveColor(line) {
	STYLE_DIRECTIVE.lastIndex = 0;
	for (let match = STYLE_DIRECTIVE.exec(line); match; match = STYLE_DIRECTIVE.exec(line)) {
		const from = match.index + match[0].length;
		const quoted = line.indexOf('"', from);
		const end = match[2] === '"' ? (quoted === -1 ? line.length : quoted) : closing(line, from, '{', '}');
		// In an expression a bare word is a variable, so only what it quotes is read.
		const value = match[2] === '"' ? line.slice(from, end) : literalsOf(line.slice(from, end));
		if (colorIn(value, COLOR_PROPERTY.test(match[1]))) return true;
		STYLE_DIRECTIVE.lastIndex = end;
	}
	return false;
}

/** A value without the calc(), min(), max() and clamp() that work from a variable. */
function withoutDerived(value) {
	const call = /\b(?:calc|min|max|clamp)\(/g;
	let result = '';
	let last = 0;
	for (let match = call.exec(value); match; match = call.exec(value)) {
		const end = closing(value, call.lastIndex);
		if (value.slice(call.lastIndex, end).includes('var(')) {
			result += value.slice(last, match.index);
			last = Math.min(end + 1, value.length);
		}
		call.lastIndex = end;
	}
	return result + value.slice(last);
}

function spaceByHand({ property, value }) {
	if (!SPACE_PROPERTY.test(property)) return [];
	// A negative length places something; it is not a step of the rhythm.
	return when(
		[...withoutDerived(withoutFallbacks(value)).matchAll(LENGTH)].some(([, amount, unit]) => {
			const size = Number(amount);
			return size !== 0 && !(size === 1 && unit === 'px');
		})
	);
}

const isTransition = ({ property }) => property === 'transition' || property === 'transition-property';

/** A value without its brackets and what they hold, however deep: var(--a, f(1, 2)) is var. */
function withoutBrackets(value) {
	let result = '';
	let depth = 0;
	for (const char of value) {
		if (char === '(') depth += 1;
		else if (char === ')') depth = Math.max(0, depth - 1);
		else if (depth === 0) result += char;
	}
	return result;
}

/** The properties each transition of a value names. One that names none means all of them. */
function transitionProperties({ property, value }) {
	return withoutBrackets(value.replace(/!important\s*$/, '')).split(',').map((part) => {
		const words = part.trim().split(/\s+/).filter(Boolean);
		if (property === 'transition-property') return words[0] ?? '';
		const named = words.find((word) => !TIME.test(word) && !TIMING_WORD.test(word) && word !== 'var');
		// A transition that is only a variable may name anything: it is left alone.
		return named ?? (words.includes('var') ? '' : 'all');
	});
}

function transitionsAll(declaration) {
	if (!isTransition(declaration) || NO_TRANSITION.test(declaration.value)) return [];
	return when(transitionProperties(declaration).includes('all'));
}

function thickStartBar({ property, value, selector }) {
	// A quotation is marked with a bar by long convention.
	if (/\bblockquote\b/.test(selector)) return [];
	const px = (match) => Number(match[1]) * (match[2] === 'rem' ? PX_PER_REM : 1);
	if (property === 'box-shadow') {
		const bar = INSET_BAR.exec(value);
		return when(bar && px(bar) >= THICK_BAR_PX);
	}
	if (!/^border-(?:left|inline-start)(?:-width)?$/.test(property) || /\btransparent\b/.test(value)) return [];
	const width = BORDER_WIDTH.exec(value);
	return when(width && px(width) >= THICK_BAR_PX);
}

export const STYLE_RULES = [
	{ id: 'color-literal', check: colorByHand },
	{ id: 'space-literal', check: spaceByHand },
	{ id: 'transition-all', check: transitionsAll },
	{
		id: 'layout-animation',
		check: (declaration) =>
			when(isTransition(declaration) && transitionProperties(declaration).some((name) => LAYOUT_PROPERTY.test(name)))
	},
	{
		// The prefixed property repeats the plain one, so only the plain one is reported.
		id: 'gradient-text',
		check: ({ property, value }) => when(property === 'background-clip' && /\btext\b/.test(value))
	},
	{ id: 'start-bar', check: thickStartBar },
	{
		id: 'magic-z-index',
		check: ({ property, value }) => when(property === 'z-index' && Number.parseInt(value, 10) >= HIGH_Z_INDEX)
	}
];

/** The rules that also apply to what a style="" attribute holds. */
export const STYLE_ATTRIBUTE_RULES = STYLE_RULES.filter(({ id }) => id === 'color-literal' || id === 'space-literal');

/** What the style="" attributes of a line of markup hold, as CSS. Of an expression, only what it quotes. */
export function styleAttributes(line) {
	return [...line.matchAll(STYLE_ATTRIBUTE)].map((match) =>
		(match[1] ?? match[2]).replace(/\{([^{}]*)\}/g, (_, expression) => ` ${literalsOf(expression)} `).replace(/[{}]/g, ' ')
	);
}

const EVENT = String.raw`on:[a-zA-Z][\w-]*`;
/** on:event with a handler or a modifier, alone on a line of attributes, or bare inside a tag. */
const ON_DIRECTIVE = new RegExp(String.raw`\s${EVENT}[|=]|^\s*${EVENT}\s*$|<[\w:.-]+(?:\s[^<>]*)?\s${EVENT}[\s/>]`);
const LEGACY_GLOBAL = /\$\$(?:props|restProps|slots)\b/;
/** In markup the legacy globals count inside an expression; in running text they are a word. */
const LEGACY_IN_MARKUP = /\{[^{}]*\$\$(?:props|restProps|slots)\b/;

function svelte4InMarkup(line) {
	const details = [];
	if (ON_DIRECTIVE.test(line)) details.push('on:event: use onevent');
	if (/<slot[\s/>]/.test(line)) details.push('<slot>: use snippets and {@render}');
	if (/<svelte:(?:component|fragment|self)[\s/>]/.test(line)) details.push('<svelte:component>, <svelte:fragment>, <svelte:self>: no longer needed');
	if (/\slet:[a-zA-Z]/.test(line) && /[<=]|^\s*let:/.test(line)) details.push('let: use a snippet with parameters');
	if (LEGACY_IN_MARKUP.test(line)) details.push('$$props, $$restProps, $$slots: use $props()');
	return details;
}

/** A line of script without its `//` comment, and nothing of a line inside a block comment. */
function withoutScriptComment(line) {
	if (/^\s*(?:\/\*|\*)/.test(line)) return '';
	const at = line.search(/(?<![:'"`\\])\/\//);
	return at === -1 ? line : line.slice(0, at);
}

function svelte4InScript(line) {
	const code = withoutScriptComment(line);
	const details = [];
	if (/(?:^|[;{])\s*export\s+let\s/.test(code)) details.push('export let: use $props()');
	if (/^\s*\$:/.test(code)) details.push('$: use $derived or $effect');
	if (/\bcreateEventDispatcher\b/.test(code)) details.push('createEventDispatcher: use callback props');
	if (LEGACY_GLOBAL.test(code)) details.push('$$props, $$restProps, $$slots: use $props()');
	return details;
}

export const MARKUP_RULES = [
	{ id: 'color-literal', check: (line) =>
			when(PAINT_ATTRIBUTE.test(line) || ARBITRARY_COLOR_CLASS.test(line) || styleDirectiveColor(line))
	},
	{ id: 'svelte4-syntax', svelte5: true, check: svelte4InMarkup },
	{ id: 'transition-all', check: (line) => when(/(?<![\w-])transition-all(?![\w-])/.test(line)) },
	{ id: 'gradient-text', check: (line) => when(/(?<![\w-])bg-clip-text(?![\w-])/.test(line)) },
	{ id: 'start-bar', check: (line) => when(/(?<![\w-])border-[ls]-(?:4|8)(?![\w-])/.test(line) && !/<blockquote\b/.test(line)) },
	{ id: 'emoji-icon', check: (line) => when(EMOJI.test(line)) }
];

export const SCRIPT_RULES = [
	{ id: 'svelte4-syntax', svelte5: true, check: svelte4InScript },
	{ id: 'emoji-icon', check: (line) => when(EMOJI.test(withoutScriptComment(line))) }
];

/** In a module script `export let` is an ordinary export, so that one check is left out. */
export const MODULE_SCRIPT_RULES = [
	{
		id: 'svelte4-syntax',
		svelte5: true,
		check: (line) => svelte4InScript(line).filter((detail) => !detail.startsWith('export let'))
	},
	SCRIPT_RULES[1]
];

const IN_FOCUS_RULE = /:focus(?:-visible|-within)?\b/;
const FOCUS_STATE = /:focus(?:-visible|-within)?(?![\w-])/g;
/** The rule that takes the ring from the mouse and leaves it to the keyboard. */
const MOUSE_ONLY = /:not\(\s*:focus-visible\s*\)/;
const NOTHING = /^(?:none|0(?:px|rem|em)?|transparent|inherit|initial|unset)(?:\s*!important)?$/;

/** True where a declaration removes the focus outline. */
export function removesOutline({ property, value, selector = '' }) {
	if (MOUSE_ONLY.test(selector)) return false;
	if (property === '@apply') return /(?<![\w:-])outline-(?:none|hidden|0)(?![\w-])/.test(value);
	return /^outline(?:-style|-width)?$/.test(property) && /^(?:none|0(?:px|rem|em)?)(?![\w.])/.test(value);
}

/** True where a declaration gives the focused state something to show. */
export function drawsFocus(declaration) {
	if (!IN_FOCUS_RULE.test(declaration.selector) || MOUSE_ONLY.test(declaration.selector)) return false;
	return !removesOutline(declaration) && !NOTHING.test(declaration.value);
}

/** The parts of a selector list, split at the commas that are not inside brackets. */
function selectorParts(selector) {
	const parts = [];
	let depth = 0;
	let start = 0;
	for (let at = 0; at < selector.length; at += 1) {
		const char = selector[at];
		if (char === '(' || char === '[') depth += 1;
		else if (char === ')' || char === ']') depth = Math.max(0, depth - 1);
		else if (char === ',' && depth === 0) {
			parts.push(selector.slice(start, at));
			start = at + 1;
		}
	}
	return [...parts, selector.slice(start)];
}

/**
 * What one selector selects once the focused state is taken out of it: `.a:focus-visible`
 * is `.a`. What stands for every element (`*`, `html`, `:root`, an empty `:where()`) is ''.
 */
function focusTarget(part) {
	return part
		.replace(/\s+/g, ' ')
		.replace(FOCUS_STATE, '')
		.replace(/:global\(([^()]*)\)/g, '$1')
		.replace(/:(?:where|is|global)\(\s*\)/g, '')
		.replace(/ ?&/g, '')
		.replace(/(?<![\w-])(?:\*|html|body|:root)(?![\w-])/g, '')
		.replace(/\s+/g, ' ')
		.trim();
}

/** A selector without the pseudo-classes and pseudo-elements at its end: `.a::after` is `.a`. */
const withoutEndState = (target) => target.replace(/(?:::?[\w-]+(?:\([^()]*\))?)+$/, '');

/**
 * A selector up to the element that has the focus: `.item:focus-visible > .row` draws the
 * ring on a part of the item, and it is the item that is covered.
 */
function upToFocused(part) {
	const focus = part.search(FOCUS_STATE);
	let depth = 0;
	for (let at = focus; at !== -1 && at < part.length; at += 1) {
		const char = part[at];
		if (char === '(' || char === '[') depth += 1;
		else if (char === ')' || char === ']') depth -= 1;
		else if (depth <= 0 && /[\s>+~]/.test(char)) return part.slice(0, at);
	}
	return part;
}

/**
 * A check for one file: does a rule that draws focus cover the element an outline is taken
 * from? `.field:focus-visible` covers `.field` and what is inside it; `:focus-visible`
 * alone covers everything; `.other:focus-visible` does not cover `.field`. A rule on
 * `:focus-within`, or on `:has()` around a focused element, shows focus on a box around the
 * control, whose name the control need not share, so it covers the file.
 */
export function focusCover(declarations) {
	const drawn = new Set();
	for (const declaration of declarations) {
		if (!drawsFocus(declaration)) continue;
		const scope = declaration.scope ?? '';
		if (/:focus-within|:has\([^)]*:focus/.test(scope)) return () => true;
		for (const part of selectorParts(scope)) {
			if (!IN_FOCUS_RULE.test(part)) continue;
			const target = focusTarget(upToFocused(part));
			if (target === '') return () => true;
			drawn.add(target).add(withoutEndState(target));
		}
	}
	const isDrawn = (target) => {
		if (drawn.has(target)) return true;
		// A rule that draws focus on something covers what is inside it.
		for (let at = target.indexOf(' '); at !== -1; at = target.indexOf(' ', at + 1)) {
			if (drawn.has(target.slice(0, at))) return true;
		}
		return false;
	};
	return ({ scope = '' }) => drawn.size > 0 && selectorParts(scope).every((part) => isDrawn(focusTarget(part)));
}

/** True where a declaration starts movement: an animation, or a transition of more than a fade. */
export function animates(declaration) {
	const { property, value } = declaration;
	if (NO_TRANSITION.test(value)) return false;
	if (property === 'animation' || property === 'animation-name') return true;
	return isTransition(declaration) && transitionProperties(declaration).some((name) => name !== '' && !STILL_PROPERTY.test(name));
}

const REMOVES_OUTLINE_CLASS = /(?<![\w-])outline-(?:none|hidden|0)(?![\w-])/g;

/** True where a line of markup removes the outline with a utility class, not in a sentence. */
export function removesOutlineByClass(line) {
	REMOVES_OUTLINE_CLASS.lastIndex = 0;
	// Between a `>` and a `<`, with no quote or brace opened, it is text a person reads.
	let inText = false;
	let at = 0;
	for (let match = REMOVES_OUTLINE_CLASS.exec(line); match; match = REMOVES_OUTLINE_CLASS.exec(line)) {
		for (; at < match.index; at += 1) {
			const char = line[at];
			if (char === '>') inText = true;
			else if (char === "'" && /\w/.test(line[at - 1] ?? '') && /\w/.test(line[at + 1] ?? '')) continue;
			else if (char === '<' || char === '"' || char === "'" || char === '`' || char === '{') inText = false;
		}
		if (!inText) return true;
	}
	return false;
}

export const DRAWS_FOCUS_CLASS =
	/focus(?:-visible|-within)?:(?:ring|outline|border|shadow|bg)(?!-(?:0|none|hidden|transparent)(?![\w-]))/;
/** A directive that moves something. A fade does not. */
export const MOTION_DIRECTIVE = /\s(?:transition|in|out):(?!fade\b)[a-z]|\sanimate:[a-z]/;
export const MOTION_IN_SOURCE = /(?<![\w-])animate-(?!none\b)[a-z]|\b(?:Tween|Spring)\.of\(|\bnew\s+(?:Tween|Spring)\b/;
/** True where a comment silences an accessibility warning, wherever it stands in the list. */
export function ignoresA11y(line) {
	for (let start = line.indexOf('svelte-ignore'); start !== -1; ) {
		const end = line.indexOf('>', start);
		if (line.slice(start, end === -1 ? line.length : end).includes('a11y')) return true;
		if (end === -1) return false;
		start = line.indexOf('svelte-ignore', end);
	}
	return false;
}
export const HANDLES_DARK =
	/prefers-color-scheme\s*:\s*dark|color-scheme\s*:[^;}]*\bdark\b|content=["']light dark|light-dark\(|data-(?:theme|mode|color-scheme|bs-theme)|\.(?:(?:theme|mode|scheme|is)-)?dark(?:-mode|-theme)?(?![\w-])|classList\.\w+\(\s*['"]dark['"]|(?:theme|mode|scheme)\w*\s*(?:={1,3}|:)\s*['"]dark['"]|\bdark:[^\s]|\bUIProvider\b|mode-watcher/;
export const HANDLES_REDUCED_MOTION = /prefers-reduced-motion|prefersReducedMotion|motion-(?:reduce|safe):/;

/** What each rule means and what to do about it, in the order the report lists them. */
export const RULES = {
	'color-literal': {
		severity: 'error',
		text: "A colour typed by hand does not follow the theme or dark mode. Read it from the app's colour token, such as var(--color-…), or currentColor in an icon."
	},
	'focus-hidden': {
		severity: 'error',
		text: 'The focus outline is removed and no focus style in the file is for the same element, so keyboard users cannot see where they are. Add a :focus-visible style for it.'
	},
	'svelte4-syntax': {
		severity: 'error',
		text: 'Svelte 4 syntax in a Svelte 5 app. Use runes, callback props and snippets.'
	},
	'no-dark-mode': {
		severity: 'warning',
		text: 'Nothing in the app reacts to dark mode. Set color-scheme: light dark and give every colour token a dark value.'
	},
	'no-reduced-motion': {
		severity: 'warning',
		text: 'The app moves things but never checks prefers-reduced-motion. Stop travel and scaling for people who ask for less of it.'
	},
	'space-literal': {
		severity: 'warning',
		text: "Space typed by hand drifts from the scale. Use the app's space token, such as var(--space-…)."
	},
	'transition-all': {
		severity: 'warning',
		text: 'A transition on all properties animates ones nobody chose. Name the properties, usually transform and opacity.'
	},
	'layout-animation': {
		severity: 'warning',
		text: 'A transition on a layout property makes the browser lay the page out on every frame. Animate transform or opacity.'
	},
	'a11y-ignored': {
		severity: 'note',
		text: 'An accessibility warning is silenced. Check each one: where an element can do the job (button, a, label), use it and delete the comment; keep a comment only with its reason.'
	},
	'gradient-text': {
		severity: 'note',
		text: 'Gradient text is decoration that most products do not need. Keep it only if the design language asks for it.'
	},
	'emoji-icon': {
		severity: 'note',
		text: 'An emoji stands in for an icon. Emoji differ on every system and ignore the theme: use an SVG icon in currentColor.'
	},
	'start-bar': {
		severity: 'note',
		text: 'A thick coloured bar on the start edge. Mark the state with the surface, the text weight or an icon.'
	},
	'magic-z-index': {
		severity: 'note',
		text: 'A z-index picked to win. Use a small named scale, or the top layer (dialog, popover) for overlays.'
	}
};
