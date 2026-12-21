import React from 'react';
import performance from '../reports/performance.json';
import { ScopeBar } from './ScopeBar';
import { reportPanelContent } from './content';
import type { PerformanceReport, ReportPanelProps } from './types';
import { useReportScope } from './useReportScope';
import { formatDuration, formatInteger, formatTimestamp, logShare } from './utils';
import './ReportPanels.css';

const report = performance as PerformanceReport;
const text = reportPanelContent.performance;

/** The measured time of each core operation, with a bar relative to the slowest one. */
export function PerformancePanel({ active }: ReportPanelProps) {
  const scopeState = useReportScope();
  if (!active) return null;
  const { scope, showAll } = scopeState;
  const results =
    showAll || !scope
      ? report.results
      : report.results.filter(({ id }) => scope.benchmarks.includes(id));
  const slowest = Math.max(...results.map(({ medianNsPerOp }) => medianNsPerOp));
  const { node, platform, cpu } = report.environment;

  return (
    <section className='kn-report' aria-label={text.title}>
      <header className='kn-report__header'>
        <h2 className='kn-report__title'>{text.title}</h2>
        <p className='kn-report__meta'>
          <span>
            {reportPanelContent.generated} {formatTimestamp(report.generatedAt)}
          </span>
          <span>
            {reportPanelContent.refresh} <code>{report.command}</code>
          </span>
          <span>
            {text.environment} {node}, {platform}, {cpu}
          </span>
        </p>
        <p className='kn-report__intro'>
          {text.intro} {report.method}
        </p>
      </header>
      <ScopeBar
        {...scopeState}
        showAllLabel={reportPanelContent.scope.showAllBenchmarks}
      />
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
          {results.map((result) => (
            <tr key={result.id}>
              <th scope='row'>
                {result.name}
                <span className='kn-report__detail'>{result.detail}</span>
              </th>
              <td className='kn-report__num'>{formatDuration(result.medianNsPerOp)}</td>
              <td className='kn-report__num'>{formatDuration(result.minNsPerOp)}</td>
              <td className='kn-report__num'>{formatInteger(result.opsPerSecond)}</td>
              <td>
                <div className='kn-report__meter'>
                  <span
                    className='kn-report__track'
                    role='img'
                    aria-label={text.relativeLabel(result.name)}
                  >
                    <span
                      className='kn-report__fill'
                      style={{ width: `${logShare(result.medianNsPerOp, slowest)}%` }}
                    />
                  </span>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}
