// The rules of the source scan. A style rule looks at one CSS declaration; a markup or
// script rule looks at one line. Each returns a detail string for every thing it finds.

import { replaceBetween } from './css.mjs';

const HEX = /#[0-9a-fA-F]{3,8}\b/;
/** A colour function, unless it derives its colour from a variable: oklch(from var(--x) …). */
const COLOR_FUNCTION = /\b(?:rgba?|hsla?|oklch|oklab|lab|lch|hwb)\((?!\s*from\s+var\()/;
const COLOR_NAME = /(?<![\w-])(?:white|black|red|blue|green|gr[ae]y|orange|purple|yellow|pink)(?![\w-])/;
const COLOR_PROPERTY =
	/^(?:color|background(?:-color|-image)?|border(?:-[a-z-]+)?|outline(?:-color)?|fill|stroke|box-shadow|text-shadow|caret-color|accent-color)$/;
const PAINT_ATTRIBUTE = /\b(?:fill|stroke|color|stop-color|flood-color)\s*=\s*["']#[0-9a-fA-F]{3,8}\b/;
const ARBITRARY_COLOR_CLASS = /-\[(?:#[0-9a-fA-F]{3,8}\]|(?:rgba?|hsla?|oklch)\()/;
/** style:color="#fff" or style:color={on ? '#fff' : '#000'}; style:--token declares a token. */
const STYLE_DIRECTIVE = /\sstyle:(?!--)[\w-]+=["{]/g;
const STYLE_ATTRIBUTE = /\bstyle\s*=\s*(?:"([^"]*)"|'([^']*)')/g;
const SPACE_PROPERTY = /^(?:(?:margin|padding)(?:-[a-z-]+)?|(?:row-|column-)?gap)$/;
// The number is written so that it can match in one way only; `\d*\.?\d+` takes quadratic
// time on a long run of digits.
const NUMBER = String.raw`(?:\d+(?:\.\d+)?|\.\d+)`;
const LENGTH = new RegExp(String.raw`(?<![\w.])(-?${NUMBER})(px|rem)\b`, 'g');
const BORDER_WIDTH = new RegExp(String.raw`(?:^|\s)(${NUMBER})(px|rem)\b`);
const LAYOUT_PROPERTY =
	/(?<![\w-])(?:(?:max-|min-)?(?:width|height)|top|right|bottom|left|inset|margin(?:-[a-z-]+)?|padding(?:-[a-z-]+)?|font-size)(?![\w-])/;
const EMOJI = /[\u{1F000}-\u{1FAFF}\u2728\u26A1\u2705\u274C\u2B50]/u;
const HIGH_Z_INDEX = 100;
const THICK_BAR_PX = 3;
const PX_PER_REM = 16;

const when = (found) => (found ? [''] : []);
const isToken = (property) => property.startsWith('--');
/** A value without what its url() holds, which is an address and never a colour. */
/**
 * Whether a style directive is followed by a hex colour before its tag ends. Directives
 * inside one tag share that end, so the line is read once however many it holds.
 */
function styleDirectiveColor(line) {
	STYLE_DIRECTIVE.lastIndex = 0;
	for (let match = STYLE_DIRECTIVE.exec(line); match; match = STYLE_DIRECTIVE.exec(line)) {
		const from = match.index + match[0].length;
		const tagEnd = line.indexOf('>', from);
		if (HEX.test(line.slice(from, tagEnd === -1 ? line.length : tagEnd))) return true;
		if (tagEnd === -1) return false;
		STYLE_DIRECTIVE.lastIndex = tagEnd;
	}
	return false;
}

const withoutUrls = (value) => replaceBetween(value, 'url(', ')', () => 'url()');

function colorByHand({ property, value }) {
	if (isToken(property)) return [];
	const plain = withoutUrls(value);
	if (HEX.test(plain) || COLOR_FUNCTION.test(plain)) return [''];
	return when(COLOR_PROPERTY.test(property) && COLOR_NAME.test(plain));
}

function spaceByHand({ property, value }) {
	if (!SPACE_PROPERTY.test(property)) return [];
	return when(
		[...value.matchAll(LENGTH)].some(([, amount, unit]) => {
			const size = Math.abs(Number(amount));
			return size !== 0 && !(size === 1 && unit === 'px');
		})
	);
}

const isTransition = ({ property }) => property === 'transition' || property === 'transition-property';

function thickStartBar({ property, value }) {
	if (!/^border-(?:left|inline-start)(?:-width)?$/.test(property) || /\btransparent\b/.test(value)) return [];
	const width = BORDER_WIDTH.exec(value);
	if (!width) return [];
	return when(Number(width[1]) * (width[2] === 'rem' ? PX_PER_REM : 1) >= THICK_BAR_PX);
}

export const STYLE_RULES = [
	{ id: 'color-literal', check: colorByHand },
	{ id: 'space-literal', check: spaceByHand },
	{ id: 'transition-all', check: (declaration) => when(isTransition(declaration) && /\ball\b/.test(declaration.value)) },
	{
		id: 'layout-animation',
		check: (declaration) => when(isTransition(declaration) && LAYOUT_PROPERTY.test(declaration.value))
	},
	{
		id: 'gradient-text',
		check: ({ property, value }) => when(/^(?:-webkit-)?background-clip$/.test(property) && /\btext\b/.test(value))
	},
	{ id: 'start-bar', check: thickStartBar },
	{
		id: 'magic-z-index',
		check: ({ property, value }) => when(property === 'z-index' && Number.parseInt(value, 10) >= HIGH_Z_INDEX)
	}
];

/** The rules that also apply to what a style="" attribute holds. */
export const STYLE_ATTRIBUTE_RULES = STYLE_RULES.filter(({ id }) => id === 'color-literal' || id === 'space-literal');

/** What the style="" attributes of a line of markup hold, as CSS. */
export function styleAttributes(line) {
	return [...line.matchAll(STYLE_ATTRIBUTE)].map((match) => match[1] ?? match[2]);
}

function svelte4InMarkup(line) {
	const details = [];
	if (/\son:[a-z]+(?:[|=\s>]|$)/.test(line)) details.push('on:event: use onevent');
	if (/<slot[\s/>]/.test(line)) details.push('<slot>: use snippets and {@render}');
	return details;
}

function svelte4InScript(line) {
	const details = [];
	if (/(?:^|[;{])\s*export\s+let\s/.test(line)) details.push('export let: use $props()');
	if (/^\s*\$:\s/.test(line)) details.push('$: use $derived or $effect');
	if (/\bcreateEventDispatcher\b/.test(line)) details.push('createEventDispatcher: use callback props');
	return details;
}

export const MARKUP_RULES = [
	{ id: 'color-literal', check: (line) =>
			when(PAINT_ATTRIBUTE.test(line) || ARBITRARY_COLOR_CLASS.test(line) || styleDirectiveColor(line))
	},
	{ id: 'svelte4-syntax', svelte5: true, check: svelte4InMarkup },
	{ id: 'transition-all', check: (line) => when(/(?<![\w-])transition-all(?![\w-])/.test(line)) },
	{ id: 'emoji-icon', check: (line) => when(EMOJI.test(line)) }
];

export const SCRIPT_RULES = [{ id: 'svelte4-syntax', svelte5: true, check: svelte4InScript }];

const IN_FOCUS_RULE = /:focus(?:-visible|-within)?\b/;

/** True where a declaration removes the focus outline. */
export function removesOutline({ property, value }) {
	return (property === 'outline' || property === 'outline-style') && /^(?:none|0(?:px|rem|em)?)(?![\w.])/.test(value);
}

/** True where a declaration styles the focused state with something other than a removal. */
export function drawsFocus(declaration) {
	return IN_FOCUS_RULE.test(declaration.selector) && !removesOutline(declaration);
}

/** True where a declaration starts motion. */
export function animates({ property, value }) {
	return /^(?:transition|animation|animation-name)$/.test(property) && !/^none\b/.test(value);
}

export const REMOVES_OUTLINE_CLASS = /(?<![\w-])outline-none(?![\w-])/;
export const DRAWS_FOCUS_CLASS = /focus(?:-visible|-within)?:(?!outline-none)(?:ring|outline|border|shadow|bg)/;
export const MOTION_DIRECTIVE = /\s(?:transition|in|out|animate):[a-z]/;
export const A11Y_IGNORED = /svelte-ignore\s+a11y/;
export const HANDLES_DARK =
	/prefers-color-scheme|color-scheme\s*:[^;}]*\bdark\b|data-theme|\.dark\b|\bdark:[^\s]|\bUIProvider\b|mode-watcher/;
export const HANDLES_REDUCED_MOTION = /prefers-reduced-motion|prefersReducedMotion|motion-(?:reduce|safe):/;

/** What each rule means and what to do about it, in the order the report lists them. */
export const RULES = {
	'color-literal': {
		severity: 'error',
		text: 'A colour typed by hand does not follow the theme or dark mode. Read it from a colour token: var(--color-…), or currentColor in an icon.'
	},
	'focus-hidden': {
		severity: 'error',
		text: 'The focus outline is removed and nothing replaces it, so keyboard users cannot see where they are. Add a :focus-visible style.'
	},
	'svelte4-syntax': {
		severity: 'error',
		text: 'Svelte 4 syntax in a Svelte 5 app. Use runes, callback props and snippets.'
	},
	'no-dark-mode': {
		severity: 'warning',
		text: 'Nothing in the app reacts to dark mode. Set color-scheme and give every colour token a dark value.'
	},
	'no-reduced-motion': {
		severity: 'warning',
		text: 'The app animates but never checks prefers-reduced-motion. Stop movement for people who ask for less of it.'
	},
	'space-literal': {
		severity: 'warning',
		text: 'Space typed by hand drifts from the scale. Use a space token: var(--space-…).'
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
