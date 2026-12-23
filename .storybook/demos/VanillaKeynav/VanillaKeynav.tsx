import { useEffect, useRef } from 'react';
import { KeynavLayout } from '@core/enums';
import type { CollectionSetup } from './mountCollection';
import { mountCollection, unmountCollection } from './mountCollection';
import type { VanillaKeynavProps } from './types';

/**
 * Hosts a vanilla DOM demo inside Storybook. React only provides the empty `div` and mounts
 * the demo into it in an effect; the demo itself is plain DOM wired to `createKeynav` from
 * `@wrenkit/keynav/core`, with no `useKeynav`.
 */
export function VanillaKeynav(props: VanillaKeynavProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  const latest = useRef(props);
  latest.current = props;
  const { layout, columns, wrap, rtl, revision } = props;

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    const mounted = mountCollection(host, {
      ...latest.current,
      layout: layout ?? KeynavLayout.Vertical,
    });
    return () => unmountCollection(mounted);
  }, [layout, columns, wrap, rtl, revision]);

  return <div ref={hostRef} />;
}
