# With shadcn-svelte

An app uses shadcn-svelte when it has a `components.json` at its root whose `$schema` is on `shadcn-svelte.com`. Its components are source files in the app, in the folder that `aliases.ui` names (often `src/lib/components/ui`), and its theme is in the stylesheet that `tailwind.css` names.

In such an app the components and the theme are the design system. This file says how the steps of the skill are carried out with them: which design language, what leads on a page, how it is spaced.

If the agent also has shadcn-svelte's own skill (a `shadcn-svelte` folder among its skills), follow it for how a component is imported, composed and added; the steps below for a component the CLI asks to overwrite hold as well, since they put back every file that changed. When the user brings a specification of their own (a `DESIGN.md`, a brand), that skill's way of applying it holds, corners and component files included. A design language of this skill is set the way this file says.

This file is for an app on Tailwind CSS 4, whose stylesheet has an `@theme inline` block. An app without that block is on Tailwind CSS 3 and is not covered: build from its components and the classes its pages use, and tell the user that the design languages were not applied.

## Never install the tokens here

Do not copy `tokens/<language>.css` into this app, and skip step 3 of the skill. Its theme already has `--color-background`, `--color-primary`, `--color-border` and `--radius-md`, with its own values, and its components are drawn with them: a second definition changes their colours and corners, in places that are hard to foresee. The app's own variables do the job of the tokens.

## Its components first

1. List the folder of `aliases.ui`. For anything it holds (a button, a field, a card, a badge, a dialog, a table), use the component. Do not write a styled `<button>` or a `<div>` that looks like a card beside them.
2. A component the page needs and the folder does not hold is added with its CLI, run with the app's package runner: `pnpm dlx shadcn-svelte@latest add tabs -y` (`npx`, `bunx --bun`). Without `-y` it waits for an answer and adds nothing. It writes source into the app; say in your answer what you added.
3. Many components bring others with them (a dialog brings the button), and when one of those is already in the folder the CLI stops to ask about overwriting it, and adds nothing. Get through like this, and only like this: make sure the folder of `aliases.ui` has no uncommitted change (`git status`), run the command again with `-y -o`, then look at `git diff --stat` for that folder and put back every file that was there before and changed (`git checkout -- <file>`). The app's own changes to its components are in those files. In an app without git, copy the folder aside first and copy those files back.
4. Import the way an existing page does, through the alias in `aliases.ui`. One part: `import { Button } from '$lib/components/ui/button/index.js';`. Several parts: `import * as Card from '$lib/components/ui/card/index.js';`, then `Card.Root`, `Card.Header`, `Card.Title`, `Card.Content`. An app whose alias is `#lib` writes `#lib` there.
5. `class` on a component is for where it sits: a width, a margin, a place in a grid. Do not pass colours, type or corners through it. What a component should look like everywhere is changed in its file; a look some of them need is a variant there. A status label is such a look: give the badge's file a variant for each status the page shows.

The rules of step 4 are met with the variants: the one filled button of a task is `<Button>`, the actions beside it are `variant="outline"` or `variant="ghost"`, and a destructive one is `variant="destructive"`. The components are smaller than the control sizes of the tokens; leave their heights as they are. One size does go through `class`: on a touch screen the 44px that a tap needs still holds, as `pointer-coarse:min-h-11` on a button or a field, and `pointer-coarse:size-11` on a button that is only an icon.

### On a filled band

A band filled with `bg-primary`, with `bg-field`, or with the text colour (`bg-foreground text-background`, the ink band of a language that keeps its accent for one thing) is the one place where the variants are not used as they are. They are made for a page or a card: here the filled button is the colour of the band or close to it, and `outline`, `ghost` and `link` take their colours from the page, not from the band.

- The button of the band takes the band's colours turned round, through `class`, here and only here: `class="bg-primary-foreground text-primary hover:bg-primary-foreground/90"` on `bg-primary`, `class="bg-field-foreground text-field hover:bg-field-foreground/90"` on `bg-field`, `class="bg-background text-foreground hover:bg-background/90"` on `bg-foreground`.
- A second action on the band is a plain underlined `<a>` in the band's text colour.
- A field does not sit straight on the band: its edge and its placeholder are made for a page or a card. Put the form in a card on the band (`Card.Root`, or a block with `bg-card text-card-foreground`).

## Its variables are the tokens

Where a rule of the skill, or a recipe of another skill, names a token, write the app's name for the same job: the utility in markup, the variable in a `<style>` block. A token name that the app does not define gives no colour and no size, and no error.

| The rule says | In markup | In a `<style>` block |
| --- | --- | --- |
| `--color-background` | `bg-background` | `var(--background)` |
| `--color-surface` | `bg-card`, and `bg-popover` for a layer that floats | `var(--card)`, `var(--popover)` |
| `--color-surface-raised` | `bg-muted` | `var(--muted)` |
| `--color-text` | `text-foreground` | `var(--foreground)` |
| `--color-text-muted` | `text-muted-foreground` | `var(--muted-foreground)` |
| `--color-text-subtle` | `text-subtle-foreground` where the theme has it, otherwise `text-muted-foreground` | `var(--subtle-foreground)` where the theme has it, otherwise `var(--muted-foreground)` |
| `--color-primary`, `--color-on-primary` | `bg-primary text-primary-foreground` | `var(--primary)`, `var(--primary-foreground)` |
| `--color-error`, `--color-on-error` | `text-destructive`, `border-destructive`, the destructive variants; `bg-destructive text-destructive-foreground` where the theme has the second | `var(--destructive)`, and `var(--destructive-foreground)` where the theme has it |
| `--color-success`, `--color-warning`, `--color-info`, and `--color-on-success` and the like | `bg-warning text-warning-foreground` and the like, once the theme has them (see below) | `var(--warning)`, `var(--warning-foreground)` |
| `--color-border`, `--color-border-strong`, `--color-border-soft` | `border-border`, `border-input`, and `border-border-soft` where the theme has it | `var(--border)`, `var(--input)`, and `var(--border-soft)` where the theme has it |
| `--color-field`, `--color-on-field`, `--color-field-accent` | `bg-field text-field-foreground`, `text-field-accent`, once the theme has them | `var(--field)`, `var(--field-foreground)`, `var(--field-accent)` |
| a tint of a status colour | `bg-warning/20 border-warning/50 text-foreground` | `color-mix(in oklch, var(--warning) 21%, var(--card))` |
| `--radius-sm`, `--radius-md`, `--radius-lg`, `--radius-xl` | the class the app's components use: read it in the button's file for a control and in the card's file for a card | `calc(var(--radius) * 0.6)`, `var(--radius)`, `calc(var(--radius) * 1.4)`, `calc(var(--radius) * 1.8)` |
| `--radius-full` | `rounded-(--radius-full)` where the theme has it (a language may have no round shape at all), otherwise `rounded-full` | `var(--radius-full)` where the theme has it, otherwise `999px` |
| `--text-xs`, `--text-sm`, `--text-md`, `--text-lg`, `--text-xl` | `text-xs`, `text-sm`, `text-base`, `text-lg`, `text-xl` | `0.75rem`, `0.875rem`, `1rem`, `1.125rem`, `1.25rem` |
| `--leading-tight`, `--leading-snug`, `--leading-normal` | `leading-[1.1278]`, `leading-[1.272]`, `leading-[1.618]` | `1.1278`, `1.272`, `1.618` |

A job the theme has no variable for gets one, in three places of its stylesheet: the value in `:root`, the dark value in `.dark`, and the name in `@theme inline`. Then `bg-warning` and `text-warning-foreground` exist.

```css
:root {
	--warning: oklch(0.5 0.12 65);
	--warning-foreground: oklch(0.985 0.005 65);
}

.dark {
	--warning: oklch(0.8 0.12 75);
	--warning-foreground: oklch(0.2 0.03 75);
}

@theme inline {
	--color-warning: var(--warning);
	--color-warning-foreground: var(--warning-foreground);
}
```

Do not name a new size `--text-…` in the theme. The helper the components merge their classes with reads an unknown `text-…` class as a colour, and drops it or the colour beside it. A heading size is a `type-…` utility, as in the files below.

The other tokens (space, durations, the heading sizes, the shadows) have no counterpart in such a theme. Which names to write for them depends on the case, below.

## Dark

Dark is the class `dark` on `<html>`, not the system setting and not `data-theme`. The variables change value under it, so a colour utility needs no `dark:` variant: never write one for a colour.

The class is set by the package `mode-watcher`: `import { ModeWatcher } from 'mode-watcher';` and `<ModeWatcher />` in the root layout follow the system and remember a choice. An app without it is light only. It is a new dependency: add it when the user asked for dark mode or for a whole design, and otherwise say in your answer that the app has no dark mode.

## Which of two cases

### The app has pages

Follow its theme as it is. Leave the values in `:root` and `.dark` alone; add only the variables a job is missing. Build the new page from the components and the utilities the other pages use, and carry out steps 2, 4 and 5 with the table above. Question 3 of step 2 is answered: the language is the app's own.

The tokens without a counterpart take Tailwind's scale here, as the other pages do:

- Space: the nearest steps to 8, 13, 21, 34, 55, 89 and 144 are `2`, `3`, `5`, `8`, `14`, `22` and `36`, as in `gap-5`, `p-8`, `mt-14`. In a `<style>` block that is `calc(var(--spacing) * 5)`.
- Headings: the classes the app's headings use.
- Movement: `duration-150`, `duration-200` or `duration-300`, and `duration-500` for a whole section, each with `ease-out`; in a `<style>` block the same in milliseconds.
- Shadows: `shadow-sm` for a surface that floats and `shadow-md` for one that is lifted, or the ones the app's pages use.
- Fonts: `font-sans`, and `font-mono` for figures in columns. A display face, capitals, and a display weight or spacing only where the app's own headings and labels have them.
- Control heights: the sizes of the components.

### A new app, or the whole app is to be restyled

A new app has `components.json`, the stylesheet the CLI wrote, and no pages of its own. Choose the language in step 2 as always, then set it through the app's own variables, so every component takes it.

`tokens/shadcn-svelte/<language>.css` holds the language in those variables. Put it into the app's stylesheet part by part:

1. `:root` and `.dark`: for each variable the file sets, replace the line of that name in the stylesheet's block, and add the lines the stylesheet does not have. Leave every other line where it is: the chart colours, and anything the app added.
2. `@theme inline`: replace the `--font-…` lines of the stylesheet's block with the file's, and add its other lines. Leave the `--radius-…` lines: they are multiples of `--radius`, which the file set in `:root`, and they are how the style of the app shapes each component.
3. Everything below the file's `@theme inline` block goes at the end of the stylesheet, unchanged: the `type-…` utilities, the rules for keyboard focus, and the rule that stops movement for people who ask their system for less of it.
4. Fonts: the packages of the language are in `references/languages.md`. Install them under the conditions of step 3 of the skill, and load them with `@import` lines at the top of the stylesheet, below `@import 'tailwindcss';`, where the CLI put its own. If the font the CLI imported is not one of the language's, take its `@import` out and remove its package.
5. Capitals, where the language sets them (`--transform-label` or `--transform-button` in its file is `uppercase`): add `[text-transform:var(--transform-label)] tracking-(--tracking-label)` to the classes in the label's file, and `[text-transform:var(--transform-button)]` to the base classes in the button's file. Do it whenever one of the two files is added or added again, with or without `-o`; in an app that has neither yet, when it gets them.

Apart from part 5, setting a language changes no component file. The language reaches the colours of the components, their type and the size of their corners. A shape a component fixes for itself stays the style's own: a round switch, the heights of the controls, and corners that are not pills where the language has pill controls. Do not rewrite the components to change that unless the user asks.

After this, the theme has more to build with:

- `type-display`, `type-headline` and `type-title` for headings. Each carries the display face, its size, weight, line height and spacing: put no class for a size, a weight, a line height or a spacing beside it. That counts the classes a component has already: on `Card.Title` or `Dialog.Title` the component's own size and weight win, so set such a heading in a plain heading element, or change the title's file. `font-display` is the face alone.
- `text-subtle-foreground`, `border-border-soft`, the status colours and the field colours of the table.
- The tokens without a counterpart under their own names, read with Tailwind's shorthand for a variable in markup and with `var()` in a `<style>` block: `gap-(--space-21)`, `p-(--space-34)`, `shadow-(--shadow)`, `duration-(--duration-fast) ease-(--ease)`, `var(--space-55)`, `var(--text-display)`, `var(--weight-display)`, `var(--tracking-label)`, `var(--transform-label)`. Space comes from that scale in what you build; the components keep their own.

What was measured, and what was not:

- The files were made for the style `nova` (`style` in `components.json`) and measured on it: every text of its components against what is behind it, at rest, in light and in dark, and the focus line. `vega` has the same colours and tints, with taller controls and their corners at 0.8 of `--radius`.
- The destructive colour is the error colour of the language moved a little in lightness (by 0.06 at most), so that it reads on the tint of itself that the components put behind it.
- Under the pointer the style makes a button's fill weaker or its tint stronger. With these colours that brings a destructive button on a card or a muted band in dark, and the filled button of Aurora and Milano in light, to about 4 to 1, under the 4.5 that text needs. It is left.
- With any other style, say in your answer that the language was not measured on it, and look in the browser at three things: the corners (a style may draw every one as a pill, or none), a field with its placeholder, and the destructive button in dark. Report what does not read; do not patch the component files for it.

Asked to restyle an app that has pages, go through every page afterwards: a colour from Tailwind's palette (`bg-zinc-900`, `text-gray-500`) or a typed one (`bg-[#0f172a]`) does not follow the theme, and is replaced by the theme's utility for the job.

Setting shadcn-svelte up in an app that does not have it is the user's decision: do it only when they ask for it, and then this case applies. Its `init` asks questions that a shell without a person cannot answer; it runs through only when the style, the stylesheet, the five aliases and `--reinstall` are all given (the app has no components yet, so nothing is reinstalled): `pnpm dlx shadcn-svelte@latest init --reinstall --preset nova --css src/routes/layout.css --lib-alias '$lib' --components-alias '$lib/components' --utils-alias '$lib/utils' --hooks-alias '$lib/hooks' --ui-alias '$lib/components/ui'`, with the style the user named in place of `nova` and the app's own stylesheet. A SvelteKit 3 app has the alias `#lib` and no `$lib`: write `#lib` in all five. It changes the stylesheet: read it first, and see afterwards that what the app needs is still there.

## Rules

- Colours come from the theme: `bg-card`, `text-muted-foreground`, `border-border`. Never Tailwind's palette, never a typed colour.
- No `dark:` variant for a colour.
- A component the folder has is used, not rebuilt.
- Space between elements is `gap-…` on a flex or grid parent.
- Name what a transition covers in what you write: `transition-colors`, `transition-opacity`, `transition-transform`. Never `transition-all`.
- Do not add `outline-none` to anything a person can reach with the keyboard.
- The folder of `aliases.ui` is the library's source. When `svelte-ui-review` scans the app, a finding in that folder is not yours to fix: leave the file alone, and report it only when the user asked for a review.
