import React from 'react';
import tests from '../reports/tests.json';
import { reportPanelContent } from './content';
import type { ReportPanelProps, TestsReport } from './types';
import { formatInteger, formatTimestamp } from './utils';
import './ReportPanels.css';

const report = tests as TestsReport;
const text = reportPanelContent.testResults;

/** Every test suite with its counts from the last recorded run. */
export function TestResultsPanel({ active }: ReportPanelProps) {
  if (!active) return null;
  const total = report.suites.reduce((sum, suite) => sum + suite.total, 0);
  const passed = report.suites.reduce((sum, suite) => sum + suite.passed, 0);
  const allPassed = report.suites.every(({ failed }) => failed === 0);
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
        <p className='kn-report__intro'>{text.intro}</p>
      </header>
      <div className='kn-report__badges'>
        <span
          className={`kn-report__badge ${allPassed ? 'kn-report__badge--ok' : 'kn-report__badge--bad'}`}
        >
          {text.summary(formatInteger(passed), formatInteger(total))}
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
          {report.suites.map((suite) => (
            <tr key={suite.name}>
              <th scope='row'>
                {suite.name}
                <span className='kn-report__detail'>{suite.runner}</span>
              </th>
              <td>
                <code>{suite.command}</code>
              </td>
              <td className='kn-report__num'>{formatInteger(suite.passed)}</td>
              <td className='kn-report__num'>{formatInteger(suite.failed)}</td>
              <td className='kn-report__num'>{formatInteger(suite.skipped)}</td>
              <td className='kn-report__num'>{formatInteger(suite.total)}</td>
              <td
                className={
                  suite.failed === 0
                    ? 'kn-report__status--ok'
                    : 'kn-report__status--bad'
                }
              >
                {suite.failed === 0 ? text.passed : text.failed}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}
