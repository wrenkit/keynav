# React Library TS Template

A minimal component-library scaffold for Architecture Kit. Public API exports start at `src/index.ts`; component units live under `src/components/*` and own their fallback, styles, enums, types, constants, and barrel.

Library layers are flatter than app templates:

```txt
src/index.ts -> components -> tokens/themes/types/enums/utils
```

Keep consumer app state and feature orchestration outside the package.
