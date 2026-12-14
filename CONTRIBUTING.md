# Contributing

Thank you for helping. By taking part you agree to follow the [Code of Conduct](CODE_OF_CONDUCT.md). To report a vulnerability, see [SECURITY.md](SECURITY.md), and do not open a public issue for it.

## Setup

Use the Node version in `.nvmrc`, then install:

```sh
npm ci
```

Useful commands:

| Command                   | What it does                                               |
| ------------------------- | ---------------------------------------------------------- |
| `npm run storybook`       | Starts Storybook, the documentation and the live demos.    |
| `npm run build-storybook` | Builds the static Storybook that the browser tests use.    |
| `npm test`                | Runs the unit and integration tests.                       |
| `npm run test:a11y`       | Runs axe-core on every story.                              |
| `npm run test:e2e`        | Runs the Playwright tests in Chromium, Firefox and WebKit. |
| `npm run size`            | Checks the bundle-size budgets.                            |
| `npm run check:deploy`    | Checks the Storybook deploy workflow and its smoke check.  |

## Before you open a pull request

Run the one command that CI runs:

```sh
npm run ci:verify
```

It runs lint, unit-structure checks, format check, typecheck, tests, build, a smoke test of the built package, export checks, bundle-size budgets, the type check of the example app and the README example, the checks of the Storybook deploy workflow, and the Storybook build.

Keep pull requests small, and describe what changed and how you checked it. The pull request template lists what to fill in.

## Commit messages

Commit messages are conventional commits with a required scope, for example `feat(core): add range selection`. `npm run commit` walks you through it, and a git hook rejects messages without a scope.

## Storybook previews

Every pull request from this repository gets a preview of the static Storybook, deployed to its own Vercel project by `.github/workflows/storybook-deploy.yml`. The workflow first runs `npm run ci:verify`, then builds and deploys, then posts the preview URL in the job summary and checks that the index page and a docs page answer. Pull requests from forks get no preview, because GitHub gives them no secrets.

- The preview is built by the workflow, not by Vercel's Git integration, which is turned off in `vercel.json`. Nothing reaches Vercel without passing the verify gate.
- The workflow reads three repository secrets that the repository owner adds: `VERCEL_TOKEN`, `VERCEL_ORG_ID` and `VERCEL_PROJECT_ID`. A fourth, `VERCEL_AUTOMATION_BYPASS_SECRET`, is only needed when the Vercel project has Deployment Protection on. Never put any of them in the repository or in a log.
- The workflow only runs once it is on the default branch, and previews only appear after the secrets are set.
- There is no production deployment yet. The production job in the workflow is off unless the repository variable `STORYBOOK_PRODUCTION_DEPLOY` is `enabled`, and it then waits for the `storybook-production` environment to be approved.
- `npm run check:deploy` checks the workflow and `vercel.json` without running them, and runs the smoke check against a local test server. It is part of `ci:verify`.

## Changesets

Changesets are not set up yet. They arrive with the release setup, and this section will then say how to add a changeset to a pull request. Until then, do not add one, and do not change the version in `package.json`.

## Code conventions

The repository follows the Architecture Kit rules in `.cursor/rules/`. In short: every unit is a folder, types, constants and helpers live in their own files, and user-facing text does not sit in TSX as a string literal. See [AGENTS.md](AGENTS.md) and [architecture.md](architecture.md).

### Integration tests

Keyboard integration tests live in `src/test/integration/`. They drive realistic components with `userEvent` in jsdom and check what a user and a screen reader would see.

- **Test components** are unit folders that import the library through its public entries (`@react`, `@spatial`, `@use-focus-trap`): `Listbox`, `Grid`, `Masonry` (spatial layout, boxes from `@test/fixtureBoxes`) and `DialogList` (a dialog with a list inside, under a focus trap). They are for tests only and ship nothing.
- **Suites** are the `*Suite` folders, one per behavior: list navigation, typeahead, selection, callbacks, pause-while-editing, grid, masonry and dialog.
- **`keyboardSession`** holds the helpers. Send keys with `press`, `tab`, `type` or `click`, not with `user.keyboard` directly, so that after every key the test asserts there is exactly one `tabIndex` 0 in the collection. Use `expectFocusAt` and `expectSelection` to check DOM focus and `aria-selected`.
- jsdom has no layout. Spatial and masonry cases get their geometry from fixture boxes, and real-browser layout checks do not belong here.

Run them with `npx vitest run src/test/integration`. CI runs the whole suite on React 18 and React 19, and it should stay well under 30 seconds.

### Keyboard tests in real browsers

`e2e/` holds the Playwright tests that need real layout, which jsdom cannot measure: the masonry arrow walk, Page Up and Page Down in a grid, the focus trap, typeahead and the visible focus outline. They run in Chromium, Firefox and WebKit against the static Storybook build, one scenario per unit folder.

```sh
npx playwright install --with-deps    # once: downloads the three browsers
npm run build-storybook               # the tests serve storybook-static
npm run test:e2e                      # all three browsers
npm run test:e2e -- --project=webkit  # one browser
npm run test:e2e -- e2e/typeahead     # one scenario
```

- Rebuild Storybook after changing a story or `.storybook/`; the tests do not see source changes until you do. A server already running on port 6107 is reused, so stop it if it serves an old build.
- Expected ids and text come from the same content JSON as the stories (`.storybook/content`), not from copies in the tests.
- Every story presses Tab in a play function when it loads, so `openStory` waits for that and clicks the page margin before a test sends its own keys.
- CI runs one job per browser and caches the downloaded browsers.
