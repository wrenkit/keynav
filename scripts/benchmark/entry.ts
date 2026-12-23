/**
 * Runtime benchmarks of the core operations, run by `scripts/benchmark.mjs` (`npm run bench`).
 *
 * Each operation runs on a collection of {@link ITEM_COUNT} items. A batch times many calls
 * together, and the median batch gives the time per call, so one slow batch (a garbage
 * collection, say) does not move the result. The results are checked, so a benchmark cannot
 * report a fast time for an operation that did nothing.
 */
import { JSDOM } from 'jsdom';
import { Direction, KeynavLayout } from '../../src/core/enums';
import { getGridTargetId } from '../../src/core/layouts/grid/grid';
import { getLinearTargetId } from '../../src/core/layouts/linear/linear';
import { pickNeighbor } from '../../src/core/layouts/spatial/pickNeighbor/pickNeighbor';
import { createFocusTrap } from '../../src/core/trap/trap';
import { createTypeahead } from '../../src/core/typeahead/typeahead';
import type { BenchmarkResult } from './types';
import {
  BATCH_COUNT,
  GRID_COLUMNS,
  ITEM_COUNT,
  SPATIAL_COLUMNS,
  TRAP_BUTTON_COUNT,
  WARMUP_BATCHES,
} from './constants';

const dom = new JSDOM('<!doctype html><body></body>', { pretendToBeVisual: true });
const globals = globalThis as unknown as Record<string, unknown>;
globals.window = dom.window;
for (const name of [
  'document',
  'HTMLElement',
  'KeyboardEvent',
  'Node',
  'Element',
  'getComputedStyle',
  'MutationObserver',
]) {
  globals[name] = (dom.window as unknown as Record<string, unknown>)[name];
}

const ids = Array.from({ length: ITEM_COUNT }, (_, index) => `item-${index}`);
const disabled: ReadonlySet<string> = new Set();

function key(name: string, shiftKey = false): KeyboardEvent {
  return new dom.window.KeyboardEvent('keydown', {
    key: name,
    shiftKey,
    bubbles: true,
  });
}

function median(values: number[]): number {
  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0
    ? (sorted[middle - 1] + sorted[middle]) / 2
    : sorted[middle];
}

/** Times `operation`, which does `callsPerIteration` calls each time it runs. */
function measure(
  id: string,
  name: string,
  detail: string,
  callsPerIteration: number,
  iterationsPerBatch: number,
  operation: (iteration: number) => void,
): BenchmarkResult {
  for (let batch = 0; batch < WARMUP_BATCHES; batch += 1) {
    for (let i = 0; i < iterationsPerBatch; i += 1) operation(i);
  }
  const perCall: number[] = [];
  for (let batch = 0; batch < BATCH_COUNT; batch += 1) {
    const start = process.hrtime.bigint();
    for (let i = 0; i < iterationsPerBatch; i += 1) operation(i);
    const elapsedNs = Number(process.hrtime.bigint() - start);
    perCall.push(elapsedNs / (iterationsPerBatch * callsPerIteration));
  }
  const medianNs = median(perCall);
  return {
    id,
    name,
    detail,
    items: ITEM_COUNT,
    medianNsPerOp: Math.round(medianNs * 10) / 10,
    minNsPerOp: Math.round(Math.min(...perCall) * 10) / 10,
    opsPerSecond: Math.round(1e9 / medianNs),
  };
}

function expect(actual: unknown, expected: unknown, what: string): void {
  if (actual !== expected) {
    throw new Error(`${what}: expected ${String(expected)}, got ${String(actual)}`);
  }
}

export function runBenchmarks(): BenchmarkResult[] {
  const results: BenchmarkResult[] = [];

  // Linear next/prev: ArrowDown then ArrowUp on a vertical list, starting in the middle.
  const linear = {
    ids,
    disabled,
    currentId: ids[ITEM_COUNT / 2],
    layout: KeynavLayout.Vertical,
    wrap: true,
  };
  const down = key('ArrowDown');
  const up = key('ArrowUp');
  expect(getLinearTargetId(down, linear), ids[ITEM_COUNT / 2 + 1], 'linear next');
  expect(getLinearTargetId(up, linear), ids[ITEM_COUNT / 2 - 1], 'linear previous');
  results.push(
    measure(
      'linear',
      'Linear next / previous',
      `ArrowDown and ArrowUp on a vertical list of ${ITEM_COUNT} items, with wrap`,
      2,
      2000,
      () => {
        getLinearTargetId(down, linear);
        getLinearTargetId(up, linear);
      },
    ),
  );

  // Grid 2D move: ArrowRight then ArrowDown in a grid with a fixed column count.
  const grid = {
    ids,
    disabled,
    currentId: ids[ITEM_COUNT / 2],
    columns: GRID_COLUMNS,
    wrap: true,
    getElement: () => undefined,
  };
  const right = key('ArrowRight');
  expect(
    getGridTargetId(right, grid),
    ids[ITEM_COUNT / 2 + 1],
    'grid move along the row',
  );
  expect(
    getGridTargetId(down, grid),
    ids[ITEM_COUNT / 2 + GRID_COLUMNS],
    'grid move down a row',
  );
  results.push(
    measure(
      'grid',
      'Grid 2D move',
      `ArrowRight and ArrowDown in a ${GRID_COLUMNS}-column grid of ${ITEM_COUNT} items`,
      2,
      2000,
      () => {
        getGridTargetId(right, grid);
        getGridTargetId(down, grid);
      },
    ),
  );

  // Spatial neighbor pick: one arrow press over the boxes of every other item.
  const boxes = ids.map((id, index) => ({
    id,
    box: {
      left: (index % SPATIAL_COLUMNS) * 100,
      top: Math.floor(index / SPATIAL_COLUMNS) * 60 + (index % 3) * 10,
      width: 90,
      height: 40 + (index % 4) * 15,
    },
  }));
  const currentIndex = Math.floor(ITEM_COUNT / 2);
  const candidates = boxes.filter((_, index) => index !== currentIndex);
  const spatial = {
    current: boxes[currentIndex].box,
    candidates,
    direction: Direction.Right,
  };
  const picked = pickNeighbor(spatial);
  if (picked === null) throw new Error('spatial pick found no neighbor');
  results.push(
    measure(
      'spatial',
      'Spatial neighbor pick',
      `ArrowRight from one tile among ${ITEM_COUNT} uneven tiles, judged by their boxes`,
      1,
      500,
      () => {
        pickNeighbor(spatial);
      },
    ),
  );

  // Typeahead: one typed character, matched against the name of each item in turn.
  const names = new Map(
    ids.map((id, index) => [
      id,
      `${String.fromCharCode(97 + (index % 26))}${String.fromCharCode(97 + (Math.floor(index / 26) % 26))} ${index}`,
    ]),
  );
  const typeahead = createTypeahead();
  const search = {
    ids,
    disabled,
    currentId: null,
    getItemText: (id: string) => names.get(id) ?? '',
    getElement: () => undefined,
    timeoutMs: 500,
  };
  const letter = key('q');
  const matched = typeahead.getTargetId(letter, search);
  if (matched === null || !(names.get(matched) ?? '').startsWith('q')) {
    throw new Error(`typeahead matched ${String(matched)}`);
  }
  typeahead.reset();
  results.push(
    measure(
      'typeahead',
      'Typeahead match',
      `One typed letter matched against the names of ${ITEM_COUNT} items`,
      1,
      500,
      () => {
        typeahead.reset();
        typeahead.getTargetId(key('q'), search);
      },
    ),
  );
  typeahead.destroy();

  // Focus trap: Tab on the last button wraps to the first, Shift+Tab on the first wraps back.
  const container = dom.window.document.createElement('div');
  for (let index = 0; index < TRAP_BUTTON_COUNT; index += 1) {
    const button = dom.window.document.createElement('button');
    button.textContent = `Button ${index}`;
    container.append(button);
  }
  dom.window.document.body.append(container);
  const trap = createFocusTrap(container, { onDismiss: () => undefined });
  trap.activate();
  const first = container.firstElementChild as HTMLElement;
  const last = container.lastElementChild as HTMLElement;
  last.focus();
  last.dispatchEvent(key('Tab'));
  expect(dom.window.document.activeElement, first, 'trap Tab wraps to the first');
  first.dispatchEvent(key('Tab', true));
  expect(dom.window.document.activeElement, last, 'trap Shift+Tab wraps to the last');
  results.push(
    measure(
      'trap',
      'Focus trap Tab cycle',
      `Tab from the last of ${TRAP_BUTTON_COUNT} buttons back to the first, then Shift+Tab back`,
      2,
      200,
      () => {
        last.focus();
        last.dispatchEvent(key('Tab'));
        first.dispatchEvent(key('Tab', true));
      },
    ),
  );
  trap.deactivate();

  return results;
}
