/** Class names shared with the React playground styles in `preview.css`. */
export const VANILLA_CLASS = {
  root: 'keynav-playground vanilla-demo',
  vertical: 'keynav-playground__list keynav-playground__list--vertical',
  horizontal: 'keynav-playground__list keynav-playground__list--horizontal',
  grid: 'keynav-playground__grid vanilla-demo__grid',
  row: 'keynav-playground__row',
  masonry: 'keynav-playground__masonry',
  item: 'keynav-playground__item',
  tile: 'keynav-playground__item keynav-playground__tile',
  readout: 'keynav-playground__readout',
  toolbar: 'demo-toolbar',
  button: 'demo-toolbar__button',
  badge: 'vanilla-demo__badge',
};

/** Marks the demo as built from the core, with no React hook, for readers and tests. */
export const VANILLA_BADGE_ATTRIBUTE = 'data-vanilla-core';

/** Separates ids in a readout. */
export const ID_SEPARATOR = ', ';

/** Joins a readout label and its value. */
export const READOUT_SEPARATOR = ': ';

/** The attribute that stores an item's id on its element. */
export const ITEM_ID_ATTRIBUTE = 'data-item-id';
