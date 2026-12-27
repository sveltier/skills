# The five design languages

Each language is a complete set of decisions: colour, type, corners, depth and motion, in light and dark. Its values are in `tokens/<name>.css`. This page says what each one is for and how it should feel, so you can choose one and stay inside it.

All five share the same type scale (powers of the golden ratio), the same space scale (Fibonacci) and the same control heights, so a layout built in one keeps its proportions in another.

Fonts are not part of the tokens. Install the packages named below and import them in the root layout, above the tokens:

```svelte
<script>
	import '@fontsource-variable/geist';
	import '@fontsource-variable/geist-mono';
	import '$lib/styles/tokens.css';
	let { children } = $props();
</script>

{@render children()}
```

## Monolith

Quiet and precise. The interface is monochrome: actions are ink-black in light and near-white in dark, and colour appears only where it means something (a success, an error, a rise, a fall).

- Suits: SaaS, dashboards, developer and productivity tools. The one to start with.
- Type: Geist for everything, Geist Mono for figures. Tight, confident headings at weight 600.
- Shape and depth: soft 5 to 21px corners, low layered shadows, borders you barely see.
- Motion: crisp and short, 144 to 377ms.
- Fonts: `npm install @fontsource-variable/geist @fontsource-variable/geist-mono`
- Stay inside it: no accent colour. If something needs to stand out, make it larger or heavier, or give it the one filled button.

## Heritage

Editorial and established. Ivory paper, Oxford navy for text and actions, brass as the accent in dark. It reads like a well-set printed page.

- Suits: wealth and advice, publishing, legal, premium commerce.
- Type: Instrument Serif for headings at regular weight, Instrument Sans for the interface, IBM Plex Mono for data. Field labels are small capitals with wide tracking (`--transform-label`).
- Shape and depth: crisp 2 to 5px corners, hairline rules between sections, almost no shadow. Separate with lines and space, not boxes.
- Motion: calm and weighted, 233 to 610ms, a long damped ease.
- Fonts: `npm install @fontsource/instrument-serif @fontsource-variable/instrument-sans @fontsource/ibm-plex-mono`
- Stay inside it: serif for headings only, never for controls. No rounded cards, no bright fills.

## Aurora

Modern depth, dark first. Panels sit over a soft iris and mint glow; corners are large and the primary colour is a clear violet.

- Suits: consumer apps, AI and creative tools, mobile-first products.
- Type: Manrope for headings and interface, JetBrains Mono for figures. Bold, rounded headings.
- Shape and depth: generous 8 to 34px corners, translucent surfaces with a backdrop blur where they float, deep soft shadows.
- Motion: fluid, 144 to 377ms, an expressive ease-out.
- Fonts: `npm install @fontsource-variable/manrope @fontsource-variable/jetbrains-mono`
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

- Stay inside it: this is the only language with a glow, and it belongs behind the page, once. Do not add gradients to text, buttons or borders. Keep the status colours as muted as the tokens make them.

## Maison

Couture restraint. Black and off-white, one Bordeaux accent, and nothing that is not needed.

- Suits: fashion and beauty, hospitality, private clubs, high-end retail.
- Type: Cormorant Garamond for headings, Jost for the interface, DM Mono for data. Field labels and buttons are wide-tracked capitals (`--transform-label`, `--transform-button`).
- Shape and depth: square corners everywhere (every radius is 0), crisp hairlines, flat surfaces with no shadow.
- Motion: slow and composed, 233 to 610ms, a gentle ease-in-out.
- Fonts: `npm install @fontsource-variable/cormorant-garamond @fontsource-variable/jost @fontsource/dm-mono`
- Stay inside it: generous white space does the work. The accent appears once per view. No rounded shape anywhere, avatars included.

## Milano

Warm and tactile. Cashmere cream, espresso brown and Siena terracotta; controls are pills and cards are softly rounded.

- Suits: lifestyle and design brands, food and travel, boutique finance, marketplaces.
- Type: Bodoni Moda for headings, Titillium Web for the interface, IBM Plex Mono for data.
- Shape and depth: pill-shaped buttons and fields (`--radius-md` is 999px), 13 to 21px cards, warm diffused shadows.
- Motion: lively, 144 to 377ms, with a light overshoot on parts that move.
- Fonts: `npm install @fontsource-variable/bodoni-moda @fontsource/titillium-web @fontsource/ibm-plex-mono`
- Stay inside it: the high-contrast serif is for headings of `--text-title` and larger; below that it gets hard to read. Keep surfaces warm: no pure white, no cool grey.

## Changing a language

A product with its own brand colour changes `--color-primary` and `--color-on-primary`, in light and in dark, and checks that the text on it keeps a contrast of at least 4.5 to 1. Change the fonts by editing the three `--font-*` tokens. Leave the scales alone: the type sizes, the space steps and the control heights are what keep the proportions.
