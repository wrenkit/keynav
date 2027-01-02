# @wrenkit/keynav

## 0.1.3

### Patch Changes

- Restored the built library files to the npm package and added automatic build and package checks before packing and publishing.

## 0.1.2

### Patch Changes

- Added a plain-text npm description, search keywords and author, linked the homepage to the live Storybook, and broadened the declared Node.js support to 18 and later.

## 0.1.1

### Patch Changes

- a4cd906: Updated the README on npm: it links the live Storybook, shows badges, lists every entry point with its gzipped size, and notes React 18 and 19 and server rendering. The StackBlitz example now installs `@wrenkit/keynav@^0.1.0` from npm, and the stale pre-release notices are gone from the docs.

## 0.1.0

### Minor Changes

- abc237f: First release. Keyboard navigation for collections through one React hook, `useKeynav`: arrow keys that follow where items sit on screen (so uneven and masonry layouts work), typeahead, and desktop-style range selection with Shift+Arrow and Ctrl or Cmd to toggle. It also ships the framework-agnostic core and a focus trap for dialogs, each as its own entry (`core`, `keys`, `spatial`, `typeahead`, `selection`, `trap`, `use-focus-trap`), and has no runtime dependencies.
