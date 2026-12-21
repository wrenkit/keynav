import React from 'react';
import tests from '../reports/tests.json';
import { ScopeBar } from './ScopeBar';
import { reportPanelContent } from './content';
import type { ReportPanelProps, TestCase, TestsReport } from './types';
import { useReportScope } from './useReportScope';
import { formatInteger, formatTimestamp } from './utils';
import './ReportPanels.css';

const report = tests as TestsReport;
const text = reportPanelContent.testResults;
const PASSED = 'passed';
const AXE_RUNNER = 'axe';
const MS_PER_SECOND = 1000;

/** Whether a recorded case covers the scope of the open story. */
function coversScope(
  testCase: TestCase,
  testFiles: string[],
  axeStories: string[],
): boolean {
  if (testCase.r === AXE_RUNNER) {
    return axeStories.includes(`${testCase.f}#${testCase.t}`);
  }
  return testFiles.some((prefix) => testCase.f.startsWith(prefix));
}

/** A duration in milliseconds: `2.40 ms` under a second, otherwise `1.06 s`. */
function formatMs(ms: number): string {
  return ms < MS_PER_SECOND
    ? `${ms.toFixed(2)} ms`
    : `${(ms / MS_PER_SECOND).toFixed(2)} s`;
}

function statusClass(status: string): string {
  return status === PASSED ? 'kn-report__status--ok' : 'kn-report__status--bad';
}

/**
 * The test cases that cover the open playground, each with its status and the time it took,
 * or every case of the package when the toggle asks for it or the page has no scope.
 */
export function TestResultsPanel({ active }: ReportPanelProps) {
  const scopeState = useReportScope();
  if (!active) return null;
  const { scope, showAll } = scopeState;
  const cases =
    showAll || !scope
      ? report.cases
      : report.cases.filter((testCase) =>
          coversScope(testCase, scope.testFiles, scope.axeStories),
        );
  const passed = cases.filter(({ st }) => st === PASSED).length;
  const duration = cases.reduce((sum, { d }) => sum + d, 0);
  const allPassed = cases.length > 0 && passed === cases.length;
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
        <p className='kn-report__intro'>{showAll ? text.intro : text.scopedIntro}</p>
      </header>
      <ScopeBar {...scopeState} showAllLabel={reportPanelContent.scope.showAllTests} />
      <div className='kn-report__badges'>
        <span
          className={`kn-report__badge ${allPassed ? 'kn-report__badge--ok' : 'kn-report__badge--bad'}`}
        >
          {text.scopedSummary(
            formatInteger(passed),
            formatInteger(cases.length),
            formatMs(duration),
          )}
        </span>
      </div>
      {cases.length === 0 ? (
        <p className='kn-report__intro'>{text.noCases}</p>
      ) : (
        <table className='kn-report__table kn-report__table--cases'>
          <thead>
            <tr>
              {text.caseColumns.map((column) => (
                <th key={column} scope='col'>
                  {column}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {cases.map((testCase, index) => (
              <tr
                key={`${testCase.r}|${testCase.f}|${testCase.s}|${testCase.t}|${index}`}
              >
                <td>
                  <span className={`kn-report__pill ${statusClass(testCase.st)}`}>
                    {text.statusLabels[testCase.st] ?? testCase.st}
                  </span>
                </td>
                <th scope='row'>{testCase.t}</th>
                <td className='kn-report__suite'>{testCase.s}</td>
                <td>
                  <code>{testCase.f}</code>
                </td>
                <td>{testCase.r}</td>
                <td className='kn-report__num'>{formatMs(testCase.d)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      {showAll && (
        <table className='kn-report__table kn-report__table--suites'>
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
                <td className={statusClass(suite.failed === 0 ? PASSED : 'failed')}>
                  {suite.failed === 0 ? text.passed : text.failed}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  );
}
