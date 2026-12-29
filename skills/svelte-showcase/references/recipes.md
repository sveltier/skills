# Showcase recipes

Working code for the parts `SKILL.md` describes. Every value is a token of `svelte-design`; in an app with its own design system, put the app's variables in their place. The recipes need Svelte 5.29 or later.

Keep the shared parts together, in `src/lib/showcase/`. The imports below are written with `#lib`, which a new SvelteKit 3 app has; write them the way the app's own files do.

## The first screen

The header, the poster heading, the introduction, the one button and the stage, all on the field, with the atmosphere behind them. This is the composition for a wide stage: the heading above, the stage under it, hanging over the edge of the field. `InboxView` stands for the view of the product you built; the name of the product, the words and the label are examples.

```svelte
<script>
	import Backdrop from '#lib/showcase/Backdrop.svelte';
	import Stage from '#lib/showcase/Stage.svelte';
	import InboxView from '#lib/InboxView.svelte';
</script>

<div class="top">
	<Backdrop kind="grid" />
	<header>
		<a class="mark" href="/">Relay</a>
		<nav aria-label="Main">
			<a href="/pricing">Pricing</a>
			<a href="/sign-in">Sign in</a>
		</nav>
	</header>
	<section class="pitch">
		<h1 class="poster" style:--i={0}>Every customer email, <em>answered once,</em> by the right person.</h1>
		<p class="lede" style:--i={1}>
			Relay turns the address your whole team shares into one calm inbox: who is on it, what was promised, and what
			is still waiting.
		</p>
		<p class="act" style:--i={2}>
			<a class="cta" href="/start">Start a shared inbox <span aria-hidden="true">→</span></a>
			<span>Free for three people.</span>
		</p>
	</section>
	<div class="show" style:--i={3}>
		<Stage label="The Relay inbox: a list of conversations, each with an owner" title="relay.app / mine">
			<InboxView />
		</Stage>
	</div>
</div>

<style>
	/* The field: the whole first screen, header included. */
	.top {
		position: relative;
		isolation: isolate;
		/* A flow root, so the negative margin of the stage stays inside and the stage hangs out. */
		display: flow-root;
		background: var(--color-field);
		color: var(--color-on-field);
	}
	header,
	.pitch,
	.show {
		box-sizing: border-box;
		width: 100%;
		max-width: 76rem;
		margin-inline: auto;
		padding-inline: var(--space-21);
	}
	header {
		display: flex;
		align-items: center;
		justify-content: space-between;
		height: var(--space-89);
	}
	nav {
		display: flex;
		gap: var(--space-21);
	}
	.mark {
		font-family: var(--font-display);
		font-size: var(--text-title);
		font-weight: var(--weight-display);
		letter-spacing: var(--tracking-display);
		color: inherit;
		text-decoration: none;
	}
	/* Quieter text on the field is the field's own text colour, thinned. */
	nav a {
		color: color-mix(in oklch, currentColor 79%, transparent);
		font-size: var(--text-sm);
		text-decoration: none;
	}
	nav a:hover {
		color: inherit;
	}
	a:focus-visible {
		outline: 2px solid var(--color-on-field);
		outline-offset: 2px;
	}

	.pitch {
		display: grid;
		gap: var(--space-21);
		padding-block: var(--space-34);
	}
	.poster {
		max-width: 18ch;
		margin: 0;
		font-family: var(--font-display);
		font-size: clamp(var(--text-display), 8vw, calc(var(--text-display) * 1.618));
		font-weight: var(--weight-display);
		letter-spacing: var(--tracking-display);
		line-height: 1.05;
		text-wrap: balance;
	}
	/* The phrase that stands out. In Heritage, Maison and Milano it is italic as well:
	   leave out the font-style line. */
	.poster em {
		font-style: normal;
		color: var(--color-field-accent);
	}
	.lede {
		max-width: 62ch;
		margin: 0;
		color: color-mix(in oklch, currentColor 79%, transparent);
		font-size: var(--text-xl);
		line-height: var(--leading-snug);
	}
	.act {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--space-21);
		margin: 0;
		color: color-mix(in oklch, currentColor 70%, transparent);
		font-size: var(--text-sm);
	}

	/* The main button is inverted on the field, and rises under the pointer. */
	.cta {
		display: inline-flex;
		align-items: center;
		gap: var(--space-8);
		height: var(--control-lg);
		padding-inline: var(--space-34);
		border-radius: var(--radius-md);
		background: var(--color-on-field);
		color: var(--color-field);
		font-size: var(--text-md);
		font-weight: 600;
		text-decoration: none;
		text-transform: var(--transform-button);
		box-shadow: var(--shadow);
		transition:
			transform var(--duration-fast) var(--ease),
			box-shadow var(--duration-normal) var(--ease);
	}
	.cta span {
		transition: transform var(--duration-normal) var(--ease);
	}
	.cta:hover {
		box-shadow: var(--shadow-lifted);
	}
	@media (hover: hover) and (prefers-reduced-motion: no-preference) {
		.cta:hover {
			transform: translateY(-2px);
		}
		.cta:hover span {
			transform: translateX(var(--space-3));
		}
	}
	@media (prefers-reduced-motion: no-preference) {
		.cta:active {
			transform: scale(0.98);
		}
	}

	/* The stage is wider than the text, and hangs over the edge of the field. */
	.show {
		max-width: 84rem;
		margin-block-end: calc(var(--space-144) * -1);
	}

	/* Arrival: one after another, in CSS, so it plays before any JavaScript runs. */
	@media (prefers-reduced-motion: no-preference) {
		.pitch > *,
		.show {
			animation: arrive var(--duration-slower) var(--ease) both;
			animation-delay: calc(var(--i) * 89ms);
		}
	}
	@keyframes arrive {
		from {
			opacity: 0;
			transform: translateY(var(--space-21));
		}
	}

	@media (max-width: 60rem) {
		.show {
			margin-block-end: calc(var(--space-55) * -1);
		}
	}
</style>
```

The section that follows makes room for the stage that hangs into it: its top padding is the `--space-144` the stage hangs by, plus the gap it would have had anyway.

On a phone the view of the product is too wide to shrink. Give the view a narrow form of its own (its list alone, four rows); do not scale a desktop screen down until nobody can read it.

### A narrow stage: beside the heading

When what is staged is narrow (a list, a card, a form, a phone screen), put it beside the text, whole. Wrap `.pitch` and `.show` of the first screen in one `<section class="hero">` and change these rules:

```css
.hero {
	box-sizing: border-box;
	display: grid;
	grid-template-columns: 1.618fr 1fr;
	align-items: center;
	gap: var(--space-55);
	max-width: 76rem;
	margin-inline: auto;
	padding: var(--space-34) var(--space-21) var(--space-89);
}
.pitch,
.show {
	padding: 0;
	margin: 0;
}
/* The column is narrower, so the poster is one step smaller. */
.poster {
	max-width: none;
	font-size: clamp(var(--text-display), 5.5vw, calc(var(--text-display) * 1.272));
}
@media (max-width: 55rem) {
	.hero {
		grid-template-columns: 1fr;
	}
}
```

The stage does not hang over the field here and does not tilt: leave the bar out of the frame (`bar={false}`, which turns the tilt off as well), and the section that follows needs no extra padding.

## The atmosphere: `Backdrop.svelte`

One of these, as the first child of the field, which has `position: relative; isolation: isolate`. The lines and dots take the colour of the text around them, so they work on any field.

```svelte
<script>
	/** @type {{ kind?: 'grid' | 'dots' | 'glow' | 'grain' }} */
	let { kind = 'grid' } = $props();
</script>

{#if kind === 'grain'}
	<svg class="backdrop grain" aria-hidden="true">
		<filter id="grain">
			<feTurbulence type="fractalNoise" baseFrequency="0.8" numOctaves="2" stitchTiles="stitch" />
			<feColorMatrix type="saturate" values="0" />
		</filter>
		<rect width="100%" height="100%" filter="url(#grain)" />
	</svg>
{:else}
	<div class={['backdrop', kind]} aria-hidden="true"></div>
{/if}

<style>
	.backdrop {
		position: absolute;
		inset: 0;
		z-index: -1;
		pointer-events: none;
	}
	/* Monolith: hairlines on the 55px step, gone before they reach the edges. */
	.grid {
		background-image:
			linear-gradient(color-mix(in oklch, currentColor 13%, transparent) 1px, transparent 1px),
			linear-gradient(90deg, color-mix(in oklch, currentColor 13%, transparent) 1px, transparent 1px);
		background-size: var(--space-55) var(--space-55);
		background-position: center top;
		mask-image: radial-gradient(ellipse 89% 79% at 50% 0%, black 34%, transparent 89%);
	}
	/* Monolith, the quieter choice. */
	.dots {
		background-image: radial-gradient(circle, color-mix(in oklch, currentColor 34%, transparent) 1px, transparent 1.5px);
		background-size: var(--space-21) var(--space-21);
		mask-image: linear-gradient(to bottom, black, transparent 89%);
	}
	/* Aurora: the glow in the two top corners, made from the tokens. */
	.glow {
		background:
			radial-gradient(62% 55% at 13% -8%, color-mix(in oklch, var(--color-primary) 34%, transparent), transparent 70%),
			radial-gradient(45% 45% at 92% 0%, color-mix(in oklch, var(--color-field-accent) 21%, transparent), transparent 70%);
	}
	/* Heritage and Milano: the tooth of paper. */
	.grain {
		width: 100%;
		height: 100%;
		opacity: 0.21;
		mix-blend-mode: soft-light;
	}
</style>
```

## The stage: `Stage.svelte`

A window around the view of the product. A demo is a picture, so it has a label and its content takes no focus; content people are meant to read or use (a menu, a price list, a form) is staged with `live`, and stays what it is. It sets its own text colour, because it sits on the field. With its bar, and where the browser has scroll-driven animations, it enters tilted back and settles flat.

```svelte
<script>
	let { label = undefined, title = '', bar = true, live = false, children } = $props();
</script>

<div class="stage" role={live ? undefined : 'img'} aria-label={live ? undefined : label}>
	<div class={['window', { tilt: bar }]} inert={!live}>
		{#if bar}
			<div class="bar">
				<span class="dots"><i></i><i></i><i></i></span>
				{#if title}<span class="title">{title}</span>{/if}
			</div>
		{/if}
		{@render children()}
	</div>
</div>

<style>
	.stage {
		perspective: 1600px;
	}
	.window {
		overflow: hidden;
		border: 1px solid var(--color-border);
		border-radius: var(--radius-xl);
		background: var(--color-surface);
		color: var(--color-text);
		box-shadow: var(--shadow-lifted);
		transform-origin: 50% 0;
	}
	.bar {
		display: grid;
		grid-template-columns: 1fr auto 1fr;
		align-items: center;
		height: var(--control-sm);
		padding-inline: var(--space-13);
		border-block-end: 1px solid var(--color-border-soft);
		background: var(--color-surface-raised);
	}
	.dots {
		display: flex;
		gap: var(--space-5);
	}
	.dots i {
		width: var(--space-8);
		height: var(--space-8);
		border-radius: var(--radius-full);
		background: var(--color-border);
	}
	.title {
		color: var(--color-text-muted);
		font-size: var(--text-sm);
	}
	@media (prefers-reduced-motion: no-preference) {
		@supports (animation-timeline: view()) {
			.tilt {
				animation: settle linear both;
				animation-timeline: view();
				animation-range: entry 0% cover 34%;
			}
		}
	}
	@keyframes settle {
		from {
			transform: rotateX(13deg) scale(0.94);
		}
	}
</style>
```

What is staged is not always an app. A menu, a price list, a timetable or a form the visitor really uses is not a picture: pass `live` and leave out the bar (`<Stage live bar={false}>`). The frame, its border and `--shadow-lifted` are enough, and the content keeps its headings, its links and its fields for everyone.

## A section that rises into view: `reveal.js`

```js
/**
 * An attachment that lets an element rise into place the first time it is scrolled into
 * view: `{@attach reveal()}`, or `{@attach reveal({ delay: 89 })}` for the next one in a row.
 * What is on screen when the page loads is left alone, so nothing already painted disappears.
 *
 * @param {{ delay?: number }} [options]
 * @returns {import('svelte/attachments').Attachment<HTMLElement>}
 */
export function reveal({ delay = 0 } = {}) {
	return (node) => {
		if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
		if (node.getBoundingClientRect().top < innerHeight) return;

		const style = getComputedStyle(node);
		const token = style.getPropertyValue('--duration-slower').trim();
		const duration = (token.endsWith('ms') ? parseFloat(token) : parseFloat(token) * 1000) || 610;
		const easing = style.getPropertyValue('--ease').trim() || 'ease-out';

		node.style.opacity = '0';
		const observer = new IntersectionObserver(
			([entry]) => {
				if (!entry.isIntersecting) return;
				observer.disconnect();
				node.style.opacity = '';
				node.animate(
					[
						{ opacity: 0, transform: 'translateY(34px)' },
						{ opacity: 1, transform: 'none' }
					],
					{ duration, delay, easing, fill: 'backwards' }
				);
			},
			// A small fixed margin: a share of the viewport would hide for good whatever ends the page on a tall screen.
			{ rootMargin: '0px 0px -21px 0px' }
		);
		observer.observe(node);
		return () => {
			observer.disconnect();
			node.style.opacity = '';
		};
	};
}
```

Attach it to a heading and to each row or card, not to a whole section: a tall section is on screen long before its end is. Give the things in one row delays of 0, 89 and 178ms and stop there.

## A card that answers the pointer: `Spotlight.svelte`

```svelte
<script>
	let { class: className, children, ...rest } = $props();

	/** @param {PointerEvent & { currentTarget: HTMLElement }} event */
	function follow(event) {
		const box = event.currentTarget.getBoundingClientRect();
		event.currentTarget.style.setProperty('--x', `${event.clientX - box.left}px`);
		event.currentTarget.style.setProperty('--y', `${event.clientY - box.top}px`);
	}
</script>

<div class={['spotlight', className]} onpointermove={follow} {...rest}>
	{@render children()}
</div>

<style>
	.spotlight {
		--x: 50%;
		--y: 0%;
		position: relative;
		isolation: isolate;
		overflow: hidden;
		border: 1px solid var(--color-border);
		border-radius: var(--radius-lg);
		background: var(--color-surface);
		transition: border-color var(--duration-normal) var(--ease);
	}
	.spotlight::before {
		content: '';
		position: absolute;
		inset: 0;
		z-index: -1;
		background: radial-gradient(21rem circle at var(--x) var(--y), color-mix(in oklch, var(--color-primary) 13%, transparent), transparent 62%);
		opacity: 0;
		transition: opacity var(--duration-slow) var(--ease);
	}
	@media (hover: hover) {
		.spotlight:hover {
			border-color: var(--color-border-strong);
		}
		.spotlight:hover::before {
			opacity: 1;
		}
	}
</style>
```

## Below the first screen: features, the bright band, the close

The page after the opening, in three parts. First the features, on the page background: each is a row with the words on one side and a piece of the product, at its real size, on the other, standing on a block tinted with the field. Then the bright band: the accent of the field behind three figures at poster size, written in the field colour. Then the close, on the field again, with the line on the left and the action on the right.

```svelte
<script>
	import { reveal } from '#lib/showcase/reveal.js';
</script>

<section class="page">
	<div class="inner">
		<h2 {@attach reveal()}>What changes on the first day</h2>

		<article class="feature" {@attach reveal()}>
			<div class="words">
				<p class="label">Ownership</p>
				<h3>One owner for every conversation</h3>
				<p class="text">Press A and a name. The thread leaves everyone else's list, so nobody wonders whether it was handled.</p>
			</div>
			<div class="piece">
				<p class="row chosen"><span class="who">MK</span> <span class="grow">Mara Keller</span> <span class="keys"><kbd>A</kbd><kbd>M</kbd></span></p>
				<p class="row"><span class="who">JS</span> <span class="grow">Jonas Sæther</span> <span class="keys"><kbd>A</kbd><kbd>J</kbd></span></p>
				<p class="row"><span class="who">DR</span> <span class="grow">Dalia Rahman</span> <span class="keys"><kbd>A</kbd><kbd>D</kbd></span></p>
			</div>
		</article>

		<article class="feature flip" {@attach reveal()}>
			<div class="words">
				<p class="label">Promises</p>
				<h3>A deadline you gave is a deadline you see</h3>
				<p class="text">Tell a customer "by three" and the thread carries it, counting down, at the top of your list.</p>
			</div>
			<div class="piece">
				<p class="row"><span class="who">MK</span> <span class="grow"><b>Ines Carvalho</b> Invoice 2291 shows the old address</span> <span class="chip">Promised 15:00</span></p>
				<p class="row"><span class="who">JS</span> <span class="grow"><b>Aiko Tanabe</b> Export stops at row 5,000</span> <span class="chip late">40 min late</span></p>
			</div>
		</article>
	</div>
</section>

<section class="bright">
	<div class="inner">
		<h2 {@attach reveal()}>After a month on Relay</h2>
		<dl class="figures">
			<div {@attach reveal()}>
				<dt>Median first reply</dt>
				<dd>38<small>min</small></dd>
				<dd class="note">Down from 3 h 20 min in the first week.</dd>
			</div>
			<div {@attach reveal({ delay: 89 })}>
				<dt>Emails answered twice</dt>
				<dd>0</dd>
				<dd class="note">One person can reply to a thread at a time.</dd>
			</div>
			<div {@attach reveal({ delay: 178 })}>
				<dt>Promises kept</dt>
				<dd>96<small>%</small></dd>
				<dd class="note">A deadline nobody can see is the one that slips.</dd>
			</div>
		</dl>
	</div>
</section>

<section class="band">
	<div class="inner close">
		<h2 class="poster" {@attach reveal()}>Give the inbox <em>an owner.</em></h2>
		<div class="action" {@attach reveal({ delay: 89 })}>
			<p>Free for three people, for as long as you like.</p>
			<a class="cta" href="/start">Start a shared inbox</a>
		</div>
	</div>
</section>

<style>
	.inner {
		box-sizing: border-box;
		display: grid;
		gap: var(--space-89);
		max-width: 76rem;
		margin-inline: auto;
		padding-inline: var(--space-21);
	}
	.page {
		padding-block: calc(var(--space-144) + var(--space-89)) var(--space-144);
	}
	h2,
	h3,
	p,
	dl,
	dd {
		margin: 0;
	}
	h2,
	h3 {
		font-family: var(--font-display);
		font-weight: var(--weight-display);
		letter-spacing: var(--tracking-display);
		line-height: var(--leading-tight);
		text-wrap: balance;
	}
	h2 {
		font-size: var(--text-display);
	}

	/* A feature: the words on one side, a piece of the product at its real size on the other. */
	.feature {
		display: grid;
		grid-template-columns: 1fr 1.272fr;
		align-items: center;
		gap: var(--space-55);
	}
	.flip {
		grid-template-columns: 1.272fr 1fr;
	}
	.flip .words {
		order: 2;
	}
	.words {
		display: grid;
		gap: var(--space-13);
	}
	.label {
		color: var(--color-text-muted);
		font-size: var(--text-sm);
		font-weight: 600;
		letter-spacing: var(--tracking-label);
		text-transform: var(--transform-label);
	}
	h3 {
		font-size: var(--text-headline);
	}
	.text {
		max-width: 44ch;
		color: var(--color-text-muted);
		font-size: var(--text-lg);
		line-height: var(--leading-snug);
	}
	/* The piece stands on a block tinted with the field, so the middle of the page has colour too. */
	.piece {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: var(--space-8);
		min-width: 0;
		padding: var(--space-34);
		border-radius: var(--radius-xl);
		background: color-mix(in oklch, var(--color-field) 13%, var(--color-background));
	}
	.row {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--space-8) var(--space-13);
		padding: var(--space-13) var(--space-21);
		border: 1px solid var(--color-border);
		border-radius: var(--radius-lg);
		background: var(--color-surface);
		font-size: var(--text-md);
	}
	.chosen {
		border-color: var(--color-primary);
		box-shadow: var(--shadow);
	}
	.grow {
		display: grid;
		flex: 1 1 8rem;
		min-width: 0;
	}
	.who {
		display: grid;
		place-items: center;
		width: var(--control-sm);
		height: var(--control-sm);
		border-radius: var(--radius-full);
		background: var(--color-surface-raised);
		font-size: var(--text-sm);
		font-weight: 600;
	}
	.keys {
		display: inline-flex;
		gap: var(--space-3);
	}
	kbd {
		min-width: var(--space-21);
		padding: var(--space-2) var(--space-5);
		border: 1px solid var(--color-border);
		border-block-end-width: 2px;
		border-radius: var(--radius-sm);
		background: var(--color-surface);
		font-family: var(--font-data);
		font-size: var(--text-sm);
		text-align: center;
	}
	.chip {
		padding: var(--space-5) var(--space-13);
		border-radius: var(--radius-full);
		background: var(--color-warning);
		color: var(--color-on-warning);
		font-size: var(--text-sm);
		font-weight: 600;
		white-space: nowrap;
	}
	.chip.late {
		background: var(--color-error);
		color: var(--color-on-error);
	}

	/* The bright band: the accent of the field behind figures at poster size, written in the field colour. */
	.bright {
		padding-block: var(--space-89);
		background: var(--color-field-accent);
		color: var(--color-field);
	}
	.bright .inner {
		gap: var(--space-55);
	}
	.figures {
		display: grid;
		grid-template-columns: repeat(3, 1fr);
		gap: var(--space-34);
	}
	.figures div {
		display: grid;
		align-content: start;
		gap: var(--space-8);
		padding-block-start: var(--space-21);
		border-block-start: 2px solid currentColor;
	}
	dt {
		font-size: var(--text-md);
		font-weight: 600;
	}
	dd {
		font-family: var(--font-display);
		font-size: calc(var(--text-display) * 1.618);
		font-weight: var(--weight-display);
		font-variant-numeric: tabular-nums;
		letter-spacing: var(--tracking-display);
		line-height: 1;
	}
	dd small {
		margin-inline-start: var(--space-8);
		font-family: var(--font-ui);
		font-size: var(--text-lg);
		font-weight: 600;
		letter-spacing: 0;
	}
	dd.note {
		max-width: 28ch;
		font-family: var(--font-ui);
		font-size: var(--text-md);
		font-weight: 400;
		letter-spacing: 0;
		line-height: var(--leading-normal);
	}

	/* The close: the field again, the line on the left and the action on the right. */
	.band {
		padding-block: var(--space-89);
		background: var(--color-field);
		color: var(--color-on-field);
	}
	.close {
		grid-template-columns: 1.618fr 1fr;
		align-items: end;
	}
	.action {
		display: grid;
		justify-items: start;
		gap: var(--space-21);
		padding-block-end: var(--space-13);
		color: color-mix(in oklch, currentColor 79%, transparent);
		font-size: var(--text-lg);
	}
	.poster {
		max-width: 14ch;
		font-size: clamp(var(--text-display), 8vw, calc(var(--text-display) * 1.618));
		line-height: 1.05;
	}
	.poster em {
		font-style: normal;
		color: var(--color-field-accent);
	}
	.cta {
		display: inline-flex;
		align-items: center;
		height: var(--control-lg);
		padding-inline: var(--space-34);
		border-radius: var(--radius-md);
		background: var(--color-on-field);
		color: var(--color-field);
		font-weight: 600;
		text-decoration: none;
		text-transform: var(--transform-button);
		transition: transform var(--duration-fast) var(--ease);
	}
	@media (hover: hover) and (prefers-reduced-motion: no-preference) {
		.cta:hover {
			transform: translateY(-2px);
		}
	}
	@media (prefers-reduced-motion: no-preference) {
		.cta:active {
			transform: scale(0.98);
		}
	}
	.cta:focus-visible {
		outline: 2px solid var(--color-on-field);
		outline-offset: 2px;
	}

	@media (max-width: 60rem) {
		.feature,
		.figures,
		.close {
			grid-template-columns: 1fr;
		}
		.flip .words {
			order: 0;
		}
		.flip {
			grid-template-columns: 1fr;
		}
		.page {
			padding-block: var(--space-144) var(--space-89);
		}
		.piece {
			padding: var(--space-13);
		}
		.row {
			padding: var(--space-13);
		}
	}
</style>
```

A row is as tall as its piece, so nothing is left half empty. Two or three features are enough; the rest of what the product does belongs in the stage. The bright band can hold numbered steps or the prices in place of figures: whatever the page has that deserves poster size.

## Goods without photographs: a shelf of flat drawings

When the page sells things with a simple outline and there are no photographs, draw each one as a flat shape and stand it in a frame. One closed path for the thing, one or two plain shapes on it, and the colours of the page: the field colour, the text colour and the field accent. All the frames are alike; no two drawings are. The bottles here are an example of the form, not a set to reuse: draw the goods of the page you are building.

```svelte
<script>
	const bottles = [
		{ name: 'Gamay', detail: 'Beaujolais, 2023. Light, chilled, all cherries.', price: '£14', shape: 'M53 14h14v30c0 22 17 30 17 56v84a6 6 0 0 1-6 6H42a6 6 0 0 1-6-6v-84c0-26 17-34 17-56z', label: 118, note: '' },
		{ name: 'Rioja Crianza', detail: 'Tempranillo, 2020. Vanilla, dark plum.', price: '£17', shape: 'M52 14h16v40c0 8 14 10 14 24v106a6 6 0 0 1-6 6H44a6 6 0 0 1-6-6V78c0-14 14-16 14-24z', label: 104, note: '' },
		{ name: 'Fino', detail: 'Jerez. Bone dry, salted almonds.', price: '£12', shape: 'M50 44h20v22c0 10 16 12 16 28v90a6 6 0 0 1-6 6H40a6 6 0 0 1-6-6V94c0-16 16-18 16-28z', label: 126, note: 'Last 6' },
		{ name: 'Pét-nat', detail: 'Loire, 2024. Cloudy, apple skins, a soft fizz.', price: '£19', shape: 'M54 10h12v44c0 18 18 22 18 46v84a6 6 0 0 1-6 6H42a6 6 0 0 1-6-6v-84c0-24 18-28 18-46z', label: 132, note: '' }
	];
</script>

<section class="shelf">
	<h2>On the shelf this week</h2>
	<ul>
		{#each bottles as bottle, index (bottle.name)}
			<li>
				<div class="frame">
					<svg viewBox="0 0 120 200" aria-hidden="true">
						<ellipse class="ground" cx="60" cy="191" rx="44" ry="5" />
						<path class={['body', { alt: index % 2 === 1 }]} d={bottle.shape} />
						<rect class="label" x="38" y={bottle.label} width="44" height="34" />
					</svg>
				</div>
				<h3>{bottle.name}</h3>
				<p class="price">{bottle.price}</p>
				<p class="detail">{bottle.detail}</p>
				{#if bottle.note}<p class="note">{bottle.note}</p>{/if}
			</li>
		{/each}
	</ul>
</section>

<style>
	.shelf {
		box-sizing: border-box;
		max-width: 76rem;
		margin-inline: auto;
		padding: var(--space-89) var(--space-21);
	}
	h2,
	h3,
	p {
		margin: 0;
	}
	h2,
	h3,
	.price {
		font-family: var(--font-display);
		font-weight: var(--weight-display);
		letter-spacing: var(--tracking-display);
		line-height: var(--leading-tight);
	}
	h2 {
		margin-block-end: var(--space-34);
		font-size: var(--text-display);
	}
	ul {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(13rem, 1fr));
		gap: var(--space-34) var(--space-21);
		margin: 0;
		padding: 0;
		list-style: none;
	}
	li {
		display: grid;
		grid-template-columns: 1fr auto;
		align-content: start;
		gap: var(--space-5) var(--space-13);
	}
	/* Every frame is the same shape and the same tint of the field; the drawing stands on its floor. */
	.frame {
		grid-column: 1 / -1;
		display: grid;
		place-items: end center;
		aspect-ratio: 4 / 5;
		margin-block-end: var(--space-8);
		padding-block-start: var(--space-34);
		border-radius: var(--radius-full) var(--radius-full) var(--radius-md) var(--radius-md);
		background: color-mix(in oklch, var(--color-field) 13%, var(--color-surface));
		transition: background-color var(--duration-normal) var(--ease);
	}
	svg {
		height: 100%;
		transition: transform var(--duration-slow) var(--ease);
	}
	/* Flat shapes in three colours of the page: no outline, no gradient, no detail. */
	.body {
		fill: color-mix(in oklch, var(--color-field) 62%, var(--color-text));
	}
	.body.alt {
		fill: var(--color-text);
	}
	.label {
		fill: var(--color-field-accent);
	}
	.ground {
		fill: color-mix(in oklch, var(--color-text) 13%, transparent);
	}
	@media (hover: hover) and (prefers-reduced-motion: no-preference) {
		li:hover svg {
			transform: translateY(calc(var(--space-5) * -1));
		}
	}
	h3,
	.price {
		font-size: var(--text-title);
	}
	.price {
		font-variant-numeric: tabular-nums;
	}
	.detail {
		grid-column: 1 / -1;
		color: var(--color-text-muted);
	}
	.note {
		grid-column: 1 / -1;
		color: var(--color-warning);
		font-size: var(--text-sm);
		font-weight: 600;
	}
</style>
```

Keep to this level of detail. A drawing with outlines, shading or small parts stops looking deliberate and starts looking like clip art; so does one drawing shown twice.

## Goods without photographs: a list set like a menu

When the goods cannot be drawn in one simple shape, or there are too many of them for a shelf, set them in type. The name and the price are the same size, in the display font; one line says what it is. The list is complete as it stands, and a photograph can join it later.

```svelte
<script>
	const beans = [
		{ name: 'Kayon Mountain', detail: 'Ethiopia, natural. Blueberry, jasmine, a long sweet finish.', price: '£11.50', note: '' },
		{ name: 'La Esperanza', detail: 'Colombia, washed. Red apple, caramel, clean.', price: '£9.80', note: '' },
		{ name: 'Gitesi', detail: 'Rwanda, washed. Blood orange, black tea.', price: '£10.40', note: 'Last 12 bags' },
		{ name: 'House espresso', detail: 'Brazil and Guatemala. Chocolate, hazelnut, made for milk.', price: '£8.60', note: '' }
	];
</script>

<ul class="goods">
	{#each beans as bean (bean.name)}
		<li>
			<h3>{bean.name}</h3>
			<p class="detail">{bean.detail}</p>
			{#if bean.note}<p class="note">{bean.note}</p>{/if}
			<p class="price">{bean.price}</p>
		</li>
	{/each}
</ul>

<style>
	.goods {
		margin: 0;
		padding: 0;
		list-style: none;
		border-block-start: 1px solid var(--color-border-strong);
	}
	li {
		display: grid;
		grid-template-columns: 1fr auto;
		align-items: baseline;
		gap: var(--space-5) var(--space-34);
		padding-block: var(--space-21);
		border-block-end: 1px solid var(--color-border);
	}
	h3,
	p {
		margin: 0;
	}
	h3,
	.price {
		font-family: var(--font-display);
		font-size: var(--text-headline);
		font-weight: var(--weight-display);
		letter-spacing: var(--tracking-display);
		line-height: var(--leading-tight);
	}
	.price {
		grid-column: 2;
		grid-row: 1;
		font-variant-numeric: tabular-nums;
	}
	.detail {
		grid-column: 1;
		max-width: 52ch;
		color: var(--color-text-muted);
	}
	.note {
		grid-column: 2;
		grid-row: 2;
		justify-self: end;
		color: var(--color-warning);
		font-size: var(--text-sm);
		font-weight: 600;
	}
</style>
```

## A photograph the user gave

A photograph is the stage when the business has no screen to show, and the user gave one. Give it a fixed shape so the page does not jump while it loads, and the corners of the language. In Milano the top of the frame can be the arch.

```svelte
<script>
	let { src, alt, arch = false, first = false } = $props();
</script>

<img
	class={{ arch }}
	{src}
	{alt}
	width="1200"
	height="1500"
	loading={first ? 'eager' : 'lazy'}
	fetchpriority={first ? 'high' : 'auto'}
/>

<style>
	img {
		display: block;
		width: 100%;
		height: auto;
		aspect-ratio: 4 / 5;
		object-fit: cover;
		border-radius: var(--radius-xl);
		box-shadow: var(--shadow-lifted);
	}
	.arch {
		border-radius: var(--radius-full) var(--radius-full) var(--radius-xl) var(--radius-xl);
	}
</style>
```

Only the photograph on the first screen takes `first`, and loads eagerly; every one below it loads when it is needed.
