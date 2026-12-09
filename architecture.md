# Architecture

This library keeps public exports at `src/index.ts` and unit-local implementation under `src/components/*`.

Dependencies point down only:

```txt
components -> tokens/themes/types/enums/utils
```

Do not import app, widget, feature, entity, or store code into this library. Consumers compose those layers in their applications.
