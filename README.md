# @wrenkit/keynav

<p align="center">
  <strong>Keyboard navigation for collections, with arrow keys that follow where items sit on screen.</strong><br />
  Uneven and masonry layouts, typeahead and desktop-style range selection, through one React hook with no runtime dependencies.
</p>

<p align="center">
  <a href="https://keynav-storybook.vercel.app"><strong>Live Storybook docs &amp; interactive playground</strong></a>
  &nbsp;&middot;&nbsp;
  <a href="https://stackblitz.com/github/wrenkit/keynav/tree/main/examples/stackblitz"><strong>Try on StackBlitz</strong></a>
  &nbsp;&middot;&nbsp;
  <a href="https://www.npmjs.com/package/@wrenkit/keynav">npm</a>
  &nbsp;&middot;&nbsp;
  <a href="https://github.com/wrenkit/keynav">GitHub</a>
  &nbsp;&middot;&nbsp;
  <a href="https://github.com/wrenkit/keynav/blob/main/CHANGELOG.md">Changelog</a>
</p>

<p align="center">
  <a href="https://www.npmjs.com/package/@wrenkit/keynav"><img alt="npm version" src="https://img.shields.io/npm/v/@wrenkit/keynav?color=cb3837" /></a>
  <img alt="Root entry: 6.01 kB minified and gzipped" src="https://img.shields.io/badge/root%20entry-6.01%20kB%20minified%20%2B%20gzipped-blue" />
  <img alt="Zero runtime dependencies" src="https://img.shields.io/badge/runtime%20dependencies-0-brightgreen" />
  <img alt="Written in TypeScript, with types included" src="https://img.shields.io/badge/TypeScript-included-3178c6?logo=typescript&amp;logoColor=white" />
  <a href="https://github.com/wrenkit/keynav/blob/main/LICENSE"><img alt="License: MIT" src="https://img.shields.io/badge/license-MIT-blue.svg" /></a>
</p>

The size is the root entry (`@wrenkit/keynav`), minified and gzipped. It leaves out the `react` and `react-dom` peer dependencies.

## Why @wrenkit/keynav

- **Spatial arrow keys.** In the spatial layout, an arrow moves to the nearest item in that direction on screen, so walls of photos and cards of different sizes work without a fixed column count.
- **Typeahead built in.** Typing letters jumps to the next item whose name starts with what you typed.
- **Desktop-style selection.** Shift+Arrow selects a range, Ctrl or Cmd toggles, and Ctrl/Cmd+A selects everything, in a replace or a toggle model.
- **Your markup, your styles.** The hook renders no DOM. It returns props to spread on your elements, so roles, names and styles stay yours.
- **One tab stop.** The collection is a single stop in the tab order, and focus moves between items with the arrow keys.
- **Small and dependency-free.** No runtime dependencies, and every entry has its own size budget. The framework-agnostic core works outside React.
- **Ready for the server.** Both hooks render on the server, hydrate without a mismatch and survive React Strict Mode.

## Install

```sh
npm install @wrenkit/keynav
```

It needs React 18 or 19 (`react` and `react-dom` are peer dependencies).

## Quick start

A wall of photos of different sizes. The arrow keys move to the nearest photo in that direction, typing letters jumps to a photo by name, Shift+Arrow selects a range, and Enter opens the focused photo.

```tsx
import { KeynavLayout, KeynavSelection, useKeynav } from '@wrenkit/keynav';
import { getSpatialTargetId } from '@wrenkit/keynav/spatial';

interface Photo {
  id: string;
  name: string;
}

interface PhotoGridProps {
  photos: Photo[];
  label: string;
  onOpen: (id: string) => void;
}

export function PhotoGrid({ photos, label, onOpen }: PhotoGridProps) {
  const { containerProps, getItemProps } = useKeynav({
    ids: photos.map((photo) => photo.id),
    layout: KeynavLayout.Spatial,
    spatialHandler: getSpatialTargetId,
    selection: KeynavSelection.Multiple,
    getItemText: (id) => photos.find((photo) => photo.id === id)?.name ?? '',
    onActivate: onOpen,
  });

  return (
    <ul
      {...containerProps}
      role='listbox'
      aria-label={label}
      aria-multiselectable='true'
    >
      {photos.map((photo) => (
        <li key={photo.id} role='option' {...getItemProps(photo.id)}>
          {photo.name}
        </li>
      ))}
    </ul>
  );
}
```

`containerProps` goes on the element that holds the items and `getItemProps(id)` on each item. The hook renders no markup, so the roles, the names and the styles are yours. `layout` can also be `Vertical`, `Horizontal` or `Grid`.

Try this example live in the [StackBlitz example](https://stackblitz.com/github/wrenkit/keynav/tree/main/examples/stackblitz), which opens the app in the browser with nothing to install.

## Keyboard shortcuts

| Keys                        | What they do                                                                                              |
| --------------------------- | --------------------------------------------------------------------------------------------------------- |
| Arrow keys                  | Move to the next item. In the spatial layout, to the nearest item in that direction on screen.            |
| Home, End                   | Move to the first or last item. In a grid, to the start or end of the row; with Ctrl or Cmd, of the grid. |
| Page Up, Page Down          | In a grid, move up or down by a page.                                                                     |
| Letters                     | Move to the next item whose name starts with what you typed (typeahead).                                  |
| Shift+Arrow                 | With multiple selection, select the range from the anchor to the item focus moves to.                     |
| Ctrl/Cmd+Arrow              | With multiple selection in the replace model, move focus without changing the selection.                  |
| Ctrl/Cmd+Space, Shift+Space | With multiple selection in the replace model, toggle the focused item.                                    |
| Space                       | With multiple selection in the toggle model, toggle the focused item.                                     |
| Ctrl/Cmd+A                  | With multiple selection in the replace model, select every item that is not disabled.                     |
| Enter                       | Activate the focused item, when `onActivate` is set.                                                      |
| F2                          | Ask to rename the focused item, when `onRename` is set.                                                   |
| Shift+F10, Context menu     | Ask to open the menu of the focused item, when `onMenu` is set.                                           |
| Tab, Shift+Tab              | Enter the collection on its one tab stop, and leave it.                                                   |

The [Storybook](https://keynav-storybook.vercel.app) has the full tables for every layout and selection model, and a key legend under every demo.

## Entry points and bundle size

Sizes are minified and gzipped, without the `react` and `react-dom` peer dependencies.

| Entry                            | What it exports                                                   | Size    |
| -------------------------------- | ----------------------------------------------------------------- | ------- |
| `@wrenkit/keynav`                | `useKeynav` and the layout and selection enums                    | 6.01 kB |
| `@wrenkit/keynav/use-focus-trap` | `useFocusTrap`, a focus trap for dialogs                          | 1.29 kB |
| `@wrenkit/keynav/core`           | `createKeynav`, the framework-agnostic controller                 | 3.79 kB |
| `@wrenkit/keynav/spatial`        | `getSpatialTargetId`, the neighbor picking for the spatial layout | 1.14 kB |
| `@wrenkit/keynav/keys`           | Key predicates and the `KeyboardKey` enum                         | 0.45 kB |
| `@wrenkit/keynav/typeahead`      | `createTypeahead`, for use with the core                          | 0.50 kB |
| `@wrenkit/keynav/selection`      | `createSelection`, for use with the core                          | 0.87 kB |
| `@wrenkit/keynav/trap`           | `createFocusTrap`, the framework-agnostic focus trap              | 0.95 kB |

## React 18 and 19, and server rendering

`useKeynav` and `useFocusTrap` support React 18 and React 19. Both render on the server, hydrate without a mismatch and survive React Strict Mode. `useKeynav` moves focus only after the user presses a key or clicks. The framework-agnostic entries (`core`, `keys`, `spatial`, `typeahead`, `selection` and `trap`) do not depend on React. The [SSR and frameworks](https://keynav-storybook.vercel.app/?path=/docs/docs-ssr-and-frameworks--docs) page explains the details, including a dialog that is already open in the server markup.

## Documentation

- [Live Storybook docs and interactive playground](https://keynav-storybook.vercel.app)
- [Getting started](https://keynav-storybook.vercel.app/?path=/docs/docs-getting-started--docs)
- [API](https://keynav-storybook.vercel.app/?path=/docs/docs-api--docs)
- [Keyboard](https://keynav-storybook.vercel.app/?path=/docs/docs-keyboard--docs)
- [ARIA](https://keynav-storybook.vercel.app/?path=/docs/docs-aria--docs)
- [WCAG](https://keynav-storybook.vercel.app/?path=/docs/docs-wcag--docs)

## Contributing

See the [contributing guide](https://github.com/wrenkit/keynav/blob/main/CONTRIBUTING.md). Everyone taking part is expected to follow the [Code of Conduct](https://github.com/wrenkit/keynav/blob/main/CODE_OF_CONDUCT.md). To report a vulnerability, see the [security policy](https://github.com/wrenkit/keynav/blob/main/SECURITY.md).

## License

[MIT](https://github.com/wrenkit/keynav/blob/main/LICENSE) &copy; Gegham Arevshatyan
