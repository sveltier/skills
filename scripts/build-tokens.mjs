// Writes skills/svelte-design/tokens/<language>.css, and the same language in the variables of
// shadcn-svelte (tokens/shadcn-svelte/<language>.css), from the design briefs that ship in
// @sveltier/ui (node_modules/@sveltier/ui/design/*.md). Run it after a theme pack changes:
//
//   node scripts/build-tokens.mjs path/to/@sveltier/ui/design
//
// The token files are committed, so the skills work without the package installed.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { contrast, linearRgb, overLinear, parseOklch } from './colour.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const OUT_DIR = join(ROOT, 'skills', 'svelte-design', 'tokens');

/**
 * What the briefs do not carry: shadows, capitals, and the one-line character. The lifted
 * shadow is for the one large thing a page puts on show, not for cards and menus. The field
 * is the one large area of colour a page made to be looked at opens and closes with: the
 * colour behind it, the text on it, and the phrase of a heading that stands out on it.
 */
const EXTRAS = {
	monolith: {
		field: ['oklch(0.21 0.006 260)', 'oklch(0.985 0.002 260)', 'oklch(0.72 0.006 260)'],
		fieldDark: ['oklch(0.10 0.003 260)', 'oklch(0.97 0.002 260)', 'oklch(0.66 0.005 260)'],
		character: 'Quiet and precise. Monochrome, ink-black actions; colour only carries meaning.',
		shadow: '0 1px 2px oklch(0.2 0.01 260 / 0.06), 0 13px 34px -21px oklch(0.2 0.01 260 / 0.24)',
		shadowDark: '0 1px 0 oklch(0 0 0 / 0.4), 0 13px 34px -21px oklch(0 0 0 / 0.72)',
		shadowLifted: '0 2px 5px oklch(0.2 0.01 260 / 0.06), 0 34px 89px -34px oklch(0.2 0.01 260 / 0.34)',
		shadowLiftedDark: '0 0 0 1px oklch(1 0 0 / 0.05), 0 34px 89px -34px oklch(0 0 0 / 0.9)',
		labelTransform: 'none',
		buttonTransform: 'none'
	},
	heritage: {
		field: ['oklch(0.27 0.065 258)', 'oklch(0.965 0.014 85)', 'oklch(0.80 0.10 82)'],
		fieldDark: ['oklch(0.27 0.07 258)', 'oklch(0.95 0.015 85)', 'oklch(0.80 0.10 82)'],
		character: 'Editorial and established. Ivory paper, Oxford navy and brass, ruled lines.',
		shadow: '0 1px 0 oklch(0.4 0.03 85 / 0.08), 0 21px 34px -21px oklch(0.3 0.04 258 / 0.3)',
		shadowDark: '0 1px 0 oklch(0 0 0 / 0.4), 0 21px 55px -34px oklch(0 0 0 / 0.8)',
		shadowLifted: '0 1px 0 oklch(0.4 0.03 85 / 0.1), 0 34px 55px -34px oklch(0.3 0.04 258 / 0.42)',
		shadowLiftedDark: '0 1px 0 oklch(0 0 0 / 0.4), 0 34px 89px -34px oklch(0 0 0 / 0.88)',
		labelTransform: 'uppercase',
		buttonTransform: 'none'
	},
	aurora: {
		field: ['oklch(0.22 0.07 285)', 'oklch(0.97 0.008 282)', 'oklch(0.84 0.09 170)'],
		fieldDark: ['oklch(0.26 0.09 285)', 'oklch(0.97 0.008 282)', 'oklch(0.84 0.09 170)'],
		character: 'Modern depth, dark first. Frosted panels over a soft iris and mint glow.',
		shadow: '0 1px 2px oklch(0.3 0.08 285 / 0.08), 0 21px 55px -21px oklch(0.4 0.15 285 / 0.28)',
		shadowDark: 'inset 0 1px 0 oklch(1 0 0 / 0.06), 0 21px 55px -21px oklch(0.05 0.05 282 / 0.9)',
		shadowLifted: '0 2px 5px oklch(0.3 0.08 285 / 0.08), 0 34px 89px -34px oklch(0.4 0.15 285 / 0.42)',
		shadowLiftedDark: 'inset 0 1px 0 oklch(1 0 0 / 0.08), 0 34px 89px -34px oklch(0.05 0.05 282 / 0.95)',
		labelTransform: 'none',
		buttonTransform: 'none'
	},
	maison: {
		field: ['oklch(0.17 0.003 70)', 'oklch(0.975 0.004 70)', 'oklch(0.80 0.03 70)'],
		fieldDark: ['oklch(0.10 0.002 70)', 'oklch(0.96 0.004 70)', 'oklch(0.80 0.03 70)'],
		character: 'Couture restraint. Noir and off-white, one Bordeaux accent, square corners.',
		shadow: 'none',
		shadowDark: 'none',
		shadowLifted: 'none',
		shadowLiftedDark: 'none',
		labelTransform: 'uppercase',
		buttonTransform: 'uppercase'
	},
	milano: {
		field: ['oklch(0.38 0.11 42)', 'oklch(0.97 0.012 75)', 'oklch(0.87 0.085 85)'],
		fieldDark: ['oklch(0.30 0.075 42)', 'oklch(0.95 0.012 75)', 'oklch(0.87 0.085 85)'],
		character: 'Warm and tactile. Cashmere cream, espresso brown and Siena terracotta.',
		shadow: '0 1px 2px oklch(0.35 0.04 50 / 0.08), 0 21px 34px -21px oklch(0.35 0.05 50 / 0.34)',
		shadowDark: '0 1px 0 oklch(0 0 0 / 0.35), 0 21px 55px -34px oklch(0 0 0 / 0.75)',
		shadowLifted: '0 2px 5px oklch(0.35 0.04 50 / 0.08), 0 34px 55px -34px oklch(0.35 0.05 50 / 0.46)',
		shadowLiftedDark: '0 1px 0 oklch(0 0 0 / 0.35), 0 34px 89px -34px oklch(0 0 0 / 0.82)',
		labelTransform: 'none',
		buttonTransform: 'none'
	}
};

const COLOR_ROLES = [
	'background',
	'surface',
	'surface-raised',
	'border',
	'border-soft',
	'border-strong',
	'text',
	'text-muted',
	'text-subtle',
	'primary',
	'on-primary',
	'success',
	'on-success',
	'warning',
	'on-warning',
	'error',
	'on-error',
	'info',
	'on-info'
];

/** The same in every language: sizes on powers of the golden ratio, space on Fibonacci. */
const SHARED = `	/* Type: sizes are powers of the golden ratio (1.618). */
	--text-xs: 0.7862rem;
	--text-sm: 0.8867rem;
	--text-md: 1rem;
	--text-lg: 1.1278rem;
	--text-xl: 1.272rem;
	--text-title: 1.618rem;
	--text-headline: clamp(1.8249rem, 1.6594rem + 0.7354vw, 2.3213rem);
	--text-display: clamp(2.618rem, 2.0788rem + 2.397vw, 4.2361rem);
	--leading-tight: 1.1278;
	--leading-snug: 1.272;
	--leading-normal: 1.618;

	/* Space: the number is the size in px, on a Fibonacci scale. There is no 4 or 16. */
	--space-2: 0.125rem;
	--space-3: 0.1875rem;
	--space-5: 0.3125rem;
	--space-8: 0.5rem;
	--space-13: 0.8125rem;
	--space-21: 1.3125rem;
	--space-34: 2.125rem;
	--space-55: 3.4375rem;
	--space-89: 5.5625rem;
	--space-144: 9rem;

	/* Height of buttons and fields. */
	--control-sm: 2.0582rem;
	--control-md: 2.618rem;
	--control-lg: 3.3302rem;`;

/** Reads the nested `key: "value"` maps of a brief's front matter. */
export function parseFrontMatter(source) {
	const lines = source.replace(/\r\n/g, '\n').split('\n');
	if (lines[0] !== '---') throw new Error('No front matter');
	const root = {};
	const stack = [{ indent: -1, node: root }];
	for (const line of lines.slice(1)) {
		if (line === '---') return root;
		const match = /^(\s*)("?[\w-]+"?):\s*(.*)$/.exec(line);
		if (!match) continue;
		const indent = match[1].length;
		const key = match[2].replace(/"/g, '');
		const raw = match[3];
		while (stack.at(-1).indent >= indent) stack.pop();
		const parent = stack.at(-1).node;
		if (raw === '') {
			parent[key] = {};
			stack.push({ indent, node: parent[key] });
		} else {
			parent[key] = raw.replace(/^"(.*)"$/, '$1');
		}
	}
	throw new Error('Front matter is not closed');
}

function fieldLines([field, onField, accent], indent) {
	return `${indent}--color-field: ${field};\n${indent}--color-on-field: ${onField};\n${indent}--color-field-accent: ${accent};`;
}

function colorLines(colors, indent) {
	return COLOR_ROLES.map((role) => {
		if (!colors[role]) throw new Error(`Missing colour: ${role}`);
		return `${indent}--color-${role}: ${colors[role]};`;
	}).join('\n');
}

/** The CSS of one design language: light values, then dark by system and by attribute. */
export function buildCss(name, brief, extras) {
	const { colors, typography, rounded, motion } = brief;
	const dark = `${colorLines(colors.dark, '\t\t')}\n${fieldLines(extras.fieldDark, '\t\t')}\n\t\t--shadow: ${extras.shadowDark};\n\t\t--shadow-lifted: ${extras.shadowLiftedDark};`;
	const title = name[0].toUpperCase() + name.slice(1);
	return `/*
 * ${title}. ${extras.character}
 * Copy this file into the app (src/lib/styles/tokens.css), import it once in the root
 * layout, and read every colour, size, space, radius and duration from these variables.
 * Dark follows the system. To let people choose, set data-theme="light" or "dark" on <html>.
 * The last rule stops movement in CSS for people who ask their system for less of it.
 */
:root {
	color-scheme: light dark;

${colorLines(colors, '\t')}
${fieldLines(extras.field, '\t')}

	--font-display: ${typography.display.fontFamily};
	--font-ui: ${typography['body-md'].fontFamily};
	--font-data: ${typography.data.fontFamily};
	--weight-display: ${typography.display.fontWeight};
	--tracking-display: ${typography.display.letterSpacing};
	--tracking-label: ${typography.label.letterSpacing};
	--transform-label: ${extras.labelTransform};
	--transform-button: ${extras.buttonTransform};

${SHARED}

	--radius-sm: ${rounded.sm};
	--radius-md: ${rounded.md};
	--radius-lg: ${rounded.lg};
	--radius-xl: ${rounded.xl};
	--radius-full: ${rounded.full};

	--shadow: ${extras.shadow};
	--shadow-lifted: ${extras.shadowLifted};

	--duration-fast: ${motion.fast.duration};
	--duration-normal: ${motion.normal.duration};
	--duration-slow: ${motion.slow.duration};
	--duration-slower: ${motion.slower.duration};
	--ease: ${motion.normal.timingFunction};
}

@media (prefers-color-scheme: dark) {
	:root:not([data-theme='light']) {
${dark}
	}
}

:root[data-theme='light'] {
	color-scheme: light;
}

:root[data-theme='dark'] {
	color-scheme: dark;
${dark.replace(/^\t\t/gm, '\t')}
}

@media (prefers-reduced-motion: reduce) {
	*,
	*::before,
	*::after,
	*::backdrop {
		animation-duration: 1ms !important;
		animation-iteration-count: 1 !important;
		transition-duration: 1ms !important;
		scroll-behavior: auto !important;
	}
}
`;
}

/**
 * Which colour of a language each variable of shadcn-svelte takes. Its components read these
 * names, so a language set through them reaches every component the app has and will add.
 * The chart colours are not set: they stay the app's.
 */
export const SHADCN_ROLES = [
	['background', 'background'],
	['foreground', 'text'],
	['card', 'surface'],
	['card-foreground', 'text'],
	['popover', 'surface'],
	['popover-foreground', 'text'],
	['primary', 'primary'],
	['primary-foreground', 'on-primary'],
	['secondary', 'surface-raised'],
	['secondary-foreground', 'text'],
	['muted', 'surface-raised'],
	['muted-foreground', 'text-muted'],
	['accent', 'surface-raised'],
	['accent-foreground', 'text'],
	['destructive', 'error'],
	['destructive-foreground', 'on-error'],
	['border', 'border'],
	['border-soft', 'border-soft'],
	['input', 'border-strong'],
	['ring', 'primary'],
	['sidebar', 'surface'],
	['sidebar-foreground', 'text'],
	['sidebar-primary', 'primary'],
	['sidebar-primary-foreground', 'on-primary'],
	['sidebar-accent', 'surface-raised'],
	['sidebar-accent-foreground', 'text'],
	['sidebar-border', 'border'],
	['sidebar-ring', 'primary'],
	['subtle-foreground', 'text-subtle'],
	['success', 'success'],
	['success-foreground', 'on-success'],
	['warning', 'warning'],
	['warning-foreground', 'on-warning'],
	['info', 'info'],
	['info-foreground', 'on-info'],
	['field', 'field'],
	['field-foreground', 'on-field'],
	['field-accent', 'field-accent']
];

/** The names it does not have: they are added, and registered in its @theme inline block. */
export const SHADCN_ADDED = [
	'destructive-foreground',
	'border-soft',
	'subtle-foreground',
	'success',
	'success-foreground',
	'warning',
	'warning-foreground',
	'info',
	'info-foreground',
	'field',
	'field-foreground',
	'field-accent'
];

/**
 * Its destructive button and badge are the colour as text on a tint of itself, over the
 * page, a card, a muted band and the foot of a card. The measure is the styles nova and
 * vega: a tenth of it at rest and a fifth under the pointer in light, a fifth at rest in
 * dark. Under the pointer in dark the tint is three tenths; the colour is not moved for
 * that, since it would leave the red of the language behind.
 */
export const DESTRUCTIVE_TINT = { light: 0.2, dark: 0.2 };
/** A little over the 4.5 that text needs: a browser rounds each colour to eight bits. */
const TEXT_CONTRAST = 4.6;

/** The surfaces a destructive button sits on, as linear sRGB. */
export function destructiveSurfaces(colors) {
	const [page, card, muted] = ['background', 'surface', 'surface-raised'].map((role) => linearRgb(parseOklch(colors[role])));
	return [page, card, muted, overLinear(muted, 0.5, card)];
}

/**
 * The error colour of a language, moved in lightness by the least that lets it be read on
 * its own tint: darker in light, lighter in dark. The move is 0.06 at most.
 */
export function destructive(colors, mode) {
	const [lightness, chroma, hue] = parseOklch(colors.error);
	const surfaces = destructiveSurfaces(colors);
	const reads = (candidate) => {
		const text = linearRgb(candidate);
		return surfaces.every((surface) => contrast(text, overLinear(text, DESTRUCTIVE_TINT[mode], surface)) >= TEXT_CONTRAST);
	};
	for (let step = 0; step <= 60; step += 1) {
		const moved = Number((lightness + (mode === 'dark' ? 0.005 : -0.005) * step).toFixed(3));
		const candidate = [moved, chroma, hue];
		if (reads(candidate)) return step === 0 ? colors.error : `oklch(${moved} ${chroma} ${hue})`;
	}
	throw new Error(`No readable destructive colour: ${colors.error} in ${mode}`);
}

function shadcnLines(colors, [field, onField, accent], mode, indent) {
	const all = { ...colors, field, 'on-field': onField, 'field-accent': accent, error: destructive(colors, mode) };
	return SHADCN_ROLES.map(([name, role]) => {
		if (!all[role]) throw new Error(`Missing colour: ${role}`);
		return `${indent}--${name}: ${all[role]};`;
	}).join('\n');
}

/**
 * Its one radius, which the steps of its style are multiples of. A language whose controls
 * are pills gives the corner of its cards: a pill is no shape for a menu or a dialog.
 */
function shadcnRadius(rounded) {
	return parseFloat(rounded.md) > 100 ? rounded.lg : rounded.md;
}

/**
 * The tokens that keep their name in such an app, for a <style> block: the ones Tailwind and
 * shadcn-svelte have no variable of the same name for. Colours, the sizes Tailwind also has,
 * line heights and corners go by its names.
 */
const KEPT = /^\t--(?:space-\d+|control-\w+|text-(?:md|title|headline|display)): .+;$/gm;

/** The weight its components call medium: 500, or the nearest one the face of a language has. */
const MEDIUM = { 'Titillium Web': 600 };

function typeUtility(name) {
	return `@utility type-${name} {
	font-family: var(--font-display);
	font-size: var(--text-${name});
	font-weight: var(--weight-display);
	line-height: 1.1278;
	letter-spacing: var(--tracking-display);
	text-wrap: balance;
}`;
}

/** One design language in the variables of shadcn-svelte: light, dark by its class, type. */
export function buildShadcnCss(name, brief, extras) {
	const { colors, typography, rounded, motion } = brief;
	const title = name[0].toUpperCase() + name.slice(1);
	const [display, ui, data] = [typography.display.fontFamily, typography['body-md'].fontFamily, typography.data.fontFamily];
	return `/*
 * ${title}, for an app on shadcn-svelte. ${extras.character}
 * references/shadcn-svelte.md says where each part of this file goes in the stylesheet of
 * the app. Dark is the app's own: the class dark on <html>. Measured on the style nova.
 */
:root {
	--radius: ${shadcnRadius(rounded)};
	--radius-full: ${rounded.full};
${shadcnLines(colors, extras.field, 'light', '\t')}

	/* The rest of the language, under the names of the tokens, for a <style> block. */
	--font-display: ${display};
	--font-ui: ${ui};
	--font-data: ${data};
	--weight-display: ${typography.display.fontWeight};
	--tracking-display: ${typography.display.letterSpacing};
	--tracking-label: ${typography.label.letterSpacing};
	--transform-label: ${extras.labelTransform};
	--transform-button: ${extras.buttonTransform};
${SHARED.match(KEPT).join('\n')}
	--shadow: ${extras.shadow};
	--shadow-lifted: ${extras.shadowLifted};
	--duration-fast: ${motion.fast.duration};
	--duration-normal: ${motion.normal.duration};
	--duration-slow: ${motion.slow.duration};
	--duration-slower: ${motion.slower.duration};
	--ease: ${motion.normal.timingFunction};
}

.dark {
${shadcnLines(colors.dark, extras.fieldDark, 'dark', '\t')}
	--shadow: ${extras.shadowDark};
	--shadow-lifted: ${extras.shadowLiftedDark};
}

@theme inline {
	--font-sans: ${ui};
	--font-display: ${display};
	--font-mono: ${data};
	--font-heading: var(--font-sans);
${Object.entries(MEDIUM)
	.filter(([face]) => ui.includes(face))
	.map(([, weight]) => `\t--font-weight-medium: ${weight};\n`)
	.join('')}${SHADCN_ADDED.map((added) => `\t--color-${added}: var(--${added});`).join('\n')}
}

/* Headings: the face, the size, the weight and the spacing of the language in one class. */
${typeUtility('display')}

${typeUtility('headline')}

${typeUtility('title')}

/*
 * Keyboard focus: a solid line, outside every layer so it holds against outline-none, in
 * place of the soft ring of the components. Its colour is the ring colour, and on a band
 * filled with the primary, the field or the text colour, where that could not be seen, the
 * colour of the text there. A surface inside such a band sets it back.
 */
:is(button, a[href], input, textarea, select, [role='button'], [role='combobox'], [role='tab'], [role='checkbox'], [role='radio'], [role='switch'], [role='slider']):focus-visible {
	outline: 2px solid var(--focus, var(--ring));
	outline-offset: 2px;
	--tw-ring-shadow: 0 0 #0000;
}

.bg-primary > * {
	--focus: var(--primary-foreground);
}

.bg-field > * {
	--focus: var(--field-foreground);
}

.bg-foreground > * {
	--focus: var(--background);
}

:is(.bg-background, .bg-card, .bg-popover, .bg-muted, .bg-secondary, .bg-accent) > * {
	--focus: var(--ring);
}

@media (prefers-reduced-motion: reduce) {
	*,
	*::before,
	*::after,
	*::backdrop {
		animation-duration: 1ms !important;
		animation-iteration-count: 1 !important;
		transition-duration: 1ms !important;
		scroll-behavior: auto !important;
	}
}
`;
}

function main() {
	const designDir = process.argv[2];
	if (!designDir) {
		console.error('Usage: node scripts/build-tokens.mjs <path to @sveltier/ui/design>');
		process.exit(1);
	}
	mkdirSync(join(OUT_DIR, 'shadcn-svelte'), { recursive: true });
	for (const [name, extras] of Object.entries(EXTRAS)) {
		const brief = parseFrontMatter(readFileSync(join(designDir, `${name}.md`), 'utf8'));
		writeFileSync(join(OUT_DIR, `${name}.css`), buildCss(name, brief, extras));
		console.log(`tokens/${name}.css`);
		writeFileSync(join(OUT_DIR, 'shadcn-svelte', `${name}.css`), buildShadcnCss(name, brief, extras));
		console.log(`tokens/shadcn-svelte/${name}.css`);
	}
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) main();
