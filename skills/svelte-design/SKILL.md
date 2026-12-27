---
name: svelte-design
description: Design the interface of a Svelte 5 or SvelteKit app before and while you write it. Picks one design language, installs its tokens (colour, type, space, corners, motion, light and dark), and builds pages with a clear hierarchy, a real spacing rhythm and every state. Use it when you create or restyle a page, a component or a whole app in Svelte, when the user asks for a better looking, more polished or less generic UI, or when the app has no design system yet.
license: MIT
---

# Svelte design

An interface looks generated when nobody decided anything: every size, colour and gap was picked on the spot, so nothing agrees with anything else. This skill makes the decisions once, writes them down as tokens, and then builds from the tokens only.

Work through the five steps in order. Steps 1 to 3 happen once for an app; 4 and 5 for every page.

## 1. Read the app

Before any design decision, find out what the app already has.

- `@sveltier/ui` in `package.json`: the app has a design system. Use its components and the `--sv-*` variables of its theme pack, and follow `node_modules/@sveltier/ui/skills/sveltier/SKILL.md` and the app's `DESIGN.md`. Skip step 3; the rules of step 4 still apply.
- Another component library, a Tailwind theme, or a file of CSS variables: that is the system. Follow it and extend it. Never add a second set of tokens beside it. For Tailwind, read `references/tailwind.md`.
- Open two or three existing pages. Whatever they agree on (a page width, a way to title a section, a button style) is a convention: keep it.
- Nothing at all: set the system up now, with steps 2 and 3.

## 2. Decide before you write

Answer these three questions, in a line each, and tell the user the answers before you build anything large.

1. Who uses this screen, and what is the one thing they came to do?
2. Which single element is the most important on it? Exactly one.
3. Which design language is it in?

| Language | Character | Suits |
| --- | --- | --- |
| Monolith | Quiet and precise. Monochrome, ink-black actions; colour only carries meaning. | SaaS, dashboards, developer and productivity tools |
| Heritage | Editorial and established. Ivory paper, navy and brass, serif headings, ruled lines. | Finance and advice, publishing, legal, premium commerce |
| Aurora | Modern depth, dark first. Frosted panels over a soft iris glow, large round corners. | Consumer apps, AI and creative tools, mobile-first products |
| Maison | Couture restraint. Black and off-white, one Bordeaux accent, square corners, capitals. | Fashion and beauty, hospitality, high-end retail |
| Milano | Warm and tactile. Cream, espresso brown and terracotta, pill-shaped controls. | Lifestyle and design brands, food and travel, marketplaces |

Pick by the product and its audience, not by what is fashionable. If the user names a mood or shows a reference, pick the closest language. If nothing points anywhere, pick Monolith. `references/languages.md` describes each one in full.

One language for the whole app. Do not mix two, and do not invent a sixth halfway through a page.

## 3. Install the tokens

1. Copy `tokens/<language>.css` from this skill's folder to `src/lib/styles/tokens.css`.
2. Import it once, in the root layout, and set the page's base styles there:

```svelte
<!-- src/routes/+layout.svelte -->
<script>
	import '$lib/styles/tokens.css';
	let { children } = $props();
</script>

{@render children()}

<style>
	:global(body) {
		margin: 0;
		background: var(--color-background);
		color: var(--color-text);
		font-family: var(--font-ui);
		font-size: var(--text-md);
		line-height: var(--leading-normal);
	}
</style>
```

3. Fonts: `references/languages.md` lists each language's fonts and the packages that hold them. Installing them adds dependencies, so ask first unless the user already said yes. Without them the fallback fonts in the tokens apply, and the layout still holds.

The file sets `color-scheme: light dark` and gives every colour a dark value, so the app follows the system from the first page. To let people choose, set `data-theme="light"` or `data-theme="dark"` on `<html>`.

From here on, a colour, a font size, a gap, a radius or a duration that is not a token is a mistake. If a value is missing, add a token to the file, with a dark value if it is a colour; do not type the value into a component.

## 4. Build the page

### Hierarchy

- One element leads: the largest type, or the only filled button, or the only strong colour. Everything else is quieter than it.
- Build levels with size and weight together. Go from `--text-md` body to `--text-title` or `--text-headline` for a heading, not one step up. Three levels on a screen are enough: heading, body, secondary.
- Secondary text is `--color-text-muted`; hints and captions are `--color-text-subtle`. Do not make text quieter with opacity.
- One primary button per view (`--color-primary` filled). The other actions are outlined or text buttons.

### Colour

- Surfaces are neutral: `--color-background` for the page, `--color-surface` for cards, fields and menus, `--color-surface-raised` for a surface on a surface.
- `--color-primary` is for the main action and the current item. It is not a decoration colour for headings, icons and borders.
- `--color-success`, `--color-warning`, `--color-error` and `--color-info` carry meaning only. Text on a filled colour is `--color-on-<name>`.
- To derive a hover or pressed shade, mix tokens: `color-mix(in oklch, var(--color-primary) 88%, var(--color-background))`. Never type a new colour.
- No gradients on text, and no gradient backgrounds unless the language has one (Aurora's glow).

### Type

- Two families at most, plus `--font-data` for figures, code and tables: `--font-display` for headings, `--font-ui` for the rest.
- Headings take `--weight-display` and `--tracking-display`, and `--leading-tight`. Body text is `--leading-normal`.
- Keep a line of body text between 45 and 75 characters: `max-width: 65ch`.
- Numbers that change or line up use `font-variant-numeric: tabular-nums`.
- Labels of fields take `text-transform: var(--transform-label)` and `letter-spacing: var(--tracking-label)`, and buttons take `--transform-button`. Write them in sentence case; the language decides about capitals.

### Space

Space says what belongs together. Use only the scale, where the number is the size in px: 2, 3, 5, 8, 13, 21, 34, 55, 89, 144.

- Inside a control or between an icon and its label: `--space-5` or `--space-8`.
- Between controls in a group: `--space-8` or `--space-13`.
- Between groups, and the padding of a card: `--space-21` or `--space-34`.
- Between sections of a page: `--space-55` and up.

The gap between two things is always smaller than the gap around the group they form. If every gap on the page is the same, the page has no structure. Lay groups out with `display: grid` or `flex` and `gap`, not with margins on the children.

### Layout

- Text is left-aligned (start-aligned). Centre only a short, single block, such as an empty state.
- Give the content a maximum width and let the page breathe around it. A split into two columns is 61.8% and 38.2%, not half and half, unless the two sides are equal in meaning.
- Use the form that fits the data: a table for rows to compare, a list for things to scan, cards only for separate objects a person picks from. A grid of identical cards is rarely the answer.
- Write for a 375px phone first, then widen. Nothing scrolls sideways; rows of controls wrap.
- Use logical properties (`margin-inline`, `padding-block`, `inset-inline-start`) so the page works right to left.

### Shape and depth

- Corners come from the language: `--radius-md` for buttons and fields, `--radius-lg` for cards, `--radius-xl` for dialogs, `--radius-full` for chips and avatars.
- A rounded box inside a rounded box takes a smaller radius: the outer radius minus the padding between them.
- Show depth with the surface steps first, a border second (`--color-border`), `--shadow` last and only for things that float: menus, dialogs, a raised card.

### States

Every interactive element has all of these before it is done:

- Hover, pressed (`:active`), keyboard focus (`:focus-visible`, a 2px outline in `--color-primary` with an offset) and disabled.
- A target at least `--control-md` tall, or 44px on a touch screen.

Every view that shows data has all of these:

- Loading: a skeleton in the shape of the content, not a spinner in the middle of the page.
- Empty: one line that says what would be here, and the action that fills it.
- Error: what happened and what to do, next to where it happened.

### Words

- A button says what it does, with a verb: `Save changes`, `Send invite`. Never `OK` or `Submit`.
- Sentence case everywhere. No exclamation marks, no emoji as icons.
- An error says what went wrong and how to fix it. A placeholder is not a label.

### In Svelte

- Tokens are global; a component's own styles go in its `<style>` block, which Svelte scopes to it.
- A component takes its variants as props and turns them into classes. It passes other attributes on, so the caller can set `disabled`, `type` or `aria-*`, and adds the caller's `class` to its own instead of losing them (a `class` given as an array needs Svelte 5.16 or later):

```svelte
<script>
	let { variant = 'primary', class: className, children, ...rest } = $props();
</script>

<button class={['button', variant, className]} {...rest}>
	{@render children()}
</button>

<style>
	.button {
		height: var(--control-md);
		padding: 0 var(--space-21);
		border: 1px solid transparent;
		border-radius: var(--radius-md);
		font: inherit;
		font-size: var(--text-sm);
		font-weight: 500;
		text-transform: var(--transform-button);
		cursor: pointer;
		transition:
			background-color var(--duration-fast) var(--ease),
			transform var(--duration-fast) var(--ease);
	}
	.button.primary {
		background: var(--color-primary);
		color: var(--color-on-primary);
	}
	.button.primary:hover {
		background: color-mix(in oklch, var(--color-primary) 88%, var(--color-background));
	}
	.button.quiet {
		background: transparent;
		border-color: var(--color-border);
		color: var(--color-text);
	}
	.button.quiet:hover {
		background: var(--color-surface-raised);
	}
	.button:active {
		transform: scale(0.97);
	}
	.button:focus-visible {
		outline: 2px solid var(--color-primary);
		outline-offset: 2px;
	}
	.button:disabled {
		opacity: 0.5;
		cursor: not-allowed;
	}
</style>
```

- A value that differs for each use goes in as a style prop: `<Stack --gap="var(--space-13)">`, read in the component as `var(--gap)`.
- Content goes in snippets (`children`, and named ones such as `actions`), rendered with `{@render}`.
- Use the element that already does the job: `<button>` for an action, `<a href>` for navigation, `<label>` for a field, `<dialog>` for a modal. When the compiler warns about accessibility, fix the markup; do not silence the warning.
- Loading, empty and error map onto `{#await}`, `{#if}` and, in SvelteKit, `+error.svelte`.
- Svelte 5 only: `$state`, `$derived`, `$props`, snippets, and callback props such as `onclick`. No `export let`, `on:click`, `<slot>` or `$:`.

## 5. Check the page

You cannot see what you built unless you look, so look.

1. If the `svelte-ui-review` skill is installed, run its scan (`node <its folder>/scripts/scan.mjs src`) and fix what it reports.
2. Run `npx svelte-check` and fix every error and accessibility warning.
3. With a browser tool, open the page at 375px and at 1440px, in light and in dark. Without one, say in your answer that the page was not looked at.
4. Squint at it, or look at the screenshot for three seconds: is the most important element of step 2 the first thing you see? If not, the hierarchy is wrong; fix that before anything else.
5. Go through the page with the keyboard only: every control is reachable, shows where the focus is, and works.

## What gives a generated page away

If the page has one of these, it was not designed. Remove it.

- A purple-to-blue gradient, gradient text, or a glow behind the heading.
- Everything centred: heading, paragraph, buttons, every section.
- Three or four identical cards in a row, each with an icon, a heading and two lines.
- A small pill badge above the main heading.
- Emoji used as icons.
- The same large radius and the same shadow on every box.
- A coloured bar down the start edge of a card to make it look important.
- Bright, saturated colours on a dark background.
- Grey text made by lowering opacity, and body text below `--text-sm`.
- Every gap the same size.
