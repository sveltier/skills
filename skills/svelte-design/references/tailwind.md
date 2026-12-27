# With Tailwind CSS 4

In an app that styles with utility classes, keep doing so. The tokens become the Tailwind theme, so the utilities read them.

## Set up

1. Copy `tokens/<language>.css` into the app's main stylesheet, below `@import 'tailwindcss';`.
2. Change the first `:root {` of the copied block to `@theme static {`, and move its `color-scheme` line into a rule of its own. `static` keeps every token in the output, also the ones no utility uses, so a component's own `<style>` can read them. Leave the two dark blocks below it as they are: they override the same variables.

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

## Rules

- Colours come from the theme only: `bg-surface`, never `bg-zinc-900`, `text-gray-500` or `bg-[#0f172a]`. The default palette and arbitrary colours do not follow the theme or dark mode.
- Do not write `dark:` variants for colours. The tokens already change value in dark.
- Space comes from the scale: `gap-(--space-13)`, not `gap-3` or `gap-[14px]`.
- In an app that already has pages built on Tailwind's default spacing, leave those pages as they are and use the scale for what you build or rework.
