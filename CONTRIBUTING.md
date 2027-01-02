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
| `npm run lint:workflows`  | Runs actionlint on the GitHub Actions workflows.           |
| `npm run check:release`   | Tests the Changesets setup and the release workflow.       |
| `npm run changeset`       | Adds a changeset for your pull request.                    |

## Before you open a pull request

Run the one command that CI runs:

```sh
npm run ci:verify
```

It runs lint, unit-structure checks, format check, typecheck, tests, build, a smoke test of the built package, export checks, bundle-size budgets, the type check of the example app and the README example, the checks of the Storybook deploy workflow, a lint of the workflows with actionlint, the tests of the release setup, and the Storybook build.

Keep pull requests small, and describe what changed and how you checked it. The pull request template lists what to fill in.

## Commit messages

Commit messages are conventional commits with a required scope, for example `feat(core): add range selection`. `npm run commit` walks you through it, and a git hook rejects messages without a scope.

## Storybook previews

Every pull request from this repository gets a preview of the static Storybook, deployed to its own Vercel project by `.github/workflows/storybook-deploy.yml`. The workflow first runs `npm run ci:verify`, then builds and deploys, then posts the preview URL in the job summary and checks that the index page and a docs page answer. Pull requests from forks get no preview, because GitHub gives them no secrets.

- The preview is built by the workflow, not by Vercel's Git integration, which is turned off in `vercel.json`. Nothing reaches Vercel without passing the verify gate.
- The workflow reads three repository secrets that the repository owner adds: `VERCEL_TOKEN`, `VERCEL_ORG_ID` and `VERCEL_PROJECT_ID`. A fourth, `VERCEL_AUTOMATION_BYPASS_SECRET`, is only needed when the Vercel project has Deployment Protection on. Never put any of them in the repository or in a log.
- The workflow only runs once it is on the default branch, and previews only appear after the secrets are set.
- The production job in the workflow is off unless the repository variable `STORYBOOK_PRODUCTION_DEPLOY` is `enabled`, and it then waits for the `storybook-production` environment to be approved.
- `npm run check:deploy` checks the workflow and `vercel.json` without running them, and runs the smoke check against a local test server. It is part of `ci:verify`.

## Changesets

A pull request that changes what a user of the package sees adds a changeset: a short file in `.changeset/` that says which bump it needs and what changed. Releases are built from these files. Do not change `version` in `package.json` or edit `CHANGELOG.md` yourself, because the release pull request does that.

```sh
npm run changeset
```

It asks for the bump and a summary, and writes a file such as `.changeset/quiet-owls-wave.md`. Commit it with your change.

- **Bump:** `patch` for a fix, `minor` for a new feature, `major` for a breaking change.
- **Summary:** one or two sentences for the people who read the changelog. Say what changed for them, not how you did it.
- **No changeset needed** for changes the package's users cannot see, such as tests, docs, CI and the example app.
- **Exceptions:** the pull requests for 0.1.2 and 0.1.3 each set `version` in `package.json` and added the `CHANGELOG.md` entry themselves, without a changeset, because the owner publishes those two versions locally. Every other version still comes from changesets.
- `npm run check:release` tests the Changesets setup and the release workflow. It is part of `ci:verify`.

## Releases (for the repository owner)

`.github/workflows/release.yml` versions and publishes the package:

- On pull requests it runs a dry run of `npm pack`, which builds and lists the tarball that a publish would upload. It does not ask the registry, so it also passes when the current version is already on npm.
- On pushes to `main` it opens or updates a "chore(release): version packages" pull request from the waiting changesets. Merging that pull request bumps the version and writes `CHANGELOG.md`.
- The publish jobs run only when `package.json` is not private, and the publish job also waits for the `npm-release` environment to be approved. It publishes with npm trusted publishing (OIDC), so there is no npm token anywhere, and npm adds the provenance statement. The workflow creates no git tags and no GitHub releases.
- 0.1.2 and 0.1.3 are the versions the owner publishes locally, so that npm shows that account as their publisher. `scripts/release-gate.mjs` reports `@wrenkit/keynav@0.1.2` and `@wrenkit/keynav@0.1.3` as not publishable, so the pack and publish jobs are skipped, and before publishing, the publish job also runs `node scripts/release-gate.mjs --require-ci-publish`, which refuses 0.1.2, 0.1.3 and a private package. From 0.1.4 on, publishing through trusted publishing resumes automatically.
- Every `npm pack` and `npm publish` runs the `prepack` hook, `node scripts/check-packed-package.mjs --build`. It builds the library and checks the tarball: every file that `main`, `module`, `types`, `exports` and `typesVersions` name is present and not empty, every relative import in the packed JavaScript and declaration files resolves inside the tarball, and all eight entry points load as ES modules and as CommonJS. `node scripts/check-packed-package.mjs <tarball>` checks an existing tarball without rebuilding. In the pack job, the same check runs on the tarball that the Changesets pack step wrote.

To publish 0.1.3 locally, after the pull request that sets 0.1.3 is merged, and only with the owner's approval:

1. Use Node 24 and get a clean copy. Confirm that the latest commit is the merge commit of that pull request.

   ```sh
   git clone https://github.com/wrenkit/keynav.git keynav-0.1.3
   cd keynav-0.1.3
   git status --short
   git log -1 --oneline
   ```

2. Verify and create the exact tarball to publish.

   ```sh
   npm ci && npm run ci:verify
   mkdir -p ../keynav-0.1.3-pack && npm pack --pack-destination ../keynav-0.1.3-pack && node scripts/check-packed-package.mjs ../keynav-0.1.3-pack/wrenkit-keynav-0.1.3.tgz
   tar -xOf ../keynav-0.1.3-pack/wrenkit-keynav-0.1.3.tgz package/package.json
   node scripts/release-gate.mjs
   ```

   The tarball manifest must say `@wrenkit/keynav` and `0.1.3`. The release gate must say that the version is reserved for local publishing.

3. Confirm that the account is exactly `geghamares`, and that 0.1.3 does not already exist.

   ```sh
   npm whoami --registry https://registry.npmjs.org/
   npm view @wrenkit/keynav versions --json --registry https://registry.npmjs.org/
   ```

4. Only when ready to publish, check and publish that same tarball.

   ```sh
   node scripts/check-packed-package.mjs ../keynav-0.1.3-pack/wrenkit-keynav-0.1.3.tgz && npm publish ../keynav-0.1.3-pack/wrenkit-keynav-0.1.3.tgz --access public --tag latest --registry https://registry.npmjs.org/ --provenance=false
   ```

5. Download the published package again and verify it.

   ```sh
   mkdir -p ../keynav-0.1.3-downloaded && npm pack @wrenkit/keynav@0.1.3 --pack-destination ../keynav-0.1.3-downloaded --registry https://registry.npmjs.org/ && node scripts/check-packed-package.mjs ../keynav-0.1.3-downloaded/wrenkit-keynav-0.1.3.tgz
   npm view @wrenkit/keynav dist-tags version _npmUser --registry https://registry.npmjs.org/
   ```

   Confirm that `latest` is 0.1.3 and that the publisher is `geghamares`.

The first release was set up once, in this order:

1. In the repository settings, Actions, General, turn on "Allow GitHub Actions to create and approve pull requests". Without it the release pull request cannot be opened.
2. Make the repository public. Provenance needs a public repository. GitHub plans without environments for private repositories can only add required reviewers once the repository is public.
3. Create the `npm-release` environment in the repository settings and add yourself as a required reviewer. A job that names an environment that does not exist creates it with no reviewers, so do this before step 6.
4. Publish the first version of `@wrenkit/keynav` once by hand. npm only lets you add a trusted publisher on the settings page of a package that already exists, so the workflow cannot publish the very first version. That version is published by hand, with your own npm login, and has no provenance. Publishing a minimal placeholder, such as `0.0.1`, leaves `0.1.0` for the workflow.
5. On npmjs.com, open the package, Settings, Trusted Publisher, and choose GitHub Actions with these values: organization `wrenkit`, repository `keynav`, workflow filename `release.yml`, environment `npm-release`, and allow `npm publish`. Then set Publishing access to "Require two-factor authentication and disallow tokens". A new trusted publisher must complete its first successful publish within two days, or it expires and you add it again.
6. `package.json` no longer has `"private": true`, which is what lets the workflow publish. Merge the release pull request, then approve the `npm-release` environment when the publish job waits for you.

The workflow needs npm 11.5.1 or later and Node 22.14 or later for trusted publishing. Node 24 from `.nvmrc` brings a new enough npm, and the publish job checks the version before it publishes.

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
