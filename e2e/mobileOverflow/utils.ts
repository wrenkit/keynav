import type { Frame, Page } from '@playwright/test';
import { getDocsUrl, getStoryUrl } from '../storybook';
import {
  DOCS_ROOT,
  MANAGER_DOCS_PATH_PREFIX,
  MANAGER_STORY_PATH_PREFIX,
  MAX_REPORTED_ELEMENTS,
  MAX_REPORTED_TEXT,
  PREVIEW_IFRAME,
  STORY_HEADING,
} from './constants';
import type { OverflowReport } from './types';

/** Measures the horizontal overflow of a document and names the elements that stick out. */
export async function measureOverflow(frame: Frame): Promise<OverflowReport> {
  return frame.evaluate(
    ({ maxElements, maxText }) => {
      const root = document.documentElement;
      const limit = root.clientWidth;
      const elements = [];
      for (const element of document.body.querySelectorAll('*')) {
        const rect = element.getBoundingClientRect();
        if (rect.width === 0 || rect.right <= limit + 0.5) continue;
        let clipped = false;
        for (
          let parent = element.parentElement;
          parent;
          parent = parent.parentElement
        ) {
          if (getComputedStyle(parent).overflowX !== 'visible') {
            clipped = true;
            break;
          }
        }
        if (clipped) continue;
        const classes = typeof element.className === 'string' ? element.className : '';
        elements.push({
          element: [element.tagName.toLowerCase(), classes.trim(), element.id]
            .filter(Boolean)
            .join('.'),
          right: Math.round(rect.right),
          text: (element.textContent ?? '').trim().slice(0, maxText),
        });
      }
      return {
        scrollWidth: Math.max(root.scrollWidth, document.body.scrollWidth),
        clientWidth: limit,
        elements: elements.slice(0, maxElements),
      };
    },
    { maxElements: MAX_REPORTED_ELEMENTS, maxText: MAX_REPORTED_TEXT },
  );
}

/** A readable summary of an overflow report, for the failure message. */
export function describeOverflow(report: OverflowReport): string {
  const elements = report.elements
    .map(({ element, right, text }) => `${element} ends at ${right}px ("${text}")`)
    .join('; ');
  return `scrollWidth ${report.scrollWidth} > clientWidth ${report.clientWidth}${
    elements ? `: ${elements}` : ''
  }`;
}

/** Opens one docs page on its own and waits until its content has rendered. */
export async function openDocsFrame(page: Page, id: string): Promise<Frame> {
  await page.goto(getDocsUrl(id));
  await page.locator(DOCS_ROOT).getByRole('heading', { level: 1 }).first().waitFor();
  return page.mainFrame();
}

/** Opens one story on its own and waits until it has rendered. */
export async function openStoryFrame(page: Page, id: string): Promise<Frame> {
  await page.goto(getStoryUrl(id));
  await page.locator(STORY_HEADING).waitFor({ state: 'attached' });
  return page.mainFrame();
}

/** The preview frame inside the manager, once the page it shows has rendered. */
async function getPreviewFrame(page: Page, ready: string): Promise<Frame> {
  const handle = await page.locator(PREVIEW_IFRAME).elementHandle();
  const frame = await handle?.contentFrame();
  if (!frame) throw new Error('The manager shows no preview frame');
  await frame.locator(ready).first().waitFor({ state: 'attached' });
  return frame;
}

/** Opens one docs page in the manager and returns its preview frame. */
export async function openDocsInManager(page: Page, id: string): Promise<Frame> {
  await page.goto(`${MANAGER_DOCS_PATH_PREFIX}${id}`);
  return getPreviewFrame(page, DOCS_ROOT);
}

/** Opens one story in the manager and returns its preview frame. */
export async function openStoryInManager(page: Page, id: string): Promise<Frame> {
  await page.goto(`${MANAGER_STORY_PATH_PREFIX}${id}`);
  return getPreviewFrame(page, STORY_HEADING);
}
