# What to look for on the page

Go through these for each page in scope, at 375px and at 1440px, in light and in dark. Each question has a finding behind it when the answer is no.

## Hierarchy

- Within three seconds, is it clear what this page is and what to do on it?
- Is exactly one element the most important on the screen? Does each task (a form, a dialog) have one filled button, and only one?
- Are the levels of text few (heading, body, secondary, and captions at most), each clearly different in size or weight?
- Does anything shout that should not: a coloured heading, a filled secondary button, an icon in the primary colour?
- Is anything a person has to read set small and pale at once? Is most of the page below the size of body text?
- Is the place where the task is finished (a summary, a detail pane, a form) easy to find, also while it is empty, and on the phone without scrolling past everything else?

## Character

- Could this page belong to any product? Is the product named, and is the content the real thing (names, figures, the words of its trade) and not filler?
- Does a long landing page vary its surfaces, or is every section the same box after the same gap?

## Rhythm and alignment

- Are related things closer to each other than to the rest? Is the gap inside a group smaller than the gap around it?
- Do the left edges line up? Count the distinct left edges on the page: more than three or four means things are placed by eye.
- Is the text start-aligned, with lines of body text no longer than about 75 characters?
- Does the content have a maximum width on a wide screen, or does it stretch from edge to edge?
- Are the controls in a row the same height, and are their labels on the same baseline?

## Colour and depth

- Is colour used for meaning (an action, a state) and not for decoration? Where there is a meaning (a destructive action, a status, the last places left), is it shown?
- Can a list be scanned by its status labels: can two of them be told apart at a glance, and are their words readable on their fill?
- In dark mode: is every surface dark, is the text readable, did any image, icon or shadow stay as it was in light?
- Does body text have a contrast of at least 4.5 to 1 against its background, and large text 3 to 1? Check the muted and subtle text first.
- Do shadows appear only on things that float? Is there one kind of corner per kind of thing?

## States

- Do buttons, links, rows and fields respond to hover and to a press? Does a row or a card that can be chosen look it before the pointer is on it?
- Does a disabled control look disabled, and say why where that is not obvious? Does an item that cannot be chosen (full, sold out, past) look different from the ones that can?
- Is the selected row or card unmistakable, in dark too?
- What does the page show while its data loads? With no data, or when a filter leaves nothing? When the request fails? Trigger each one if you can. A page that fetches nothing has no loading or error state to miss.
- Does a form say which field is wrong, next to the field, in words?
- After an action, does something confirm it happened?

## Words

- Does every button say what it does, with a verb?
- Is the text in sentence case, without filler ("Welcome to", "Please note that")?
- Do numbers, dates and money follow one format across the page?

## Small screens

- At 375px, does anything scroll sideways, overlap or get cut off? Look at code samples, long email addresses and placeholders.
- Where a list sits beside its details on a wide screen, does the phone show one at a time, with a way back?
- Are touch targets at least 44px each way and not packed against each other?
- Does a wide table have a plan: a scroll area of its own, fewer columns, or a list?

## Keyboard and assistive technology

- With Tab alone, can you reach every control, in an order that follows the page?
- Is the focused control always visible?
- Does Escape close what is open, and does focus go back to what opened it?
- Does every field have a label, every image an `alt`, every icon-only button a name (`aria-label`)?
- Are headings in order (one `h1`, then `h2`, no skipped levels), and is the page inside `main`?

## Motion

- Does anything move that did not need to: content that animates in on load, hover effects that shift the layout?
- Is every animation short (an everyday one no longer than the app's `--duration-slow`, about 400ms) and does movement stop when the system asks for reduced motion?
