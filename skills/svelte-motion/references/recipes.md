# Motion recipes for Svelte 5

Each recipe is complete and reads the app's motion tokens (`--duration-fast`, `--duration-normal`, `--duration-slow`, `--ease`). In an app without them, `motion.js` falls back to 144ms, 233ms and 377ms; in CSS, write those and `cubic-bezier(0.236, 1, 0.382, 1)` for the ease.

The recipes also read space, colour and radius tokens of the `svelte-design` skill. In an app with a system of its own, write the app's token for the same job: a variable the app does not define gives a control with no size or no colour, and no error.

The recipes need Svelte 5.20 or later: `prefersReducedMotion` came in 5.7, `Spring` and `Tween` in 5.8, `$props.id()` in 5.20.

## The shared transitions: `motion.js`

Svelte's built-in transitions take a duration in milliseconds and know nothing about the app's tokens or about reduced motion. Put this file in `src/lib/motion.js`. Use `rise` and `pop` instead of `fly` and `scale`, and `duration` wherever Svelte wants milliseconds. The recipes import the file as `#lib/motion.js`, which works when `package.json` has `#lib/*` under `imports` (a new SvelteKit 3 app); a SvelteKit 2 app writes `$lib/motion.js`, and any other app a relative path.

`rise` and `pop` leave one step faster than they enter. Written as `transition:pop`, an element that is closed while it is still opening turns round from where it is; `in:pop out:pop` would jump to full size first.

```js
import { cubicOut } from 'svelte/easing';
import { prefersReducedMotion } from 'svelte/motion';

const FALLBACK = { fast: 144, normal: 233, slow: 377 };
/** Leaving is one step faster than entering. */
const FASTER = { fast: 'fast', normal: 'fast', slow: 'normal' };

/**
 * A duration token of the app in milliseconds, read on the element or, without one, on the page.
 * A production build may rewrite 233ms as .233s, so both units are read. On the server, and in
 * an app without the tokens, it is the fallback.
 */
export function duration(speed = 'normal', node) {
	if (typeof getComputedStyle !== 'function') return FALLBACK[speed];
	const token = getComputedStyle(node ?? document.documentElement).getPropertyValue(`--duration-${speed}`).trim();
	const match = /^([\d.]+)(ms|s)$/.exec(token);
	if (!match) return FALLBACK[speed];
	return Number(match[1]) * (match[2] === 's' ? 1000 : 1);
}

/** How long a transition takes in one direction. With reduced motion it is a short fade. */
function timing(node, speed, direction) {
	if (prefersReducedMotion.current) return FALLBACK.fast;
	return duration(direction === 'out' ? FASTER[speed] : speed, node);
}

/** Fades in while rising a few pixels. With reduced motion it only fades. */
export function rise(node, { speed = 'normal', distance = 8, delay = 0 } = {}) {
	return ({ direction }) => {
		const still = prefersReducedMotion.current;
		return {
			delay,
			duration: timing(node, speed, direction),
			easing: cubicOut,
			css: (t, u) => `opacity: ${t}; transform: translateY(${still ? 0 : u * distance}px)`
		};
	};
}

/** Fades in while growing from 96%, for things that open from a control. */
export function pop(node, { speed = 'normal', from = 0.96, delay = 0 } = {}) {
	return ({ direction }) => {
		const still = prefersReducedMotion.current;
		return {
			delay,
			duration: timing(node, speed, direction),
			easing: cubicOut,
			css: (t) => `opacity: ${t}; transform: scale(${still ? 1 : from + (1 - from) * t})`
		};
	};
}
```

## A press that gives

A state of an element that stays on the page is a CSS transition. It can be interrupted and costs nothing.

```svelte
<script>
	let { children, ...rest } = $props();
</script>

<button {...rest}>{@render children()}</button>

<style>
	button {
		transition:
			transform var(--duration-fast) var(--ease),
			background-color var(--duration-fast) var(--ease);
	}
	button:active {
		transform: scale(0.97);
	}
</style>
```

## A menu or popover that opens from its button

It grows from the corner nearest the button (`transform-origin`), and leaves faster than it came. `transition:` lets it turn round when it is closed while still opening. Escape and a press outside close it, and focus goes back to the button when it closes from the keyboard or from a choice.

```svelte
<script>
	import { pop } from '#lib/motion.js';

	let open = $state(false);
	let anchor = $state();
	let trigger = $state();

	function close() {
		open = false;
		trigger.focus();
	}

	function onkeydown(event) {
		if (open && event.key === 'Escape') close();
	}

	function onclick(event) {
		if (open && !anchor.contains(event.target)) open = false;
	}
</script>

<svelte:document {onkeydown} {onclick} />

<div class="anchor" bind:this={anchor}>
	<button type="button" bind:this={trigger} aria-expanded={open} onclick={() => (open = !open)}>Options</button>

	{#if open}
		<div class="menu" transition:pop>
			<button type="button" onclick={close}>Rename</button>
			<button type="button" onclick={close}>Duplicate</button>
		</div>
	{/if}
</div>

<style>
	.anchor {
		position: relative;
		display: inline-block;
	}
	.menu {
		position: absolute;
		inset-block-start: calc(100% + var(--space-5));
		inset-inline-start: 0;
		display: grid;
		transform-origin: top left;
	}
	:global([dir='rtl']) .menu {
		transform-origin: top right;
	}
</style>
```

This is a disclosure: plain buttons, reached with Tab. Give it `role="menu"` only when you also add the arrow keys a menu has.

## A dialog

A large surface takes `--duration-slow` to arrive and leaves one step faster, and its backdrop fades with it. The native `<dialog>` gives the focus trap, Escape and the return of focus to the button that opened it, as long as it closes itself (`close()`, Escape or a `method="dialog"` form) and is not removed from the page. So the dialog stays in the page, and CSS animates it: `@starting-style` is where it enters from, and `allow-discrete` on `overlay` and `display` keeps it shown while it leaves.

Chromium animates both ways. Firefox and Safari animate the entrance and close at once, because they do not transition `overlay` yet. That is fine: do not add script to force an exit there.

```svelte
<script>
	let { open = $bindable(false), title, children } = $props();
	let dialog = $state();

	$effect(() => {
		if (open && !dialog.open) dialog.showModal();
		if (!open && dialog.open) dialog.close();
	});
</script>

<dialog bind:this={dialog} aria-label={title} onclose={() => (open = false)}>
	<h2>{title}</h2>
	{@render children()}
	<button type="button" onclick={() => (open = false)}>Close</button>
</dialog>

<style>
	dialog,
	dialog::backdrop {
		opacity: 0;
		transition:
			opacity var(--duration-normal) var(--ease),
			transform var(--duration-normal) var(--ease),
			overlay var(--duration-normal) allow-discrete,
			display var(--duration-normal) allow-discrete;
	}
	dialog[open],
	dialog[open]::backdrop {
		opacity: 1;
		transition-duration: var(--duration-slow);
	}
	dialog::backdrop {
		background: color-mix(in oklch, var(--color-text) 34%, transparent);
	}

	@starting-style {
		dialog[open],
		dialog[open]::backdrop {
			opacity: 0;
		}
	}

	@media (prefers-reduced-motion: no-preference) {
		dialog {
			transform: translateY(var(--space-13));
		}
		dialog[open] {
			transform: none;
		}

		@starting-style {
			dialog[open] {
				transform: translateY(var(--space-13));
			}
		}
	}
</style>
```

Do not wrap a `<dialog>` in `{#if}`: a modal dialog that is removed from the page while open leaves focus on nothing.

## A list that adds, removes and reorders

`animate:flip` moves every item whose place changes, also when another item arrives or leaves; `in:` and `out:` handle the one that arrives or leaves. The key in the `{#each}` is required.

```svelte
<script>
	import { flip } from 'svelte/animate';
	import { fade } from 'svelte/transition';
	import { prefersReducedMotion } from 'svelte/motion';
	import { duration, rise } from '#lib/motion.js';

	let { items, onremove } = $props();
</script>

<ul>
	{#each items as item (item.id)}
		<li animate:flip={{ duration: prefersReducedMotion.current ? 0 : duration('normal') }} in:rise out:fade={{ duration: duration('fast') }}>
			{item.name}
			<button type="button" aria-label={`Remove ${item.name}`} onclick={() => onremove(item.id)}>Remove</button>
		</li>
	{/each}
</ul>
```

While an item leaves, `animate:flip` takes it out of the flow, so the items below close the gap at once instead of waiting.

## A group that staggers in

The delay grows by 34ms an item and stops growing after the fifth. Use it for a menu or a short list that opens, never for a page of content.

```svelte
<script>
	import { rise } from '#lib/motion.js';

	const STEP = 34;
	const LAST_STAGGERED = 4;

	let { open, links } = $props();
</script>

{#if open}
	<nav>
		{#each links as link, index (link.href)}
			<a href={link.href} in:rise|global={{ delay: Math.min(index, LAST_STAGGERED) * STEP }}>{link.label}</a>
		{/each}
	</nav>
{/if}
```

`|global` is needed here: the links are inside an `{#each}`, and it is the outer `{#if}` that adds them. Render the group closed at first: in an app that is not rendered on the server, a `|global` transition also plays when the page loads.

## A number that counts to its new value

`Tween.of` follows a value. Tabular figures keep the digits from shifting.

```svelte
<script>
	import { cubicOut } from 'svelte/easing';
	import { Tween, prefersReducedMotion } from 'svelte/motion';
	import { duration } from '#lib/motion.js';

	let { value } = $props();

	const shown = Tween.of(() => value, {
		duration: prefersReducedMotion.current ? 0 : duration('slow'),
		easing: cubicOut
	});
</script>

<span class="figure">{Math.round(shown.current).toLocaleString()}</span>

<style>
	.figure {
		font-variant-numeric: tabular-nums;
	}
</style>
```

## A value that follows a gesture

A `Spring` can be redirected at any moment, so it suits anything a pointer drives. Here a switch thumb settles with a little weight. `Spring.of` starts at the value it is given, so a switch that is on when the page loads does not slide there.

```svelte
<script>
	import { Spring, prefersReducedMotion } from 'svelte/motion';

	let { checked = $bindable(false), label } = $props();

	const target = $derived(checked ? 1 : 0);
	const spring = Spring.of(() => target, { stiffness: 0.21, damping: 0.55 });
	const position = $derived(prefersReducedMotion.current ? target : spring.current);
</script>

<button type="button" role="switch" aria-checked={checked} aria-label={label} onclick={() => (checked = !checked)}>
	<span class="thumb" style:--position={position}></span>
</button>

<style>
	button {
		position: relative;
		box-sizing: border-box;
		inline-size: calc(var(--space-21) * 2 + var(--space-2) * 2);
		block-size: calc(var(--space-21) + var(--space-2) * 2);
		padding: var(--space-2);
		border: 0;
		border-radius: var(--radius-full);
		background: var(--color-border-strong);
		transition: background-color var(--duration-fast) var(--ease);
	}
	button[aria-checked='true'] {
		background: var(--color-primary);
	}
	/* The track is small. This makes the area that takes a press as tall as a control. */
	button::after {
		content: '';
		position: absolute;
		inset: calc(var(--space-8) * -1);
	}
	.thumb {
		display: block;
		inline-size: var(--space-21);
		block-size: var(--space-21);
		border-radius: var(--radius-full);
		background: var(--color-surface);
		transform: translateX(calc(var(--position) * var(--space-21)));
	}
	:global([dir='rtl']) .thumb {
		transform: translateX(calc(var(--position) * var(--space-21) * -1));
	}
</style>
```

## One element that becomes another

`crossfade` sends an element from one place to another, for a selection marker that moves between tabs or a card that opens into a detail. The tabs here are complete: one tab stop, arrow keys, Home and End, and a panel the tabs name.

```svelte
<script>
	import { crossfade } from 'svelte/transition';
	import { cubicOut } from 'svelte/easing';
	import { prefersReducedMotion } from 'svelte/motion';
	import { duration } from '#lib/motion.js';

	let { tabs, selected = $bindable(tabs[0].id), panel } = $props();
	const uid = $props.id();

	const [send, receive] = crossfade({
		duration: () => (prefersReducedMotion.current ? 0 : duration('normal')),
		easing: cubicOut
	});

	function onkeydown(event) {
		const list = event.currentTarget.parentElement;
		const forward = getComputedStyle(list).direction === 'rtl' ? 'ArrowLeft' : 'ArrowRight';
		const back = forward === 'ArrowLeft' ? 'ArrowRight' : 'ArrowLeft';
		const current = tabs.findIndex((tab) => tab.id === selected);
		const next = { [forward]: current + 1, [back]: current - 1, Home: 0, End: tabs.length - 1 }[event.key];
		if (next === undefined) return;
		event.preventDefault();
		const index = (next + tabs.length) % tabs.length;
		selected = tabs[index].id;
		list.children[index].focus();
	}
</script>

<div role="tablist">
	{#each tabs as tab (tab.id)}
		<button
			type="button"
			role="tab"
			id="{uid}-tab-{tab.id}"
			aria-selected={selected === tab.id}
			aria-controls="{uid}-panel"
			tabindex={selected === tab.id ? 0 : -1}
			onclick={() => (selected = tab.id)}
			{onkeydown}
		>
			{tab.label}
			{#if selected === tab.id}
				<span class="marker" in:receive={{ key: 'marker' }} out:send={{ key: 'marker' }}></span>
			{/if}
		</button>
	{/each}
</div>

<div role="tabpanel" id="{uid}-panel" aria-labelledby="{uid}-tab-{selected}" tabindex="0">
	{@render panel(selected)}
</div>

<style>
	button {
		position: relative;
	}
	.marker {
		position: absolute;
		inset-inline: 0;
		inset-block-end: 0;
		block-size: 2px;
		background: var(--color-primary);
	}
</style>
```

## A disclosure that pushes the content below

The one place where height animates, because the content below has to move. `slide` does it; keep it short.

```svelte
<script>
	import { slide } from 'svelte/transition';
	import { prefersReducedMotion } from 'svelte/motion';
	import { duration } from '#lib/motion.js';

	let { summary, children } = $props();
	let open = $state(false);
</script>

<button type="button" aria-expanded={open} onclick={() => (open = !open)}>{summary}</button>

{#if open}
	<div transition:slide={{ duration: prefersReducedMotion.current ? 0 : duration('normal') }}>
		{@render children()}
	</div>
{/if}
```

## A page change in SvelteKit

The browser's View Transitions API cross-fades the old page into the new one. Start it in `onNavigate`, in the root layout. Browsers without it change pages as before.

```svelte
<script>
	import { onNavigate } from '$app/navigation';

	let { children } = $props();

	onNavigate((navigation) => {
		if (!document.startViewTransition) return;

		return new Promise((resolve) => {
			document.startViewTransition(async () => {
				resolve();
				await navigation.complete;
			});
		});
	});
</script>

{@render children()}

<style>
	:global(::view-transition-old(root)),
	:global(::view-transition-new(root)) {
		animation-duration: var(--duration-normal);
	}

	@media (prefers-reduced-motion: reduce) {
		:global(::view-transition-old(root)),
		:global(::view-transition-new(root)) {
			animation: none;
		}
	}
</style>
```

## Replaying an animation when a value changes

`{#key}` destroys and rebuilds its content when the value changes, so the `in:` transition plays again. Use it for a figure or a status that should flash on update.

```svelte
<script>
	import { fade } from 'svelte/transition';
	import { duration } from '#lib/motion.js';

	let { status } = $props();
</script>

{#key status}
	<span in:fade={{ duration: duration('normal') }}>{status}</span>
{/key}
```
