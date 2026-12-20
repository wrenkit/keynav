import type { Page } from '@playwright/test';
import type { AxeViolation } from '@test/axeReport';
import { AXE_DISABLED_RULES } from '@test/axeReport/constants';
import { getDocsUrl } from '../storybook';
import {
  AXE_EXCLUDED_DOCS_SELECTORS,
  AXE_SCRIPT_PATH,
  DOCS_ROOT,
  EXTERNAL_PROTOCOLS,
  PATH_PARAM,
  PATH_PREFIXES,
} from './constants';
import type { LinkReport, PageLink } from './types';

/** The part of axe-core's browser API that the page check calls. */
interface AxeInPage {
  run(
    context: { include: string[]; exclude: string[][] },
    options: { rules: Record<string, { enabled: boolean }>; resultTypes: string[] },
  ): Promise<{ violations: AxeViolation[] }>;
}

/** Opens one docs page on its own and waits until its content has rendered. */
export async function openDocsPage(page: Page, id: string): Promise<void> {
  await page.goto(getDocsUrl(id));
  await page.locator(DOCS_ROOT).getByRole('heading', { level: 1 }).first().waitFor();
}

/** Every link inside the docs content, with what the browser resolved it to. */
export async function readPageLinks(page: Page): Promise<PageLink[]> {
  return page.locator(`${DOCS_ROOT} a[href]`).evaluateAll((anchors) =>
    anchors.map((anchor) => {
      const written = anchor.getAttribute('href') ?? '';
      const inPage = written.startsWith('#');
      return {
        written,
        resolved: (anchor as HTMLAnchorElement).href,
        inPage,
        targetExists: inPage
          ? document.getElementById(decodeURIComponent(written.slice(1))) !== null
          : false,
      };
    }),
  );
}

/** The id a Storybook link points at, or `null` when the link is not a Storybook page link. */
function readTargetId(resolved: string): string | null {
  const path = new URL(resolved).searchParams.get(PATH_PARAM);
  const prefix = PATH_PREFIXES.find((candidate) => path?.startsWith(candidate));
  return prefix && path ? path.slice(prefix.length) : null;
}

/**
 * Checks each link of a page. An in-page link needs an element with its id, a Storybook link
 * needs an entry with its id in the story index, and a link to another site is only counted.
 */
export function checkLinks(
  links: PageLink[],
  entryIds: string[],
  origin: string,
): LinkReport {
  const broken: string[] = [];
  let external = 0;
  for (const { written, resolved, inPage, targetExists } of links) {
    const { protocol, origin: linkOrigin } = new URL(resolved);
    if (inPage) {
      if (!targetExists) broken.push(`${written}: no element has this id`);
    } else if (linkOrigin !== origin) {
      if (EXTERNAL_PROTOCOLS.includes(protocol)) external += 1;
      else broken.push(`${written}: protocol ${protocol} is not a page`);
    } else {
      const target = readTargetId(resolved);
      if (target === null) broken.push(`${written}: not a Storybook page link`);
      else if (!entryIds.includes(target))
        broken.push(`${written}: no entry "${target}"`);
    }
  }
  return { broken, external };
}

/** Runs axe-core on the docs content of the open page, in the page, and returns what it finds. */
export async function runAxeOnDocs(page: Page): Promise<AxeViolation[]> {
  await page.addScriptTag({ path: AXE_SCRIPT_PATH });
  const rules = Object.fromEntries(
    AXE_DISABLED_RULES.map((id) => [id, { enabled: false }]),
  );
  return page.evaluate(
    async ({ root, excluded, axeRules }) => {
      const axe = (window as unknown as { axe: AxeInPage }).axe;
      const { violations } = await axe.run(
        { include: [root], exclude: excluded.map((selector) => [selector]) },
        { rules: axeRules, resultTypes: ['violations'] },
      );
      return violations;
    },
    { root: DOCS_ROOT, excluded: AXE_EXCLUDED_DOCS_SELECTORS, axeRules: rules },
  );
}
