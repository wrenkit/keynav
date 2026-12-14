# @wrenkit/keynav

Keyboard navigation for collections: arrow keys that follow where items sit on screen, so uneven and masonry layouts work, plus typeahead and desktop-style range selection (Shift+Arrow, Ctrl or Cmd to toggle). One hook, no runtime dependencies.

**Pre-release.** This package is not published to npm yet and its API is not stable.

- **Documentation and live demos:** the Storybook goes live at release.
- **Try it:** the [StackBlitz example](https://stackblitz.com/github/wrenkit/keynav/tree/main/examples/stackblitz) opens the example app in the browser once this repository is public. Until then, run it locally (see [Example app](#example-app)).

<!-- Badges: the npm version and CI badges go live at release, when the package is published and the repository is public. -->

[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
![Root entry: 5.91 kB minified and gzipped](https://img.shields.io/badge/root%20entry-5.91%20kB%20minified%20%2B%20gzipped-blue)

The size is the root entry (`@wrenkit/keynav`), minified and gzipped, as `npm run size` measures it. It leaves out the `react` and `react-dom` peer dependencies.

## Install

Once the package is published:

```sh
npm install @wrenkit/keynav
```

Until then, build it from this repository with `npm ci && npm run build`. It needs React 18 or 19 (`react` and `react-dom` are peer dependencies).

## Example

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

## Keys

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

The Storybook has the full tables for every layout and selection model, and a key legend under every demo.

## Entries

| Entry                            | What it exports                                                   |
| -------------------------------- | ----------------------------------------------------------------- |
| `@wrenkit/keynav`                | `useKeynav` and the layout and selection enums                    |
| `@wrenkit/keynav/use-focus-trap` | `useFocusTrap`, a focus trap for dialogs                          |
| `@wrenkit/keynav/core`           | `createKeynav`, the framework-agnostic controller                 |
| `@wrenkit/keynav/spatial`        | `getSpatialTargetId`, the neighbor picking for the spatial layout |
| `@wrenkit/keynav/keys`           | Key predicates and the `KeyboardKey` enum                         |
| `@wrenkit/keynav/typeahead`      | `createTypeahead`, for use with the core                          |
| `@wrenkit/keynav/selection`      | `createSelection`, for use with the core                          |
| `@wrenkit/keynav/trap`           | `createFocusTrap`, the framework-agnostic focus trap              |

## Example app

[`examples/stackblitz`](examples/stackblitz) is a small Vite and React app that uses the package from this repository through a `file:` link. Build the package first, then start the app:

```sh
npm ci && npm run build
cd examples/stackblitz
npm install && npm run dev
```

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md). Everyone taking part is expected to follow the [Code of Conduct](CODE_OF_CONDUCT.md). To report a vulnerability, see [SECURITY.md](SECURITY.md).

## License

[MIT](LICENSE)
