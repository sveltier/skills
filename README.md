# Sveltier Skills

Agent skills that make a coding agent design, review and animate **Svelte 5** interfaces the way a careful front-end developer would, and make the pages that have to win someone over worth a second look.

An agent left to itself picks every colour, size and gap on the spot, so its pages come out looking alike: a gradient, centred sections, three identical cards. These skills make the design decisions once, write them down as tokens, and give the agent a way to check its own work.

![The same page in the five design languages, light and dark](assets/languages.png)

One page, built once from the tokens, in each of the five design languages.

## Install

```sh
npx skills add sveltier/skills
```

That installs the five skills into the project for the agent you use (Claude Code, Codex, Cursor, OpenCode and others). To install one:

```sh
npx skills add sveltier/skills --skill svelte-design
```

The files are copied into the project, in the skills folder of your agent (`.claude/skills` for Claude Code, `.agents/skills` for most others), and the installed commit is recorded in `skills-lock.json`. `npx skills update` fetches a newer version and `npx skills remove` takes them out again. Or copy a folder from [`skills/`](skills) into your agent's skills directory by hand. Each skill is plain Markdown plus a few files; nothing runs on install.

They need Svelte 5; the motion recipes need Svelte 5.20 or later, and the showcase and effects recipes 5.29 or later. The Tailwind notes are for Tailwind CSS 4. The scan needs Node 18 or later and nothing else.

## The skills

| Skill | What it does |
| --- | --- |
| [`svelte-design`](skills/svelte-design/SKILL.md) | Decides before it writes: who the screen is for, what leads, and which of five design languages it is in. Installs that language's tokens (colour, type, space, corners, motion, light and dark) and builds pages from them. In an app that uses shadcn-svelte it builds from that app's components and sets the language through its theme. |
| [`svelte-ui-review`](skills/svelte-ui-review/SKILL.md) | Reviews an existing UI. Runs a source scan, then checks hierarchy, spacing, states and accessibility on the page, and reports each finding with its file, line and fix before it changes anything. |
| [`svelte-motion`](skills/svelte-motion/SKILL.md) | Says when motion earns its place, how long and how far things move, and which Svelte tool fits (CSS, `transition:`, `animate:flip`, `crossfade`, `Spring`, `Tween`, view transitions), with reduced motion handled every time. |
| [`svelte-showcase`](skills/svelte-showcase/SKILL.md) | For the pages that have to win someone over (a landing page, a hero, a pricing page). Opens the page on a field of deep colour, sets the heading at poster size, puts the product on a stage, and adds atmosphere and a few movements, within a budget so that striking does not become loud. |
| [`svelte-effects`](skills/svelte-effects/SKILL.md) | Effects for those same pages: steps that scroll beside a picture that stays and changes, a heading whose words rise in, figures that count up, a line that draws itself, a stage and a button that answer the pointer. One effect leads and is seen. At most three kinds to a page, each entrance plays once, with reduced motion the page is simply there, and without JavaScript nothing is hidden. |

Then ask for what you want:

> Build the settings page. Use the svelte-design skill.

> Review the UI of the billing pages and tell me what to fix.

> The menu and the dialog feel abrupt. Use svelte-motion.

> Build the landing page, and make it one people remember. Use svelte-showcase.

> The landing page feels static. Add a few effects with svelte-effects.

## Five design languages

A design language is a complete set of decisions. Each one is a single CSS file of custom properties, with a dark value for every colour.

| Language | Character | Suits |
| --- | --- | --- |
| Monolith | Quiet and precise. Monochrome, ink-black actions; colour only carries meaning. | SaaS, dashboards, developer and productivity tools |
| Heritage | Editorial and established. Ivory paper, navy and brass, serif headings. | Finance and advice, publishing, legal |
| Aurora | Modern depth, dark first. Frosted panels over a soft iris glow. | Consumer apps, AI and creative tools |
| Maison | Couture restraint. Black and off-white, one Bordeaux accent, square corners. | Fashion and beauty, hospitality, retail |
| Milano | Warm and tactile. Cream, espresso brown and terracotta, pill-shaped controls. | Lifestyle brands, food and travel, marketplaces |

All five share one type scale (powers of the golden ratio), one space scale (Fibonacci: 2, 3, 5, 8, 13, 21, 34, 55, 89, 144) and the same control heights, so a layout keeps its proportions when the language changes.

The token files are in [`skills/svelte-design/tokens`](skills/svelte-design/tokens). You can use them without the skills: copy one into your app and import it in the root layout. With Tailwind CSS 4 they become the theme; see [`tailwind.md`](skills/svelte-design/references/tailwind.md).

| | |
| --- | --- |
| ![Monolith, light](assets/monolith.png) | ![Aurora, dark](assets/aurora-dark.png) |

## A scan the agent can run

Advice an agent cannot check tends to be skipped. `svelte-ui-review` ships a scan with no dependencies that reads the `.svelte` and `.css` files of an app:

```sh
# in your app, after the install above (Claude Code's folder shown; use your agent's)
node .claude/skills/svelte-ui-review/scripts/scan.mjs src
```

```text
svelte-ui-review: 42 files, 9 findings (3 errors, 4 warnings, 2 notes)

error  color-literal (2)
  A colour typed by hand does not follow the theme or dark mode. Read it from the app's colour token, such as var(--color-…), or currentColor in an icon.
  src/routes/+page.svelte:42  color: #6366f1;
  src/lib/Card.svelte:18  background: white;

error  focus-hidden (1)
  The focus outline is removed and no focus style in the file is for the same element, so keyboard users cannot see where they are. Add a :focus-visible style for it.
  src/lib/Field.svelte:31  outline: none;
```

It finds colours and spacing typed by hand, a hidden focus ring, an app with no dark mode, movement with no reduced-motion handling, `transition: all`, transitions on layout properties, Svelte 4 syntax in a Svelte 5 app, and a few marks of a page nobody designed (gradient text, emoji as icons). `--json` prints the findings for a tool to read.

It leaves alone what is not a mistake: a value inside a token declaration, the fallback of a variable (`var(--muted, #888)`), a colour worked out from a token (`hsl(var(--primary))`), and anything marked with a `design-ignore` comment.

It reads source only, as text, and it does not judge utility classes from a palette (`bg-zinc-900`). Whether a page looks right still takes a look at the page, and the skill says how.

## Any Svelte 5 app

The skills work in any Svelte 5 or SvelteKit app, with plain CSS or with Tailwind. They follow the design system the app already has and set one up only when there is none.

In an app that uses [Sveltier](https://sveltier.com), the UI framework these design languages come from, the skills use its components and theme packs instead of the token files.

In an app that uses [shadcn-svelte](https://www.shadcn-svelte.com), the skills build from the components the app has and add the missing ones with its CLI. The token files are not installed there: each design language also comes as a file in that theme's own variables (`tokens/shadcn-svelte/`), so every component takes the colours, the type and the size of the corners of the language. An app that already has pages keeps its theme, and new pages follow it. [How that works](skills/svelte-design/references/shadcn-svelte.md).

## Does it make a difference

The same agent builds the same page twice from a brief that says nothing about design, once with the skills installed and once without. Both pages are built, measured and photographed, and two judges who are not told which is which pick the stronger one.

![A library loans page built without and with the skills, in light and with the system set to dark](assets/with-without.png)

The brief for this pair, in full: *Build the "My loans" page of a public library's member app. It shows the books the member has on loan (title, author, due date, how many renewals are left; some are overdue, and some are reserved by another member so they cannot be renewed) and the books they are waiting for, with their place in the queue. The member can renew one loan, renew everything that can be renewed, and cancel a hold.*

Across the four briefs of the last round (an invoices screen, a cinema's ticket page, the landing page of a bicycle workshop, and the page above):

| | Without the skills | With the skills |
| --- | --- | --- |
| Picked as the stronger page, out of 8 blind votes | 1 | 7 |
| Pages that follow the system into dark mode | 0 of 4 | 4 of 4 |
| Findings of the scan | 25 to 41 a page | 0 |
| Builds, passes `svelte-check`, no sideways scroll at 320px | 4 of 4 | 4 of 4 |

Read this for what it is. Each page was built once, by one model (Claude Sonnet), the judges are models too, and four briefs are few. Three of the briefs were also used to improve the skills: a first try on them won 3 of 6 votes, the judges' notes went into the text, and the numbers above are from the second try, so only the library page was new to the skills. Both sides ran with the same general coding instructions.

### The showcase skill

`svelte-showcase` was tried the same way, with one question for the judges: which page is the more beautiful and striking.

![The first screen of two pages, each built without and with the skills](assets/showcase-with-without.png)

The briefs for this round, in full: *Build the landing page for Chorus, a rota app for volunteer groups such as food banks and community kitchens. A coordinator sets the shifts for the week, volunteers pick the ones they can do, and when someone drops out the shift is offered to everyone who is free. The page should say what the app does, say that it is free for groups of up to 20 volunteers and costs £9 a month for larger groups, and let a visitor sign up with an email address.* And: *Build the home page of The Lantern House, a small hotel with six rooms in a harbour town. The page should say what kind of place it is, show the rooms with their prices per night and what each one has, say what breakfast is and when it is served, give the address and how to get there, and let a visitor ask for a room for the dates they want.*

| | Without the skills | With the skills |
| --- | --- | --- |
| Picked as the more beautiful page, out of 8 blind votes | 0 | 8 |
| Pages that follow the system into dark mode | 0 of 2 | 2 of 2 |
| Findings of the scan | 32 and 73 | 0 |
| Builds, passes `svelte-check`, no sideways scroll at 320px | 2 of 2 | 2 of 2 |

Five of the eight votes called the difference clear and three called it slight, all three on the hotel page.

This skill took four rounds to get there, and it lost three of them. Its first version lost all 4 votes to the pages built with no skills: a pale first screen with pale cards on it. The second won 5 of 8: a product with a screen won clearly, and a plant shop that showed no plants lost. The third lost all 8: the first screen held up, and the page below it turned into pale boxes with small text. Each time the judges' notes went into the text, and each round used briefs the skill had not seen. The table above is the fourth round, on two briefs that were new to it.

After that round a review of the recipes found bugs: the stage did not hang over the edge of the field, the last button could stay hidden on a tall screen, and a row ran off the side of a phone. They were fixed and checked in a browser. The pages were not built again.

The same limits apply, and more strongly: two briefs, each page built once by one model (Claude Sonnet), four judges that are models, and both sides running with the same general coding instructions. The judges also named what the skill's pages still get wrong: small text inside the product view, and a hotel page with no picture of a room.

### The effects skill

`svelte-effects` was tried on briefs that ask for effects themselves (each ends with *The page should feel alive: add scroll and hover effects*), so the page built without the skills adds effects too. The judges answered two questions: which page moves better while it loads and scrolls, judged from twelve frames of each page in motion, and which is the better page to ship.

![Three frames of one page built with the skills: the picture beside the steps changes as each step reaches the middle of the screen](assets/effects-steps.png)

The briefs of the last round, in full: *Build the page that launches the new season of Aldwin Hall, a concert hall in a mid-sized city. The page should say what the season is, show how subscribing works in three steps (choose your concerts, pick your seats, tickets come by post or to your phone), give three figures about the season (42 concerts, 1,180 seats, 9 first performances), show the three subscriptions with their price (four concerts £96, eight concerts £176, the whole season £640), and let a visitor ask for the season brochure with an email address. The page should feel alive: add scroll and hover effects.* And: *Build the landing page for Bramble, an app parents use to order their children's school lunches. On Sunday a parent chooses the meals for the week, each morning the school kitchen cooks exactly what was ordered, and at lunchtime the child collects it at the hatch. The page should say what the app does, show how a week goes in three steps, give three figures about its use (310 schools, 48,000 lunches a week, 2 minutes on a Sunday), say that it is free for parents and that the school pays £1 a pupil each term, and let a parent ask for Bramble at their school with an email address. The page should feel alive: add scroll and hover effects.*

Three rounds, two new briefs each, eight blind votes on each question:

| Votes for the page built with the skills | Moves better | Better page to ship |
| --- | --- | --- |
| First round | 8 of 8 | 4 of 8 |
| Second round | 2 of 8 | 0 of 8 |
| Third round, the text in this repository | 8 of 8 | 4 of 8 |

The second round was lost, and the reasons were the same from every judge. The pages built with the skills were too quiet: sections rising and figures counting, beside small pale cards. One page built without the skills pinned a picture that went from day to night beside its steps, and won clearly. That went into the text: one effect leads the page and is seen, sections that fade up are not counted as an effect, the picture beside the steps fills its frame and changes with them, and small figures no longer count up.

In the third round the movement won all eight votes, seven of them called slight and one clear. The judges' reason was the picture that changes with the steps; the pages built without the skills were described as fades and count-ups, and their counters were caught on false values half way (35 concerts on the way to 42). The second question split by page, as it did in the first round: the concert hall won 4 of 4, the lunches app lost 4 of 4 to a bolder page with a picker to try, and seven of those eight votes were called slight.

| Third round | Without the skills | With the skills |
| --- | --- | --- |
| Pages that follow the system into dark mode | 0 of 2 | 2 of 2 |
| Findings of the scan | 53 and 46 | 0 |
| Builds, passes `svelte-check`, no sideways scroll at 320px | 2 of 2 | 2 of 2 |
| Nothing left hidden at the end, with reduced motion, or without JavaScript | 2 of 2 | 2 of 2 |

What the judges still named on the pages built with the skills: in every round, that the section with the steps is long, with bare space between the steps; and in the last round, that in the frame taken 0.15 seconds into loading the first screen is nearly empty, with the heading half risen. So read the result narrowly: on these briefs the skill makes the movement better, by a small margin, and it does not by itself make the page better. The same limits apply as above: few briefs, each page built once by one model (Claude Sonnet), judges that are models, both sides running with the same general coding instructions.

### In an app with shadcn-svelte

Here both sides start from the same app: SvelteKit with shadcn-svelte set up (the style `nova`, ten components added) and no pages. So both pages are built from the same components, and the question is what the skills add on top.

![A tenant's page built without and with the skills in an app that has shadcn-svelte, in light and with the system set to dark](assets/shadcn-with-without.png)

The briefs, in full. *This SvelteKit app has shadcn-svelte set up, with a few of its components added. Build the stock screen of Hollis & Daughters, a plant nursery. The staff use it at the counter. It shows the plants they sell as a list (name, pot size, price, how many are in stock) with a status for each (in stock, low, sold out), lets them filter by status and search by name, record a delivery (which plant, how many arrived), and mark a plant as discontinued, which takes it off the list for good. Use made-up but realistic data for about twelve plants. Put the screen at the root route.* And, with the same first sentence: *Build the page a tenant of the Penrose Housing Co-operative sees after signing in. It shows the next rent payment (the amount, the date it is due, a button to pay now), the repairs the tenant has reported with their status (reported, scheduled, done) and the date of the visit where there is one, and a form to report a new repair (where in the flat, what is wrong, how urgent it is, whether someone will be home to let the contractor in). A tenant can also cancel a repair that has not been scheduled yet. Use made-up but realistic data. Put the page at the root route.* And a third: *Build the desk of Marlow & Finch, a small publisher, where an editor works through the manuscripts people have sent in. It lists the submissions (title, author, genre, the date it arrived, how many words) with a status for each (unread, reading, accepted, declined), lets the editor filter by status and search by title or author, open a submission to read the author's covering note and add a note of their own, accept it or decline it with a reason, and delete a submission the author has withdrawn, which removes it for good. Use made-up but realistic data for about ten submissions. Put the screen at the root route.*

Four judges saw each pair without being told which page was which, and answered two questions: which is the better screen to ship, and which looks made for this business.

| | Without the skills | With the skills |
| --- | --- | --- |
| Better screen to ship, out of 12 blind votes | 0 | 12 |
| Looks made for this business, out of 12 blind votes | 0 | 12 |
| The agent set up dark mode that follows the system | 0 of 3 | 3 of 3 |
| The stylesheet has a reduced-motion rule | 0 of 3 | 3 of 3 |
| Built from the app's components, with at most one button of its own | 3 of 3 | 3 of 3 |
| Builds, passes `svelte-check`, no sideways scroll at 320px | 3 of 3 | 3 of 3 |

On the first question ten of the twelve votes were called slight. The judges' reasons were dark mode and statuses that can be told apart at a glance, and on every brief at least one judge found the page built without the skills the tighter one, quicker to scan; on the third brief all four did. On the second question all twelve were called clear. All three pages built with the skills chose the same language, Heritage.

The first two briefs were built before the last review of the text, and the third with the text in this repository. That review made the text more exact (which steps, in which order) and added one rule from the judges' notes below: an action that cannot be undone keeps its word at every width.

What the judges faulted on the pages built with the skills, and it is not small. On the phone the stock screen turned "Delivery" and "Discontinue", which cannot be undone, into two small icons without words, one above the other; all four judges named it, and the page built without the skills kept the words. The tenant's page shows the emergency phone number only once "Emergency" is chosen, where the page built without the skills prints it above the form; and its form sits below a long list on the phone. The publisher's desk puts a labelled search box and a row of filters above its list, so the list starts low, gives a third of a wide screen to a panel that is empty until a submission is opened, and on the phone each of its rows runs to four or five lines.

Read it narrowly. Each page was built once, by one model (Claude Sonnet), the judges are models too, and three briefs are few. The second question also leans towards any page that changes the theme. The files for shadcn-svelte were made for the style `nova` and measured on it; with another style the agent is told to say so and to look at the corners, the fields and the destructive button. Under the pointer, with these colours, a destructive button in dark and the filled button of two languages in light are at about 4 to 1, a little under what text needs. An app on Tailwind CSS 3 is not covered.

## What is checked

Every Svelte example in the skills compiles on Svelte 5 in runes mode without a warning and passes the skills' own scan, and every token an example reads exists in all five token files. The text on the field colours is checked for contrast in every language, in light and in dark. The motion recipes were run in a browser: each mounts without an error, a menu closed while it opens turns round instead of jumping, and the reduced-motion rule reaches the dialog and its backdrop. The effects recipes were run in a browser too: in Chromium, Firefox and WebKit nothing is left waiting after a jump to the end of the page, and in Chromium nothing is hidden with reduced motion, without JavaScript or in print, and nothing widens the page from 320 to 3840 pixels. The scan has a test for everything it reports and for the look-alikes it must leave alone. `pnpm test` runs the checks on the text and the scan; CI runs them on every change, and runs the scan on Node 18.

The files for shadcn-svelte are generated from the same specifications as the token files. The tests hold every colour in them to its token (the destructive colour is the error colour moved by up to 0.06 in lightness, so that it reads on its own tint), check every pair its components draw (text on its surface, the edge of a field, a destructive label on its own tint) for contrast in every language, in light and in dark, and check that every variable and utility the reference tells an agent to write exists in all five files. In a browser, on the style `nova`: every text of the components at rest and the focus line of every action and field, in all five languages in Chromium and in two of them in Firefox and WebKit.

## Contributing

Corrections, clearer wording, a recipe that is missing, a false positive in the scan: all welcome. See [CONTRIBUTING.md](CONTRIBUTING.md).

## Licence

[MIT](LICENSE)
