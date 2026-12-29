import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, rmSync, symlinkSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { blocks, scanFile, scanProject, formatReport } from '../skills/svelte-ui-review/scripts/scan.mjs';
import { withoutFallbacks } from '../skills/svelte-ui-review/scripts/rules.mjs';

/** The rule ids found in one file's text. */
function rules(name, text, options) {
	return scanFile(name, text, options).map((finding) => finding.rule);
}

function project(files) {
	const dir = mkdtempSync(join(tmpdir(), 'svelte-ui-review-'));
	for (const [name, text] of Object.entries(files)) {
		mkdirSync(dirname(join(dir, name)), { recursive: true });
		writeFileSync(join(dir, name), text);
	}
	return dir;
}

test('reports a colour typed by hand in a style block, with its line', () => {
	const findings = scanFile('Card.svelte', '<div class="card"></div>\n<style>\n\t.card { color: #6366f1; }\n</style>\n');

	assert.equal(findings.length, 1);
	assert.equal(findings[0].rule, 'color-literal');
	assert.equal(findings[0].line, 3);
	assert.equal(findings[0].severity, 'error');
});

test('reports colour functions and colour names, not only hex', () => {
	const css = '.a { background: rgb(0 0 0 / 0.5); }\n.b { color: white; }\n.c { border-color: oklch(0.5 0.1 250); }\n';

	assert.deepEqual(rules('app.css', css), ['color-literal', 'color-literal', 'color-literal']);
});

test('accepts colours read from variables and CSS keywords', () => {
	const css = '.a { color: var(--color-text); background: transparent; border-color: currentColor; }\n';

	assert.deepEqual(rules('app.css', css), []);
});

test('does not read a colour name inside a variable name as a colour', () => {
	const css = '.a { fill: var(--brand-orange); color: var(--red-500); border: 1px solid var(--gray); }\n';

	assert.deepEqual(rules('app.css', css), []);
});

test('leaves em spacing alone, which follows the text size on purpose', () => {
	assert.deepEqual(rules('app.css', '.a { padding-block-end: 0.06em; margin-inline: 1em; }\n'), []);
});

test('accepts the declaration of a token, which is where a colour belongs', () => {
	const css = ':root {\n\t--color-text: oklch(0.21 0.006 260);\n\t--space-8: 0.5rem;\n}\n';

	assert.deepEqual(rules('tokens.css', css), []);
});

test('reports colours in style attributes, SVG paint and arbitrary utility classes', () => {
	const markup = '<p style="color: #333">a</p>\n<path fill="#ff0000" />\n<div class="bg-[#0f172a]"></div>\n';

	assert.deepEqual(rules('Page.svelte', markup), ['color-literal', 'color-literal', 'color-literal']);
});

test('does not mistake block tags, anchors or script values for colours', () => {
	const source = '<script>\n\tconst palette = ["#abcdef"];\n</script>\n{#each items as item}<a href="#faded">{item}</a>{/each}\n';

	assert.deepEqual(rules('List.svelte', source), []);
});

test('reports space typed by hand, and accepts tokens, zero, hairlines and percentages', () => {
	const css = '.a { padding: 16px 24px; }\n.b { gap: 0.75rem; }\n.c { margin: 0 auto; padding: var(--space-13); gap: 1px; margin-top: 50%; }\n';

	assert.deepEqual(rules('app.css', css), ['space-literal', 'space-literal']);
});

test('reports Svelte 4 syntax in a Svelte 5 app', () => {
	const source =
		'<script>\n\texport let name;\n\t$: upper = name.toUpperCase();\n</script>\n<button on:click={go}><slot /></button>\n';

	assert.deepEqual(rules('Old.svelte', source), ['svelte4-syntax', 'svelte4-syntax', 'svelte4-syntax', 'svelte4-syntax']);
});

test('leaves Svelte 4 syntax alone when the app is on Svelte 4', () => {
	assert.deepEqual(rules('Old.svelte', '<script>\n\texport let name;\n</script>\n', { svelteMajor: 4 }), []);
});

test('does not read runes or callback props as Svelte 4 syntax', () => {
	const source = '<script>\n\tlet { name, onclick } = $props();\n\tlet count = $state(0);\n</script>\n<button {onclick}>{name}</button>\n';

	assert.deepEqual(rules('New.svelte', source), []);
});

test('reports a focus ring that is removed and not replaced', () => {
	const css = 'button:focus { outline: none; }\n';

	assert.deepEqual(rules('app.css', css), ['focus-hidden']);
});

test('accepts a removed outline when the file draws its own focus ring', () => {
	const css = 'button { outline: none; }\nbutton:focus-visible { box-shadow: 0 0 0 2px var(--color-primary); }\n';

	assert.deepEqual(rules('app.css', css), []);
});

test('reports transitions on everything and on layout properties', () => {
	const css = '.a { transition: all 0.3s; }\n.b { transition: height 200ms ease; }\n.c { transition: transform 200ms, opacity 200ms; }\n';

	assert.deepEqual(rules('app.css', css), ['transition-all', 'layout-animation']);
});

test('does not read max-height or line-height as an animated layout property name by accident', () => {
	const css = '.a { transition: opacity 200ms; max-height: 10rem; line-height: 1.5; }\n';

	assert.deepEqual(rules('app.css', css), []);
});

test('reports a silenced accessibility warning', () => {
	const source = '<!-- svelte-ignore a11y_click_events_have_key_events -->\n<div onclick={open}>Open</div>\n';

	assert.deepEqual(rules('Row.svelte', source), ['a11y-ignored']);
});

test('notes the marks of generated design: gradient text, emoji icons, start bars, huge z-index', () => {
	const source =
		'<h1>🚀 Launch</h1>\n<style>\n\th1 { background-clip: text; }\n\t.note { border-left: 4px solid var(--color-primary); }\n\t.top { z-index: 9999; }\n</style>\n';

	assert.deepEqual(rules('Hero.svelte', source), ['emoji-icon', 'gradient-text', 'start-bar', 'magic-z-index']);
});

test('skips a line marked design-ignore, and the line below one', () => {
	const css = '.a { color: #fff; } /* design-ignore: brand mark */\n/* design-ignore */\n.b { color: #000; }\n.c { color: #111; }\n';
	const findings = scanFile('app.css', css);

	assert.equal(findings.length, 1);
	assert.equal(findings[0].line, 4);
});

test('reports an app with no dark mode and motion with no reduced-motion handling', () => {
	const dir = project({
		'src/routes/+page.svelte': '<div class="box"></div>\n<style>\n\t.box { transition: transform 200ms; }\n</style>\n'
	});
	try {
		const found = scanProject(join(dir, 'src')).findings.map((finding) => finding.rule);

		assert.deepEqual(found.sort(), ['no-dark-mode', 'no-reduced-motion']);
	} finally {
		rmSync(dir, { recursive: true, force: true });
	}
});

test('accepts an app that handles dark mode and reduced motion somewhere', () => {
	const dir = project({
		'src/app.css':
			':root { color-scheme: light dark; }\n@media (prefers-reduced-motion: reduce) { * { transition: none !important; } }\n',
		'src/routes/+page.svelte': '<div class="box"></div>\n<style>\n\t.box { transition: opacity 200ms; }\n</style>\n'
	});
	try {
		assert.deepEqual(scanProject(join(dir, 'src')).findings, []);
	} finally {
		rmSync(dir, { recursive: true, force: true });
	}
});

test('reads the Svelte version of the app and skips build output', () => {
	const dir = project({
		'package.json': '{ "devDependencies": { "svelte": "^4.2.0" } }',
		'src/app.css': ':root { color-scheme: light dark; }\n',
		'src/Old.svelte': '<script>\n\texport let name;\n</script>\n',
		'src/node_modules/x/X.svelte': '<p style="color: #fff">x</p>\n'
	});
	try {
		const result = scanProject(join(dir, 'src'));

		assert.equal(result.files, 2);
		assert.deepEqual(result.findings, []);
	} finally {
		rmSync(dir, { recursive: true, force: true });
	}
});

test('the report groups findings by rule, errors first, and says how many there are', () => {
	const result = {
		files: 2,
		findings: [
			{ rule: 'emoji-icon', severity: 'note', file: 'a.svelte', line: 1, excerpt: '<h1>🚀</h1>' },
			{ rule: 'color-literal', severity: 'error', file: 'a.svelte', line: 3, excerpt: 'color: #fff;' }
		]
	};
	const report = formatReport(result);

	assert.match(report, /2 files, 2 findings \(1 error, 0 warnings, 1 note\)/);
	assert.ok(report.indexOf('color-literal') < report.indexOf('emoji-icon'));
	assert.match(report, /a\.svelte:3 {2}color: #fff;/);
});

test('the report of a clean app says so', () => {
	assert.match(formatReport({ files: 3, findings: [] }), /3 files, no findings/);
});

test('reads a declaration that wraps over lines, and reports the line it starts on', () => {
	const css = '.a {\n\ttransition:\n\t\theight 200ms,\n\t\tall 1s;\n\tbox-shadow:\n\t\t0 1px 2px #000,\n\t\t0 2px 4px rgb(0 0 0 / 0.2);\n}\n';
	const findings = scanFile('app.css', css);

	assert.deepEqual(
		findings.map(({ rule, line }) => [rule, line]),
		[
			['transition-all', 2],
			['layout-animation', 2],
			['color-literal', 5]
		]
	);
	assert.equal(findings[2].excerpt, 'box-shadow: 0 1px 2px #000, 0 2px 4px rgb(0 0 0 / 0.2);');
});

test('does not read a visible outline with a decimal width as a removed one', () => {
	const css = '.a:focus-visible { outline: 0.125rem solid var(--color-primary); }\n.b { outline-offset: 0; }\n';

	assert.deepEqual(rules('app.css', css), []);
});

test('reports an outline removed on :focus-visible itself', () => {
	assert.deepEqual(rules('app.css', '.a:focus-visible { outline: none; }\n'), ['focus-hidden']);
});

test('accepts a removed outline where the focused state is drawn another way', () => {
	const css = 'input:focus { outline: none; border-color: var(--color-primary); }\n';

	assert.deepEqual(rules('app.css', css), []);
});

test('reports an outline removed with a utility class, unless a focus utility replaces it', () => {
	assert.deepEqual(rules('A.svelte', '<button class="outline-none">Go</button>\n'), ['focus-hidden']);
	assert.deepEqual(rules('B.svelte', '<button class="outline-none focus-visible:ring-2">Go</button>\n'), []);
});

test('leaves comments alone, in CSS and in markup', () => {
	const source =
		'<!-- <button on:click={x}></button> <slot /> the <style> block -->\n<button onclick={go}>Go</button>\n<style>\n\t/* color: #fff; */\n\tbutton { color: var(--color-text); }\n</style>\n';

	assert.deepEqual(rules('Page.svelte', source), []);
});

test('still reads the markup that follows a comment naming a tag', () => {
	const source = '<!-- the <style> block is below -->\n<button on:click={go}>Go</button>\n';

	assert.deepEqual(rules('Page.svelte', source), ['svelte4-syntax']);
});

test('reads a script and a style block that share a line with other code', () => {
	const source = '<script>export let a;</script><style>p { color: #fff; }</style>\n';

	assert.deepEqual(rules('One.svelte', source), ['color-literal', 'svelte4-syntax']);
});

test('does not read an address, a selector or a colour derived from a token as a colour', () => {
	const css =
		'.a { background: url(sprite.svg#add); mask: url(/black.png); }\na:hover #add { color: var(--color-text); }\nli:nth-child(2) #bad { color: oklch(from var(--color-primary) l c h / 0.5); }\n';

	assert.deepEqual(rules('app.css', css), []);
});

test('reads colour names in gradients, and colours in style directives', () => {
	const css = '.a { background-image: linear-gradient(white, black); }\n';
	const markup = '<div style:background={on ? "#000" : "#fff"}></div>\n<div style:--brand="#fff"></div>\n';

	assert.deepEqual(rules('app.css', css), ['color-literal']);
	assert.deepEqual(rules('A.svelte', markup), ['color-literal']);
});

test('accepts a token declared in a style attribute, and an address in one', () => {
	const markup = '<div style="--brand: #fff; clip-path: url(#add)"></div>\n';

	assert.deepEqual(rules('A.svelte', markup), []);
});

test('notes a start bar given in rem, and leaves a CSS triangle alone', () => {
	const css = '.note { border-left: 0.25rem solid var(--color-primary); }\n.arrow { border-left: 5px solid transparent; }\n';

	assert.deepEqual(rules('app.css', css), ['start-bar']);
});

test('reports each rule once for a line', () => {
	assert.deepEqual(rules('app.css', '.a { color: #fff; background: #000; }\n'), ['color-literal']);
});

test('stays quick on a long line with no breaks', () => {
	const css = `.a { background: url(data:image/png;base64,${'A'.repeat(200_000)}); padding: ${'1'.repeat(50_000)}; }\n`;
	const started = performance.now();

	scanFile('app.css', css);

	assert.ok(performance.now() - started < 2000);
});

test('takes time in proportion to the length of a line of digits, tags, comments, urls or directives', () => {
	// A pattern that can match in more than one way takes four times as long on twice the
	// input; each of these took seconds before it was fixed, and takes milliseconds now.
	const SIZE = 200_000;
	const files = [
		['app.css', `.a { padding: ${'1'.repeat(SIZE)}; }\n`],
		['app.css', `.a { margin: ${'.5'.repeat(SIZE / 2)}; }\n`],
		['A.svelte', `<p>${'<script'.repeat(SIZE / 7)}</p>\n`],
		['A.svelte', `<p>${'<style>'.repeat(SIZE / 7)}</p>\n`],
		['A.svelte', `<p>${"<script '".repeat(SIZE / 9)}</p>\n`],
		['A.svelte', `<p>${'<!--'.repeat(SIZE / 4)}</p>\n`],
		['A.svelte', `<p ${' style:a={"'.repeat(SIZE / 11)}\n`],
		['A.svelte', `<div class="${'bg-[#fff] '.repeat(SIZE / 10)}">x</div>\n`],
		['app.css', `.a { color: ${'url('.repeat(SIZE / 4)} }\n`],
		['app.css', `.a { color: red; } ${'/*'.repeat(SIZE / 2)}\n`],
		['app.css', `.a { color: ${'var('.repeat(SIZE / 4)}; }\n`],
		['app.css', `.a { color: ${'rgb('.repeat(SIZE / 4)}; }\n`],
		['app.css', `.a { padding: ${'calc('.repeat(SIZE / 5)}; }\n`],
		['app.css', `.a { transition: ${'opacity 1s, '.repeat(SIZE / 12)}; }\n`],
		['A.svelte', `<p>${'outline-none '.repeat(SIZE / 13)}</p>\n`],
		['A.svelte', `<p>${'svelte-ignore '.repeat(SIZE / 14)}</p>\n`],
		['A.svelte', `<style lang="scss">\n${'// a '.repeat(SIZE / 5)}\n</style>\n`],
		['A.svelte', `<style lang="scss">\n${'a /* b */ // c\n'.repeat(SIZE / 15)}</style>\n`],
		['app.css', `.a /*${' '.repeat(SIZE)}*/ .b:focus { color: var(--x); }\n.c { outline: none; }\n`],
		['app.css', '.a { outline: none; }\n.b:focus { color: var(--x); }\n'.repeat(SIZE / 50)],
		['app.css', Array.from({ length: SIZE / 50 }, (_, n) => `.a${n} { outline: none; }\n.b${n}:focus { color: var(--x); }\n`).join('')]
	];
	const started = performance.now();

	for (const [name, source] of files) scanFile(name, source);

	assert.ok(performance.now() - started < 1500);
});

test('reads a style block after a tag in prose that never closes', () => {
	const sources = [
		'<p>Text about a <script tag.</p>\n<style>\n\t.a { color: #fff; }\n</style>\n',
		"<p>The <script tag isn't closed.</p>\n<style>\n\t.a { color: #fff; }\n</style>\n"
	];

	for (const source of sources) {
		const findings = scanFile('A.svelte', source);

		assert.deepEqual(
			findings.filter((finding) => finding.rule === 'color-literal').map((finding) => finding.line),
			[3],
			source
		);
	}
});

test('finds the same script and style blocks as one pattern for a whole block', () => {
	// The pattern the single-pass reader replaced: correct, but quadratic on unclosed tags.
	const WHOLE_BLOCK = /(<(script|style)\b(?:[^>"']|"[^"]*"|'[^']*')*>)([\s\S]*?)(<\/\2\s*>)/gi;
	const PIECES = ['<script', '<style', '<Script', '>', '</script>', '</style >', '</STYLE>', '"', "'", ' lang="ts"', ' a', '\n', '<p>', "isn't", '=', '/'];
	let seed = 20261228;
	const random = () => {
		seed = (seed * 1664525 + 1013904223) >>> 0;
		return seed / 2 ** 32;
	};

	for (let round = 0; round < 3000; round += 1) {
		const text = Array.from({ length: 1 + Math.floor(random() * 14) }, () => PIECES[Math.floor(random() * PIECES.length)]).join('');
		const expected = [...text.matchAll(WHOLE_BLOCK)].map((match) => [match.index, match.index + match[0].length, match[2].toLowerCase()]);

		const found = [...blocks(text)].map((block) => [block.start, block.end, block.kind]);

		assert.deepEqual(found, expected, JSON.stringify(text));
	}
});

test('reads Svelte 4 syntax in an app whose range allows Svelte 5', () => {
	const dir = project({
		'package.json': '{ "peerDependencies": { "svelte": "^4.0.0 || ^5.0.0" } }',
		'src/app.css': ':root { color-scheme: light dark; }\n',
		'src/Old.svelte': '<script>\n\texport let name;\n</script>\n'
	});
	try {
		assert.deepEqual(
			scanProject(join(dir, 'src')).findings.map((finding) => finding.rule),
			['svelte4-syntax']
		);
	} finally {
		rmSync(dir, { recursive: true, force: true });
	}
});

test('scans a route named build or dist, and skips build output beside package.json', () => {
	const dir = project({
		'package.json': '{}',
		'build/app.css': '.a { color: #fff; }\n',
		'src/app.css': ':root { color-scheme: light dark; }\n',
		'src/routes/build/+page.svelte': '<p class="a">a</p>\n<style>\n\t.a { color: #fff; }\n</style>\n'
	});
	try {
		const result = scanProject(dir);

		assert.equal(result.files, 2);
		assert.deepEqual(
			result.findings.map((finding) => finding.rule),
			['color-literal']
		);
	} finally {
		rmSync(dir, { recursive: true, force: true });
	}
});

test('does not count a light-only colour scheme as dark mode', () => {
	const dir = project({ 'src/app.css': ':root { color-scheme: light; }\n.a { transition: none; }\n' });
	try {
		assert.deepEqual(
			scanProject(join(dir, 'src')).findings.map((finding) => finding.rule),
			['no-dark-mode']
		);
	} finally {
		rmSync(dir, { recursive: true, force: true });
	}
});

test('finds reduced-motion handling in a script module', () => {
	const dir = project({
		'src/app.css': ':root { color-scheme: light dark; }\n',
		'src/lib/motion.js': "import { prefersReducedMotion } from 'svelte/motion';\nexport const reduced = () => prefersReducedMotion.current;\n",
		'src/routes/+page.svelte': '<script>\n\timport { fade } from "svelte/transition";\n</script>\n<p transition:fade>a</p>\n'
	});
	try {
		assert.deepEqual(scanProject(join(dir, 'src')).findings, []);
	} finally {
		rmSync(dir, { recursive: true, force: true });
	}
});

test('reports motion started by a transition directive when nothing handles reduced motion', () => {
	const dir = project({
		'src/app.css': ':root { color-scheme: light dark; }\n',
		'src/routes/+page.svelte': '<p transition:fly>a</p>\n'
	});
	try {
		assert.deepEqual(
			scanProject(join(dir, 'src')).findings.map((finding) => finding.rule),
			['no-reduced-motion']
		);
	} finally {
		rmSync(dir, { recursive: true, force: true });
	}
});

test('goes on when an entry cannot be read, and lists it', () => {
	const dir = project({
		'src/app.css': ':root { color-scheme: light dark; }\n.a { color: #fff; }\n',
		'src/other/keep.txt': ''
	});
	try {
		symlinkSync(join(dir, 'src', 'other'), join(dir, 'src', 'theme.css'), 'junction');
		const result = scanProject(join(dir, 'src'), dir);

		assert.deepEqual(
			result.findings.map((finding) => finding.rule),
			['color-literal']
		);
		assert.deepEqual(
			result.skipped.map(({ file }) => file),
			['src/theme.css']
		);
		assert.match(formatReport(result), /not read \(1\)\n.*\n {2}src\/theme\.css/);
	} finally {
		rmSync(dir, { recursive: true, force: true });
	}
});

test('runs as a program through a linked folder, as an installed skill is', () => {
	const scripts = fileURLToPath(new URL('../skills/svelte-ui-review/scripts', import.meta.url));
	const dir = project({ 'src/app.css': ':root { color-scheme: light dark; }\n.a { color: #fff; }\n' });
	try {
		symlinkSync(scripts, join(dir, 'linked'), 'junction');
		const run = spawnSync(process.execPath, [join(dir, 'linked', 'scan.mjs'), join(dir, 'src')], { encoding: 'utf8' });

		assert.equal(run.status, 1);
		assert.match(run.stdout, /1 file, 1 finding \(1 error/);
	} finally {
		rmSync(dir, { recursive: true, force: true });
	}
});

test('exits with 2 for a folder that does not exist', () => {
	const script = fileURLToPath(new URL('../skills/svelte-ui-review/scripts/scan.mjs', import.meta.url));
	const run = spawnSync(process.execPath, [script, 'no-such-folder'], { encoding: 'utf8' });

	assert.equal(run.status, 2);
	assert.match(run.stderr, /is not a folder/);
});

/** The rule ids a whole app gives, from files written to a folder for the test. */
function appRules(files) {
	const dir = project(files);
	try {
		return scanProject(join(dir, 'src'), dir).findings.map((finding) => finding.rule);
	} finally {
		rmSync(dir, { recursive: true, force: true });
	}
}

const DARK = ':root { color-scheme: light dark; }\n';

test('accepts a literal that is only the fallback of a variable', () => {
	assert.deepEqual(rules('a.css', '.a { color: var(--muted, #9aa4b2); border: 1px solid var(--border, var(--line, #30363d)); }'), []);
	assert.deepEqual(rules('a.css', '.a { padding: var(--space-4, 1rem); }'), []);
	assert.deepEqual(rules('a.svelte', '<p style="color: var(--text-muted, var(--text-3, #888))">a</p>'), []);
	assert.equal(withoutFallbacks('var(--a, rgb(0 0 0 / 0.5)) 1px var(--b)'), 'var(--a) 1px var(--b)');
});

test('still reports a literal beside a variable, and a variable with no closing bracket', () => {
	assert.deepEqual(rules('a.css', '.a { border: 1px solid var(--border, #333); color: #fff; }'), ['color-literal']);
	assert.deepEqual(rules('a.css', '.a { padding: var(--space-8) 12px; }'), ['space-literal']);
	assert.deepEqual(rules('a.css', '.a { color: var(--x, #fff'), []);
});

test('accepts a colour function that works from a variable, and reports one given numbers', () => {
	const derived = '.a { color: hsl(var(--primary)); background: rgb(var(--bg-rgb) / 0.5); border-color: oklch(from currentColor l c h / 0.5); }';

	assert.deepEqual(rules('a.css', derived), []);
	assert.deepEqual(rules('a.svelte', '<div class="bg-[hsl(var(--primary))]"></div>'), []);
	assert.deepEqual(rules('a.css', '.a { color: RGB(0, 0, 0); }'), ['color-literal']);
	assert.deepEqual(rules('a.css', '.a { color: color(display-p3 1 0 0); }'), ['color-literal']);
	assert.deepEqual(rules('a.css', '.a { background: color-mix(in oklch, var(--a) 50%, rgb(0 0 0)); }'), ['color-literal']);
});

test('does not read the alpha of a mask, the text of content or a registered default as paint', () => {
	assert.deepEqual(rules('a.css', '.a { mask-image: linear-gradient(to right, transparent, #000 6%, #000 94%, transparent); }'), []);
	assert.deepEqual(rules('a.css', '.a { -webkit-mask: linear-gradient(#000, transparent); }'), []);
	assert.deepEqual(rules('a.css', '.a::before { content: "#fff"; }'), []);
	assert.deepEqual(rules('a.css', '@property --x { syntax: "<color>"; inherits: true; initial-value: #fff; }'), []);
});

test('reports colour names in any case, and in the properties that take a colour', () => {
	assert.deepEqual(rules('a.css', '.a { color: White; }'), ['color-literal']);
	assert.deepEqual(rules('a.css', '.a { color: tomato; }'), ['color-literal']);
	assert.deepEqual(rules('a.css', '.a { text-decoration-color: navy; }'), ['color-literal']);
	assert.deepEqual(rules('a.css', '.a { filter: drop-shadow(0 1px 2px black); }'), ['color-literal']);
	assert.deepEqual(rules('a.css', '.a { font-family: Gold, serif; grid-area: red; }'), []);
});

test('reports SVG paint and style directives given a name or a function, and only their own value', () => {
	assert.deepEqual(rules('a.svelte', '<path fill="red" />'), ['color-literal']);
	assert.deepEqual(rules('a.svelte', '<path stroke="rgb(0 0 0)" />'), ['color-literal']);
	assert.deepEqual(rules('a.svelte', '<p style:color="red">a</p>'), ['color-literal']);
	assert.deepEqual(rules('a.svelte', "<p style:color={dark ? 'white' : 'black'}>a</p>"), ['color-literal']);
	assert.deepEqual(rules('a.svelte', "<p style=\"color: {active ? '#fff' : '#333'}\">a</p>"), ['color-literal']);
	assert.deepEqual(rules('a.svelte', '<a style:opacity={o} href="#add">a</a>'), []);
	assert.deepEqual(rules('a.svelte', '<div style:width="{w}px" title="Issue #123"></div>'), []);
	assert.deepEqual(rules('a.svelte', '<div data-color="#fff" data-style="color: #fff"></div>'), []);
	assert.deepEqual(rules('a.svelte', '<Button color="red" fill="none" />'), []);
});

test('leaves alone space worked out from a variable, and lengths below zero', () => {
	assert.deepEqual(rules('a.css', '.a { padding: max(1.5rem, var(--height) * 0.5); margin: calc(var(--space-8) + 2px); }'), []);
	assert.deepEqual(rules('a.css', '.a { margin: -17rem 0 0 -17rem; margin-block-end: -2px; }'), []);
	assert.deepEqual(rules('a.css', '.a { padding: calc(8px + 4px); }'), ['space-literal']);
	assert.deepEqual(rules('a.css', '.a { grid-gap: 12px; }'), ['space-literal']);
});

test('reads which properties a transition names', () => {
	assert.deepEqual(rules('a.css', '.a { transition: 0.3s; }'), ['transition-all']);
	assert.deepEqual(rules('a.css', '.a { transition: .2s ease-in-out; }'), ['transition-all']);
	assert.deepEqual(rules('a.css', '.a { transition: opacity 0.2s, all 1s; }'), ['transition-all']);
	assert.deepEqual(rules('a.css', '.a { transition: var(--transition-all); }'), []);
	assert.deepEqual(rules('a.css', '.a { transition: opacity var(--duration-all) var(--ease); }'), []);
	assert.deepEqual(rules('a.css', '.a { transition: none; }'), []);
	assert.deepEqual(rules('a.css', '.a { transition: inline-size 0.2s, inset-inline-start 0.2s; }'), ['layout-animation']);
	assert.deepEqual(rules('a.css', '.a { transition: opacity var(--padding-time); }'), []);
});

test('counts gradient text once, also when only the prefixed property is written', () => {
	assert.deepEqual(rules('a.css', '.a {\n\t-webkit-background-clip: text;\n\tbackground-clip: text;\n}'), ['gradient-text']);
	assert.deepEqual(rules('a.css', '.a { -webkit-background-clip: text; }'), ['gradient-text']);
	assert.deepEqual(rules('a.svelte', '<h1 class="bg-clip-text text-transparent">a</h1>'), ['gradient-text']);
});

test('notes a start bar drawn with an inset shadow or a utility, and leaves a quotation alone', () => {
	assert.deepEqual(rules('a.css', '.a { box-shadow: inset 3px 0 0 var(--accent); }'), ['start-bar']);
	assert.deepEqual(rules('a.css', '.a { box-shadow: inset 0 1px 0 var(--line); }'), []);
	assert.deepEqual(rules('a.svelte', '<div class="border-l-4 pl-4">a</div>'), ['start-bar']);
	assert.deepEqual(rules('a.css', 'blockquote { border-inline-start: 4px solid var(--line); }'), []);
});

test('reads more of Svelte 4: legacy globals, special elements, let: and events with any name', () => {
	const found = (text) => rules('a.svelte', text);

	assert.deepEqual(found('<script>\n\tconst rest = $$restProps;\n</script>'), ['svelte4-syntax']);
	assert.deepEqual(found('<svelte:component this={Thing} />'), ['svelte4-syntax']);
	assert.deepEqual(found('<List let:item>{item}</List>'), ['svelte4-syntax']);
	assert.deepEqual(found('<Modal on:close-modal={close} />'), ['svelte4-syntax']);
	assert.deepEqual(found('<script>\n\t$:y = x * 2;\n</script>'), ['svelte4-syntax']);
	assert.deepEqual(found('<button\n\ton:click\n>a</button>'), ['svelte4-syntax']);
	assert.deepEqual(found('<p>In Svelte 4 you wrote on:click and now onclick.</p>'), []);
	assert.deepEqual(found('<p>Carry on: there is more below.</p>'), []);
});

test('finds the Svelte version from a folder deep inside the app', () => {
	const dir = project({
		'package.json': '{ "devDependencies": { "svelte": "^4.2.0" } }',
		'src/routes/a/b/c/d/e/f/+page.svelte': '<script>\n\texport let name;\n</script>\n<p>{name}</p>\n'
	});
	try {
		const deep = join(dir, 'src', 'routes', 'a', 'b', 'c', 'd', 'e', 'f');

		assert.deepEqual(scanProject(deep).findings.filter((finding) => finding.rule === 'svelte4-syntax'), []);
	} finally {
		rmSync(dir, { recursive: true, force: true });
	}
});

test('reports an outline removed where the focus rule shows nothing, and other ways to remove it', () => {
	assert.deepEqual(rules('a.css', 'button:focus { outline: none; box-shadow: none; }'), ['focus-hidden']);
	assert.deepEqual(rules('a.css', 'button { outline-width: 0; }'), ['focus-hidden']);
	assert.deepEqual(rules('a.svelte', '<input class="focus:outline-none focus:ring-0 focus:border-transparent" />'), ['focus-hidden']);
	assert.deepEqual(rules('a.svelte', '<input class="outline-hidden" />'), ['focus-hidden']);
});

test('accepts the rule that takes the ring from the mouse only, and a class named in a sentence', () => {
	assert.deepEqual(rules('a.css', 'button:focus:not(:focus-visible) { outline: none; }'), []);
	assert.deepEqual(rules('a.css', '.a { outline: 2px solid transparent; }'), []);
	assert.deepEqual(rules('a.svelte', '<p>Do not use <code>outline-none</code> without a ring.</p>'), []);
	assert.deepEqual(rules('a.svelte', '<input class="outline-none focus-visible:ring-2" />'), []);
});

test('a design-ignore comment covers its own declaration, or the next one when it stands alone', () => {
	const beside = '.a {\n\tcolor: #fff; /* design-ignore: brand */\n\tbackground: #000;\n}';
	const above = '.a {\n\t/* design-ignore: brand */\n\tcolor: #fff;\n\tbackground: #000;\n}';
	const wrapped = '.b {\n\tbox-shadow:\n\t\t/* design-ignore */\n\t\t0 1px 2px #000;\n}';

	assert.deepEqual(scanFile('a.css', beside).map((finding) => finding.line), [3]);
	assert.deepEqual(scanFile('a.css', above).map((finding) => finding.line), [4]);
	assert.deepEqual(scanFile('a.css', wrapped), []);
});

test('does not count a fade or a change of colour as motion', () => {
	const page = (css) => ({ 'src/app.css': DARK, 'src/routes/+page.svelte': `<p class="a">a</p>\n<style>\n\t.a { ${css} }\n</style>\n` });

	assert.deepEqual(appRules(page('transition: background-color 150ms, border-color 150ms;')), []);
	assert.deepEqual(appRules(page('transition: filter 150ms, opacity 150ms;')), []);
	assert.deepEqual(appRules({ 'src/app.css': DARK, 'src/routes/+page.svelte': '<p transition:fade>a</p>\n' }), []);
	assert.deepEqual(appRules(page('transition: transform 150ms;')), ['no-reduced-motion']);
	assert.deepEqual(appRules(page('transition: 150ms;')), ['transition-all', 'no-reduced-motion']);
	assert.deepEqual(appRules(page('animation: spin 1s linear infinite;')), ['no-reduced-motion']);
});

test('counts motion from utility classes and from a spring or a tween', () => {
	assert.deepEqual(appRules({ 'src/app.css': DARK, 'src/routes/+page.svelte': '<i class="animate-spin"></i>\n' }), ['no-reduced-motion']);
	assert.deepEqual(
		appRules({ 'src/app.css': DARK, 'src/routes/+page.svelte': "<script>\n\timport { Tween } from 'svelte/motion';\n\tconst shown = new Tween(0);\n</script>\n" }),
		['no-reduced-motion']
	);
});

test('reads dark mode from more than one convention, and not from a light-only media query', () => {
	const css = (text) => appRules({ 'src/app.css': text });

	assert.deepEqual(css('[data-mode="dark"] { --bg: var(--ink); }'), []);
	assert.deepEqual(css('.theme-dark { --bg: var(--ink); }'), []);
	assert.deepEqual(css(':root { --bg: light-dark(var(--paper), var(--ink)); }'), []);
	assert.deepEqual(css('@media (prefers-color-scheme: light) { :root { --bg: var(--paper); } }'), ['no-dark-mode']);
});

test('reads a style block written in Sass past its line comments', () => {
	const sass = "<style lang=\"scss\">\n\t.a {\n\t\t// don't change this\n\t\tcolor: #fff;\n\t\tbackground: url(https://example.com/a.png);\n\t}\n\t.b { color: #222; } // dark\n</style>";

	assert.deepEqual(scanFile('a.svelte', sass).map((finding) => finding.line), [4, 7]);
});

test('lists Sass and Less files as not read, and still reads their dark mode', () => {
	const dir = project({ 'src/app.scss': '.dark { color: #fff; }\n', 'src/routes/+page.svelte': '<p>a</p>\n' });
	try {
		const result = scanProject(join(dir, 'src'), dir);

		assert.deepEqual(result.findings, []);
		assert.deepEqual(result.skipped.map(({ file }) => file), ['src/app.scss']);
		assert.equal(result.files, 1);
	} finally {
		rmSync(dir, { recursive: true, force: true });
	}
});

test('notes an emoji used as an icon in a script, and an ignored warning that is not the first code', () => {
	assert.deepEqual(rules('a.svelte', "<script>\n\tconst MEDALS = { 1: '\u{1F947}' };\n</script>"), ['emoji-icon']);
	assert.deepEqual(rules('a.svelte', '<!-- svelte-ignore state_referenced_locally, a11y_autofocus -->\n<input autofocus />'), ['a11y-ignored']);
});

test('scans several folders as one app', () => {
	const dir = project({ 'src/routes/+page.svelte': '<p style="color: #fff">a</p>\n', 'src/lib/app.css': `${DARK}.a { color: #000; }\n` });
	try {
		const result = scanProject([join(dir, 'src', 'routes'), join(dir, 'src', 'lib')], dir);

		assert.deepEqual(result.findings.map((finding) => finding.file), ['src/routes/+page.svelte', 'src/lib/app.css']);
		assert.equal(result.files, 2);
	} finally {
		rmSync(dir, { recursive: true, force: true });
	}
});

test('takes a file with more findings than a call can spread', () => {
	const dir = project({ 'src/app.css': `${DARK}${'.a{color:#fff}\n'.repeat(140_000)}` });
	try {
		assert.equal(scanProject(join(dir, 'src')).findings.length, 140_000);
	} finally {
		rmSync(dir, { recursive: true, force: true });
	}
});

test('prints its usage for --help, and refuses an option it does not know', () => {
	const scan = fileURLToPath(new URL('../skills/svelte-ui-review/scripts/scan.mjs', import.meta.url));
	const help = spawnSync(process.execPath, [scan, '--help'], { encoding: 'utf8' });
	const typo = spawnSync(process.execPath, [scan, '--jsno'], { encoding: 'utf8' });

	assert.equal(help.status, 0);
	assert.match(help.stdout, /^Usage: /);
	assert.equal(typo.status, 2);
	assert.match(typo.stderr, /--jsno is not an option/);
});

test('ties a removed outline to the rule that draws focus for the same element', () => {
	const unrelated = '.field { outline: none; }\n.other:focus-visible { outline: 2px solid var(--ring); }';
	const same = '.field { outline: none; }\n.field:focus-visible { box-shadow: 0 0 0 2px var(--ring); }';
	const group = '.control { outline: none; }\n.box:focus-within::after { opacity: 1; }';
	const everything = '@media (hover: hover) { .field { outline: none; } }\n:focus-visible { outline: 2px solid var(--ring); }';
	const nested = '.field {\n\toutline: none;\n\t&:focus-visible { outline: 2px solid var(--ring); }\n}';

	assert.deepEqual(rules('a.css', unrelated), ['focus-hidden']);
	assert.deepEqual(rules('a.css', same), []);
	assert.deepEqual(rules('a.css', group), []);
	assert.deepEqual(rules('a.css', everything), []);
	assert.deepEqual(rules('a.css', nested), []);
	assert.deepEqual(rules('a.css', '.field:not(:focus-visible) { outline: none; }'), []);
});

test('reads a transition through nested brackets, and a colour function by where its channels come from', () => {
	assert.deepEqual(rules('a.css', '.a { transition: 0.2s cubic-bezier(0.2, 0, 0, 1); }'), ['transition-all']);
	assert.deepEqual(rules('a.css', '.a { transition: opacity 0.2s var(--ease, cubic-bezier(0.2, 0, 0, 1)), transform 0.2s steps(4, end); }'), []);
	assert.deepEqual(rules('a.css', '.a { transition: inherit; }'), []);
	assert.deepEqual(rules('a.css', '.a { color: rgb(0 0 0 / var(--alpha)); }'), ['color-literal']);
	assert.deepEqual(rules('a.css', '.a { color: hsl(var(--h) var(--s) var(--l) / 0.5); }'), []);
});

test('does not take a class or a token that only has dark in its name for dark mode', () => {
	const css = (text) => appRules({ 'src/app.css': text });

	assert.deepEqual(css('.btn-dark { background: var(--ink); }\n:root { --shadow-dark: var(--ink); }'), ['no-dark-mode']);
	assert.deepEqual(css('.dark-mode .card { background: var(--ink); }'), []);
	assert.deepEqual(appRules({ 'src/app.css': '.a { color: var(--ink); }', 'src/theme.js': "document.documentElement.classList.toggle('dark');\n" }), []);
});

test('leaves folders that start with a dot alone, and lists a file that is not UTF-8', () => {
	const dir = project({
		'package.json': '{}',
		'.tools/skills/tokens.css': ':root { color-scheme: light dark; }\n.a { color: #fff; }\n',
		'src/app.css': '.a { color: var(--ink); }\n',
		'src/old.css': Buffer.from('\ufeff.a { color: #fff; }\n', 'utf16le')
	});
	try {
		const result = scanProject(dir, dir);

		assert.deepEqual(result.findings.map((finding) => finding.rule), ['no-dark-mode']);
		assert.deepEqual(result.skipped, [{ file: 'src/old.css', reason: 'not UTF-8 text' }]);
		assert.equal(result.files, 1);
	} finally {
		rmSync(dir, { recursive: true, force: true });
	}
});

test('takes a rule on every element as drawing focus for the file', () => {
	const removal = '.field { outline: none; }\n';

	for (const rule of ['*:focus-visible', 'html :focus-visible', ':where(:focus-visible)', ':root :focus-visible', 'a, :focus-visible']) {
		assert.deepEqual(rules('a.css', `${removal}${rule} { outline: 2px solid var(--ring); }`), [], rule);
	}
	assert.deepEqual(rules('a.svelte', `<style>\n${removal}:global(:focus-visible) { outline: 2px solid var(--ring); }\n</style>`), []);
});

test('compares whole selectors when it ties a removed outline to a focus rule', () => {
	const ring = '{ outline: 2px solid var(--ring); }';

	assert.deepEqual(rules('a.css', `a, button { outline: none; }\nbutton:focus-visible, a:focus-visible ${ring}`), []);
	assert.deepEqual(rules('a.css', `.search input { outline: none; }\n.search:has(input:focus-visible) ${ring}`), []);
	assert.deepEqual(rules('a.css', `.btn { outline: none; }\n.btn:focus-visible:not(:disabled) ${ring}`), []);
	assert.deepEqual(rules('a.css', `.menu .item { outline: none; }\n.menu:focus-visible ${ring}`), []);
	assert.deepEqual(rules('a.css', `.item { outline: none; }\n.item:focus-visible > .row ${ring}`), []);
	assert.deepEqual(rules('a.css', `@media (forced-colors: none) { .bar:focus-visible { outline: none; } }\n.bar:focus-visible::after { opacity: 1; }`), []);
	assert.deepEqual(rules('a.css', `.btn { outline: none; }\n.btn-primary:focus-visible ${ring}`), ['focus-hidden']);
	assert.deepEqual(rules('a.css', `a, button, input { outline: none; }\nbutton:focus-visible ${ring}`), ['focus-hidden']);
});

test('reads utilities and mixins brought into a rule', () => {
	assert.deepEqual(rules('a.css', '.a { outline: none; }\n.a:focus-visible { @apply ring-2; }'), []);
	assert.deepEqual(rules('a.svelte', '<style lang="scss">\n.a { outline: none; &:focus-visible { @include focus-ring; } }\n</style>'), []);
	assert.deepEqual(rules('a.css', '.a { @apply outline-none; }'), ['focus-hidden']);
	assert.deepEqual(rules('a.css', '@import "tailwindcss";\n@layer base { .a { @apply bg-[#fff]; } }'), ['color-literal']);
});

test('reads a Sass style block with both kinds of comment', () => {
	const mixed = '<style lang="scss">\n/* see // old */\n.a { color: #fff; }\n.b { margin: 0; } /* end */\n// a /* that opens nothing\n.c { color: #000; }\n</style>';

	assert.deepEqual(scanFile('a.svelte', mixed).map((finding) => finding.line), [3, 6]);
});

test('does not take a variable named after a colour, or a helper named after one, for a colour', () => {
	assert.deepEqual(rules('a.svelte', '<p style:color={colors.red}>a</p>'), []);
	assert.deepEqual(rules('a.svelte', '<p style:color={red}>a</p>'), []);
	assert.deepEqual(rules('a.svelte', '<p style="color: {palette.green}">a</p>'), []);
	assert.deepEqual(rules('a.svelte', '<style lang="scss">\n.a { color: $red; background: colors.$blue; border-color: theme-color("primary"); }\n</style>'), []);
	assert.deepEqual(rules('a.css', '.a { color: theme(colors.red.500); }'), []);
	assert.deepEqual(rules('a.svelte', "<p style:color={on ? 'red' : colors.ink}>a</p>"), ['color-literal']);
});

test('reads a transition marked important, and words about Svelte 4 as words', () => {
	assert.deepEqual(rules('a.css', '.a { transition: 0.2s !important; }'), ['transition-all']);
	assert.deepEqual(rules('a.css', '.a { transition: opacity 0.2s !important; }'), []);
	assert.deepEqual(rules('a.svelte', '<script>\n\t// replaces $$restProps from the old version\n\tlet { ...rest } = $props();\n</script>'), []);
	assert.deepEqual(rules('a.svelte', '<p>The <code>$$props</code> object is gone.</p>'), []);
	assert.deepEqual(rules('a.svelte', '<div {...$$restProps}></div>'), ['svelte4-syntax']);
	assert.deepEqual(rules('a.svelte', "<script>\n\t// \u2705 checked\n\tconst url = 'https://example.com';\n</script>"), []);
	assert.deepEqual(rules('a.svelte', '<script module>\n\texport let count = 0;\n</script>'), []);
	assert.deepEqual(rules('a.svelte', '<script>\n\texport let count = 0;\n</script>'), ['svelte4-syntax']);
});

test('reads a sentence with an apostrophe as a sentence, and an end bar as no start bar', () => {
	assert.deepEqual(rules('a.svelte', "<p>Don't use outline-none here.</p>"), []);
	assert.deepEqual(rules('a.svelte', "<input class={on ? 'outline-none' : ''} />"), ['focus-hidden']);
	assert.deepEqual(rules('a.css', '.a { box-shadow: inset -3px 0 0 var(--accent); }'), []);
	assert.deepEqual(rules('a.svelte', '<blockquote class="border-l-4 pl-4">a</blockquote>'), []);
});

test('does not take a variant called dark for dark mode', () => {
	assert.deepEqual(appRules({ 'src/app.css': '.a { color: var(--ink); }', 'src/routes/+page.svelte': '<Button variant="dark">a</Button>\n' }), ['no-dark-mode']);
	assert.deepEqual(appRules({ 'src/app.css': '.a { color: var(--ink); }', 'src/theme.js': "export const next = (theme) => (theme === 'dark' ? 'light' : 'dark');\n" }), []);
});
