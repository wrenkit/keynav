/** One demo item: a stable id for the controller and the label people see. */
export interface PlaygroundItem {
  id: string;
  label: string;
}

/** One masonry tile: an item with the height it renders at, in pixels. */
export interface PlaygroundTile extends PlaygroundItem {
  height: number;
}

/** The text under the demo that names a value, like the focused id or the selected ids. */
export interface PlaygroundReadout {
  /** Names the value. */
  label: string;
  /** Shown while there is no value. */
  empty: string;
}

/** The actions log: the readout text plus the verb the log shows for each item callback. */
export interface PlaygroundActionsLog extends PlaygroundReadout {
  /** What the log says for each callback, before the id of the item. */
  labels: Record<'onActivate' | 'onRename' | 'onMenu', string>;
}

/** The inline text field the editing variant puts inside one item. */
export interface PlaygroundEditField {
  /** The id of the item that holds the field. */
  itemId: string;
  /** The accessible name of the field. */
  label: string;
}

/** The text for the Controls panel, one entry per control. */
export interface PlaygroundControls {
  layout: string;
  wrap: string;
  rtl: string;
  columns: string;
  selection: string;
  selectionModel: string;
  typeahead: string;
  editing: string;
}

/** Everything the demo itself renders. These fields are the demo component's props. */
export interface PlaygroundDemoContent {
  /** Accessible name of the list layouts' toolbar. */
  toolbarLabel: string;
  /** Accessible name of the grid layout's grid. */
  gridLabel: string;
  /** Accessible name of the spatial layout's masonry. */
  masonryLabel: string;
  /** The focused id readout. */
  focusedReadout: PlaygroundReadout;
  /** The selected ids readout, shown when selection is on. */
  selectedReadout: PlaygroundReadout;
  /** The log of the last item callback, which shows what Enter, F2 and the menu keys did. */
  actionsLog: PlaygroundActionsLog;
  /** The field of the editing variant. */
  editField: PlaygroundEditField;
  /** The items, in document order. */
  items: PlaygroundItem[];
  /** The masonry tiles of the spatial layout, in document order, with uneven heights. */
  tiles: PlaygroundTile[];
}

/** The whole Playground content file: the demo content plus the Controls panel text. */
export interface PlaygroundContent extends PlaygroundDemoContent {
  /** Descriptions for the Controls panel. */
  controls: PlaygroundControls;
}
