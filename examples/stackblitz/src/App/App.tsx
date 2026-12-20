import { useState } from 'react';
import { PhotoGrid } from '../PhotoGrid';
import type { AppProps } from './types';

export function App({
  title,
  intro,
  gridLabel,
  openedLabel,
  nothingOpened,
  photos,
}: AppProps) {
  const [openedId, setOpenedId] = useState<string | null>(null);
  const opened = photos.find((photo) => photo.id === openedId);

  return (
    <main className='page'>
      <h1>{title}</h1>
      <p>{intro}</p>
      <PhotoGrid photos={photos} label={gridLabel} onOpen={setOpenedId} />
      <p aria-live='polite'>
        {opened ? `${openedLabel}: ${opened.name}` : nothingOpened}
      </p>
    </main>
  );
}
