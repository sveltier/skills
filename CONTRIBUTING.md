# Contributing

Thanks for helping. Everyone taking part follows the [Code of Conduct](https://github.com/sveltier/sveltier/blob/main/CODE_OF_CONDUCT.md) of the Sveltier project.

## What helps most

- A rule in a skill that led an agent to a worse result: open an issue with the prompt, what the agent built, and what you expected.
- A false positive or a miss in the scan: open an issue with the few lines of source that show it.
- A motion recipe that is missing, or one that does not work in your browser.
- Plain wording. The skills are read by agents and by people; a shorter, clearer sentence is a good pull request.

A typo or a wording fix needs no issue. A new skill, a new design language or a new scan rule starts as an issue, so we can agree on it before you write it.

## Setup

You need Node 22 or later and pnpm 10.

```sh
git clone https://github.com/sveltier/skills
cd skills
pnpm install
pnpm test
```

## Trying a change with an agent

A skill is read from the project it is installed in, so try your change in a scratch app, not in this repository:

```sh
npx sv create scratch-app          # or any Svelte 5 app you have
cd scratch-app
npx skills add ../skills           # the path to your clone; add --copy to copy the files
```

Then give your agent a task the skill should change, once with the skill installed and once without (`npx skills remove`), and compare the two pages. One run tells you little: agents vary from run to run, so try two or three tasks. To try the scan alone, run `node ../skills/skills/svelte-ui-review/scripts/scan.mjs src` in the app.

## How the repository is laid out

```text
skills/<name>/SKILL.md      what the agent reads first: when to use the skill, and the steps
skills/<name>/references/   longer material the skill points to, read when needed
skills/<name>/scripts/      code the skill runs
skills/svelte-design/tokens one CSS file for each design language
tests/                      the checks below
scripts/build-tokens.mjs    writes the token files from the design briefs in @sveltier/ui
```

## The checks

`pnpm test` has to pass. It checks that:

- every `svelte` code block in a skill compiles on Svelte 5 in runes mode without a warning, and passes the scan;
- every token a code block or a sentence names exists in the token files, and the five files define the same tokens, each colour with a dark value;
- the text on the field colours can be read in every language, in light and in dark;
- every file a `SKILL.md` points to exists, and its front matter has a `name` that matches its folder and a `description` that says when to use it;
- the scan reports what its tests say it reports.

A change to the scan comes with a test in `tests/scan.test.mjs`: the source that should be reported, and a line that looks similar and should not. The scan has no dependencies and runs on Node 18; CI runs its tests there too, so keep to what Node 18 has.

## Writing a skill

- Write a `SKILL.md` an agent can act on: steps in order, each rule concrete enough to check. "Use `--space-8` between controls in a group" is a rule; "use consistent spacing" is not.
- Keep `SKILL.md` under 500 lines. Move long material to `references/`.
- Make every code block complete, so it compiles by itself.
- The token files are generated. To change a value, change it in the theme pack of `@sveltier/ui` and run `pnpm build:tokens <path to @sveltier/ui/design>`.

## Pull requests

One change per pull request, with a title in the form `fix: …`, `feat: …` or `docs: …`. For a change to the text of a skill, say what an agent did before the change and what it does after; "Trying a change with an agent" above says how to find out. Add a line to `CHANGELOG.md` for anything a user of the skills would notice.
