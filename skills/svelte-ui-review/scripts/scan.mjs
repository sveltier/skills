#!/usr/bin/env node
// Scans the source of a Svelte app for design problems that can be found without running it.
//
//   node scan.mjs [dir ...] [--json] [--all]
//
// dir defaults to src. A finding is left out when its declaration holds design-ignore, or
// when the line above it is a comment that does.
// It needs Node 18 or later and nothing else. Exit code 1 means it found errors.
import { existsSync, readFileSync, readdirSync, realpathSync, statSync } from 'node:fs';
import { dirname, extname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { blankCssComments, blankHtmlComments, blankLineComments, parseCss } from './css.mjs';
import {
	DRAWS_FOCUS_CLASS,
	HANDLES_DARK,
	HANDLES_REDUCED_MOTION,
	MARKUP_RULES,
	MODULE_SCRIPT_RULES,
	MOTION_DIRECTIVE,
	MOTION_IN_SOURCE,
	RULES,
	SCRIPT_RULES,
	STYLE_ATTRIBUTE_RULES,
	STYLE_RULES,
	animates,
	drawsFocus,
	focusCover,
	ignoresA11y,
	removesOutline,
	removesOutlineByClass,
	styleAttributes
} from './rules.mjs';

const SCANNED = new Set(['.svelte', '.css', '.pcss', '.postcss']);
const READ_FOR_MARKERS = new Set(['.html', '.js', '.ts']);
/** Listed as not read, so that an app styled in them is not reported as clean. */
const NOT_CSS = new Set(['.scss', '.sass', '.less', '.styl']);
const LINE_COMMENT_LANG = /\blang\s*=\s*["']?(?:scss|sass|less|stylus|styl|postcss)\b/;
const USAGE = 'Usage: node scan.mjs [dir ...] [--json] [--all]';
const FLAGS = new Set(['--json', '--all']);
const SKIPPED_DIRS = new Set(['node_modules']);
/** Skipped only beside a package.json: below that, build or dist can be a route or a feature. */
const BUILD_DIRS = new Set(['build', 'dist']);
const IGNORE_MARK = 'design-ignore';
const EXCERPT_LENGTH = 110;
const SHOWN_PER_RULE = 12;
const PACKAGE_LEVELS = 25;
const SEVERITIES = ['error', 'warning', 'note'];

const extension = (name) => extname(name).toLowerCase();
const blank = (text) => text.replace(/[^\n]/g, ' ');

/**
 * For every index, the index after the `>` that ends a tag starting there, or -1. A quoted
 * value may hold `>`, and after a quote that never closes there is no end. It reads the text
 * once, from the end, so asking about many tags costs no more than asking about one.
 */
function tagEnds(text) {
	const ends = new Int32Array(text.length + 1).fill(-1);
	const nextQuote = { '"': -1, "'": -1 };
	for (let index = text.length - 1; index >= 0; index -= 1) {
		const char = text[index];
		if (char === '>') {
			ends[index] = index + 1;
		} else if (char === '"' || char === "'") {
			ends[index] = nextQuote[char] === -1 ? -1 : ends[nextQuote[char] + 1];
			nextQuote[char] = index;
		} else {
			ends[index] = ends[index + 1];
		}
	}
	return ends;
}

/** The first of the matches, sorted by index, that starts at or after `from`. */
function firstFrom(matches, from) {
	let low = 0;
	let high = matches.length;
	while (low < high) {
		const middle = (low + high) >> 1;
		if (matches[middle].index < from) low = middle + 1;
		else high = middle;
	}
	return matches[low];
}

/**
 * The script and style blocks of a Svelte file, in order. One pattern for a whole block
 * takes quadratic time on a file with many tags that never close, so this lists the tag
 * ends and the closing tags once and looks each block up in them. A `<script` in prose
 * that never becomes a block is passed over, and the blocks after it are still found.
 */
export function* blocks(text) {
	const opening = /<(script|style)\b/gi;
	const closing = { script: /<\/script\s*>/gi, style: /<\/style\s*>/gi };
	const closes = {};
	let ends = null;
	for (let open = opening.exec(text); open; open = opening.exec(text)) {
		const kind = open[1].toLowerCase();
		ends ??= tagEnds(text);
		const bodyStart = ends[open.index];
		if (bodyStart === -1) continue;
		closes[kind] ??= [...text.matchAll(closing[kind])];
		const close = firstFrom(closes[kind], bodyStart);
		if (!close) continue;
		const end = close.index + close[0].length;
		yield { start: open.index, bodyStart, bodyEnd: close.index, end, kind };
		opening.lastIndex = end;
	}
}

/**
 * The style, script and markup of a file as three texts of the same shape: what belongs to
 * another part is replaced by spaces, so every part keeps the file's line numbers.
 */
function split(name, source) {
	if (extension(name) !== '.svelte') return { style: source, script: '', module: '', markup: '' };
	const text = blankHtmlComments(source);
	const parts = { style: '', script: '', module: '', markup: '' };
	const append = (piece, kind) => {
		for (const key of Object.keys(parts)) parts[key] += key === kind ? piece : blank(piece);
	};
	let last = 0;
	for (const block of blocks(text)) {
		append(text.slice(last, block.start), 'markup');
		append(text.slice(block.start, block.bodyStart), null);
		const body = text.slice(block.bodyStart, block.bodyEnd);
		const tag = text.slice(block.start, block.bodyStart);
		const hasLineComments = block.kind === 'style' && LINE_COMMENT_LANG.test(tag);
		const kind = block.kind === 'script' && /\smodule\b|context\s*=\s*["']?module/.test(tag) ? 'module' : block.kind;
		append(hasLineComments ? blankLineComments(body) : body, kind);
		append(text.slice(block.bodyEnd, block.end), null);
		last = block.end;
	}
	append(text.slice(last), 'markup');
	return parts;
}

const clipsToText = ({ property, value }) => /^(?:-webkit-)?background-clip$/.test(property) && /\btext\b/.test(value);

function* fromStyle(declarations, hasFocus) {
	// Gradient text is written twice, prefixed and plain: the prefixed one counts only alone.
	const plainClips = new Set(declarations.filter((each) => each.property === 'background-clip').map((each) => each.selector));
	for (const declaration of declarations) {
		const whole = `${declaration.property}: ${declaration.value};`;
		const at = [declaration.line, '', whole, declaration.endLine];
		for (const rule of STYLE_RULES) {
			for (const detail of rule.check(declaration)) yield [rule.id, declaration.line, detail, whole, declaration.endLine];
		}
		if (declaration.property !== 'background-clip' && clipsToText(declaration) && !plainClips.has(declaration.selector)) {
			yield ['gradient-text', ...at];
		}
		if (removesOutline(declaration) && !hasFocus(declaration)) yield ['focus-hidden', ...at];
	}
}

function* fromLines(lines, rules, isSvelte5) {
	for (const [index, line] of lines.entries()) {
		if (line.trim() === '') continue;
		for (const rule of rules) {
			if (rule.svelte5 && !isSvelte5) continue;
			for (const detail of rule.check(line)) yield [rule.id, index, detail];
		}
	}
}

function* fromStyleAttributes(lines, fileDrawsFocus) {
	for (const [index, line] of lines.entries()) {
		for (const css of styleAttributes(line)) {
			for (const declaration of parseCss(css).declarations) {
				for (const rule of STYLE_ATTRIBUTE_RULES) {
					for (const detail of rule.check(declaration)) yield [rule.id, index, detail];
				}
			}
		}
		if (!fileDrawsFocus && removesOutlineByClass(line)) yield ['focus-hidden', index, ''];
	}
}

function* fromRawLines(lines) {
	for (const [index, line] of lines.entries()) {
		if (ignoresA11y(line)) yield ['a11y-ignored', index, ''];
	}
}

function excerpt(line) {
	const text = line.trim();
	return text.length > EXCERPT_LENGTH ? `${text.slice(0, EXCERPT_LENGTH - 1)}…` : text;
}

/** The findings in one file's text, and whether the file starts any motion. */
function analyse(name, text, options = {}) {
	const source = text.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n');
	const raw = source.split('\n');
	const parts = split(name, source);
	const { declarations, hasKeyframes } = parseCss(blankCssComments(parts.style));
	const markup = parts.markup.split('\n');
	const isSvelte5 = (options.svelteMajor ?? 5) >= 5;
	// A utility class cannot be tied to a selector, so one that draws focus speaks for the file.
	const drawnByClass = DRAWS_FOCUS_CLASS.test(parts.markup);
	const isCovered = focusCover(declarations);
	const hasFocus = (declaration) => drawnByClass || isCovered(declaration);
	const fileDrawsFocus = drawnByClass || declarations.some(drawsFocus);
	// On a line of its own a comment speaks for what follows it; beside code, for that code only.
	const isCommentAlone = (line) => /^\s*(?:\/\*|\/\/|<!--|\{\/\*)/.test(line);
	const isIgnored = (index, end = index) => {
		for (let line = index; line <= end && line < raw.length; line += 1) {
			if (raw[line].includes(IGNORE_MARK)) return true;
		}
		return index > 0 && raw[index - 1].includes(IGNORE_MARK) && isCommentAlone(raw[index - 1]);
	};

	const found = new Map();
	for (const [rule, index, detail, whole = '', end = index] of [
		...fromStyle(declarations, hasFocus),
		...fromLines(markup, MARKUP_RULES, isSvelte5),
		...fromStyleAttributes(markup, fileDrawsFocus),
		...fromLines(parts.script.split('\n'), SCRIPT_RULES, isSvelte5),
		...fromLines(parts.module.split('\n'), MODULE_SCRIPT_RULES, isSvelte5),
		...fromRawLines(raw)
	]) {
		if (isIgnored(index, end)) continue;
		found.set(`${index}:${rule}:${detail}`, {
			rule,
			severity: RULES[rule].severity,
			file: name,
			line: index + 1,
			// A declaration that wraps over lines is shown whole, not as its first line.
			excerpt: excerpt(raw[index].trim().length < whole.length ? whole : raw[index]),
			...(detail ? { detail } : {})
		});
	}
	return {
		findings: [...found.values()].sort((a, b) => a.line - b.line),
		hasMotion:
			hasKeyframes || declarations.some(animates) || MOTION_DIRECTIVE.test(parts.markup) || MOTION_IN_SOURCE.test(source)
	};
}

/** The findings in one file's text. options.svelteMajor below 5 turns the Svelte 4 rule off. */
export function scanFile(name, text, options = {}) {
	return analyse(name, text, options).findings;
}

/** The files to read under dir. A folder that cannot be listed goes to skipped. */
function walk(dir, files, skipped) {
	let entries;
	try {
		entries = readdirSync(dir, { withFileTypes: true });
	} catch (error) {
		skipped.push({ file: dir, reason: error.code ?? error.message });
		return;
	}
	const besidePackage = existsSync(join(dir, 'package.json'));
	for (const entry of entries) {
		const path = join(dir, entry.name);
		if (entry.isSymbolicLink()) {
			skipped.push({ file: path, reason: 'a link, which is not followed' });
		} else if (entry.isDirectory()) {
			// A folder whose name starts with a dot holds tools and their output, not the app.
			const isOutput =
				entry.name.startsWith('.') || SKIPPED_DIRS.has(entry.name) || (besidePackage && BUILD_DIRS.has(entry.name));
			if (!isOutput) walk(path, files, skipped);
		} else if (SCANNED.has(extension(entry.name)) || READ_FOR_MARKERS.has(extension(entry.name))) {
			files.push(path);
		} else if (NOT_CSS.has(extension(entry.name))) {
			files.push(path);
			skipped.push({ file: path, reason: 'Sass, Less and Stylus are not read' });
		}
	}
}

/** The highest major version a range allows: 5 for "^4.0.0 || ^5.0.0". */
function majorOf(range) {
	const majors = String(range ?? '')
		.split('||')
		.map((part) => /\d+/.exec(part))
		.filter(Boolean)
		.map(([major]) => Number(major));
	return majors.length > 0 ? Math.max(...majors) : undefined;
}

function readJson(file) {
	try {
		return JSON.parse(readFileSync(file, 'utf8'));
	} catch {
		// A package.json that is missing or does not parse says nothing about the version.
		return undefined;
	}
}

/** The major version of Svelte the app uses, or undefined when it cannot be read. */
function svelteMajorOf(dir) {
	let current = resolve(dir);
	for (let level = 0; level < PACKAGE_LEVELS; level += 1) {
		const installed = readJson(join(current, 'node_modules', 'svelte', 'package.json'));
		const pkg = readJson(join(current, 'package.json'));
		const range = pkg?.dependencies?.svelte ?? pkg?.devDependencies?.svelte ?? pkg?.peerDependencies?.svelte;
		const major = majorOf(installed?.version) ?? majorOf(range);
		if (major !== undefined) return major;
		const parent = dirname(current);
		if (parent === current) break;
		current = parent;
	}
	return undefined;
}

function appFinding(rule) {
	return { rule, severity: RULES[rule].severity, file: '(whole app)', line: 0, excerpt: '' };
}

/**
 * Scans every Svelte and CSS file under dir, or under each folder of a list, as one app.
 * Files that cannot be read are listed in skipped.
 */
export function scanProject(dir, cwd = process.cwd()) {
	const dirs = [dir].flat();
	const svelteMajor = svelteMajorOf(dirs[0]);
	const nameOf = (file) => relative(cwd, file).replace(/\\/g, '/');
	const paths = [];
	const unread = [];
	for (const each of dirs) walk(each, paths, unread);
	const findings = [];
	const app = { files: 0, handlesDark: false, hasMotion: false, handlesReducedMotion: false };
	for (const file of paths) {
		let text;
		try {
			text = readFileSync(file, 'utf8');
		} catch (error) {
			unread.push({ file, reason: error.code ?? error.message });
			continue;
		}
		if (text.includes('\u0000')) {
			unread.push({ file, reason: 'not UTF-8 text' });
			continue;
		}
		app.handlesDark ||= HANDLES_DARK.test(text);
		app.handlesReducedMotion ||= HANDLES_REDUCED_MOTION.test(text);
		if (!SCANNED.has(extension(file))) continue;
		app.files += 1;
		const result = analyse(nameOf(file), text, { svelteMajor });
		app.hasMotion ||= result.hasMotion;
		// One at a time: spreading a very long list into push() overflows the stack.
		for (const finding of result.findings) findings.push(finding);
	}
	if (app.files > 0 && !app.handlesDark) findings.push(appFinding('no-dark-mode'));
	if (app.hasMotion && !app.handlesReducedMotion) findings.push(appFinding('no-reduced-motion'));
	const skipped = unread.map(({ file, reason }) => ({ file: nameOf(file), reason }));
	return { files: app.files, findings, skipped };
}

const plural = (count, word) => `${count} ${word}${count === 1 ? '' : 's'}`;

function summary({ files, findings }) {
	if (findings.length === 0) return `${plural(files, 'file')}, no findings`;
	const count = (severity) => findings.filter((finding) => finding.severity === severity).length;
	const parts = [plural(count('error'), 'error'), plural(count('warning'), 'warning'), plural(count('note'), 'note')];
	return `${plural(files, 'file')}, ${plural(findings.length, 'finding')} (${parts.join(', ')})`;
}

function where(finding) {
	if (finding.line === 0) return `  ${finding.file}`;
	const detail = finding.detail ? `  (${finding.detail})` : '';
	return `  ${finding.file}:${finding.line}  ${finding.excerpt}${detail}`;
}

/** The report as text: one block for each rule, errors first. */
export function formatReport(result, { all = false } = {}) {
	const blocks = [`svelte-ui-review: ${summary(result)}`];
	for (const [rule, { severity, text }] of Object.entries(RULES).sort(
		([, a], [, b]) => SEVERITIES.indexOf(a.severity) - SEVERITIES.indexOf(b.severity)
	)) {
		const found = result.findings.filter((finding) => finding.rule === rule);
		if (found.length === 0) continue;
		const shown = all ? found : found.slice(0, SHOWN_PER_RULE);
		const lines = [`${severity}  ${rule} (${found.length})`, `  ${text}`, ...shown.map(where)];
		if (shown.length < found.length) lines.push(`  … and ${found.length - shown.length} more (--all lists them)`);
		blocks.push(lines.join('\n'));
	}
	const skipped = result.skipped ?? [];
	if (skipped.length > 0) {
		const lines = skipped.map(({ file, reason }) => `  ${file}  (${reason})`);
		blocks.push([`not read (${skipped.length})`, '  These could not be read, so they are not part of the result.', ...lines].join('\n'));
	}
	return `${blocks.join('\n\n')}\n`;
}

function main(args) {
	const flags = new Set(args.filter((arg) => arg.startsWith('-')));
	if (flags.has('--help') || flags.has('-h')) {
		console.log(USAGE);
		return 0;
	}
	const unknown = [...flags].find((flag) => !FLAGS.has(flag));
	if (unknown) {
		console.error(`svelte-ui-review: ${unknown} is not an option. ${USAGE}`);
		return 2;
	}
	const named = args.filter((arg) => !arg.startsWith('-'));
	const dirs = named.length > 0 ? named : [existsSync('src') ? 'src' : '.'];
	const missing = dirs.find((dir) => !existsSync(dir) || !statSync(dir).isDirectory());
	if (missing) {
		console.error(`svelte-ui-review: ${missing} is not a folder. ${USAGE}`);
		return 2;
	}
	const result = scanProject(dirs);
	console.log(flags.has('--json') ? JSON.stringify(result, null, 2) : formatReport(result, { all: flags.has('--all') }));
	return result.findings.some((finding) => finding.severity === 'error') ? 1 : 0;
}

/** True when this file is the program node was started with, also through a linked folder. */
function isRunDirectly() {
	if (!process.argv[1]) return false;
	try {
		return realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url));
	} catch {
		// A path that cannot be resolved is not this file.
		return false;
	}
}

if (isRunDirectly()) process.exitCode = main(process.argv.slice(2));
