# With Tailwind CSS 4

In an app that styles with utility classes, keep doing so. First decide which of two cases this is.

## The app already has a theme

It has an `@theme` block with its own colours, or pages built on Tailwind's palette (`bg-zinc-900`, `text-gray-500`) and its default sizes. That is the system: follow it.

- Do not install the tokens. The names `--text-sm`, `--radius-md` and `--color-*` are Tailwind's own: installing over them changes the size of every `text-sm` and the corners of every `rounded-md` on the pages that exist.
- Build with the utilities the other pages use. The rules of step 4 still hold; where they name a token, use the app's utility for the same job (its muted text colour, its card radius, its page gap).
- An app that sets dark mode with a class (`dark:` variants and `.dark` on `<html>`) keeps doing that: write the `dark:` variant beside each colour, as its pages do.
- If the user asks for the whole app to be restyled, that is the next case, and every page has to be gone through afterwards.

## The app has no theme yet

A new app, or one that only has `@import 'tailwindcss';`. The tokens become the Tailwind theme, so the utilities read them.

1. Copy `tokens/<language>.css` into the app's main stylesheet, below `@import 'tailwindcss';`.
2. Change the first `:root {` of the copied block to `@theme static {`, and move its `color-scheme` line into a rule of its own. `static` keeps every token in the output, also the ones no utility uses, so a component's own `<style>` can read them. Leave the three blocks below it as they are: the two dark blocks override the same variables, and the last one stops movement for people who ask for less of it.

```css
@import 'tailwindcss';

:root {
	color-scheme: light dark;
}

@theme static {
	--color-background: oklch(0.985 0.002 260);
	--color-surface: oklch(1 0 0);
	--color-text: oklch(0.21 0.006 260);
	/* … the rest of the light block … */
}

@media (prefers-color-scheme: dark) {
	:root:not([data-theme='light']) {
		--color-background: oklch(0.155 0.003 260);
		/* … */
	}
}

/* … the [data-theme='dark'] block and the prefers-reduced-motion block, unchanged … */
```

## What you get

Variables in Tailwind's own namespaces become utilities:

| Tokens | Utilities |
| --- | --- |
| `--color-*` | `bg-surface`, `text-text-muted`, `border-border`, `bg-primary text-on-primary` |
| `--font-*` | `font-display`, `font-ui`, `font-data` |
| `--text-*` | `text-sm`, `text-title`, `text-headline`. A name Tailwind also has (`text-sm`, `text-lg`) takes the token's size and keeps Tailwind's line height, so set the leading with it: `text-sm leading-normal`. Tailwind's other sizes (`text-base`, `text-2xl`) still exist: do not use them. |
| `--leading-*`, `--tracking-*` | `leading-tight`, `leading-normal`, `tracking-display`, `tracking-label` |
| `--radius-*` | `rounded-md`, `rounded-lg`, `rounded-full` |

The other tokens are read with the variable shorthand:

| Tokens | Utilities |
| --- | --- |
| `--space-*` | `p-(--space-21)`, `gap-(--space-8)`, `mt-(--space-34)` |
| `--control-*` | `h-(--control-md)` |
| `--shadow` | `shadow-(--shadow)` |
| `--duration-*`, `--ease` | `duration-(--duration-fast) ease-(--ease)` |
| `--weight-display`, `--transform-label`, `--transform-button` | `font-(--weight-display)`, `[text-transform:var(--transform-label)]` |

## Rules

These are for an app whose theme is the tokens.

- Colours come from the theme only: `bg-surface`, never `bg-zinc-900`, `text-gray-500` or `bg-[#0f172a]`. The default palette and arbitrary colours do not follow the theme or dark mode.
- Do not write `dark:` variants for colours. The tokens already change value in dark.
- Name the properties a transition covers: `transition-colors`, `transition-opacity`, `transition-transform`. Never `transition-all`.
- Space comes from the scale: `gap-(--space-13)`, not `gap-3` or `gap-[14px]`.
- Tailwind's default spacing (`p-4`, `gap-6`) still works beside the scale. Do not use it in what you build.
