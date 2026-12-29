# The five design languages

Each language is a complete set of decisions: colour, type, corners, depth and motion, in light and dark. Its values are in `tokens/<name>.css`. This page says what each one is for and how it should feel, so you can choose one and stay inside it. Read the section of your language before you build a page: where its "Stay inside it" lines differ from a general rule of the skill, the language wins.

All five share the same type scale (powers of the golden ratio), the same space scale (Fibonacci) and the same control heights, so a layout built in one keeps its proportions in another.

## Fonts

Fonts are not part of the tokens. Each language names its packages and the lines that load them. Install the packages with the app's package manager (the lock file says which: `pnpm add`, `npm install`, `yarn add`, `bun add`), and put the imports in the file that imports the tokens, above them:

```svelte
<script>
	import '@fontsource-variable/geist';
	import '@fontsource-variable/geist-mono';
	import '#lib/styles/tokens.css';
	let { children } = $props();
</script>

{@render children()}
```

A variable package (`@fontsource-variable/…`) holds every weight in one file. A static package (`@fontsource/…`) has one file for each weight, and its bare import loads weight 400 only: import each weight the page uses, as listed. A weight that was not loaded is drawn by the browser as a smeared copy of another. Italics are separate files in both kinds.

Without the packages the fallback fonts in the tokens apply, and the layout still holds.

## Monolith

Quiet and precise. The interface is monochrome: actions are ink-black in light and near-white in dark, and colour appears only where it means something (a success, an error, a rise, a fall).

- Suits: SaaS, dashboards, developer and productivity tools.
- Type: Geist for everything, Geist Mono for figures. Tight, confident headings at weight 600.
- Shape and depth: soft 5 to 21px corners, low layered shadows, borders you barely see.
- Motion: crisp and short, 144 to 377ms.
- Fonts: packages `@fontsource-variable/geist` and `@fontsource-variable/geist-mono`, imported by those names.
- Stay inside it: no accent colour. If something needs to stand out, make it larger or heavier, or give it the one filled button.

## Heritage

Editorial and established. Ivory paper, Oxford navy for text and actions, brass as the accent in dark. It reads like a well-set printed page.

- Suits: finance and advice, publishing, research and education, legal, premium commerce.
- Type: Instrument Serif for headings at regular weight, Instrument Sans for the interface, IBM Plex Mono for data. Field labels are small capitals with wide tracking (`--transform-label`).
- Shape and depth: crisp 2 to 5px corners, hairline rules between sections, almost no shadow. Separate with lines and space, not boxes.
- Motion: calm and weighted, 233 to 610ms, a long damped ease.
- Fonts: packages `@fontsource/instrument-serif`, `@fontsource-variable/instrument-sans` and `@fontsource/ibm-plex-mono`. Import `@fontsource/instrument-serif/400.css`, `@fontsource/instrument-serif/400-italic.css`, `@fontsource-variable/instrument-sans` and `@fontsource/ibm-plex-mono/400.css`. The serif has one weight: never set it bold.
- Stay inside it: serif for headings only, never for controls. No rounded cards, no bright fills.

## Aurora

Modern depth, dark first. Panels sit over a soft iris and mint glow; corners are large and the primary colour is a clear violet.

- Suits: consumer apps, AI and creative tools, mobile-first products.
- Type: Manrope for headings and interface, JetBrains Mono for figures. Bold, rounded headings.
- Shape and depth: generous 8 to 34px corners, translucent surfaces with a backdrop blur where they float, deep soft shadows.
- Motion: fluid, 144 to 377ms, an expressive ease-out.
- Fonts: packages `@fontsource-variable/manrope` and `@fontsource-variable/jetbrains-mono`, imported by those names.
- The glow and the frost are made from the tokens, not from new colours:

```css
body {
	background:
		radial-gradient(60% 50% at 50% 0%, color-mix(in oklch, var(--color-primary) 21%, transparent), transparent),
		var(--color-background);
}
.floating {
	background: color-mix(in oklch, var(--color-surface) 72%, transparent);
	backdrop-filter: blur(18px);
}
```

- Stay inside it: this is the only language with a glow, and it belongs behind the page, once, not behind a heading or a card. Do not add gradients to text, buttons or borders. Keep the status colours as muted as the tokens make them.

## Maison

Couture restraint. Black and off-white, one Bordeaux accent, and nothing that is not needed.

- Suits: fashion and beauty, hospitality, high-end retail.
- Type: Cormorant Garamond for headings, Jost for the interface, DM Mono for data. Field labels and buttons are wide-tracked capitals (`--transform-label`, `--transform-button`).
- Shape and depth: square corners everywhere (every radius is 0), crisp hairlines, flat surfaces with no shadow.
- Motion: slow and composed, 233 to 610ms, a gentle ease-in-out.
- Fonts: packages `@fontsource-variable/cormorant-garamond`, `@fontsource-variable/jost` and `@fontsource/dm-mono`. Import `@fontsource-variable/cormorant-garamond`, `@fontsource-variable/cormorant-garamond/wght-italic.css` when a heading uses the italic, `@fontsource-variable/jost` and `@fontsource/dm-mono/400.css`.
- Stay inside it: generous white space does the work. The Bordeaux is `--color-primary`, and it is rare: the filled button of the task, the current item and the focus ring. Nothing else takes it: no coloured heading, link, icon or border. A filled band on a landing page is ink, `--color-text` behind words in `--color-background`, not Bordeaux. No rounded shape anywhere, avatars included.

## Milano

Warm and tactile. Cashmere cream, espresso brown and Siena terracotta; controls are pills and cards are softly rounded.

- Suits: lifestyle and design brands, food and travel, marketplaces.
- Type: Bodoni Moda for headings, Titillium Web for the interface, IBM Plex Mono for data.
- Shape and depth: pill-shaped buttons and fields (`--radius-md` is 999px), 13 to 21px cards, warm diffused shadows.
- Motion: lively, 144 to 377ms, with a light overshoot on parts that move.
- Fonts: packages `@fontsource-variable/bodoni-moda`, `@fontsource/titillium-web` and `@fontsource/ibm-plex-mono`. Import `@fontsource-variable/bodoni-moda`, `@fontsource-variable/bodoni-moda/wght-italic.css` when a heading uses the italic, `@fontsource/titillium-web/400.css`, `@fontsource/titillium-web/600.css` and `@fontsource/ibm-plex-mono/400.css`. Titillium Web has no weight 500: set emphasis in the interface at 600.
- Stay inside it: the high-contrast serif is for headings of `--text-title` and larger; below that it gets hard to read, so a smaller heading (the title of a card, of a row) is `--font-ui` at weight 600. A pill is for one line: a textarea, or any box taller than `--control-lg`, takes `--radius-lg`. Keep surfaces warm: no pure white, no cool grey.

## Changing a language

A product with its own brand colour changes `--color-primary` and `--color-on-primary`, in light and in dark, and checks that the text on it keeps a contrast of at least 4.5 to 1. Change the fonts by editing the three `--font-*` tokens. Leave the scales alone: the type sizes, the space steps and the control heights are what keep the proportions.
