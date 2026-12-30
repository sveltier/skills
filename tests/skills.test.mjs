// Checks the skills themselves: their front matter, the files they point to, the tokens,
// and every code example, which has to compile on Svelte 5 and pass the skills' own scan.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { compile, compileModule } from 'svelte/compiler';
import { scanFile } from '../skills/svelte-ui-review/scripts/scan.mjs';
import { parseFrontMatter } from '../scripts/build-tokens.mjs';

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

/** The linear sRGB channels of an `oklch(L C h)` colour. */
function linearRgb([lightness, chroma, hue]) {
	const a = chroma * Math.cos((hue * Math.PI) / 180);
	const b = chroma * Math.sin((hue * Math.PI) / 180);
	const l = (lightness + 0.3963377774 * a + 0.2158037573 * b) ** 3;
	const m = (lightness - 0.1055613458 * a - 0.0638541728 * b) ** 3;
	const s = (lightness - 0.0894841775 * a - 1.291485548 * b) ** 3;
	return [
		4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
		-1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
		-0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s
	].map((channel) => Math.min(1, Math.max(0, channel)));
}

const encode = (channel) => (channel <= 0.0031308 ? 12.92 * channel : 1.055 * channel ** (1 / 2.4) - 0.055);
const decode = (channel) => (channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4);

/** One colour at a share of opacity over another, as the browser paints it: mixed in encoded sRGB. */
function over(top, share, bottom) {
	const [front, back] = [linearRgb(top).map(encode), linearRgb(bottom).map(encode)];
	return front.map((channel, index) => decode(channel * share + back[index] * (1 - share)));
}

/** The relative luminance of linear sRGB channels, for a contrast ratio. */
const luminance = ([red, green, blue]) => 0.2126 * red + 0.7152 * green + 0.0722 * blue;

/** The contrast ratio of two colours given as linear sRGB channels. */
function contrast(one, other) {
	const [lighter, darker] = [luminance(one), luminance(other)].sort((x, y) => y - x);
	return (lighter + 0.05) / (darker + 0.05);
}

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

test('the token files pass the scan: a token declaration is never a finding', () => {
	for (const language of LANGUAGES) {
		const css = readFileSync(join(TOKENS_DIR, `${language}.css`), 'utf8');

		assert.deepEqual(scanFile(`${language}.css`, css), []);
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
