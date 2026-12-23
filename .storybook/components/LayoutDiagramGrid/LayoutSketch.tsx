import { ARROW_MARKER_PREFIX, DIAGRAM_VIEWBOX } from './constants';
import type { Box, LayoutDiagramKind } from './types';

const VERTICAL: Box[] = [0, 1, 2].map((row) => ({
  x: 58,
  y: 5 + row * 31,
  width: 44,
  height: 22,
}));

const HORIZONTAL: Box[] = [0, 1, 2].map((column) => ({
  x: 8 + column * 50,
  y: 30,
  width: 44,
  height: 24,
}));

const GRID: Box[] = [0, 1, 2].flatMap((row) =>
  [0, 1, 2].map((column) => ({
    x: 30 + column * 36,
    y: 4 + row * 30,
    width: 30,
    height: 23,
  })),
);

const SPATIAL: Box[] = [
  { x: 6, y: 6, width: 44, height: 50 },
  { x: 6, y: 62, width: 44, height: 28 },
  { x: 56, y: 6, width: 48, height: 26 },
  { x: 56, y: 38, width: 48, height: 52 },
  { x: 110, y: 6, width: 44, height: 38 },
  { x: 110, y: 50, width: 44, height: 40 },
];

const BOXES: Record<LayoutDiagramKind, Box[]> = {
  vertical: VERTICAL,
  horizontal: HORIZONTAL,
  grid: GRID,
  spatial: SPATIAL,
};

/** The box the reader starts on, by index in the list above. */
const START: Record<LayoutDiagramKind, number> = {
  vertical: 0,
  horizontal: 0,
  grid: 0,
  spatial: 2,
};

/** Arrows that show where the arrow keys move, drawn in the gaps between the boxes. */
const ARROWS: Record<LayoutDiagramKind, string[]> = {
  vertical: ['M80 27.5 L80 35', 'M80 58.5 L80 66', 'M112 70 C126 70 126 16 112 16'],
  horizontal: ['M53 42 L57 42', 'M103 42 L107 42', 'M30 60 C30 78 130 78 130 60'],
  grid: ['M60.5 15.5 L65.5 15.5', 'M45 27.5 L45 33.5', 'M132 12 L132 66'],
  spatial: ['M104.5 19 L109.5 25', 'M80 32.5 L80 37.5', 'M55.5 19 L50.5 24'],
};

/**
 * A small picture of one layout: its items as boxes, the starting item highlighted, and arrows for
 * the directions the arrow keys move. It is decorative, because the card's text says the same.
 */
export function LayoutSketch({ kind }: { kind: LayoutDiagramKind }) {
  return (
    <svg
      className='doc-layout__sketch'
      viewBox={DIAGRAM_VIEWBOX}
      aria-hidden='true'
      focusable='false'
    >
      <defs>
        <marker
          id={ARROW_MARKER_PREFIX + kind}
          viewBox='0 0 10 10'
          refX='8'
          refY='5'
          markerWidth='4'
          markerHeight='4'
          orient='auto-start-reverse'
        >
          <path d='M0 0 L10 5 L0 10 z' className='doc-layout__arrowhead' />
        </marker>
      </defs>
      {BOXES[kind].map((box, index) => (
        <rect
          key={`${box.x}-${box.y}`}
          x={box.x}
          y={box.y}
          width={box.width}
          height={box.height}
          rx={4}
          className={
            index === START[kind]
              ? 'doc-layout__box doc-layout__box--start'
              : 'doc-layout__box'
          }
        />
      ))}
      {ARROWS[kind].map((d) => (
        <path
          key={d}
          d={d}
          className='doc-layout__arrow'
          markerEnd={`url(#${ARROW_MARKER_PREFIX}${kind})`}
        />
      ))}
    </svg>
  );
}
