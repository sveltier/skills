---
name: svelte-effects
description: Add effects to a page of a Svelte 5 or SvelteKit app that is made to be looked at. Steps that scroll beside a picture that stays and changes, a heading whose words rise in, figures that count up, a line that draws itself, a picture that is uncovered, a band of words that runs with the scroll, a stage, button or card that answers the pointer. Each is built from the svelte-design tokens and is short and rare; with reduced motion nothing moves, and without JavaScript nothing is hidden. Use it when the user asks for effects, scroll effects or animation on a landing or marketing page, wants a page to feel alive, dynamic, interactive or premium, or says it feels static, flat or dead. For menus, dialogs, lists and anything else that opens, closes or reorders, use svelte-motion.
license: MIT
---

# Svelte effects

`svelte-motion` is for movement that answers a question: did my press register, where did this come from. An effect answers nothing. It is there because a page that moves a little when you arrive and when you scroll feels made, and one that does not feels printed. That is a real reason on a page made to be looked at, and no reason at all on a screen people work in.

So an effect has to be rare, short and impossible to be annoyed by. It also has to be seen: someone who asks for a page that feels alive, and gets a page where things fade up as they arrive, has been given nothing. This skill is the rules for both; the code is in `references/recipes.md`.

## Where it applies

- A landing page, a launch or marketing page, a pricing page, a portfolio, an about page.
- Never a screen people work in: a dashboard, a table, a form, settings. There, use `svelte-motion` and nothing from here.

Read `svelte-design` first: the effects are built from its tokens. If `svelte-showcase` is installed, it lays the page out and this skill makes it move. Build the page complete and still, then add the effects: an effect cannot save a page that does not work without it.

## One effect leads

Choose first the one effect that is this page's own, and build it properly. It is about what the page is about, it is large, and the visitor meets it in the first two screens of scrolling. The other effects are small and support it.

- A page that tells a process or a journey (how it works, how a day goes, how an order travels): the steps scroll beside a picture that stays and changes with each one. This leads more pages than anything else here.
- A page that is one claim: the words of its heading rise as it loads. Further down, a line draws itself under the phrase that matters.
- A page with one great picture below the first screen: it is uncovered as it is reached, and drifts.

Sections that rise a little as they come into view are not an effect. That is the ground every such page has (`reveal` in `svelte-showcase`, the entrances in `svelte-motion`), and it does not count below. If rising sections and a count are all a page does, it has no effect yet.

## The budget

- At most three kinds of effect on a page, and one of them leads. A kind may repeat (every section heading may rise the same way); three different tricks in three sections is the limit. Asked for effects, use the three: the one that leads and two that support it.
- One entrance to a screenful. Two things moving at once compete, and the visitor watches neither. What answers the pointer does not compete: it moves only when asked.
- Each entrance plays once. What answers the pointer answers each time the pointer comes, and then stops. Nothing loops, pulses, floats or runs by itself, and what is tied to the scroll moves only while the visitor scrolls.
- Nothing the visitor came to read takes more than about a second to be there.

On a page built with `svelte-showcase`, its own three movements (the arrival, sections rising, the stage settling) are the ground and do not count. Two effects here touch its rules, and both are narrow on purpose: the band of words is decoration between two sections, never the text people read, and the light round the edge goes once round one card, in place of the `Spotlight` there.

## Choose by what the page has

An effect needs a subject. Start from what is on the page, not from the list.

| The page has | The effect | In the recipes |
| --- | --- | --- |
| A process or a journey in three or four steps | The steps scroll beside a picture that stays and changes with each | Steps beside a picture that stays |
| One strong heading to a screen | Its words rise into place one after another | `Words.svelte` |
| A figure of three digits or more at poster size | It counts up when scrolled into view | `CountUp.svelte` |
| One phrase a heading stresses | An underline draws itself under it | A line that draws itself |
| A large picture or panel | It is uncovered from the top, then drifts a little against the scroll | A picture that is uncovered |
| A set of words the page already says (what it does, who it is for) | A band of them runs sideways with the scroll | A band of words |
| A stage, and one main button | They lean and move a little toward the pointer | A stage and a button |
| One card the page recommends (a plan, a product) | A light goes once round its edge when the pointer comes onto it | A light round the edge |
| A long page people read to the end | A bar across the top fills as it scrolls | Reading progress |

Three that go together on most landing pages: the steps beside a picture that stays, the words of the first heading, and one counting figure or one drawn line further down. A page with no process in it takes the words of the heading, the stage answering the pointer, and the picture that is uncovered.

An entrance plays for what is below the screen when the page loads. The first screen has two of its own: the words of the heading (`when="load"`) and the arrival of `svelte-showcase`. A line, a picture or a figure on the first screen is simply there.

## What every effect keeps to

1. **With reduced motion the page is simply there.** Every rule that moves something is inside `prefers-reduced-motion: no-preference`, and every script that moves something or makes it wait checks the setting first. A picture that changes with the steps still changes, at once. A rule that makes something wait is for `screen` only as well, so that a printed page is whole.
2. **Without JavaScript nothing is hidden.** A waiting state (transparent, clipped, moved away) is styled only on an attribute a script sets, `data-seen="false"` in the recipes, never on the element as written. The page the server sends is the finished page. The steps beside a picture that stays are the one effect that needs a script to show everything; without one they are stacked, each step with its picture.
3. **What is on screen at load stays.** An element waits only if it is below the screen when the page loads. Nothing already painted disappears to make an entrance.
4. **Nothing that takes part in layout changes.** What moves is `transform`, `translate`, `opacity` and `clip-path`; a colour or the angle of a gradient may change with them. Never a size, a margin or a position, so nothing below moves and the page never jumps.
5. **Small distances.** A word rises by its own height. A panel moves `--space-34` at most. A stage leans three degrees at most. A button follows the pointer by `--space-8` at most.
6. **Durations and easing are the tokens.** `--duration-slower` is the longest an entrance takes; a count takes about a second.
7. **Scroll-linked movement is CSS** (`animation-timeline`), inside `@supports`. Where the browser does not have it, the thing is still. No scroll listeners, and the page always scrolls at its own speed.
8. **Pointer effects are for a mouse**: inside `@media (hover: hover)`, and never the way to reach or read anything.
9. **Words stay words, and figures stay true.** A heading split for the eye keeps its sentence for a screen reader (a hidden copy of it, with the pieces `aria-hidden`). A figure that counts has its final value for a screen reader, and only a large figure counts: a small one says something false on the way (1 year on the way to 2). Decoration is `aria-hidden`, and says nothing the page does not also say in real text.
10. **Colours are the tokens.** A light is `--color-primary`, two pixels wide. No glow, no neon, no gradient that moves. On a field, use `--color-field-accent` and `--color-on-field`: `--color-primary` can be the field's own colour.

## What turns alive into tiring

- A different effect in every section.
- A picture that stays which is a small card in a tinted box, beside steps set as small grey captions: a long, empty section that moves and shows nothing.
- Text that has to be waited for: a paragraph that fades in word by word, a typing cursor, a heading that scrambles.
- Anything that keeps moving: a row that loops for ever, floating shapes, a pulsing button, a background gradient that drifts, a border that keeps turning.
- Taking over the scroll: changing its speed, snapping every section into place, turning it sideways.
- Parallax on text, or parallax far enough to notice as parallax.
- A custom cursor, a trail behind the pointer, particles.
- A lean, a lift or a light on every card.
- An entrance that replays each time the thing comes back into view.
- An effect on the thing people are trying to click that moves it away from the pointer.

## Build it

`references/recipes.md` has each effect as working code, with the two attachments they share (`seen` and `pointer`, in `effects.js`). The recipes need Svelte 5.29 or later for `{@attach}`; check `package.json`.

1. Finish the page with no effects, and look at it. It has to be good still.
2. Choose the effect that leads, then two more from the table, each for something the page already has. Fewer only if the page has nothing for them.
3. Add them one at a time, and scroll the page after each.
4. If one makes the page worse, or you cannot say what it is for, take it out.

## Check it

1. Turn on reduced motion (in the browser's rendering settings, or with `page.emulateMedia({ reducedMotion: 'reduce' })`): the page is complete and nothing is hidden or waiting.
2. Turn off JavaScript and load the page: every heading, figure and picture is there. Open the print preview before scrolling: the same, and every figure shows its real value.
3. With motion on, scroll to the end, quickly, in a tall window: nothing is left transparent, clipped or uncounted, including what ends the page.
4. Stop scrolling and take your hand off the mouse: two seconds later nothing is moving.
5. At 375 pixels wide: no sideways scroll, the steps are stacked with their pictures, and nothing depends on a pointer.
6. Count the kinds of effect: three at most, and one entrance to a screenful. Name the one that leads and say what it shows; if it cannot be named, the page has none.
7. Look at the section with the steps whole: the picture fills its frame, the steps can be read from across the room, and no screenful of it is mostly empty.
8. Run the scan of `svelte-ui-review` if it is installed.
