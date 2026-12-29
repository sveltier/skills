# Changelog

What changed for someone who uses the skills. Update with `npx skills update`.

## 0.3.0

### svelte-showcase (new)

- A fourth skill, for pages that have to win someone over: a landing page, a hero, a product or pricing page, a sign-in or first-run screen. The other three make a page correct; this one makes it striking.
- What it adds: a field of deep colour that the page opens and closes on, a heading at poster size, the product on a stage (a real view of it at a readable size in a lifted frame, beside the heading or hanging over the section below), the atmosphere of the design language (a grid, a glow, the grain of paper; none in Maison), feature rows that each show a piece of the product at its real size, a bright band in the middle of the page for figures at poster size, and movement on arrival and on first scroll into view.
- A budget, so striking does not become loud: one field, one bright band, one stage, one atmosphere. Screens people work in take nothing from it.
- What to do when goods have no photographs: never an empty frame; a shelf of flat drawings in the colours of the page for things with a simple outline, and a list set in type like a menu for the rest.
- Recipes in Svelte 5 (5.29 or later, for `{@attach}`), built from the tokens only, each with its reduced-motion form.

### svelte-design

- New tokens in all five token files, with dark values: `--color-field`, `--color-on-field` and `--color-field-accent` (the deep colour a landing page opens and closes on, the text on it, and the phrase that stands out), and `--shadow-lifted` (the deep shadow of the one large view such a page puts on show). Copy them from the token file if your app installed the tokens earlier.
- The landing-page rules point to `svelte-showcase` when it is installed.

## 0.2.0

### svelte-design

- An app that already has a design system is followed, not overwritten: the rules stay, and the token names in them are replaced by the app's own. The Tailwind notes now say when to follow the app's theme and when the tokens become the theme.
- One page asked for is one page built. The skill no longer reads as a licence to restyle the rest of the app.
- The rules for a landing page (display heading, bands, a lead view of the product) are kept apart from the rules for every page, so a settings screen does not get a hero.
- Where a design language differs from a general rule, the language wins, and the contradictions between the two are gone (Maison's accent, Milano's pill and serif, Aurora's glow).
- Fonts: each language lists the exact files to import. A static font package loads weight 400 only unless each weight is imported, which left headings and buttons in a faked bold.
- The token files end with a `prefers-reduced-motion` rule, so an app built from them handles reduced motion from the first page.
- Pages came out too quiet: small pale text, status labels that looked alike, and the place where the task is finished easy to miss. There are now rules for the size of what people read, for telling statuses apart, for that place, and for a landing page's first screen.
- The check at the end works without a browser tool and without `svelte-check` installed, and says what to do in each case.

### svelte-motion

- `rise` and `pop` (before: `fly` and `scale`) turn round when they are interrupted, leave one step faster than they enter, and read the element's own duration tokens. A menu closed while it was still opening used to jump.
- Every recipe reads the duration tokens. Before, several had the numbers typed in.
- Corrected: transitions do play on the first render of an app that is not rendered on the server; `animate:flip` also moves items when one is added or removed; a `<dialog>` animates its exit in Chromium only; the reduced-motion rule now reaches `::backdrop` and belongs in a global stylesheet.
- The menu recipe opens from the right corner in a right-to-left page.

### svelte-ui-review

- The review measures against the app's own design system, fixes without asking only the pages the agent built in the same session, and scans the whole source folder even for one page.
- The scan no longer reports the fallback of a variable (`var(--muted, #888)`), a colour worked out from a token (`hsl(var(--primary))`), the alpha of a mask, a negative margin, or space worked out with `calc()` from a token.
- `no-reduced-motion` is about movement: a fade or a change of colour alone does not raise it; `animate-spin`, `Tween` and `Spring` do.
- `focus-hidden` ties a removed outline to the rule that draws focus for the same element, accepts `:focus:not(:focus-visible)`, and finds `outline-width: 0`, `outline-hidden` and a focus rule that only sets `none`.
- A word that is a variable is no longer read as a colour: `colors.red` in a script, `$red` in Sass, `theme(colors.red.500)`.
- `design-ignore` covers its own declaration, or the next one when the comment stands alone. Before, a comment beside one declaration also silenced the line below.
- New finds: colour names and functions in SVG paint and `style:` directives, `$$props`, `<svelte:component>`, `let:`, events with any name, `transition: 0.3s` with no property, a start bar drawn with an inset shadow, emoji in a script.
- Sass and Less files are listed as not read instead of passing as clean. A `<style lang="scss">` block is read past its `//` comments.
- Several folders can be scanned at once, `--help` prints the usage, an unknown option is an error, folders that start with a dot are left alone, and a file with more findings than a call can spread no longer crashes the scan.

## 0.1.0

The first version: `svelte-design` with five design languages as token files, `svelte-ui-review` with its source scan, and `svelte-motion` with its recipes.
