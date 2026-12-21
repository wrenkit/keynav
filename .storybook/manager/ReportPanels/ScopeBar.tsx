import React from 'react';
import { reportPanelContent } from './content';
import type { ReportScopeState } from './useReportScope';

export interface ScopeBarProps extends ReportScopeState {
  /** Label of the toggle that shows the whole package. */
  showAllLabel: string;
}

/** The badge that names the playground a panel is scoped to, and the toggle for the full view. */
export function ScopeBar({ scope, showAll, setShowAll, showAllLabel }: ScopeBarProps) {
  if (!scope) {
    return (
      <div className='kn-report__badges'>
        <span className='kn-report__badge kn-report__badge--scope'>
          {reportPanelContent.scope.wholePackage}
        </span>
      </div>
    );
  }
  return (
    <div className='kn-report__badges kn-report__scope'>
      <span className='kn-report__badge kn-report__badge--scope'>
        {showAll
          ? reportPanelContent.scope.wholePackage
          : reportPanelContent.scope.scopedTo(scope.label)}
      </span>
      <label className='kn-report__toggle'>
        <input
          type='checkbox'
          checked={showAll}
          onChange={(event) => setShowAll(event.target.checked)}
        />
        {showAllLabel}
      </label>
    </div>
  );
}
