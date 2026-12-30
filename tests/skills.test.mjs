// Checks the skills themselves: their front matter, the files they point to, the tokens,
// and every code example, which has to compile on Svelte 5 and pass the skills' own scan.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { compile, compileModule } from 'svelte/compiler';
import { scanFile } from '../skills/svelte-ui-review/scripts/scan.mjs';
import { DESTRUCTIVE_TINT, parseFrontMatter, SHADCN_ADDED, SHADCN_ROLES } from '../scripts/build-tokens.mjs';
import { contrast, linearRgb, over, overLinear, parseOklch } from '../scripts/colour.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const SKILLS_DIR = join(ROOT, 'skills');
const TOKENS_DIR = join(SKILLS_DIR, 'svelte-design', 'tokens');
const MAX_DESCRIPTION = 1024;
const MAX_SKILL_LINES = 500;
const LANGUAGES = ['monolith', 'heritage', 'aurora', 'maison', 'milano'];
/** Variables an example may read that are not tokens: its own, or placeholders in prose. */
const NOT_TOKENS = new Set(['gap']);

const skills = readdirSync(SKILLS_DIR, { withFileTypes: true })
	.filter((entry) => entry.isDirectory())
	.map((entry) => entry.name);

function markdownFiles(dir, files = []) {
	for (const entry of readdirSync(dir, { withFileTypes: true })) {
		if (entry.isDirectory()) markdownFiles(join(dir, entry.name), files);
		else if (entry.name.endsWith('.md')) files.push(join(dir, entry.name));
	}
	return files;
}

/** The fenced code blocks of a Markdown file: their language, text and first line. */
function codeBlocks(file) {
	const blocks = [];
	const lines = readFileSync(file, 'utf8').replace(/\r\n/g, '\n').split('\n');
	let open = null;
	lines.forEach((line, index) => {
		const fence = /^```(\w*)$/.exec(line);
		if (!fence) return open?.lines.push(line);
		if (open) {
			blocks.push({ ...open, text: `${open.lines.join('\n')}\n` });
			open = null;
		} else {
			open = { language: fence[1], line: index + 2, lines: [] };
		}
	});
	return blocks;
}

function tokenNames(css) {
	return new Set([...css.matchAll(/^\s*(--[\w-]+)\s*:/gm)].map((match) => match[1]));
}

const examples = markdownFiles(SKILLS_DIR).flatMap((file) =>
	codeBlocks(file).map((block) => ({ ...block, where: `${file.slice(ROOT.length + 1).replace(/\\/g, '/')}:${block.line}` }))
);

test('there are skills to check', () => {
	assert.deepEqual(skills.sort(), ['svelte-design', 'svelte-effects', 'svelte-motion', 'svelte-showcase', 'svelte-ui-review']);
});

for (const skill of skills) {
	const file = join(SKILLS_DIR, skill, 'SKILL.md');
	const source = readFileSync(file, 'utf8');

	test(`${skill}: the front matter names the skill and describes when to use it`, () => {
		const meta = parseFrontMatter(source);

		assert.equal(meta.name, skill);
		assert.ok(meta.description.length > 80, 'the description is too short to trigger the skill');
		assert.ok(meta.description.length <= MAX_DESCRIPTION, 'the description is over the limit');
		assert.match(meta.description, /Use it when/);
		assert.equal(meta.license, 'MIT');
	});

	test(`${skill}: SKILL.md stays short enough to load whole`, () => {
		assert.ok(source.split('\n').length <= MAX_SKILL_LINES);
	});

	test(`${skill}: every file it points to exists`, () => {
		for (const [, path] of source.matchAll(/`((?:references|scripts|tokens)\/[\w./<>-]+)`/g)) {
			const paths = path.includes('<language>') ? LANGUAGES.map((name) => path.replace('<language>', name)) : [path];
			for (const each of paths) assert.ok(existsSync(join(SKILLS_DIR, skill, each)), `${each} is missing`);
		}
	});
}

test('every design language defines the same tokens, with a dark value for each colour', () => {
	const expected = tokenNames(readFileSync(join(TOKENS_DIR, 'monolith.css'), 'utf8'));

	for (const language of LANGUAGES) {
		const css = readFileSync(join(TOKENS_DIR, `${language}.css`), 'utf8');
		const [light, darkBySystem, darkByChoice] = [
			css.slice(0, css.indexOf('@media')),
			css.slice(css.indexOf('@media'), css.indexOf(":root[data-theme='light']")),
			css.slice(css.indexOf(":root[data-theme='dark']"))
		];
		const colours = [...tokenNames(light)].filter((name) => name.startsWith('--color-'));

		assert.deepEqual([...tokenNames(css)].sort(), [...expected].sort(), language);
		for (const colour of colours) {
			assert.ok(tokenNames(darkBySystem).has(colour), `${language}: ${colour} has no dark value by system`);
			assert.ok(tokenNames(darkByChoice).has(colour), `${language}: ${colour} has no dark value by choice`);
		}
	}
});

test('text on the field can be read in every language, in light and in dark', () => {
	const MIN_CONTRAST = 4.5;
	/** The thinnest the recipes make text on the field: its colour at 70%. */
	const QUIET = 0.7;

	for (const language of LANGUAGES) {
		const css = readFileSync(join(TOKENS_DIR, `${language}.css`), 'utf8');
		const modes = { light: css.slice(0, css.indexOf('@media')), dark: css.slice(css.indexOf(":root[data-theme='dark']")) };

		for (const [mode, block] of Object.entries(modes)) {
			const colour = (name) => {
				const value = new RegExp(`--color-${name}: oklch\\(([\\d.]+) ([\\d.]+) ([\\d.]+)\\)`).exec(block);
				assert.ok(value, `${language} ${mode}: --color-${name} is not an oklch colour`);
				return value.slice(1).map(Number);
			};
			const [field, onField, accent] = [colour('field'), colour('on-field'), colour('field-accent')].map(linearRgb);
			const quiet = over(colour('on-field'), QUIET, colour('field'));

			assert.ok(contrast(field, onField) >= 7, `${language} ${mode}: text on the field`);
			assert.ok(contrast(field, accent) >= MIN_CONTRAST, `${language} ${mode}: the accent on the field`);
			assert.ok(contrast(field, quiet) >= MIN_CONTRAST, `${language} ${mode}: quiet text on the field`);
		}
	}
});

/** The declarations of the first block that opens with `head`, as a map of name to value. */
function declarations(css, head) {
	const start = css.indexOf(`\n${head} {`);
	assert.notEqual(start, -1, `no ${head} block`);
	const body = css.slice(start, css.indexOf('\n}', start));
	return new Map([...body.matchAll(/^\t(--[\w-]+):\s*(.+);$/gm)].map(([, name, value]) => [name, value]));
}

/** A language in both of its files, as the declarations of each mode. */
function shadcnModes(language) {
	const tokens = `\n${readFileSync(join(TOKENS_DIR, `${language}.css`), 'utf8')}`;
	const shadcn = readFileSync(join(TOKENS_DIR, 'shadcn-svelte', `${language}.css`), 'utf8');
	return {
		shadcn,
		modes: [
			['light', declarations(tokens, ':root'), declarations(shadcn, ':root')],
			['dark', declarations(tokens, ":root[data-theme='dark']"), declarations(shadcn, '.dark')]
		]
	};
}

test('each language in the variables of shadcn-svelte holds the colours of its token file', () => {
	for (const language of LANGUAGES) {
		const { shadcn, modes } = shadcnModes(language);

		for (const [mode, source, target] of modes) {
			for (const [name, token] of SHADCN_ROLES) {
				const [from, to] = [source.get(`--color-${token}`), target.get(`--${name}`)];
				assert.ok(from, `${language} ${mode}: the token file has no --color-${token}`);
				assert.ok(to, `${language} ${mode}: --${name} is not set`);
				if (name !== 'destructive') {
					assert.equal(to, from, `${language} ${mode}: --${name}`);
					continue;
				}
				// The error colour, moved a little in lightness only, towards more contrast.
				const [[lightness, chroma, hue], [moved, movedChroma, movedHue]] = [parseOklch(from), parseOklch(to)];
				const shift = (moved - lightness) * (mode === 'dark' ? 1 : -1);
				assert.deepEqual([movedChroma, movedHue], [chroma, hue], `${language} ${mode}: --destructive changed hue or chroma`);
				assert.ok(shift >= 0 && shift <= 0.08, `${language} ${mode}: --destructive moved by ${shift.toFixed(3)}`);
			}
			assert.ok(!target.has('--chart-1'), `${language} ${mode}: the chart colours stay the app's`);
		}

		const theme = declarations(shadcn, '@theme inline');
		for (const name of SHADCN_ADDED) {
			assert.ok(SHADCN_ROLES.some(([role]) => role === name), `${name} is added and has no colour`);
			assert.equal(theme.get(`--color-${name}`), `var(--${name})`, `${language}: --color-${name} is not registered`);
		}
	}
});

test('a shadcn-svelte file keeps the other tokens by name, and none that its theme has', () => {
	const KEPT = /^--(?:font-(?:display|ui|data)|weight-display|tracking-(?:display|label)|transform-(?:label|button)|text-(?:md|title|headline|display)|space-\d+|control-\w+|shadow(?:-lifted)?|duration-\w+|ease|radius-full)$/;
	const THEIRS = /^--(?:color-|radius-(?:xs|sm|md|lg|xl|\dxl)$|leading-|text-(?:xs|sm|base|lg|xl)$|font-(?:sans|serif|mono)$)/;

	for (const language of LANGUAGES) {
		const { shadcn, modes } = shadcnModes(language);
		const [, lightTokens, light] = modes[0];
		const [, darkTokens, dark] = modes[1];
		const kept = [...lightTokens.keys()].filter((name) => KEPT.test(name));

		assert.ok(kept.length > 25, `${language}: only ${kept.length} tokens to keep`);
		for (const name of kept) assert.equal(light.get(name), lightTokens.get(name), `${language}: ${name}`);
		for (const name of ['--shadow', '--shadow-lifted']) assert.equal(dark.get(name), darkTokens.get(name), `${language} dark: ${name}`);
		for (const name of [...light.keys(), ...dark.keys()]) assert.ok(!THEIRS.test(name), `${language}: ${name} is a name of the app's theme`);

		const theme = declarations(shadcn, '@theme inline');
		assert.equal(theme.get('--font-sans'), lightTokens.get('--font-ui'), `${language}: --font-sans`);
		assert.equal(theme.get('--font-display'), lightTokens.get('--font-display'), `${language}: --font-display`);
		assert.equal(theme.get('--font-mono'), lightTokens.get('--font-data'), `${language}: --font-mono`);
		assert.ok(![...theme.keys()].some((name) => name.startsWith('--radius-') || name.startsWith('--text-')), `${language}: a radius or a size in the theme`);

		for (const utility of ['display', 'headline', 'title']) {
			assert.ok(shadcn.includes(`@utility type-${utility} {\n\tfont-family: var(--font-display);\n\tfont-size: var(--text-${utility});`), `${language}: type-${utility}`);
		}
		assert.ok(shadcn.includes(":is(button, a[href], input, textarea, select, [role='button'], [role='combobox'],"), `${language}: the focus rule covers actions and fields`);
		assert.ok(shadcn.includes("[role='slider']):focus-visible {\n\toutline: 2px solid var(--focus, var(--ring));"), `${language}: the focus rule`);
		assert.ok(shadcn.includes('.bg-foreground > * {\n\t--focus: var(--background);'), `${language}: focus on an ink band`);
		assert.ok(shadcn.includes('.bg-primary > * {\n\t--focus: var(--primary-foreground);'), `${language}: focus on a primary band`);
		assert.ok(shadcn.includes('.bg-field > * {\n\t--focus: var(--field-foreground);'), `${language}: focus on a field`);
		assert.ok(shadcn.includes('.bg-card, .bg-popover, .bg-muted, .bg-secondary, .bg-accent) > * {\n\t--focus: var(--ring);'), `${language}: focus on a surface inside a band`);
		assert.ok(shadcn.includes('@media (prefers-reduced-motion: reduce) {'), `${language}: the reduced motion rule`);
	}
});

test('every variable and utility the shadcn-svelte reference names exists in its files', () => {
	const reference = readFileSync(join(SKILLS_DIR, 'svelte-design', 'references', 'shadcn-svelte.md'), 'utf8');
	// Tailwind's own.
	const NOT_OURS = new Set(['--spacing']);
	const TAILWIND_SIZES = new Set(['xs', 'sm', 'base', 'lg', 'xl']);
	const named = new Set([...reference.matchAll(/var\((--[\w-]+)\)|\((--[\w-]+)\)\B/g)].map(([, one, other]) => one ?? other));
	// Every class in a code span, without its variants and its opacity.
	const classes = [...reference.replace(/```[\s\S]*?```/g, '').matchAll(/`([^`]+)`/g)].flatMap(([, span]) => span.split(/[\s,"'=]+/)).map((word) => word.replace(/^(?:[a-z-]+:)+/, '').replace(/\/\d+$/, ''));
	const colours = new Set(classes.map((word) => word.match(/^(?:bg|text|border)-([a-z][a-z-]*)$/)?.[1]).filter((name) => name && !TAILWIND_SIZES.has(name)));
	const types = new Set(classes.filter((word) => /^type-[a-z]+$/.test(word)));
	const fonts = new Set(classes.map((word) => word.match(/^font-([a-z]+)$/)?.[1]).filter(Boolean));

	assert.ok(named.size > 20 && colours.size > 15 && types.size === 3 && fonts.size === 3, `${named.size} variables, ${colours.size} colours, ${types.size} type utilities and ${fonts.size} fonts found`);
	for (const [, folder] of reference.matchAll(/`tokens\/([\w-]+)\/</g)) assert.ok(existsSync(join(TOKENS_DIR, folder, 'monolith.css')), `the reference points to tokens/${folder}`);
	assert.ok(reference.includes('`tokens/shadcn-svelte/<language>.css`'), 'the reference names the folder of the files');
	for (const language of LANGUAGES) {
		const { shadcn, modes } = shadcnModes(language);
		const [, , light] = modes[0];
		const theme = shadcn.slice(shadcn.indexOf('@theme inline {'));
		for (const name of named) {
			if (!NOT_OURS.has(name)) assert.ok(light.has(name), `${language}: the reference reads ${name}`);
		}
		for (const name of colours) assert.ok(light.has(`--${name}`), `${language}: the reference writes a utility of --${name}`);
		for (const utility of types) assert.ok(shadcn.includes(`@utility ${utility} {`), `${language}: ${utility}`);
		for (const name of fonts) assert.ok(theme.includes(`\t--font-${name}: `), `${language}: font-${name}`);
	}
});

test('the parts of a shadcn-svelte file that no language changes are whole, and its corners are the language\'s', () => {
	const typeUtility = (name) => `@utility type-${name} {\n\tfont-family: var(--font-display);\n\tfont-size: var(--text-${name});\n\tfont-weight: var(--weight-display);\n\tline-height: 1.1278;\n\tletter-spacing: var(--tracking-display);\n\ttext-wrap: balance;\n}\n`;
	const tails = new Set();

	for (const language of LANGUAGES) {
		const { shadcn, modes } = shadcnModes(language);
		const [, tokens, light] = modes[0];
		const [medium, large] = [tokens.get('--radius-md'), tokens.get('--radius-lg')];
		const theme = shadcn.slice(shadcn.indexOf('@theme inline {'), shadcn.indexOf('@utility type-display {'));

		// The control corner of the language, or the card corner where its controls are pills.
		assert.equal(light.get('--radius'), parseFloat(medium) > 100 ? large : medium, `${language}: --radius`);
		assert.equal(light.get('--radius-full'), tokens.get('--radius-full'), `${language}: --radius-full`);
		assert.ok(theme.includes('\t--font-heading: var(--font-sans);\n'), `${language}: small titles stay in the interface face`);
		assert.equal(theme.includes('\t--font-weight-medium: 600;\n'), language === 'milano', `${language}: the medium weight`);
		tails.add(shadcn.slice(shadcn.indexOf('@utility type-display {')));
	}

	assert.equal(tails.size, 1, 'the utilities and the rules are the same in every language');
	const [tail] = tails;
	for (const name of ['display', 'headline', 'title']) assert.ok(tail.includes(typeUtility(name)), `type-${name} is whole`);
	assert.ok(tail.includes("[role='slider']):focus-visible {\n\toutline: 2px solid var(--focus, var(--ring));\n\toutline-offset: 2px;\n\t--tw-ring-shadow: 0 0 #0000;\n}\n"), 'the focus rule is whole');
	assert.ok(tail.endsWith('@media (prefers-reduced-motion: reduce) {\n\t*,\n\t*::before,\n\t*::after,\n\t*::backdrop {\n\t\tanimation-duration: 1ms !important;\n\t\tanimation-iteration-count: 1 !important;\n\t\ttransition-duration: 1ms !important;\n\t\tscroll-behavior: auto !important;\n\t}\n}\n'), 'the reduced-motion rule is whole');
});

test('the pairs the components of shadcn-svelte draw can be read in every language', () => {
	const TEXT = 4.5;
	const EDGE = 3;
	const pairs = [
		['foreground', 'background', TEXT],
		['card-foreground', 'card', TEXT],
		['popover-foreground', 'popover', TEXT],
		['primary-foreground', 'primary', TEXT],
		['secondary-foreground', 'secondary', TEXT],
		['accent-foreground', 'accent', TEXT],
		['muted-foreground', 'background', TEXT],
		['muted-foreground', 'card', TEXT],
		['muted-foreground', 'muted', TEXT],
		['subtle-foreground', 'background', TEXT],
		['subtle-foreground', 'card', TEXT],
		['success-foreground', 'success', TEXT],
		['warning-foreground', 'warning', TEXT],
		['info-foreground', 'info', TEXT],
		['field-foreground', 'field', TEXT],
		['sidebar-foreground', 'sidebar', TEXT],
		['sidebar-primary-foreground', 'sidebar-primary', TEXT],
		['primary', 'background', TEXT],
		['destructive-foreground', 'destructive', TEXT],
		// The edge of a field, and the focus line, against what they sit on. The line is the
		// ring colour at full strength; on a filled band it is the colour of the band's text,
		// which the pairs for text above cover.
		['input', 'background', EDGE],
		['input', 'card', EDGE],
		['ring', 'background', EDGE],
		['ring', 'card', EDGE],
		['ring', 'muted', EDGE],
		['field-accent', 'field', TEXT]
	];

	for (const language of LANGUAGES) {
		for (const [mode, , values] of shadcnModes(language).modes) {
			const colour = (name) => {
				assert.ok(values.has(`--${name}`), `${language} ${mode}: --${name} is not set`);
				return linearRgb(parseOklch(values.get(`--${name}`)));
			};
			for (const [front, back, least] of pairs) {
				const ratio = contrast(colour(front), colour(back));
				assert.ok(ratio >= least, `${language} ${mode}: ${front} on ${back} is ${ratio.toFixed(2)}, under ${least}`);
			}

			// The destructive button and badge: the colour as text on a tint of itself.
			const text = colour('destructive');
			const surfaces = { page: colour('background'), card: colour('card'), muted: colour('muted'), 'the foot of a card': overLinear(colour('muted'), 0.5, colour('card')) };
			for (const [where, surface] of Object.entries(surfaces)) {
				const ratio = contrast(text, overLinear(text, DESTRUCTIVE_TINT[mode], surface));
				assert.ok(ratio >= TEXT, `${language} ${mode}: destructive on its tint over ${where} is ${ratio.toFixed(2)}`);
			}
		}
	}
});

test('the token files pass the scan: a token declaration is never a finding', () => {
	for (const language of LANGUAGES) {
		const css = readFileSync(join(TOKENS_DIR, `${language}.css`), 'utf8');
		const shadcn = readFileSync(join(TOKENS_DIR, 'shadcn-svelte', `${language}.css`), 'utf8');

		assert.deepEqual(scanFile(`${language}.css`, css), []);
		assert.deepEqual(scanFile(`shadcn-svelte/${language}.css`, shadcn), []);
	}
});

test('there are Svelte examples to check', () => {
	assert.ok(examples.filter((example) => example.language === 'svelte').length >= 10);
});

for (const example of examples.filter((each) => each.language === 'svelte')) {
	test(`${example.where}: compiles on Svelte 5 in runes mode without a warning`, () => {
		const result = compile(example.text, { generate: 'client', runes: true, filename: 'Example.svelte' });

		assert.deepEqual(
			result.warnings.map((warning) => `${warning.code}: ${warning.message}`),
			[]
		);
	});

	test(`${example.where}: passes the scan of svelte-ui-review`, () => {
		assert.deepEqual(scanFile('Example.svelte', example.text), []);
	});
}

for (const example of examples.filter((each) => each.language === 'js')) {
	test(`${example.where}: is valid JavaScript`, () => {
		assert.doesNotThrow(() => compileModule(example.text, { generate: 'client', filename: 'example.svelte.js' }));
	});
}

test('every token an example reads exists in the token files', () => {
	const tokens = tokenNames(readFileSync(join(TOKENS_DIR, 'monolith.css'), 'utf8'));

	for (const example of examples.filter((each) => ['svelte', 'css'].includes(each.language))) {
		// A variable the example sets itself, in CSS or with a style directive, is not a token.
		const own = new Set([...example.text.matchAll(/(?:^|[\s;{]|style:)(--[\w-]+)\s*[:=]/g)].map(([, name]) => name));
		for (const [, name] of example.text.matchAll(/var\((--[\w-]+)/g)) {
			if (NOT_TOKENS.has(name.slice(2)) || own.has(name)) continue;
			assert.ok(tokens.has(name), `${example.where} reads ${name}, which no token file defines`);
		}
	}
});

test('every token named in the prose of a skill exists in the token files', () => {
	const tokens = tokenNames(readFileSync(join(TOKENS_DIR, 'monolith.css'), 'utf8'));

	for (const file of markdownFiles(SKILLS_DIR)) {
		const prose = readFileSync(file, 'utf8').replace(/```[\s\S]*?```/g, '');
		for (const [, name] of prose.matchAll(/`(--(?:color|font|text|leading|space|control|radius|duration|weight|tracking|transform|shadow)-[a-z0-9-]+)`/g)) {
			assert.ok(tokens.has(name), `${file.slice(ROOT.length + 1)} names ${name}, which no token file defines`);
		}
	}
});

test('the shared transitions read a duration token in milliseconds or in seconds', async () => {
	const block = examples.find((each) => each.language === 'js' && each.text.includes('export function rise'));
	assert.ok(block, 'the motion.js example is missing');
	// Written inside the repository so that its svelte imports resolve.
	const file = join(ROOT, 'tests', '.motion-under-test.mjs');
	const tokenIs = (value) => {
		globalThis.getComputedStyle = () => ({ getPropertyValue: () => value });
	};
	writeFileSync(file, block.text);
	try {
		const { duration, rise, pop } = await import(pathToFileURL(file).href);
		const entering = { direction: 'in' };
		const leaving = { direction: 'out' };

		tokenIs('120ms');
		assert.equal(rise({})(entering).duration, 120);
		tokenIs(' .5s');
		assert.equal(rise({})(entering).duration, 500);
		tokenIs('0.61s');
		assert.equal(pop({}, { speed: 'slow' })(entering).duration, 610);
		assert.equal(duration('slow', {}), 610);
		tokenIs('');
		assert.equal(pop({}, { speed: 'slow' })(entering).duration, 377);
		// Leaving is one step faster, and nothing is faster than fast.
		assert.equal(pop({}, { speed: 'slow' })(leaving).duration, 233);
		assert.equal(rise({})(leaving).duration, 144);
		assert.equal(rise({}, { speed: 'fast' })(leaving).duration, 144);
		// Without an element the token is read on the page; on the server it is the fallback.
		globalThis.document = { documentElement: {} };
		tokenIs('89ms');
		assert.equal(duration('fast'), 89);
		delete globalThis.getComputedStyle;
		assert.equal(duration('fast'), 144);
	} finally {
		rmSync(file, { force: true });
		delete globalThis.getComputedStyle;
		delete globalThis.document;
	}
});

test('no example imports through $lib, the alias SvelteKit 3 removed', () => {
	const offenders = examples.filter((example) => /(?:from|import)\s+'\$lib\//.test(example.text)).map((example) => example.where);

	assert.deepEqual(offenders, []);
});
