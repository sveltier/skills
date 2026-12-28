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

Answer these four questions, in a line each, and tell the user the answers before you build anything large.

1. Who uses this screen, and what is the one thing they came to do?
2. Which single element is the most important on it? Exactly one.
3. Which design language is it in?
4. What on it could only belong to this product? Name one thing: its name in a header, a view of the product itself, the real words and figures of its trade.

| Language | Character | Suits |
| --- | --- | --- |
| Monolith | Quiet and precise. Monochrome, ink-black actions; colour only carries meaning. | SaaS, dashboards, developer and productivity tools |
| Heritage | Editorial and established. Ivory paper, navy and brass, serif headings, ruled lines. | Finance and advice, publishing, research and education, legal, premium commerce |
| Aurora | Modern depth, dark first. Frosted panels over a soft iris glow, large round corners. | Consumer apps, AI and creative tools, mobile-first products |
| Maison | Couture restraint. Black and off-white, one Bordeaux accent, square corners, capitals. | Fashion and beauty, hospitality, high-end retail |
| Milano | Warm and tactile. Cream, espresso brown and terracotta, pill-shaped controls. | Lifestyle and design brands, food and travel, marketplaces |

Pick by the product and its audience, not by what is fashionable. If the user names a mood or shows a reference, pick the closest language.

Monolith is for tools people work in for hours, where the content is the interface. A page that has to win someone over, or a product with a trade and a public of its own (a landing page, a shop, the app a restaurant runs on), needs a language with a voice: choose among the other four by who the audience is. Pick Monolith only when the product is such a tool, or when nothing points anywhere. `references/languages.md` describes each one in full.

One language for the whole app. Do not mix two, and do not invent a sixth halfway through a page.

## 3. Install the tokens

1. Copy `tokens/<language>.css` from this skill's folder to `src/lib/styles/tokens.css`.
2. Import it once, in the root layout, and set the page's base styles there:

```svelte
<!-- src/routes/+layout.svelte -->
<script>
	import '#lib/styles/tokens.css';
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

   `#lib` is the alias of SvelteKit 3, which removed `$lib`. Write imports the way the app's own files do: `$lib/...` in a SvelteKit 2 app, a relative path in an app without SvelteKit.

3. Fonts: `references/languages.md` lists each language's fonts and the packages that hold them. Installing them adds dependencies, so ask first unless the user already said yes. Without them the fallback fonts in the tokens apply, and the layout still holds.

The file sets `color-scheme: light dark` and gives every colour a dark value, so the app follows the system from the first page. To let people choose, set `data-theme="light"` or `data-theme="dark"` on `<html>`.

From here on, a colour, a font size, a gap, a radius or a duration that is not a token is a mistake. If a value is missing, add a token to the file, with a dark value if it is a colour; do not type the value into a component.

## 4. Build the page

### Character

Restraint alone gives a correct page that could belong to anyone. Every page also needs what could only belong to this product. Decide it before the layout.

- Name the product. An app has a header with its name or mark; a landing page says who it is for in its first line.
- Write the content of the real thing: plausible names, order numbers, prices, dates, and the words its audience uses. Never lorem ipsum, `Item 1` or `Jane Doe`.
- A landing page leads with the product: a large view of it built in markup, as wide as the content, under or beside the heading. Not a small card afloat in an empty half of the screen.
- Set the heading of a landing page at `--text-display` in the display font, and let one phrase of it carry the emphasis: the italic of a serif, or a heavier weight.
- Vary the surfaces down a long page: the page background, a band of `--color-surface-raised`, and one filled band of `--color-primary`, written in `--color-on-primary`, for the closing call to action. Sections divided by the same hairline and the same gap read as a template.
- Give one feature more room than the others: a wide lead block with the feature in use, then the smaller ones. Show a feature with a piece of the product, not with an icon and two lines.

### Hierarchy

- One element leads: the largest type, or the only filled button, or the only strong colour. Everything else is quieter than it.
- Build levels with size and weight together. Go from `--text-md` body to `--text-title` or `--text-headline` for a heading, not one step up. Three levels on a screen are enough: heading, body, secondary.
- Secondary text is `--color-text-muted`; hints and captions are `--color-text-subtle`. Do not make text quieter with opacity.
- One filled button (`--color-primary`) per task, not per page: a form, a dialog or a card with its own action has one, so a page of three separate forms has three. The actions beside it are outlined or text buttons. A view where every button is outlined has no lead, and neither has a view whose only filled button is disabled.
- In a row of a list, one thing leads (the name, at weight 600) and the rest is muted. Give the row what a person needs to act without opening it: the number, the amount, the status.

### Colour

- Surfaces are neutral: `--color-background` for the page, `--color-surface` for cards, fields and menus, `--color-surface-raised` for a surface on a surface.
- `--color-primary` is for the main action and the current item. It is not a decoration colour for headings, icons and borders.
- `--color-success`, `--color-warning`, `--color-error` and `--color-info` carry meaning only. Text on a filled colour is `--color-on-<name>`.
- Where the meaning is there, show it. A destructive action is `--color-error`: its button, and the heading or the border of the zone that holds it. A quiet danger zone is a mistake, in a monochrome language too.
- A status label (a badge or a chip) is told apart by its fill, so a list can be scanned: a light tint of the status colour, `color-mix(in oklch, var(--color-warning) 13%, var(--color-surface))`, with the words in `--color-text` and a small dot of the status colour. Or fill it with the status colour and write in `--color-on-<name>`. Do not write the words in the status colour on its own tint: that can fall below 4.5:1 on a raised or selected row.
- What cannot be chosen looks it. A class that is full, a product out of stock or a slot in the past is muted and says so in words; it is not styled like the ones beside it that can be picked. Scarcity is a meaning too: the last places take `--color-warning`.
- To derive a hover or pressed shade, mix tokens: `color-mix(in oklch, var(--color-primary) 88%, var(--color-background))`. Never type a new colour.
- No gradients on text, and no gradient backgrounds unless the language has one (Aurora's glow).

### Type

- Two families: `--font-display` for headings, `--font-ui` for the rest. `--font-data` is a third, for code and for dense tables of figures only. A time, a price or a count in ordinary interface text stays in `--font-ui`.
- Headings take `--weight-display` and `--tracking-display`, and `--leading-tight`. Body text is `--leading-normal`.
- Headings take `text-wrap: balance`, so a line does not end with one word alone on the next.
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
- Two or three items in a row (plans, figures) fill their container or sit centred as a group. An empty column beside them reads as a missing item.
- A list beside a detail pane shows one of the two at a time on a phone. Do not preselect a row there: a highlighted row with no detail on screen looks broken.
- Write for a 375px phone first, then widen. The page never scrolls sideways; rows of controls wrap.
- Nothing is cut off. A code sample or a wide table scrolls inside its own box (`overflow-x: auto`). An email address or a URL in a narrow column ends in an ellipsis (`overflow: hidden; text-overflow: ellipsis; white-space: nowrap`, with `min-width: 0` on its flex or grid parent) and is not broken in the middle of a word.
- Use logical properties (`margin-inline`, `padding-block`, `inset-inline-start`) so the page works right to left.

### Shape and depth

- Corners come from the language: `--radius-md` for buttons and fields, `--radius-lg` for cards, `--radius-xl` for dialogs, `--radius-full` for chips and avatars.
- A rounded box inside a rounded box takes a smaller radius: the outer radius minus the padding between them.
- Show depth with the surface steps first, a border second (`--color-border`), `--shadow` last and only for things that float: menus, dialogs, a raised card.

### States

Every interactive element has all of these before it is done:

- Hover, pressed (`:active`), keyboard focus (`:focus-visible`, a 2px outline in `--color-primary` with an offset) and disabled.
- A target at least `--control-md` tall, or 44px on a touch screen.
- Selected, where it can be: a different surface and a border in `--color-primary`, unmistakable in light and in dark. A faint tint alone disappears in dark.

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
