---
name: svelte-ui-review
description: Review the interface of a Svelte 5 or SvelteKit app and report what makes it look unfinished or generic, with the file, the line and the fix for each finding. Runs a source scan (colours and spacing typed by hand, missing dark mode, hidden focus rings, Svelte 4 syntax, careless motion), then checks hierarchy, spacing, states and accessibility by looking at the pages. Use it when the user asks to review, audit, critique or polish a UI, before a page ships, or after you build or restyle one.
license: MIT
---

# Svelte UI review

A review finds problems and reports them. It changes code only after the user has seen the report and said which findings to fix, unless they asked for the fixes from the start.

## 1. Set the scope

- Which pages or components? If the user did not say, review what changed in this session, or ask.
- What is the design system? Look for `@sveltier/ui`, another component library, a Tailwind theme or a file of CSS variables. Findings are measured against the app's own system, not against your taste. If the `svelte-design` skill is installed, its rules are the standard.

## 2. Scan the source

Run the scan that ships with this skill. It needs Node 18 or later and installs nothing:

```sh
node <this skill's folder>/scripts/scan.mjs src
```

It reads every `.svelte` and `.css` file under the folder and prints the findings by rule, errors first, each with its file and line. `--json` prints them as JSON, `--all` lifts the limit of twelve lines for each rule. The exit code is 1 when there are errors, and 2 when the folder does not exist. A report always starts with `svelte-ui-review:` and the number of files read: if nothing is printed, or the number is 0, the scan did not run on the app, so do not report the app as clean.

| Rule | Level | What it finds |
| --- | --- | --- |
| `color-literal` | error | A colour typed by hand in CSS, a `style` attribute or directive, SVG paint or an arbitrary utility class (`bg-[#0f172a]`) |
| `focus-hidden` | error | `outline: none`, or the `outline-none` utility, in a file that styles the focused state no other way |
| `svelte4-syntax` | error | `export let`, `$:`, `on:event`, `<slot>` or `createEventDispatcher` in a Svelte 5 app |
| `no-dark-mode` | warning | Nothing in the app reacts to dark mode |
| `no-reduced-motion` | warning | The app animates and never checks `prefers-reduced-motion` |
| `space-literal` | warning | A margin, padding or gap typed in px or rem instead of a token |
| `transition-all` | warning | `transition: all`, or the `transition-all` utility |
| `layout-animation` | warning | A transition on width, height, margin, padding or position |
| `a11y-ignored` | note | A `svelte-ignore a11y…` comment: check that each one has a reason |
| `gradient-text`, `emoji-icon`, `start-bar`, `magic-z-index` | note | Marks of a page nobody designed |

A value inside a token declaration (`--color-text: …`) is never a finding: that is where values belong. A finding that is right for this app (a brand mark in its own colours, say) is silenced with a comment holding `design-ignore` on the same line or the line above. Report what you silence, and why.

The scan reads source only, and it reads it as text: it does not follow a value through a variable in a script or a class built at run time. It cannot tell whether a page looks right, so it is the start of the review, not the review.

## 3. Ask the compiler

Run `npx svelte-check`. Its accessibility warnings (a click handler on a `div`, an image without `alt`, a `label` tied to no control) are findings at the error level. It does not report a field that has no label at all: that is on the checklist of the next step.

## 4. Look at the pages

With a browser tool (a browser extension, a Playwright MCP, an editor's browser), open each page in scope at 375px and at 1440px, in light and in dark, and go through `references/checklist.md`. It covers what no scan can see: hierarchy, rhythm, alignment, states, words, small screens and the keyboard.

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

Fix in the order of the report, errors first. Fix the cause where there is one: add the token file once instead of replacing colours one by one; `svelte-design` sets it up. After the fixes, run the scan and `svelte-check` again and look at the pages you changed. Report what is fixed and what is left.

| Finding | Fix |
| --- | --- |
| `color-literal` | The matching colour token. In an icon, `currentColor`. For a shade, `color-mix()` of two tokens. |
| `focus-hidden` | `:focus-visible { outline: 2px solid var(--color-primary); outline-offset: 2px; }` |
| `svelte4-syntax` | `$props()`, `$derived`, `$effect`, `onclick`, snippets with `{@render}`, callback props |
| `no-dark-mode` | `color-scheme: light dark` on `:root`, and a dark value for every colour token |
| `no-reduced-motion` | A `prefers-reduced-motion` rule, or `prefersReducedMotion` from `svelte/motion`; see the `svelte-motion` skill |
| `space-literal` | The nearest step of the scale: `var(--space-8)`, `var(--space-13)`, `var(--space-21)` |
| `transition-all`, `layout-animation` | Name the properties; animate `transform` and `opacity` |
| `a11y-ignored` | Where an element can do the job (`button`, `a`, `label`), use it and delete the comment |
