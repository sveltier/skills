# Effects recipes

Working code for the effects `SKILL.md` lists. Colours, sizes, durations and easing are tokens of `svelte-design`; in an app with its own design system, put the app's variables in their place. The few bare numbers (how far apart words start, how long a count takes, how many degrees a stage leans) are explained where they stand. The recipes need Svelte 5.29 or later.

Keep the shared parts together, in `src/lib/effects/`. The imports below are written with `#lib`, which a new SvelteKit 3 app has; write them the way the app's own files do.

Each recipe keeps three promises. With reduced motion the page is simply there. Without JavaScript nothing is hidden. What is on screen when the page loads is never taken away to be brought back. A printed page is whole too: every waiting state is for the screen only.

## The shared attachments: `effects.js`

`seen` marks an element the first time it is scrolled into view, and CSS does the rest. `pointer` tells an element where the pointer is on it.

```js
/**
 * Attachments for effects that wait for the page or follow the pointer.
 * Each one does nothing when the visitor asks for reduced motion.
 */

const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const hovers = () => matchMedia('(hover: hover) and (pointer: fine)').matches;

/**
 * Marks an element the first time it is scrolled into view: `data-seen="false"` while it waits
 * below the screen, `data-seen="true"` from then on. CSS does the rest. What is on screen when
 * the page loads is left alone, and without JavaScript nothing is ever hidden.
 *
 * @param {{ onseen?: () => void }} [options]
 * @returns {import('svelte/attachments').Attachment<HTMLElement | SVGElement>}
 */
export function seen({ onseen } = {}) {
	return (node) => {
		if (still()) return;
		if (node.getBoundingClientRect().top < innerHeight) return;

		node.dataset.seen = 'false';
		const observer = new IntersectionObserver(
			(entries) => {
				if (!entries.some((entry) => entry.isIntersecting)) return;
				observer.disconnect();
				node.dataset.seen = 'true';
				onseen?.();
			},
			// The bottom margin is small and fixed: a share of the viewport would hide for good whatever
			// ends the page on a tall screen. The top one reaches far above the screen, so what a link or
			// the End key jumps past is marked as well, and makes no entrance on the way back up.
			{ rootMargin: '100000px 0px -21px 0px' }
		);
		observer.observe(node);
		return () => {
			observer.disconnect();
			delete node.dataset.seen;
		};
	};
}

/**
 * Follows the pointer: sets `--px` and `--py` on the element, each from -1 to 1, while the
 * pointer is over it, and back to 0 when it leaves. Only for a mouse or trackpad.
 *
 * @returns {import('svelte/attachments').Attachment<HTMLElement>}
 */
export function pointer() {
	return (node) => {
		if (still() || !hovers()) return;

		/** @param {PointerEvent} event */
		const move = (event) => {
			const box = node.getBoundingClientRect();
			node.style.setProperty('--px', (((event.clientX - box.left) / box.width) * 2 - 1).toFixed(3));
			node.style.setProperty('--py', (((event.clientY - box.top) / box.height) * 2 - 1).toFixed(3));
		};
		const leave = () => {
			node.style.removeProperty('--px');
			node.style.removeProperty('--py');
		};
		node.addEventListener('pointermove', move);
		node.addEventListener('pointerleave', leave);
		return () => {
			node.removeEventListener('pointermove', move);
			node.removeEventListener('pointerleave', leave);
			leave();
		};
	};
}
```

An element waits only if it is below the screen when the page loads, and only once a script has said so (`data-seen="false"`). Style the waiting state on that attribute and nowhere else, inside `@media screen and (prefers-reduced-motion: no-preference)`: `screen`, so that a page printed before it was scrolled has everything on it.

## A heading whose words rise: `Words.svelte`

For the one heading of a screen. Each word rises into a window of its own height, 55ms after the one before.

```svelte
<script>
	import { seen } from '#lib/effects/effects.js';

	/**
	 * The words of a heading, rising into place one after another. It goes inside the heading,
	 * which stays the page's own element with its own class, size and font.
	 * `mark` is the phrase of `text` that carries the emphasis; `italic` sets it in italics too.
	 * `when` is `load` on the first screen and `view` further down. `field` is for a heading
	 * that stands on the field colour.
	 * @type {{ text: string, mark?: string, italic?: boolean, when?: 'load' | 'view', field?: boolean }}
	 */
	let { text, mark = '', italic = false, when = 'view', field = false } = $props();

	const words = $derived.by(() => {
		const all = text.split(' ');
		const marked = mark ? mark.split(' ') : [];
		const start = marked.length ? all.findIndex((_, at) => marked.every((word, offset) => all[at + offset] === word)) : -1;
		return all.map((word, at) => ({ word, marked: start >= 0 && at >= start && at < start + marked.length }));
	});
</script>

<span class={['words', when, { field }]} {@attach when === 'view' && seen()}>
	<!-- A screen reader gets the sentence whole; the pieces are for the eye. -->
	<span class="said">{text}</span>
	<span aria-hidden="true">
		{#each words as { word, marked }, i (i)}
			<span class="word"><span class={{ marked, italic: marked && italic }} style:--i={i}>{word}</span></span>{' '}
		{/each}
	</span>
</span>

<style>
	.said {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip-path: inset(50%);
		white-space: nowrap;
		/* Selecting the heading copies the sentence once, not twice. */
		-webkit-user-select: none;
		user-select: none;
	}
	/* A word is a window its text rises into. The padding keeps accents, italics and descenders
	   from being cut, and the margin gives the room back. */
	.word {
		display: inline-block;
		overflow: clip;
		padding: 0.2em 0.12em;
		margin: -0.2em -0.12em;
		vertical-align: top;
	}
	.word > span {
		display: inline-block;
	}
	.marked {
		color: var(--color-primary);
	}
	.field .marked {
		color: var(--color-field-accent);
	}
	.italic {
		font-style: italic;
	}
	@media screen and (prefers-reduced-motion: no-preference) {
		.load .word > span,
		.words:global([data-seen='true']) .word > span {
			animation: rise var(--duration-slow) var(--ease) both;
			/* The first six start one after another and the rest come with the sixth: a long
			   heading does not keep anyone waiting. */
			animation-delay: calc(min(var(--i), 5) * 55ms);
		}
		.words:global([data-seen='false']) .word > span {
			transform: translateY(calc(100% + 0.34em));
		}
	}
	@keyframes rise {
		from {
			transform: translateY(calc(100% + 0.34em));
		}
	}
</style>
```

```svelte
<script>
	import Words from '#lib/effects/Words.svelte';
</script>

<!-- On the first screen it plays as the page loads, in CSS, before any script runs. -->
<h1 class="poster">
	<Words when="load" field italic text="Every customer email, answered once, by the right person." mark="answered once," />
</h1>

<!-- Further down it waits until it is scrolled into view. -->
<h2><Words text="What changes on the first day" /></h2>
```

The heading stays where it was, with its class: `Words` sets no size and no font, it only replaces the text inside. Keep it to headings of about twelve words; never split the text people came to read. The price of splitting is that the sentence is in the page twice, once for a screen reader and once for the eye: find-in-page finds each word twice, and a program that reads the text of the heading gets it doubled. That is one more reason to split one heading a screen and nothing else.

Where the primary colour is the colour of the text (Monolith), the mark shows only if it is `italic` or stands on the field. On the first screen of a `svelte-showcase` page, take the heading out of the arrival there (`.pitch > :not(h1)` in place of `.pitch > *`), so the words are its arrival and it does not move twice.

## Figures that count up: `CountUp.svelte`

For the two or three figures a page puts at poster size.

```svelte
<script>
	import { cubicOut } from 'svelte/easing';
	import { Tween } from 'svelte/motion';
	import { seen } from '#lib/effects/effects.js';

	/**
	 * A figure that counts up to its value the first time it is scrolled into view.
	 * `format` gets every number on the way up, so it is what rounds them.
	 * Only a figure of three digits or more counts: a small one would say something else
	 * on the way (1 year on the way to 2, 3 sailings on the way to 4), so it is simply there.
	 * @type {{ value: number, format?: (value: number) => string }}
	 */
	let { value, format = (number) => String(Math.round(number)) } = $props();

	// About a second: long enough to see it count, short enough to wait for.
	const shown = new Tween(0, { duration: 987, easing: cubicOut });
	// Only while it waits and counts. The rest of the time the figure is plain text: on the
	// server, without JavaScript, with reduced motion, and when it is on screen as the page loads.
	let counting = $state(false);

	/** @param {HTMLElement} node */
	function wait(node) {
		if (Math.abs(value) < 100) return;
		const stop = seen({ onseen: () => shown.set(value).then(() => (counting = false)) })(node);
		counting = node.dataset.seen === 'false';
		return stop;
	}
</script>

<span class={['count', { counting }]} {@attach wait}>
	<!-- The figure itself: it keeps the width, and it is what a screen reader hears. -->
	<span class="final">{format(value)}</span>
	{#if counting}
		<span class="sofar" aria-hidden="true">{format(shown.current)}</span>
	{/if}
</span>

<style>
	/* Both lie in one cell, so the figures after it do not move while it counts. */
	.count {
		display: inline-grid;
		font-variant-numeric: tabular-nums;
	}
	.count > span {
		grid-area: 1 / 1;
		text-align: end;
	}
	/* Only the real figure can be selected and copied. */
	.sofar {
		-webkit-user-select: none;
		user-select: none;
	}
	@media screen {
		.counting .final {
			opacity: 0;
		}
	}
	/* On paper the figure is the figure, whatever it had counted to. */
	@media print {
		.sofar {
			display: none;
		}
	}
</style>
```

```svelte
<script>
	import CountUp from '#lib/effects/CountUp.svelte';
</script>

<dl class="figures">
	<div>
		<dt>Emails answered last year</dt>
		<dd><CountUp value={214600} format={(n) => Math.round(n).toLocaleString('en-GB')} /></dd>
	</div>
	<div>
		<dt>Median first reply</dt>
		<!-- A small figure is written as it is: counting, it would say 12 minutes, then 25. -->
		<dd>38 <small>min</small></dd>
	</div>
</dl>

<style>
	/* Side by side where each has room, wrapping where one has not. A figure at this size does
	   not shrink, and a grid column narrower than it would widen the page. */
	.figures {
		display: flex;
		flex-wrap: wrap;
		gap: var(--space-34);
		margin: 0;
	}
	.figures > div {
		flex: 1 1 14rem;
	}
	dd {
		margin: 0;
		font-family: var(--font-display);
		/* Poster size, and never wider than a phone: seven digits fit a screen 320 pixels wide. */
		font-size: min(calc(var(--text-display) * 1.618), 15vw);
		font-weight: var(--weight-display);
		line-height: 1;
	}
	dd small {
		font-family: var(--font-ui);
		font-size: var(--text-lg);
	}
</style>
```

Pass `format` for a figure with separators or decimals, and round in it: `format={(n) => Math.round(n).toLocaleString('en-GB')}` for thousands, `format={(n) => n.toFixed(1)}` for one decimal place. Write the locale out so the server and the browser agree.

Count large figures only, the ones whose size is the point (households, orders, kilometres). A small figure is read on the way up, and what it says there is false. Write a price, a percentage and nought as plain text; the component also leaves anything under a hundred alone. Count a real figure only: a number counting up to an invented total is a claim the page cannot keep.

## A stage and a button that answer the pointer

The stage leans a few degrees toward the pointer, and the main button moves a few pixels toward it. Both come back when the pointer leaves.

```svelte
<script>
	import { pointer } from '#lib/effects/effects.js';

	let { children } = $props();
</script>

<div class="lean" {@attach pointer()}>
	{@render children()}
</div>

<a class="cta" href="/start" {@attach pointer()}>Start a shared inbox</a>

<style>
	.lean,
	.cta {
		--px: 0;
		--py: 0;
	}
	.cta {
		display: inline-flex;
		align-items: center;
		height: var(--control-lg);
		padding-inline: var(--space-34);
		border-radius: var(--radius-md);
		background: var(--color-primary);
		color: var(--color-on-primary);
		font-weight: 600;
		text-decoration: none;
	}
	.cta:focus-visible {
		outline: 2px solid var(--color-primary);
		outline-offset: 2px;
	}
	@media (hover: hover) and (prefers-reduced-motion: no-preference) {
		/* At most three degrees: more and the words in the view are hard to read. */
		.lean {
			transform: perspective(1600px) rotateX(calc(var(--py) * -2deg)) rotateY(calc(var(--px) * 3deg));
			transition: transform var(--duration-slow) var(--ease);
		}
		.cta {
			translate: calc(var(--px) * var(--space-8)) calc(var(--py) * var(--space-5));
			transition: translate var(--duration-normal) var(--ease);
		}
	}
</style>
```

One thing leans: the stage, or the one picture. A page where every card leans is a page nobody can aim at. Put the lean on a wrapper around the stage, not on the frame itself, which may have a transform of its own.

Where the page already has its main button, keep it as it is and add only the attachment and the `translate` rule; name `translate` in the transition the button already has, or this one replaces it. That matters most on a field: a button filled with `--color-primary` cannot be seen on a field of the same colour, which is why the button there is the inverted one.

## A picture that is uncovered, and drifts

A large picture or panel is uncovered from the top the first time it is scrolled into view. What is inside it then drifts a little against the scroll.

```svelte
<script>
	import { seen } from '#lib/effects/effects.js';

	let { src, alt } = $props();
</script>

<div class="uncover" {@attach seen()}>
	<img class="drift" {src} {alt} width="1600" height="1000" loading="lazy" />
</div>

<style>
	.uncover {
		/* A formatting context of its own, so the picture's margins below stay inside it. */
		display: flow-root;
		overflow: clip;
		border-radius: var(--radius-xl);
	}
	img {
		display: block;
		width: 100%;
		height: auto;
	}
	@media screen and (prefers-reduced-motion: no-preference) {
		.uncover:global([data-seen='false']) {
			clip-path: inset(0 0 100% 0);
		}
		.uncover:global([data-seen='true']) {
			animation: uncover var(--duration-slower) var(--ease) both;
		}
		@supports (animation-timeline: view()) {
			/* The frame is shorter than the picture by the distance it drifts each way, so no edge
			   ever shows. Where it does not drift, the picture is shown whole. */
			.drift {
				margin-block: calc(var(--space-34) * -1);
				animation: drift linear both;
				animation-timeline: view();
			}
		}
	}
	@keyframes uncover {
		from {
			clip-path: inset(0 0 100% 0);
		}
		to {
			clip-path: inset(0);
		}
	}
	@keyframes drift {
		from {
			translate: 0 var(--space-34);
		}
		to {
			translate: 0 calc(var(--space-34) * -1);
		}
	}
</style>
```

Only pictures and decoration drift, never text, and never further than `--space-34` each way. Where the browser has no scroll-driven animations the picture is still.

## A line that draws itself

An underline drawn by hand under the one phrase a heading stresses.

```svelte
<script>
	import { seen } from '#lib/effects/effects.js';
</script>

<h2>
	After a month, replies are
	<span class="underlined" {@attach seen()}>
		faster
		<svg viewBox="0 0 100 8" preserveAspectRatio="none" aria-hidden="true">
			<path d="M1 5 C 22 1, 61 8, 99 3" />
		</svg>
	</span>
</h2>

<style>
	.underlined {
		position: relative;
		display: inline-block;
		/* The line before it is drawn: covered from its far end. The insets reach past the box
		   on the other three sides, so the round ends of the line are not cut. */
		--undrawn: inset(-100% 100% -100% -5%);
	}
	:global([dir='rtl']) .underlined {
		--undrawn: inset(-100% -5% -100% 100%);
	}
	svg {
		position: absolute;
		inset: auto 0 -0.13em;
		width: 100%;
		height: 0.21em;
		overflow: visible;
	}
	path {
		fill: none;
		stroke: var(--color-primary);
		stroke-width: 3;
		stroke-linecap: round;
		/* The line keeps its weight however wide the phrase is. */
		vector-effect: non-scaling-stroke;
	}
	@media screen and (prefers-reduced-motion: no-preference) {
		.underlined:global([data-seen='false']) svg {
			clip-path: var(--undrawn);
		}
		.underlined:global([data-seen='true']) svg {
			animation: draw var(--duration-slower) var(--ease) var(--duration-normal) both;
		}
	}
	@keyframes draw {
		from {
			clip-path: var(--undrawn);
		}
		to {
			clip-path: inset(-100% -5%);
		}
	}
</style>
```

The line is uncovered from where the phrase starts, which reads as drawing and works for any line, whatever its length. (Animating the dash of a stroke does not go together with `non-scaling-stroke`: the line comes out broken.) On the field or the bright band, stroke it in `currentColor`. One drawn line a page.

## A band of words that runs with the scroll

A row of large, pale words that slides sideways as the page scrolls past it. It moves only while the visitor scrolls, so nothing has to be paused.

```svelte
<script>
	let { words } = $props();
</script>

<!-- Decoration, hidden from screen readers: every word in it is also in the page as real text. -->
<div class="running" aria-hidden="true">
	<p>{[...words, ...words, ...words].join(' · ')}</p>
</div>

<style>
	.running {
		--run: -34vw;
		overflow: clip;
		/* The long row must not widen what holds the band: its own width counts for nothing. */
		contain: inline-size;
		padding-block: var(--space-55);
		color: color-mix(in oklch, var(--color-text) 21%, var(--color-background));
	}
	/* Read from the right, the row hangs out to the left, so it runs the other way. */
	:global([dir='rtl']) .running {
		--run: 34vw;
	}
	p {
		width: max-content;
		margin: 0;
		font-family: var(--font-display);
		font-size: calc(var(--text-display) * 1.618);
		font-weight: var(--weight-display);
		letter-spacing: var(--tracking-display);
		line-height: 1;
		white-space: nowrap;
	}
	@media screen and (prefers-reduced-motion: no-preference) {
		@supports (animation-timeline: view()) {
			p {
				animation: run linear both;
				animation-timeline: view();
			}
		}
	}
	@keyframes run {
		to {
			translate: var(--run);
		}
	}
</style>
```

The row has to be wider than the screen by the third it runs, on the widest screen too: that is why the words are written three times. With fewer than five words, or short ones, write them more times.

It is the page's one band of this kind, between two sections, never behind text, and it holds nothing the page does not also say in real text. It never runs by itself: a row that loops for ever is the thing visitors learn to ignore, and it needs a pause button to be allowed at all.

## Steps beside a picture that stays

A process or a journey in three or four steps. The steps scroll; the picture beside them stays in place and changes as each step crosses the middle of the screen. This is the effect that most often leads a page: scrolling tells the story. On a narrow screen, on paper and without JavaScript each step simply has its picture under it.

```svelte
<script>
	const steps = [
		{ title: 'Packed by noon', text: 'Your order is boxed the morning it comes in, and you get the name of the driver.', state: 'Packed · 11:40' },
		{ title: 'On the road by two', text: 'The van leaves once a day, and the map shows it move, so nobody waits in for nothing.', state: 'On the road · 14:10' },
		{ title: 'At your door by evening', text: 'The driver rings, hands it over, and the day is done before the light goes.', state: 'Delivered · 18:25' }
	];

	// Which steps have their top above the middle of the screen. The current step is the last
	// of them, so the picture is right after a jump to the end of the page or back to its top too.
	let above = $state(steps.map(() => false));
	const current = $derived(Math.max(0, above.lastIndexOf(true)));

	/**
	 * Notes whether a step has reached the middle of the screen.
	 * @param {number} index
	 * @returns {import('svelte/attachments').Attachment<HTMLElement>}
	 */
	function middle(index) {
		return (node) => {
			// The root reaches far above the screen and ends at its middle.
			const observer = new IntersectionObserver((entries) => (above[index] = entries.at(-1)?.isIntersecting ?? false), {
				rootMargin: '100000px 0px -50% 0px'
			});
			observer.observe(node);
			return () => observer.disconnect();
		};
	}
</script>

<!-- One picture, drawn once. `--at` runs from 0 at the first step to 1 at the last, and every
     part of the picture takes its place and its colour from it. -->
{#snippet scene(/** @type {number} */ step)}
	<div class="scene" style:--at={step / Math.max(1, steps.length - 1)} aria-hidden="true">
		<span class="sun"></span>
		<span class="hill"></span>
		<span class="house"></span>
		<span class="van"></span>
		<p class="state">{steps[step].state}</p>
	</div>
{/snippet}

<section class="journey">
	<ol>
		{#each steps as step, i (step.title)}
			<li class={{ current: current === i }} {@attach middle(i)}>
				<span class="number">{i + 1}</span>
				<h3>{step.title}</h3>
				<p>{step.text}</p>
				<!-- Whatever the picture says in words is said here too: the picture is for the eye. -->
				<p class="when">{step.state}</p>
				<div class="own">{@render scene(i)}</div>
			</li>
		{/each}
	</ol>
	<div class="stays">{@render scene(current)}</div>
</section>

<style>
	.journey {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: var(--space-55);
	}
	ol {
		display: grid;
		margin: 0;
		/* Room above the first step and below the last, so each has its time beside the picture. */
		padding: 13vh 0;
		list-style: none;
	}
	/* A step is set like a heading with its paragraph, at full colour: it has to hold its
	   side of the section against a picture this size. */
	li {
		display: grid;
		align-content: center;
		gap: var(--space-13);
		/* Far enough apart for the picture to change between them, and no further. */
		min-height: 44vh;
	}
	.number {
		font-family: var(--font-display);
		font-size: var(--text-headline);
		line-height: 1;
		color: var(--color-text-muted);
		font-variant-numeric: tabular-nums;
	}
	.current .number {
		color: var(--color-primary);
	}
	h3,
	p {
		margin: 0;
	}
	h3 {
		font-family: var(--font-display);
		font-size: var(--text-headline);
		font-weight: var(--weight-display);
		line-height: var(--leading-tight);
	}
	li > p {
		max-width: 34ch;
		font-size: var(--text-xl);
		line-height: var(--leading-snug);
	}
	li > .when {
		font-size: var(--text-md);
		font-weight: 600;
		color: var(--color-text-muted);
	}
	.stays {
		position: sticky;
		top: 13vh;
		align-self: start;
	}
	.own {
		display: none;
	}

	/* The picture fills its frame edge to edge. Nothing in it is a card in a box. */
	.scene {
		position: relative;
		overflow: clip;
		aspect-ratio: 4 / 5;
		max-height: 74vh;
		/* On a short screen the height limit narrows it: it stays in the middle of its column. */
		margin-inline: auto;
		border-radius: var(--radius-xl);
		/* The sky: the bright fill in the morning, most of the way to the field by evening. */
		background-color: color-mix(in oklch, var(--color-field) calc(var(--at) * 62%), var(--color-field-accent));
	}
	.own .scene {
		aspect-ratio: 16 / 10;
	}
	.sun {
		position: absolute;
		inset-block-start: 13%;
		inset-inline-end: 21%;
		width: 21%;
		aspect-ratio: 1;
		border-radius: var(--radius-full);
		/* The colour of text on the field: light in the light theme and in the dark one. */
		background: var(--color-on-field);
		/* It sinks behind the hill. */
		translate: 0 calc(var(--at) * 233%);
	}
	.hill {
		position: absolute;
		/* Inside the frame on every side: a part that reaches past it can widen a narrow page. */
		inset: 62% 0 0;
		border-radius: 50% 50% 0 0 / 34% 34% 0 0;
		background: var(--color-field);
	}
	.house {
		position: absolute;
		inset-block-end: 21%;
		inset-inline-end: 8%;
		width: 13%;
		aspect-ratio: 3 / 4;
		border-radius: var(--radius-sm) var(--radius-sm) 0 0;
		/* Its window is dark at noon and lit by the time the van arrives. */
		background-color: color-mix(in oklch, var(--color-field-accent) calc(var(--at) * 100%), var(--color-on-field));
	}
	.van {
		position: absolute;
		inset-block-end: 21%;
		inset-inline-start: 8%;
		width: 21%;
		aspect-ratio: 8 / 5;
		border-radius: var(--radius-md) var(--radius-lg) var(--radius-sm) var(--radius-sm);
		background: var(--color-on-field);
		/* From one side of the picture to the house, in steps of its own width. */
		translate: calc(var(--at) * 233%) 0;
	}
	:global([dir='rtl']) .van {
		translate: calc(var(--at) * -233%) 0;
	}
	/* In the sky, away from the road, so it never covers what moves. */
	.state {
		position: absolute;
		inset-block-start: var(--space-21);
		inset-inline-start: var(--space-21);
		margin: 0;
		padding: var(--space-8) var(--space-21);
		border-radius: var(--radius-full);
		background: var(--color-surface);
		color: var(--color-text);
		font-size: var(--text-md);
		font-weight: 600;
	}
	@media screen and (prefers-reduced-motion: no-preference) {
		.number {
			transition: color var(--duration-slow) var(--ease);
		}
		.scene,
		.house {
			transition: background-color var(--duration-slower) var(--ease);
		}
		.sun,
		.van {
			transition: translate var(--duration-slower) var(--ease);
		}
	}
	/* Stacked: on a narrow screen, on paper, and where no script runs to change the picture. */
	@media (max-width: 60rem), print, (scripting: none) {
		.journey {
			grid-template-columns: 1fr;
		}
		.stays {
			display: none;
		}
		.own {
			display: block;
		}
		ol {
			padding: 0;
		}
		li {
			min-height: 0;
			padding-block: var(--space-21);
		}
	}
</style>
```

The picture is the point, so it is large and it is one thing: about half the section wide, most of the screen tall, filled from edge to edge, with every part of it moved or coloured by the one number `--at`. Draw what the steps are about, in three or four flat shapes in the page's own colours: the thing that travels, fills, grows or gets done, and the light or the setting that changes round it.

For an app, the picture is the product's own screen at real size, filling the frame: the list, the board, the bill. Give the snippet the step and let it render that state (a row is added, a name appears on it, the total settles), the way the stage of `svelte-showcase` shows a real view. What loses the section is a small card floating in the middle of a tinted box, beside steps set as small grey captions.

The page scrolls at its own speed the whole time: nothing is taken over, and nothing is stopped. Three or four steps; with more, the visitor scrolls through screens of nearly nothing. The steps carry the whole story in words, so the picture is hidden from screen readers: a time, a name or a total that the picture shows is written in its step as well. With reduced motion the picture still changes with the steps, at once and without moving.

This is the one recipe that needs a script to show everything, so it says what happens without one: `(scripting: none)` stacks the steps, each with its picture in its own state. A browser from before 2023 does not know that query; with JavaScript off it shows the steps and the first picture only.

## A light that goes once round the edge

For the one card the page recommends (the plan most people should take, the product of the month): when the pointer comes onto it, a light goes once round its border.

```svelte
<script>
	let { href, children } = $props();
</script>

<a class="plan" {href}>{@render children()}</a>

<style>
	/* A custom property the browser can animate, because it is told it is an angle. */
	@property --turn {
		syntax: '<angle>';
		inherits: false;
		initial-value: 0deg;
	}
	.plan {
		position: relative;
		display: grid;
		gap: var(--space-8);
		padding: var(--space-34);
		border: 1px solid var(--color-border);
		border-radius: var(--radius-xl);
		background: var(--color-surface);
		color: inherit;
		text-decoration: none;
	}
	.plan:focus-visible {
		outline: 2px solid var(--color-primary);
		outline-offset: 2px;
	}
	/* A ring two pixels wide over the border: the mask cuts the middle out. */
	.plan::after {
		content: '';
		position: absolute;
		inset: -1px;
		padding: var(--space-2);
		border-radius: inherit;
		background: conic-gradient(from var(--turn), transparent 0 70%, var(--color-primary) 92%, transparent);
		mask:
			linear-gradient(black, black) content-box exclude,
			linear-gradient(black, black);
		opacity: 0;
		pointer-events: none;
	}
	@media (hover: hover) and (prefers-reduced-motion: no-preference) {
		.plan:hover::after {
			animation: turn calc(var(--duration-slower) * 2) linear both;
		}
	}
	@keyframes turn {
		0% {
			--turn: 0deg;
			opacity: 0;
		}
		13%,
		87% {
			opacity: 1;
		}
		100% {
			--turn: 360deg;
			opacity: 0;
		}
	}
</style>
```

Once round and it is gone; a border that keeps turning is a loading spinner. The light is `--color-primary` at full strength for two pixels: do not widen it into a glow. One card a page has it. On a `svelte-showcase` page it takes the place of the `Spotlight` on that card: a card gets one light, not two.

## Reading progress

For a page people read from top to bottom (an article, a case study, a changelog): a thin bar across the top that fills as the page scrolls.

```svelte
<div class="progress" aria-hidden="true"></div>

<style>
	.progress {
		position: fixed;
		inset: 0 0 auto;
		z-index: 2;
		height: var(--space-3);
		background: var(--color-primary);
		transform: scaleX(0);
		transform-origin: 0 50%;
	}
	:global([dir='rtl']) .progress {
		transform-origin: 100% 50%;
	}
	@media (prefers-reduced-motion: no-preference) {
		@supports (animation-timeline: scroll()) {
			.progress {
				animation: fill linear both;
				animation-timeline: scroll(root);
			}
		}
	}
	@keyframes fill {
		to {
			transform: scaleX(1);
		}
	}
</style>
```

Not on a landing page: a visitor who has not decided to read to the end does not want to be shown how much is left. Where the page opens on a field, fill the bar with `--color-field-accent`: `--color-primary` can be the field's own colour.
