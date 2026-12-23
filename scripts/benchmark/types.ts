/** One benchmarked operation and its measured time. */
export interface BenchmarkResult {
  id: string;
  name: string;
  detail: string;
  /** Items in the collection the operation ran on. */
  items: number;
  /** Median time of one call, in nanoseconds. */
  medianNsPerOp: number;
  /** Fastest batch's time per call, in nanoseconds. */
  minNsPerOp: number;
  /** Calls per second, from the median. */
  opsPerSecond: number;
}
