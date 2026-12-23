import { useState } from 'react';
import { useParameter } from 'storybook/manager-api';
import type { ReportScope } from '../../reportScope';

/** The active story's report scope, and whether the panel shows the whole package instead. */
export interface ReportScopeState {
  /** The scope of the open story, or undefined on a docs page or a story without one. */
  scope: ReportScope | undefined;
  /** True when the panel lists everything, either because there is no scope or by choice. */
  showAll: boolean;
  setShowAll: (showAll: boolean) => void;
}

/** Reads `parameters.reportScope` of the open story. Panels start scoped to that story. */
export function useReportScope(): ReportScopeState {
  const scope = useParameter<ReportScope | undefined>('reportScope', undefined);
  const [showAll, setShowAll] = useState(false);
  return { scope, showAll: showAll || scope === undefined, setShowAll };
}
