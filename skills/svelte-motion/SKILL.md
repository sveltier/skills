---
name: svelte-motion
description: Add or fix animation in a Svelte 5 or SvelteKit app so it feels quick and intentional. Says when motion earns its place, how long and how far things move, and which Svelte tool fits each case (CSS transitions, transition and animate directives, flip, crossfade, Spring and Tween, view transitions), always with reduced motion handled. Use it when you animate a button, a hover, a menu, dialog, drawer, accordion, toast, list or page change, when the user says the UI feels abrupt, stiff or janky or wants things to open and close smoothly, when reduced motion has to be respected, or when you review existing animation.
license: MIT
---

# Svelte motion

Motion in an interface answers a question: did my press register, where did this come from, what just changed. Motion that answers nothing is decoration, and decoration that plays a hundred times a day is in the way.

## When to animate

Animate when it does one of these:

- Confirms an action: a button gives under the press, a switch slides, a row leaves when deleted.
- Shows where something comes from or goes to: a menu grows from its button, a sheet rises from the edge it lives on.
- Makes a change readable: a list reorders instead of jumping, a number counts to its new value.

Do not animate:

- Content on page load. The page appears; it does not perform an entrance.
- Things the person did not cause, unless they must be noticed (a toast).
- Anything a keyboard user triggers many times a minute: moving through a menu, typing in a field.

## How long, how far

Durations are the motion tokens of the app (`--duration-fast` and so on). With no tokens, use this Fibonacci scale:

| What moves | Duration | Notes |
| --- | --- | --- |
| A press, a hover, a colour change | 144ms | `--duration-fast` |
| A small thing entering: tooltip, menu, popover, toast | 233ms | `--duration-normal` |
| A large thing entering: dialog, sheet, drawer | 377ms | `--duration-slow` |
| A page or a whole view | 233ms for a cross-fade, 377ms when it travels | `--duration-normal`, `--duration-slow` |

- A design language may set its tokens slower than this scale. Use the tokens; nothing in an interface takes longer than the app's `--duration-slower`.
- Leaving is one step faster than entering. The person has already moved on.
- Things move a short way: 5 to 13px for a small element, never across the screen. Scale starts at 0.96, not at 0. A press scales to 0.97.
- Entering eases out (fast, then settles). Leaving eases in or uses the same ease-out, shorter. Linear is for progress bars and spinners only.
- A group staggers by 34ms an item and stops staggering after five items: the sixth and later arrive with the fifth.

## Which tool

| Case | Use |
| --- | --- |
| A state of an element that stays on the page: hover, press, checked, open | A CSS `transition` on `transform`, `opacity` or a colour |
| An element entering or leaving the page (`{#if}`, `{#each}`) | `transition:`, or `in:` and `out:` when the two differ |
| The other items of a list making room | `animate:flip` on the keyed `{#each}` item |
| One element becoming another: a thumbnail to its detail, a tab underline | `crossfade` from `svelte/transition` |
| A value that follows a gesture or can be interrupted: a drag, a thumb | `Spring` from `svelte/motion` |
| A number or a progress value moving to a new target | `Tween` from `svelte/motion` |
| A page change in SvelteKit | The View Transitions API, started in `onNavigate` |
| Replaying an animation when a value changes | `{#key value}` around the element |

`references/recipes.md` has working code for each row. The recipes need Svelte 5.20 or later: check the version in `package.json` before you use them.

## Rules

- Animate `transform` and `opacity`. Colours are fine for a state change. Never transition `width`, `height`, `top`, `left`, `margin` or `padding`: each frame lays the page out again. The one exception is a disclosure that has to push what is below it; use `slide` there and keep it at `--duration-normal`.
- Never `transition: all`. Name the properties.
- Motion can be interrupted. A CSS transition and a `Spring` pick up from where they are; a keyframe animation restarts, so do not use one for a state that can flip back.
- Write a custom transition with `css`, not `tick`: Svelte turns `css` into a Web Animation, which the browser can run off the main thread for `transform` and `opacity`.
- Do not add `will-change` by default. Add it to one element when you have measured a problem, and remove it when the animation ends.
- One change at a time. A dialog with its backdrop is one change, and so is a group that staggers in. If two separate animations compete for attention, cut one.

## Reduced motion

Some people get ill from movement on a screen, and the system tells you so. Handling it is not optional.

- Once for the app, in a global stylesheet: the end of the tokens file, or the app's main CSS file. Not in a component's `<style>`, where Svelte would scope it to that component. The token files of `svelte-design` already end with this rule.

```css
@media (prefers-reduced-motion: reduce) {
	*,
	*::before,
	*::after,
	*::backdrop {
		animation-duration: 1ms !important;
		animation-iteration-count: 1 !important;
		transition-duration: 1ms !important;
		scroll-behavior: auto !important;
	}
}
```

- That rule is the safety net and it is blunt: it ends every CSS transition and animation at once, fades included. That is acceptable.
- The rule does not reach Svelte transitions, springs and tweens, which run in JavaScript. There, read `prefersReducedMotion.current` from `svelte/motion` (Svelte 5.7 or later) and remove the movement: keep a short fade, drop the travel and the scale. `rise` and `pop` of the recipes do this.
- Reduced does not mean none. A fade and a colour change are fine. What goes is travel, scaling, parallax and anything that loops.

## What Svelte does that is easy to get wrong

- A transition plays only when its own block is added or removed. Inside a nested `{#if}` or `{#each}`, it stays still when an outer block changes, unless you write `transition:fade|global`.
- `transition:` is reversible: if the element leaves while it is still entering, it turns round from where it is. `in:` and `out:` are two separate animations: the element jumps to its full state and leaves from there. Use `transition:` for anything a person can open and close quickly.
- On a page rendered on the server, no transition plays when the page hydrates. That is the behaviour you want; do not work around it. In an app that is not rendered on the server (plain Svelte with `mount`, or a SvelteKit page with `ssr = false`), a `|global` transition and a transition outside any block do play on the first render: render such a block closed, or pass `intro: false` to `mount`.
- `animate:flip` works only on the element directly inside a keyed `{#each}` (`{#each items as item (item.id)}`). It moves every item whose place changes, also when another item is added or removed. It does not animate the item that arrives or leaves: give that one `in:` and `out:`.
- A transition's duration is a number of milliseconds in JavaScript, so it does not read a CSS token by itself. The `motion.js` recipe reads the tokens for you.
- An element that leaves stays in the page until its `out:` ends. Svelte makes it `inert` meanwhile, so it cannot be clicked or focused, but it still takes up its space: keep exits short, or what is around it waits. The exception is an item of an `{#each}` with `animate:flip`: Svelte takes it out of the flow while it leaves, so the others close the gap at once.
- A native `<dialog>` restores focus when it closes itself (`close()`, Escape, a `method="dialog"` form), not when it is removed from the page. Keep it in the page and animate it with CSS instead of wrapping it in `{#if}`; the dialog recipe shows how.
- A duration token read in JavaScript may not be in milliseconds: a production build can rewrite `233ms` as `.233s`. Read both units, as `motion.js` does.

## Check it

1. Turn on reduced motion in the system (or emulate it with a browser tool) and go through the page: nothing travels, nothing loops, everything still works.
2. Trigger each animation and interrupt it halfway: open and close fast, click twice. Nothing jumps or gets stuck.
3. Slow one animation down and watch it: set the duration tokens ten times longer on `<html>` for a moment, or use the browser's own animation tools. Does it start from where the thing comes from, and does anything else shift?
4. If the `svelte-ui-review` skill is installed, run its scan: it reports `transition: all`, transitions on layout properties and movement without a reduced-motion check.

Without a browser tool, say in your answer that the motion was written and not watched.
