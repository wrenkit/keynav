import { describe, expect, it, vi } from 'vitest';
import { BLOCKING_IMPACTS } from './constants';
import {
  checkAxeReports,
  findAxeResult,
  formatViolations,
  isBlocking,
  splitViolations,
} from './utils';
import type { AxeViolation, StoryReport } from './types';

function violation(
  id: string,
  impact: AxeViolation['impact'],
  nodeCount = 1,
): AxeViolation {
  return {
    id,
    impact,
    help: `${id} help`,
    helpUrl: `https://example.test/${id}`,
    nodes: Array.from({ length: nodeCount }, (_, index) => ({
      target: [`#${id}-${index}`],
    })),
  };
}

describe('isBlocking', () => {
  it.each(BLOCKING_IMPACTS)('treats %s as blocking', (impact) => {
    expect(isBlocking(violation('rule', impact))).toBe(true);
  });

  it.each(['minor', 'moderate'] as AxeViolation['impact'][])(
    'does not treat %s as blocking',
    (impact) => {
      expect(isBlocking(violation('rule', impact))).toBe(false);
    },
  );

  it('does not treat a violation with no impact as blocking', () => {
    expect(isBlocking(violation('rule', null))).toBe(false);
    expect(isBlocking(violation('rule', undefined))).toBe(false);
  });
});

describe('splitViolations', () => {
  it('puts serious and critical in blocking and the rest in reported, keeping order', () => {
    const all = [
      violation('a', 'minor'),
      violation('b', 'critical'),
      violation('c', 'moderate'),
      violation('d', 'serious'),
      violation('e', null),
    ];
    const { blocking, reported } = splitViolations(all);
    expect(blocking.map(({ id }) => id)).toEqual(['b', 'd']);
    expect(reported.map(({ id }) => id)).toEqual(['a', 'c', 'e']);
  });

  it('returns two empty lists for no violations', () => {
    expect(splitViolations([])).toEqual({ blocking: [], reported: [] });
  });
});

describe('formatViolations', () => {
  it('names the story, and gives each violation its impact, rule, help text, nodes and link', () => {
    const text = formatViolations('react-usekeynav--playground', [
      violation('aria-input-field-name', 'serious', 2),
    ]);
    expect(text).toContain('react-usekeynav--playground');
    expect(text).toContain('serious');
    expect(text).toContain('aria-input-field-name');
    expect(text).toContain('aria-input-field-name help');
    expect(text).toContain('2 nodes');
    expect(text).toContain('#aria-input-field-name-0');
    expect(text).toContain('https://example.test/aria-input-field-name');
  });

  it('says one node in the singular', () => {
    expect(formatViolations('story', [violation('rule', 'minor', 1)])).toContain(
      '1 node',
    );
    expect(formatViolations('story', [violation('rule', 'minor', 1)])).not.toContain(
      '1 nodes',
    );
  });

  it('writes one block per violation', () => {
    const text = formatViolations('story', [
      violation('first', 'serious'),
      violation('second', 'critical'),
    ]);
    expect(text).toContain('first');
    expect(text).toContain('second');
    expect(text.indexOf('first')).toBeLessThan(text.indexOf('second'));
  });
});

describe('findAxeResult', () => {
  it('returns the result of the a11y report', () => {
    const result = { violations: [violation('rule', 'minor')] };
    expect(
      findAxeResult([
        { type: 'other', result: {} },
        { type: 'a11y', result },
      ]),
    ).toBe(result);
  });

  it('throws when no a11y report exists, so a run where axe never ran cannot pass', () => {
    expect(() => findAxeResult([])).toThrow(/axe did not run/i);
    expect(() => findAxeResult([{ type: 'other', result: {} }])).toThrow(
      /axe did not run/i,
    );
  });

  it('throws the error an a11y report carries, instead of reading it as a pass', () => {
    expect(() =>
      findAxeResult([{ type: 'a11y', result: { error: new Error('axe crashed') } }]),
    ).toThrow(/axe crashed/);
  });

  it('throws when the report has no violations list', () => {
    expect(() => findAxeResult([{ type: 'a11y', result: {} }])).toThrow(
      /axe did not run/i,
    );
  });
});

describe('checkAxeReports', () => {
  function reportsWith(...violations: AxeViolation[]): StoryReport[] {
    return [{ type: 'a11y', result: { violations } }];
  }

  it('passes and logs nothing when there are no violations', () => {
    const log = vi.fn();
    expect(() => checkAxeReports('story', reportsWith(), log)).not.toThrow();
    expect(log).not.toHaveBeenCalled();
  });

  it('logs moderate and minor violations without failing', () => {
    const log = vi.fn();
    expect(() =>
      checkAxeReports(
        'story',
        reportsWith(
          violation('color-contrast', 'moderate'),
          violation('tabindex', 'minor'),
        ),
        log,
      ),
    ).not.toThrow();
    expect(log).toHaveBeenCalledOnce();
    expect(log.mock.calls[0][0]).toContain('color-contrast');
    expect(log.mock.calls[0][0]).toContain('tabindex');
  });

  it.each(BLOCKING_IMPACTS)('fails on a %s violation and names it', (impact) => {
    expect(() =>
      checkAxeReports(
        'story-id',
        reportsWith(violation('button-name', impact)),
        vi.fn(),
      ),
    ).toThrow(/story-id[\s\S]*button-name/);
  });

  it('still logs the non-blocking ones when it fails on the blocking ones', () => {
    const log = vi.fn();
    expect(() =>
      checkAxeReports(
        'story',
        reportsWith(violation('minor-rule', 'minor'), violation('bad-rule', 'serious')),
        log,
      ),
    ).toThrow(/bad-rule/);
    expect(log.mock.calls[0][0]).toContain('minor-rule');
  });

  it('keeps blocking rules out of the thrown message when they are not blocking', () => {
    expect(() =>
      checkAxeReports(
        'story',
        reportsWith(violation('minor-rule', 'minor'), violation('bad-rule', 'serious')),
        vi.fn(),
      ),
    ).toThrow(
      expect.objectContaining({ message: expect.not.stringContaining('minor-rule') }),
    );
  });

  it('fails when axe did not run', () => {
    expect(() => checkAxeReports('story', [], vi.fn())).toThrow(/axe did not run/i);
  });
});
