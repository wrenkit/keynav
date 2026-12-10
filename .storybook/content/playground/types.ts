/** One demo item: a stable id for the controller and the label people see. */
export interface PlaygroundItem {
  id: string;
  label: string;
}

/** The text under the demo that shows which item has focus. */
export interface PlaygroundReadout {
  /** Names the value. */
  label: string;
  /** Shown while no item is focused. */
  empty: string;
}

/** The text for the Controls panel, one entry per control. */
export interface PlaygroundControls {
  layout: string;
  wrap: string;
  rtl: string;
  columns: string;
}

/** Everything the demo itself renders. These fields are the demo component's props. */
export interface PlaygroundDemoContent {
  /** Accessible name of the list layouts' toolbar. */
  toolbarLabel: string;
  /** Accessible name of the grid layout's grid. */
  gridLabel: string;
  /** The focused id readout. */
  focusedReadout: PlaygroundReadout;
  /** The items, in document order. */
  items: PlaygroundItem[];
}

/** The whole Playground content file: the demo content plus the Controls panel text. */
export interface PlaygroundContent extends PlaygroundDemoContent {
  /** Descriptions for the Controls panel. */
  controls: PlaygroundControls;
}
