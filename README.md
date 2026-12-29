# Sveltier Skills

Agent skills that make a coding agent design, review and animate **Svelte 5** interfaces the way a careful front-end developer would.

An agent left to itself picks every colour, size and gap on the spot, so its pages come out looking alike: a gradient, centred sections, three identical cards. These skills make the design decisions once, write them down as tokens, and give the agent a way to check its own work.

![The same page in the five design languages, light and dark](assets/languages.png)

One page, built once from the tokens, in each of the five design languages.

## Install

```sh
npx skills add sveltier/skills
```

That installs the three skills into the project for the agent you use (Claude Code, Codex, Cursor, OpenCode and others). To install one:

```sh
npx skills add sveltier/skills --skill svelte-design
```

The files are copied into the project, in the skills folder of your agent (`.claude/skills` for Claude Code, `.agents/skills` for most others), and the installed commit is recorded in `skills-lock.json`. `npx skills update` fetches a newer version and `npx skills remove` takes them out again. Or copy a folder from [`skills/`](skills) into your agent's skills directory by hand. Each skill is plain Markdown plus a few files; nothing runs on install.

They need Svelte 5; the motion recipes need Svelte 5.20 or later. The Tailwind notes are for Tailwind CSS 4. The scan needs Node 18 or later and nothing else.

## The skills

| Skill | What it does |
| --- | --- |
| [`svelte-design`](skills/svelte-design/SKILL.md) | Decides before it writes: who the screen is for, what leads, and which of five design languages it is in. Installs that language's tokens (colour, type, space, corners, motion, light and dark) and builds pages from them. |
| [`svelte-ui-review`](skills/svelte-ui-review/SKILL.md) | Reviews an existing UI. Runs a source scan, then checks hierarchy, spacing, states and accessibility on the page, and reports each finding with its file, line and fix before it changes anything. |
| [`svelte-motion`](skills/svelte-motion/SKILL.md) | Says when motion earns its place, how long and how far things move, and which Svelte tool fits (CSS, `transition:`, `animate:flip`, `crossfade`, `Spring`, `Tween`, view transitions), with reduced motion handled every time. |

Then ask for what you want:

> Build the settings page. Use the svelte-design skill.

> Review the UI of the billing pages and tell me what to fix.

> The menu and the dialog feel abrupt. Use svelte-motion.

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

## What is checked

Every Svelte example in the skills compiles on Svelte 5 in runes mode without a warning and passes the skills' own scan, and every token an example reads exists in all five token files. The motion recipes were run in a browser: each mounts without an error, a menu closed while it opens turns round instead of jumping, and the reduced-motion rule reaches the dialog and its backdrop. The scan has a test for everything it reports and for the look-alikes it must leave alone. `pnpm test` runs the checks on the text and the scan; CI runs them on every change, and runs the scan on Node 18.

## Contributing

Corrections, clearer wording, a recipe that is missing, a false positive in the scan: all welcome. See [CONTRIBUTING.md](CONTRIBUTING.md).

## Licence

[MIT](LICENSE)
