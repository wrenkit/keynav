import React from 'react';
import sizes from '../reports/sizes.json';
import { ScopeBar } from './ScopeBar';
import { reportPanelContent } from './content';
import type { ReportPanelProps, SizesReport } from './types';
import { useReportScope } from './useReportScope';
import {
  formatBytes,
  formatInteger,
  formatPercent,
  formatTimestamp,
  share,
} from './utils';
import './ReportPanels.css';

const report = sizes as SizesReport;
const text = reportPanelContent.pathSizes;

/** Every export path with its gzipped size, its budget and how much of the budget it uses. */
export function PathSizesPanel({ active }: ReportPanelProps) {
  const scopeState = useReportScope();
  if (!active) return null;
  const { scope, showAll } = scopeState;
  const paths =
    showAll || !scope
      ? report.paths
      : report.paths.filter(({ exportPath }) => scope.paths.includes(exportPath));
  const allPassed = paths.every(({ passed }) => passed);

  return (
    <section className='kn-report' aria-label={text.title}>
      <header className='kn-report__header'>
        <h2 className='kn-report__title'>{text.title}</h2>
        <p className='kn-report__meta'>
          <span>
            {reportPanelContent.generated} {formatTimestamp(report.generatedAt)}
          </span>
          <span>
            {reportPanelContent.refresh} <code>npm run reports:storybook</code>
          </span>
        </p>
        <p className='kn-report__intro'>{text.intro}</p>
      </header>
      <ScopeBar {...scopeState} showAllLabel={reportPanelContent.scope.showAllPaths} />
      <div className='kn-report__badges'>
        <span className='kn-report__badge'>{text.zeroDependencies}</span>
        <span
          className={`kn-report__badge ${allPassed ? 'kn-report__badge--ok' : 'kn-report__badge--bad'}`}
        >
          {allPassed ? text.withinBudget : text.overBudget}
        </span>
      </div>
      <table className='kn-report__table'>
        <thead>
          <tr>
            {text.columns.map((column) => (
              <th key={column} scope='col'>
                {column}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {paths.map(({ exportPath, size, limit, passed }) => (
            <tr key={exportPath}>
              <th scope='row'>
                <code>{exportPath}</code>
              </th>
              <td className='kn-report__num'>{formatInteger(size)} B</td>
              <td className='kn-report__num'>{formatBytes(limit)}</td>
              <td>
                <div className='kn-report__meter'>
                  <span className='kn-report__track' aria-hidden='true'>
                    <span
                      className={`kn-report__fill${passed ? '' : ' kn-report__fill--bad'}`}
                      style={{ width: `${share(size, limit)}%` }}
                    />
                  </span>
                  <span className='kn-report__num'>{formatPercent(size, limit)}</span>
                </div>
              </td>
              <td
                className={`kn-report__num ${passed ? 'kn-report__status--ok' : 'kn-report__status--bad'}`}
              >
                {formatInteger(limit - size)} B
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}
