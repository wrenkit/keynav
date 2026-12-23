export type LayoutDiagramKind = 'vertical' | 'horizontal' | 'grid' | 'spatial';

/** One layout: its name, the keys that move in it, and a sentence on how it moves. */
export interface LayoutDiagram {
  kind: LayoutDiagramKind;
  title: string;
  keys: string;
  description: string;
}

export interface LayoutDiagramGridProps {
  label: string;
  diagrams: LayoutDiagram[];
}

/** One item drawn as a box in a layout sketch, in SVG user units. */
export interface Box {
  x: number;
  y: number;
  width: number;
  height: number;
}
