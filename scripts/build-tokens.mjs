// Writes skills/svelte-design/tokens/<language>.css from the design briefs that ship in
// @sveltier/ui (node_modules/@sveltier/ui/design/*.md). Run it after a theme pack changes:
//
//   node scripts/build-tokens.mjs path/to/@sveltier/ui/design
//
// The token files are committed, so the skills work without the package installed.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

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

function main() {
	const designDir = process.argv[2];
	if (!designDir) {
		console.error('Usage: node scripts/build-tokens.mjs <path to @sveltier/ui/design>');
		process.exit(1);
	}
	mkdirSync(OUT_DIR, { recursive: true });
	for (const [name, extras] of Object.entries(EXTRAS)) {
		const brief = parseFrontMatter(readFileSync(join(designDir, `${name}.md`), 'utf8'));
		writeFileSync(join(OUT_DIR, `${name}.css`), buildCss(name, brief, extras));
		console.log(`tokens/${name}.css`);
	}
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) main();
