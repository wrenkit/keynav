import { describe, expect, it, vi } from 'vitest';
import { BLOCKING_IMPACTS } from './constants';
import {
  checkAxeViolations,
  formatViolations,
  isBlocking,
  splitViolations,
} from './utils';
import type { AxeViolation } from './types';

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

describe('checkAxeViolations', () => {
  function violationsOf(...violations: AxeViolation[]): AxeViolation[] {
    return violations;
  }

  it('passes and logs nothing when there are no violations', () => {
    const log = vi.fn();
    expect(() => checkAxeViolations('story', violationsOf(), log)).not.toThrow();
    expect(log).not.toHaveBeenCalled();
  });

  it('logs moderate and minor violations without failing', () => {
    const log = vi.fn();
    expect(() =>
      checkAxeViolations(
        'story',
        violationsOf(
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
      checkAxeViolations(
        'story-id',
        violationsOf(violation('button-name', impact)),
        vi.fn(),
      ),
    ).toThrow(/story-id[\s\S]*button-name/);
  });

  it('still logs the non-blocking ones when it fails on the blocking ones', () => {
    const log = vi.fn();
    expect(() =>
      checkAxeViolations(
        'story',
        violationsOf(
          violation('minor-rule', 'minor'),
          violation('bad-rule', 'serious'),
        ),
        log,
      ),
    ).toThrow(/bad-rule/);
    expect(log.mock.calls[0][0]).toContain('minor-rule');
  });

  it('lists only the blocking violations in the thrown message', () => {
    expect(() =>
      checkAxeViolations(
        'story',
        violationsOf(
          violation('minor-rule', 'minor'),
          violation('bad-rule', 'serious'),
        ),
        vi.fn(),
      ),
    ).toThrow(
      expect.objectContaining({ message: expect.not.stringContaining('minor-rule') }),
    );
  });
});
