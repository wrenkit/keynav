import { describe, expect, it } from 'vitest';
import { KeyStepKindOptions } from './enums';
import { parseKeyCombo, speakKeyCombo } from './utils';

describe('parseKeyCombo', () => {
  it('splits a combination into its keys, in order', () => {
    const { steps } = parseKeyCombo('Shift+Tab');
    expect(steps.map(({ kind }) => kind)).toEqual([
      KeyStepKindOptions.Key,
      KeyStepKindOptions.Key,
    ]);
    expect(steps.map(({ faces }) => faces[0].glyph)).toEqual(['⇧', '⇥']);
  });

  it('reads the platform modifier as the macOS key and then the Windows and Linux key', () => {
    for (const keys of ['Ctrl/Cmd+A', 'Mod+A']) {
      const [modifier] = parseKeyCombo(keys).steps;
      expect(modifier.kind).toBe(KeyStepKindOptions.Platform);
      expect(modifier.faces.map(({ text }) => text)).toEqual(['Cmd', 'Ctrl']);
    }
  });

  it('reads "Arrow" and "Arrows" as the four arrow keys', () => {
    for (const keys of ['Arrow', 'Arrows', 'Shift+Arrow']) {
      const arrows = parseKeyCombo(keys).steps.at(-1);
      expect(arrows?.kind).toBe(KeyStepKindOptions.Arrows);
      expect(arrows?.faces.map(({ glyph }) => glyph)).toEqual(['↑', '↓', '←', '→']);
    }
  });

  it('keeps words after a key as a suffix', () => {
    const [step] = parseKeyCombo('Arrows with wrap').steps;
    expect(step.kind).toBe(KeyStepKindOptions.Arrows);
    expect(step.suffix).toBe('with wrap');
  });

  it('draws a key it does not know as its own text', () => {
    expect(parseKeyCombo('Letters').steps[0].faces).toEqual([
      { text: 'Letters', label: 'Letters' },
    ]);
  });
});

describe('speakKeyCombo', () => {
  it('announces full key names, joined as the combination is pressed', () => {
    expect(speakKeyCombo(parseKeyCombo('Shift+Tab'))).toBe('Shift + Tab');
    expect(speakKeyCombo(parseKeyCombo('Escape'))).toBe('Escape');
    expect(speakKeyCombo(parseKeyCombo('Down'))).toBe('Down arrow');
  });

  it('announces both platforms of a modifier that differs', () => {
    expect(speakKeyCombo(parseKeyCombo('Ctrl/Cmd+A'))).toBe(
      'Command on macOS or Control on Windows and Linux + A',
    );
    expect(speakKeyCombo(parseKeyCombo('Ctrl/Cmd+click'))).toBe(
      'Command on macOS or Control on Windows and Linux + Click',
    );
  });

  it('announces the four arrows and any words after them', () => {
    expect(speakKeyCombo(parseKeyCombo('Arrows'))).toBe(
      'Up arrow, Down arrow, Left arrow, Right arrow',
    );
    expect(speakKeyCombo(parseKeyCombo('Arrows with wrap'))).toBe(
      'Up arrow, Down arrow, Left arrow, Right arrow with wrap',
    );
  });
});
