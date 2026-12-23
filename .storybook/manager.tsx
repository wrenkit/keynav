import React from 'react';
import { addons, types } from 'storybook/manager-api';
import { keynavDarkTheme } from './theme';
import { ThemeToggle } from './ThemeToggle';
import { THEME_TOOL_ID } from './ThemeToggle/constants';
import {
  PathSizesPanel,
  PerformancePanel,
  TestResultsPanel,
} from './manager/ReportPanels';
import {
  PATH_SIZES_PANEL_ID,
  PATH_SIZES_TITLE,
  PERFORMANCE_PANEL_ID,
  PERFORMANCE_TITLE,
  TEST_RESULTS_PANEL_ID,
  TEST_RESULTS_TITLE,
} from './manager/ReportPanels/constants';

addons.setConfig({ theme: keynavDarkTheme });

addons.register(THEME_TOOL_ID, () => {
  addons.add(THEME_TOOL_ID, {
    type: types.TOOL,
    title: 'Theme',
    render: () => <ThemeToggle />,
  });
});

/** The bottom panels that show the recorded size, test and benchmark reports. */
const REPORT_PANELS = [
  { id: PATH_SIZES_PANEL_ID, title: PATH_SIZES_TITLE, Panel: PathSizesPanel },
  { id: TEST_RESULTS_PANEL_ID, title: TEST_RESULTS_TITLE, Panel: TestResultsPanel },
  { id: PERFORMANCE_PANEL_ID, title: PERFORMANCE_TITLE, Panel: PerformancePanel },
];

for (const { id, title, Panel } of REPORT_PANELS) {
  addons.register(id, () => {
    addons.add(id, {
      type: types.PANEL,
      title,
      render: ({ active }) => <Panel active={Boolean(active)} />,
    });
  });
}
