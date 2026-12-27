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

Or copy a folder from [`skills/`](skills) into your agent's skills directory by hand. Each skill is plain Markdown plus a few files; nothing runs on install.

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
node skills/svelte-ui-review/scripts/scan.mjs path/to/app/src
```

```text
svelte-ui-review: 42 files, 9 findings (3 errors, 4 warnings, 2 notes)

error  color-literal (2)
  A colour typed by hand does not follow the theme or dark mode. Read it from a colour token: var(--color-…), or currentColor in an icon.
  src/routes/+page.svelte:42  color: #6366f1;
  src/lib/Card.svelte:18  background: white;

error  focus-hidden (1)
  The focus outline is removed and nothing replaces it, so keyboard users cannot see where they are. Add a :focus-visible style.
  src/lib/Field.svelte:31  outline: none;
```

It finds colours and spacing typed by hand, a hidden focus ring, an app with no dark mode, motion with no reduced-motion handling, `transition: all`, transitions on layout properties, Svelte 4 syntax in a Svelte 5 app, and a few marks of a page nobody designed (gradient text, emoji as icons). `--json` prints the findings for a tool to read.

It reads source only. Whether a page looks right still takes a look at the page, and the skill says how.

## Any Svelte 5 app

The skills work in any Svelte 5 or SvelteKit app, with plain CSS or with Tailwind. They follow the design system the app already has and set one up only when there is none.

In an app that uses [Sveltier](https://sveltier.com), the UI framework these design languages come from, the skills use its components and theme packs instead of the token files.

## What is checked

Every Svelte example in the skills compiles on Svelte 5 in runes mode without a warning and passes the skills' own scan, and every token an example reads exists in all five token files. `pnpm test` runs those checks; CI runs them on every change.

## Contributing

Corrections, clearer wording, a recipe that is missing, a false positive in the scan: all welcome. See [CONTRIBUTING.md](CONTRIBUTING.md).

## Licence

[MIT](LICENSE)
