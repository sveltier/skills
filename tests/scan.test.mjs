import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, rmSync, symlinkSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { blocks, scanFile, scanProject, formatReport } from '../skills/svelte-ui-review/scripts/scan.mjs';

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
		'src/routes/+page.svelte': '<div class="box"></div>\n<style>\n\t.box { transition: opacity 200ms; }\n</style>\n'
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
		['app.css', `.a { color: red; } ${'/*'.repeat(SIZE / 2)}\n`]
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
		'src/routes/+page.svelte': '<p transition:fade>a</p>\n'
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
