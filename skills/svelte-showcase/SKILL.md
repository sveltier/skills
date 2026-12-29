---
name: svelte-showcase
description: Make a page of a Svelte 5 or SvelteKit app striking, not only correct. For pages that have to win someone over (a landing page, a hero, a product or pricing page, a sign-in or first-run screen) it opens the page on a field of deep colour, sets poster-size type on it, puts the product on a stage, and adds atmosphere, depth and a few movements, all built from the svelte-design tokens in each of its five design languages. Use it when the user asks for a beautiful, stunning, impressive, premium or eye-catching page, wants a hero or a landing page, or says the UI looks plain, flat or boring or has no effects.
license: MIT
---

# Svelte showcase

A page can follow every rule and still be forgettable. Restraint makes it correct; it does not make anyone stop and look. What does is contrast taken further than feels safe: a whole screen of one deep colour where a pale page was expected, type far larger than the text beside it, the product shown big enough to read, and movement at the two or three moments someone is looking.

This skill adds those. It builds on `svelte-design`: the tokens, the language and its rules stay as they are, and every value here still comes from a token. Read that skill first when it is installed. In an app with its own design system, use the app's variables where a recipe names a token.

## Where it applies

- A page that has to win someone over: a landing page, the home page of a product or a business, a pricing or product page, a sign-in screen, the first screen of an app before it has data.
- Not a screen people work in. A list, a form, a table or settings takes nothing from this skill. If the user finds such a screen plain, the answer is hierarchy and states (`svelte-design`) and movement that explains (`svelte-motion`), not a backdrop.

## The budget

Effects lose their force when they are everywhere. One page gets:

- one field of deep colour, used twice: the page opens on it and closes on it;
- one bright band in the middle of the page, in the accent of the field;
- one heading at poster size, on the opening field, one set of figures at that size on the bright band, and one line on the close;
- one stage: what is on offer, large;
- one atmosphere, on the opening field;
- movement when the page arrives and when a section first scrolls into view, and a response under the pointer.

Spend all of it. A landing page that uses none of these is the plain page the user did not want. The two common failures are a pale first screen, and a strong first screen over a page that turns into pale boxes with small grey text: the page has to hold its colour and its scale all the way down. Do not spend any of it twice.

## 1. The field

The first screen is not the page background. The header, the heading, the introduction, the button and the stage all sit on one field of the language's deep colour, edge to edge:

- `--color-field` is behind it, `--color-on-field` is the text on it, and `--color-field-accent` is the one phrase of the heading that stands out. Each language has its own, in light and in dark (see the table in section 4). Quieter text on the field is `--color-on-field` mixed toward transparent, at 70% or more so it stays readable, never a grey token made for the page.
- The main button on the field is inverted: `--color-on-field` behind words in `--color-field`.
- The middle of the page has its own colour: one full-width band filled with `--color-field-accent` and written in `--color-field`. It holds what deserves poster size there: three figures, the numbered steps, or the prices. It stays bright in dark mode.
- So the page reads, from the top: field, page, bright band, page, field. The sections on `--color-background` between them carry tinted blocks (the field mixed into the background at 13%), not rows of white cards.
- The page closes on the field again: a band with one short line at poster size on the left and the action on the right, so neither half is empty. This takes the place of the `--color-primary` band in `svelte-design`.
- A subject with a colour everyone expects takes that hue: plants are green, the sea is blue. Copy `--color-field` from the language into the app's token file and change only its hue, the third number of `oklch()`, in the light block and in both dark blocks. Lightness and chroma stay as they are, so the text on it stays readable. In the dark blocks give `--color-background`, `--color-surface` and `--color-surface-raised` that hue as well, or the dark page sets a brown panel on a blue field. In Monolith and Maison the field is ink and stays ink.
- Nothing else is filled with the field colour or its accent, and nothing on the field is filled with `--color-primary`.

## 2. Scale

- The first heading is a poster. Set it at `--text-display` times 1.618 on a wide screen, in `--font-display`, with a line height of 1.05 and no more than about 18 characters to a line. Write it short enough to break into two or three lines: eight words, not fourteen. It is the largest thing on the page by a wide margin.
- One phrase of it carries the emphasis, in `--color-field-accent`. In a language with a serif display font (Heritage, Maison, Milano) the phrase is also italic. Never a gradient.
- Under a poster, the introduction is `--text-xl`, two lines at most. Large beside small is the point: do not let it grow to meet the heading.
- A figure that matters (a price, a time saved) can be a poster too: the number at poster size, its unit and its label small beside it.
- Everything else keeps the sizes of `svelte-design`.

## 3. The stage

The strongest picture a page has is the thing it offers.

- Build a real view of it in markup: the actual screen, with plausible names, figures and states. Detail is what makes it look real; a box with three grey bars looks like a placeholder.
- Build it at the size of the real thing. The words in it are `--text-md`, and nothing in it is smaller than `--text-sm`. If the whole screen does not fit, show less of it, a list of four rows and not the whole app, never the same screen shrunk until nobody can read it.
- Put it in the frame of `references/recipes.md` (`Stage.svelte`), with `--shadow-lifted`.
- Choose the composition by the shape of what is staged:
  - narrow (a list, a card, a form, a phone screen): beside the heading. The text takes 61.8% of the width and the stage the rest. The whole stage is on the first screen and is at least half as tall as the screen: a small card adrift in its column is not a stage.
  - wide (a screen with columns, a table, a board): under the heading, wider than the text above it. At 1440 by 900 at least a third of it is visible without scrolling, and what shows is its content, not only its title. It hangs over the edge of the field into the section below, so the page reads as layers and not as stacked boxes.
- A demo is a picture: the frame is `role="img"` with a label, and what is inside is `inert`, so the keyboard does not stop in it. Content people are meant to read or use is not a picture: a menu, a price list, a timetable, or a form the visitor really uses (a sign-up, a booking) is staged with `live`, so it keeps its text, links and fields. Such a form starts in a state that makes sense before anything is chosen, with no total of zero.
- A business with no screen to show (a workshop, a restaurant, a studio) stages what it sells in the same way: the menu, the price list, the timetable or the booking form, complete, in a frame of its own. With photographs from the user, the photograph is the stage.

### When there are no photographs

Goods and rooms want photographs, and often there are none. A page that sells things and shows none of them loses to a plainer page that does. So:

- Never ship an empty frame, a grey box or the words "photo to come".
- Show the goods anyway. Things with a simple outline (a bottle, a plant in a pot, a mug, a loaf, a board) are drawn as flat shapes: one closed path each, filled with two or three colours of the page, standing on the floor of a frame. Every frame is the same shape and the same tint; every drawing is different, because a drawing used twice reads as a placeholder. No outlines, no gradients, no small detail. The shelf in the recipes shows the form.
- Things that cannot be drawn in one simple shape (a bicycle, a dish of food, a room, a face) are not drawn. Set them in type, the way a good menu does: the name large in the display font, one line about it, the price at the same size as the name (the list in the recipes).
- Say in your answer which photographs would lift the page and where they go.

## 4. Atmosphere

One layer on the opening field, starting behind the header. The language decides which:

| Language | The field | Atmosphere on it | Emphasis in the poster |
| --- | --- | --- | --- |
| Monolith | Ink | A grid of hairlines that fades toward the edges | Grey |
| Heritage | Navy | Paper grain | Gold, italic |
| Aurora | Deep violet | The glow, in the two top corners | Mint |
| Maison | Near black | None. Empty space and scale are the atmosphere | Stone, italic |
| Milano | Terracotta | Paper grain | Straw, italic |

`Backdrop.svelte` in the recipes draws them from tokens. No second shape behind the stage: an arch or a blob half hidden by a window looks like a mistake.

## 5. Down the page

A strong first screen is the easy part. What decides the page is whether the rest keeps up.

- Features are rows, not cards. Each row has the words on one side and a piece of the product on the other (a list with one row chosen, a status, a total), at the size it has on the stage, standing on a tinted block. Alternate the sides. Two or three rows; a row is as tall as its piece, so nothing is half empty.
- No grid of bordered boxes with a small heading and two lines of grey text in each. That is where a strong page goes ordinary, and a box stretched to match a taller neighbour is left half empty.
- Type keeps its scale: a section heading is `--text-display`, a feature heading `--text-headline`, the words beside it `--text-lg`. No sentence a visitor is meant to read is smaller than `--text-md`; only a label, a status or a note under a button is `--text-sm`, and nothing is smaller than that.
- The bright band comes after the features, with its figures at poster size: the number in the display font, its unit and its label small beside it.
- Whatever fills the full width does so: a table, a list or a form that stops halfway across leaves the other half looking forgotten. Put something that belongs beside it, or let it take the width.
- `--shadow-lifted` is for the stage, and for the main button while the pointer is on it. Everything else keeps `--shadow` or none. In Maison both are `none`: a hairline does the work.
- The main button rises two pixels under the pointer and its arrow moves. A card that can be chosen (a price, a product) answers the pointer with a soft light that follows it (`Spotlight.svelte`), only on a device that hovers.

## 6. Movement

Three moments, each once:

- Arrival: the heading, the introduction, the button and the stage come in one after another, 89ms apart, in CSS, so they play on the server-rendered page without waiting for JavaScript.
- Scrolling: a section rises into place the first time it enters the view (`reveal` in the recipes). It never hides what was on screen at load, and it does not replay.
- The stage settles: tilted back a little as it enters, flat by the time it is a third of the way up the screen. Only under the heading, only for a demo (not a form in use), and only where the browser has scroll-driven animations.

All of it is inside `prefers-reduced-motion: no-preference`, or checks the setting in JavaScript. With reduced motion the page is simply there. For anything that opens, closes or reorders, use `svelte-motion`. If the user asks for more movement than these three, and `svelte-effects` is installed, it has the effects and the budget for them: read it before you add any.

## 7. Build it

`references/recipes.md` has the code: the first screen as a whole, then each part. The recipes need Svelte 5.29 or later for `{@attach}`; check `package.json`. If the app's token file has no `--color-field` or `--shadow-lifted` (it was installed before this skill), copy those tokens, with their dark values, from the token file of the language in the `svelte-design` skill.

The order that works:

1. Write the heading until it says what the visitor gets in about eight words, and choose the phrase that carries the emphasis.
2. Build the view of what is on offer, complete and at real size, before any decoration.
3. Lay out the first screen on the field, in the composition that fits the stage.
4. Add the page below: the feature rows, the bright band, the goods or the prices, then the close on the field.
5. Add the atmosphere and the movement last.

## 8. Look at it

1. Run the checks of `svelte-design` step 5; all of them still apply.
2. Take a screenshot of the first screen at 1440 by 900 and at 375 wide, in light and in dark. In each: the screen is the field colour and not the page colour, the heading is the largest thing by far, the stage is visible and its words can be read, and there is one button.
3. Scroll the whole page once, then look at it whole, small enough to see it all at once. It reads as bands: field, page, bright band, page, field. No stretch of it is pale boxes with small text. The goods can be seen, no box or band is half empty, and nothing keeps moving after it has arrived.
4. Set the system to reduced motion and reload: everything is in place at once, and nothing is missing.
5. Without a browser tool, say in your answer that the page was not looked at. This skill is about how the page looks; an unseen page is unfinished.

## What turns striking into loud

- A third fill, or the field under every other section.
- A second atmosphere, or a glow behind each section or card.
- Poster type on every heading. Between the opening and the close a section heading is `--text-display` at most.
- Movement that never stops: floating shapes, a pulsing button, a scrolling strip of logos.
- Text people have to read that moves against the scroll, or a section that animates every time it passes.
- A tilt or a lift on every card. The stage settles once; a card gets the light and nothing else.
- Gradient text, a rainbow border or one that keeps turning, a bright colour the tokens do not have.
- A first screen of heading and button only, with the product below the fold.
- Icons in coloured circles where a piece of the product should be.
