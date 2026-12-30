---
name: svelte-design
description: Design the interface of a Svelte 5 or SvelteKit app before and while you write it. Picks one design language, installs its tokens (colour, type, space, corners, motion, light and dark), and builds pages with a clear hierarchy, a real spacing rhythm and every state. Use it when you create or restyle a page, a component or a whole app in Svelte, when the user asks for a better looking, more polished or less generic UI, or asks for a theme, design tokens or dark mode.
license: MIT
---

# Svelte design

An interface looks generated when nobody decided anything: every size, colour and gap was picked on the spot, so nothing agrees with anything else. This skill makes the decisions once, writes them down as tokens, and then builds from the tokens only.

Work through the five steps in order. Reading the app, choosing the language and installing the tokens (step 1, question 3 of step 2, step 3) happen once for an app. The other questions of step 2, and steps 4 and 5, are for every page.

Change what was asked for. Asked for one page in an app that has others, build that page the way the others are built and leave them alone; if they have problems, say so in your answer instead of rewriting them. Restyle the whole app only when the user asks for that.

## 1. Read the app

Before any design decision, find out what the app already has.

- `@sveltier/ui` in `package.json`: the app has a design system. Use its components and the `--sv-*` variables of its theme pack, and follow `node_modules/@sveltier/ui/skills/sveltier/SKILL.md` and the app's `DESIGN.md`. Skip step 3; the rules of step 4 still apply.
- shadcn-svelte (a `components.json` at the root): read `references/shadcn-svelte.md` before anything else, and not the Tailwind file. Its components and its variables are the system: skip step 3, since the tokens are never installed beside them, and a language is set through its own variables. The rules of step 4 still apply, with its names.
- Another component library (not shadcn-svelte), or a file of CSS variables: that is the system. Follow it and extend it, and never add a second set of tokens beside it. Skip step 3, and question 3 of step 2 is answered: the language is the app's own. The rules of step 4 still apply, but the names are the app's. Where a rule below says `--color-primary` or `--space-21`, use the app's variable for the same job; a variable the app does not define gives no colour and no size, and no error. If the app has no variable for a job (a muted text colour, a raised surface), add one to its file, named the way its others are.
- Tailwind without it: read `references/tailwind.md` before anything else. It says when to follow the app's theme and when the tokens become the theme.
- Open two or three existing pages. Whatever they agree on (a page width, a way to title a section, a button style) is a convention: keep it.
- None of these, or only the styles a project template came with: set the system up now, with steps 2 and 3.

## 2. Decide before you write

Answer these four questions, in a line each, and put the answers in your reply before you build anything large. Do not wait for approval unless the user asked to see a plan first.

1. Who uses this screen, and what is the one thing they came to do?
2. Which single element is the most important on it? Exactly one.
3. Which design language is it in? Asked once: an app that has a system, or an earlier page, has answered it.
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

1. Copy `tokens/<language>.css` from this skill's folder to `src/lib/styles/tokens.css`, or to where the app keeps its global CSS.
2. Import it once, in the root layout, and set the page's base styles there. An app without SvelteKit imports it in its entry file (`src/main.js`) and sets the base styles in its root component:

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

   `#lib` works when `package.json` has `#lib/*` under `imports`, as a new SvelteKit 3 app does; SvelteKit 3 removed `$lib`. Write imports the way the app's own files do: `$lib/...` in a SvelteKit 2 app, a relative path where there is no alias.

3. Fonts: `references/languages.md` lists each language's packages and the lines that import them. They are new dependencies. Install them when the user asked for a whole design or agreed to them. Otherwise leave them out and name them in your answer: the fallback fonts in the tokens apply, and the layout still holds.

The file sets `color-scheme: light dark` and gives every colour a dark value, so the app follows the system from the first page. To let people choose, set `data-theme="light"` or `data-theme="dark"` on `<html>`. It ends with a rule that stops movement in CSS for people who ask their system for less of it; leave that rule in.

From here on, a colour, a font size, a gap, a radius or a duration that is not a token is a mistake. If a value is missing, add a token to the file, with a dark value if it is a colour; do not type the value into a component.

## 4. Build the page

Read the section of your language in `references/languages.md` first. Where its "Stay inside it" lines differ from a rule below, the language wins.

### Character

Restraint alone gives a correct page that could belong to anyone. Every page also needs what could only belong to this product. Decide it before the layout.

On every page:

- Name the product: an app has a header with its name or mark. Look at the app's layout first; if it has a header, leave it and do not add a second.
- Write the content of the real thing: plausible names, order numbers, prices, dates, and the words its audience uses. Never lorem ipsum, `Item 1` or `Jane Doe`.

On a landing page, which has to win someone over, also follow these. If the `svelte-showcase` skill is installed, read it before you build one: it has the field of colour the page opens on, the scale, the staging of the product and the atmosphere for each language. Where the two differ on the size of the heading or the colour of the closing band, that skill decides.

- Open with what the visitor gets, in the words they would use for their own problem. The name of the business is in the header; it is not the heading.
- Set the heading at `--text-display` in the display font, and let one phrase of it carry the emphasis: the italic of a serif, or a heavier weight.
- Give the first screen one action: a filled button at `--control-lg`, with nothing else beside the heading that asks for a click.
- Show the product under the first screen, or beside the heading: a large view of it built in markup, as wide as the content. Not a small card afloat in an empty half of the screen, and not a second heading that competes with the first.
- One route to each task. If the page ends in a form, every other button for that task scrolls to the form; do not build a second way to do the same thing higher up.
- Vary the surfaces down the page: the page background, a band of `--color-surface-raised`, and one filled band of `--color-primary`, written in `--color-on-primary`, for the closing call to action. A button on that band is inverted, `--color-on-primary` behind words in `--color-primary`, or it disappears. Sections divided by the same hairline and the same gap read as a template.
- Give one feature more room than the others: a wide lead block with the feature in use, then the smaller ones. Show a feature with a piece of the product, not with an icon and two lines.

A screen people work in (a list, a form, settings) takes none of the landing-page rules: no display heading, no bands, no hero.

### Hierarchy

- One element leads: the largest type, or the only filled button, or the only strong colour. Everything else is quieter than it.
- Build levels with size and weight together. Go from `--text-md` body to `--text-title` or `--text-headline` for a heading, not one step up. Three levels of text carry most screens: heading, body and secondary. Hints and captions are a fourth, quieter still.
- Secondary text is `--color-text-muted`; hints and captions are `--color-text-subtle`. Do not make text quieter with opacity.
- Quiet is not small and pale at once. What a person reads to decide (a description, a price, a time, the cells of a table) is `--text-md`, or `--text-sm` where the view is dense, in `--color-text` or `--color-text-muted`. `--text-xs` and `--color-text-subtle` are for a label of a few words, and never both on a sentence. If most of the text on a page is `--text-sm`, the page is set too small.
- One filled button (`--color-primary`) per task, not per page: a form, a dialog or a card with its own action has one, so a page of three separate forms has three. The actions beside it are outlined or text buttons. A view where every button is outlined has no lead, and neither has a view whose only filled button is disabled.
- In a row of a list, one thing leads (the name, at weight 600) and the rest is muted. Give the row what a person needs to act without opening it: the number, the amount, the status.
- The place where the task is finished (the order summary, the detail of the chosen row, the form) is the second thing the eye finds: a surface of its own with a border or `--shadow`, a heading, and its total or its button at full strength. Empty, it still looks like the place to be, and says what to do first. On a phone it comes straight after the choice that fills it, or stays on screen as a bar; it is not left under a long list.

### Colour

- Surfaces are neutral: `--color-background` for the page, `--color-surface` for cards, fields and menus, `--color-surface-raised` for a surface on a surface.
- `--color-primary` is for the main action and the current item. It is not a decoration colour for headings, icons and borders.
- `--color-success`, `--color-warning`, `--color-error` and `--color-info` carry meaning only. Text on a filled colour is `--color-on-<name>`.
- Where the meaning is there, show it. A destructive action is `--color-error`: its button, and the heading or the border of the zone that holds it. A quiet danger zone is a mistake, in a monochrome language too. The exception is an action repeated on every row of a list (remove, cancel): there it is a quiet text button, so a column of red does not outweigh the main action, and the colour comes with the confirmation.
- A status label (a badge or a chip) is told apart at a glance, so a list can be scanned by it. Give it a tint of the status colour, `color-mix(in oklch, var(--color-warning) 21%, var(--color-surface))`, a border of the same colour at about half strength, and the words in `--color-text`. Or fill it with the status colour and write in `--color-on-<name>`. A status that asks for action (overdue, failed, the last places) takes the filled form. A status with no colour of its own (a draft, an archived item) is an outline with no fill. Put two labels side by side, in light and in dark: if they differ only by a small dot, or a tint has gone grey on a dark surface, they are too alike. Do not write the words in the status colour on its own tint: that can fall below 4.5:1 on a raised or selected row.
- What cannot be chosen looks it. A class that is full, a product out of stock or a slot in the past is muted and says so in words; it is not styled like the ones beside it that can be picked. Scarcity is a meaning too: the last places take `--color-warning`.
- To derive a hover or pressed shade, mix tokens: `color-mix(in oklch, var(--color-primary) 88%, var(--color-background))`. Never type a new colour.
- No gradients on text, and no gradient backgrounds unless the language has one (Aurora's glow), or it is the one backdrop `svelte-showcase` puts behind the top of a landing page.
- `--color-field`, `--color-on-field` and `--color-field-accent` are the deep colour a page made to be looked at opens and closes on, the text on it, and the one phrase that stands out there (see `svelte-showcase`). A screen people work in never uses them.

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
- A rounded box inside a rounded box takes a smaller radius: the outer radius minus the padding between them, and `--radius-sm` where that would be less.
- A pill is for one line. Where `--radius-md` is a pill, a textarea or any box of several lines takes `--radius-lg`.
- Show depth with the surface steps first, a border second (`--color-border`), `--shadow` last and only for things that float: menus, dialogs, a raised card. `--shadow-lifted` is for the one large view a landing page puts on show, and for its main button while the pointer is on it, and nothing else.

### States

Every interactive element has all of these before it is done:

- Hover, pressed (`:active`), keyboard focus (`:focus-visible`, a 2px outline in `--color-primary` with an offset) and disabled.
- A height from the tokens: `--control-md`, or `--control-sm` in a dense table or toolbar. On a touch screen (`@media (pointer: coarse)`) the area that takes the tap is at least 44px each way.
- An action that cannot be undone keeps its word at every width: never an icon alone.
- Selected, where it can be: a different surface and a border in `--color-primary`, unmistakable in light and in dark. A faint tint alone disappears in dark.
- A look that says it can be chosen before the pointer is on it. A row or a card that opens something has a border or a surface of its own, or ends in a chevron or a button; hover alone does not show on a touch screen.

Every view that shows data has an answer for each of these:

- Loading: a skeleton in the shape of the content, not a spinner in the middle of the page.
- Empty: one line that says what would be here, and the action that fills it.
- Error: what happened and what to do, next to where it happened.

A view that fetches nothing, because its data is in the file, has no loading and no error to build. It still needs the empty state wherever a filter or a search can leave nothing to show.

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

### What gives a generated page away

If the page has one of these, it was not designed. Do not build it, and remove it where you find it in what you were asked to change.

- A purple-to-blue gradient, gradient text, or a glow behind a heading or a card. (Aurora's one glow sits behind the whole page.)
- Everything centred: heading, paragraph, buttons, every section.
- Three or four identical cards in a row, each with an icon, a heading and two lines.
- A small pill badge above the main heading.
- Emoji used as icons.
- The same large radius and the same shadow on every box.
- A coloured bar down the start edge of a card to make it look important.
- Bright, saturated colours on a dark background.
- Grey text made by lowering opacity, and body text below `--text-sm`.
- Every gap the same size.

## 5. Check the page

You cannot see what you built unless you look, so look.

1. If the `svelte-ui-review` skill is installed, run its scan on the whole source folder (`node <its folder>/scripts/scan.mjs src`) and fix what it reports in the files you wrote or changed. It reads CSS and markup; it does not judge utility classes such as `bg-zinc-900`, so check those against the theme yourself.
2. Run the app's own check (the `check` script in `package.json`, which runs `svelte-check`) and fix every error and accessibility warning in your files. If the app has no such script, build it.
3. With a browser tool, open the page at 375px and at 1440px, in light and in dark, and stop any server you started when you are done. Without one, say in your answer that the page was not looked at.
4. Look at the screenshot for three seconds: is the most important element of step 2 the first thing you see? Without a screenshot, answer from the code: which element has the largest type, and which the only filled button? If it is not the one from step 2, the hierarchy is wrong; fix that before anything else.
5. Go through the page with the keyboard only: every control is reachable, shows where the focus is, and works. Without a browser, read the markup for it: every action is a `<button>` or an `<a href>`, and every one has a `:focus-visible` style.
6. Read the list above, "What gives a generated page away", against the page.
