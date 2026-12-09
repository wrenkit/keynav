# AGENTS.md

## Commands

```bash
npm run dev
npm run lint
npm run lint:units
npm run new:unit -- --help
npm run format
npm run format:check
npm run build
npm run ci:verify
```

## Architecture

See `architecture.md` for the layer dependency rules and unit-local folder shape.

**Unit rules (seeded Core — always apply):**

- `.cursor/rules/file-locality.mdc` — every unit is a **folder**; no flat `Category/Component.tsx` dumps
- `.cursor/rules/unit-file-kinds.mdc` — types / constants / utils in their own files; never inline in TSX
- `.cursor/rules/spread-content-props.mdc` — props = content shape; spread JSON (`{...payload}`); no `{ data }` / `{ labels }` bags
- `.cursor/rules/no-as-const.mdc` — no `as const` on config/token/mode objects

## Graphify Core

When Graphify Core is available, use it to orient on architecture before broad source exploration. Keep generated template code small enough that the graph stays useful.

## Fallback rule

Every UI unit (design-system, widgets, features, etc.) includes a `*.fallback.tsx` file for loading, error, or progressive rendering states. Keep fallback markup dependency-light and colocated with the unit it represents. Export it from the unit `index.ts`.

## Machine gate

 is the authoritative unit-structure check (also part of ). Prefer  over inventing flat files.
