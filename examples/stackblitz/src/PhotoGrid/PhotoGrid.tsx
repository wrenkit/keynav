import { KeynavLayout, KeynavSelection, useKeynav } from '@wrenkit/keynav';
import { getSpatialTargetId } from '@wrenkit/keynav/spatial';
import type { PhotoGridProps } from './types';
import { getTileHeight } from './utils';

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
      className='photo-grid'
    >
      {photos.map((photo) => (
        <li
          key={photo.id}
          role='option'
          {...getItemProps(photo.id)}
          className='photo-grid__item'
          style={{ height: getTileHeight(photo) }}
        >
          {photo.name}
        </li>
      ))}
    </ul>
  );
}
