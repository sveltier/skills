---
name: svelte-ui-review
description: Review the interface of a Svelte 5 or SvelteKit app and report what makes it look unfinished or generic, with the file, the line and the fix for each finding. Runs a source scan (colours and spacing typed by hand, missing dark mode, hidden focus rings, Svelte 4 syntax, careless motion), then checks hierarchy, spacing, states and accessibility by looking at the pages. Use it when the user asks to review, audit or critique a UI, asks what is wrong with a page or why it looks off, or wants it checked before it ships.
license: MIT
---

# Svelte UI review

A review finds problems and reports them. It changes code only after the user has seen the report and said which findings to fix, with two exceptions: the user asked for the fixes from the start, or the page is one you built or changed in this session, which you fix without asking and then report.

## 1. Set the scope

- Which pages or components? If the user did not say, review what changed in this session. If nothing did, review the page they have been talking about; ask only when there is no way to tell.
- What is the design system? Look for `@sveltier/ui`, another component library, a Tailwind theme or a file of CSS variables. Findings are measured against the app's own system, not against your taste: a colour is wrong because it is not the app's token, not because you would have picked another. If the app has no system of its own and the `svelte-design` skill is installed, the rules of that skill are the standard.

## 2. Scan the source

Run the scan that ships with this skill, from the app's folder. It needs Node 18 or later and installs nothing:

```sh
node <this skill's folder>/scripts/scan.mjs src
```

Scan the whole source folder, also when the review is of one page: whether the app handles dark mode and reduced motion is decided across all of it, and a scan of one subfolder reports both as missing. Then keep the findings in the files in scope. Several folders can be named; with none it reads `src`.

It reads every `.svelte`, `.css`, `.pcss` and `.postcss` file and prints the findings by rule, errors first, each with its file and line. `--json` prints them as JSON, `--all` lifts the limit of twelve lines for each rule. The exit code is 1 when there are errors, and 2 when a folder does not exist or an option is unknown. The text report starts with `svelte-ui-review:` and the number of files read, and the JSON has a `files` count: if nothing is printed, or the number is 0, the scan did not run on the app, so do not report the app as clean. Files it could not read, Sass and Less files among them, are listed under `not read`: say so in the report.

| Rule | Level | What it finds |
| --- | --- | --- |
| `color-literal` | error | A colour typed by hand in CSS, a `style` attribute or directive, SVG paint or an arbitrary utility class (`bg-[#0f172a]`) |
| `focus-hidden` | error | `outline: none`, or the `outline-none` utility, on an element for which the file styles the focused state no other way |
| `svelte4-syntax` | error | `export let`, `$:`, `on:event`, `<slot>`, `let:`, `$$props`, `<svelte:component>` or `createEventDispatcher` in a Svelte 5 app |
| `no-dark-mode` | warning | Nothing in the app reacts to dark mode |
| `no-reduced-motion` | warning | The app moves things and never checks `prefers-reduced-motion`. A fade or a change of colour is not counted. |
| `space-literal` | warning | A margin, padding or gap typed in px or rem instead of a token |
| `transition-all` | warning | `transition: all`, a transition that names no property, or the `transition-all` utility |
| `layout-animation` | warning | A transition on width, height, margin, padding, position or font size |
| `a11y-ignored` | note | A `svelte-ignore a11y…` comment: check that each one has a reason |
| `gradient-text`, `emoji-icon`, `start-bar`, `magic-z-index` | note | Marks of a page nobody designed |

A value inside a token declaration (`--color-text: …`) is never a finding: that is where values belong. Neither is the fallback of a variable (`var(--muted, #888)`), nor a colour worked out from one (`hsl(var(--primary))`). A finding that is right for this app (a brand mark in its own colours, a container that only takes focus from a script) is silenced with a comment holding `design-ignore`, beside the declaration or alone on the line above it. The two findings about the whole app cannot be silenced. Report what you silence, and why.

The scan reads source only, and it reads it as text. It does not follow a value through a variable in a script or a class built at run time, and it does not judge utility classes from a palette (`bg-zinc-900`, `p-4`): in a Tailwind app, check those against the theme yourself. It cannot tell whether a page looks right, so it is the start of the review, not the review.

## 3. Ask the compiler

Run the app's own check (the `check` script in `package.json`, which runs `svelte-check`); if there is none, build the app and read the compiler's warnings. The accessibility warnings (a click handler on a `div`, an image without `alt`, a `label` tied to no control) are findings at the error level. It does not report a field that has no label at all: that is on the checklist of the next step.

## 4. Look at the pages

With a browser tool (a browser extension, a Playwright MCP, an editor's browser), open each page in scope at 375px and at 1440px, in light and in dark, and go through `references/checklist.md`. Stop any server you started when you are done. It covers what no scan can see: hierarchy, rhythm, alignment, states, words, small screens and the keyboard.

Without a browser tool, read the markup and the styles against the same checklist, and say in the report that the pages were not looked at. Do not describe how a page looks if you have not seen it.

## 5. Report

Lead with one sentence on the state of the UI, then the findings, most serious first. Every finding has the place, the problem and the fix:

```text
Checked: /settings and /billing, source scan and svelte-check. Not looked at in a browser.

Errors
1. src/routes/settings/+page.svelte:42  The Save button's colour is typed as #6366f1, so it stays
   violet in dark mode and ignores the theme. Use var(--color-primary).
2. src/lib/Field.svelte:18  The focus outline is removed and nothing replaces it. Add a
   :focus-visible outline.

Warnings
3. src/routes/billing/+page.svelte  Every gap is 16px, so the plan, the invoices and the payment
   method read as one block. Use --space-8 inside a group and --space-34 between groups.

Notes
4. src/routes/+page.svelte:7  The heading is gradient text. Plain --color-text reads better.

Which of these should I fix?
```

- Group findings that share a cause: forty colour literals from a missing token file are one finding with a count, not forty.
- Say what you did not check: pages out of scope, the browser pass, screen readers.
- Do not pad the report with praise or with findings you are not sure of.

## 6. Fix, when asked

Fix in the order of the report, errors first. Fix the cause where there is one: forty colours typed by hand mean the tokens are missing or unused, so use the app's tokens, and where it has none, set them up once (`svelte-design` does that) instead of replacing colours one by one. After the fixes, run the scan and the check again and look at the pages you changed. Report what is fixed and what is left.

The token names below are those of `svelte-design`. In an app with its own system, use its names.

| Finding | Fix |
| --- | --- |
| `color-literal` | The matching colour token. In an icon, `currentColor`. For a shade, `color-mix()` of two tokens. |
| `focus-hidden` | `:focus-visible { outline: 2px solid var(--color-primary); outline-offset: 2px; }` |
| `svelte4-syntax` | `$props()`, `$derived`, `$effect`, `onclick`, snippets with `{@render}`, callback props |
| `no-dark-mode` | `color-scheme: light dark` on `:root`, and a dark value for every colour token. An app that is meant to have one mode only: say so in the report and leave it. |
| `no-reduced-motion` | A `prefers-reduced-motion` rule in a global stylesheet, and `prefersReducedMotion` from `svelte/motion` in Svelte transitions; see the `svelte-motion` skill |
| `space-literal` | The nearest step of the scale: `var(--space-8)`, `var(--space-13)`, `var(--space-21)` |
| `transition-all`, `layout-animation` | Name the properties; animate `transform` and `opacity` |
| `a11y-ignored` | Where an element can do the job (`button`, `a`, `label`), use it and delete the comment |
