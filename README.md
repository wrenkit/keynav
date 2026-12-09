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
