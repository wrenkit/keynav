/** One entry point: its measured gzipped size and its budget, both in bytes. */
export interface SizeEntry {
  /** The import path, such as `@wrenkit/keynav/core`. */
  entry: string;
  size: number;
  limit: number;
}

export interface SizeChartProps {
  /** Accessible name of the chart's table. */
  caption: string;
  entries: SizeEntry[];
  labels: {
    entry: string;
    size: string;
    budget: string;
    usage: string;
  };
  /** Text under the chart that says where the numbers come from. */
  note: string;
}
