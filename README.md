# @wrenkit/keynav

Keyboard navigation for collections: lists, regular grids, and uneven or masonry layouts, with typeahead and range selection, in a tiny zero-dependency package.

> **Pre-release:** this package is not published yet and its API is not stable. The full README comes later.

## Contributing

Use the Node version in `.nvmrc`, then install with `npm ci`.

Before opening a pull request, run the one command that CI runs:

```sh
npm run ci:verify
```

It runs lint, unit-structure checks, format check, typecheck, tests, build, a smoke test of the built package, export checks and bundle-size budgets.

Commit messages are conventional commits with a required scope, for example `feat(core): add range selection`. `npm run commit` walks you through it, and a git hook rejects messages without a scope.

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
