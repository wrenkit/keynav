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
