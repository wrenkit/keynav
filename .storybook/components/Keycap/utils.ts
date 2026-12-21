import {
  ARROW_SET_FACES,
  ARROW_SET_TOKENS,
  KEY_FACES,
  KEY_SEPARATOR,
  KEY_SUFFIX_SEPARATOR,
  PLATFORM_MODIFIER_FACES,
  PLATFORM_MODIFIER_TOKENS,
  SPOKEN_ARROW_JOINER,
  SPOKEN_KEY_JOINER,
  SPOKEN_PLATFORM_JOINER,
} from './constants';
import { KeyStepKindOptions } from './enums';
import type { KeyCombo, KeyFace, KeyStep } from './types';

/** The step for one key name, such as "Shift", "Down", "Ctrl/Cmd" or "Arrows with wrap". */
export function readKeyStep(token: string): KeyStep {
  const name = token.trim();
  if (PLATFORM_MODIFIER_TOKENS.includes(name)) {
    return { kind: KeyStepKindOptions.Platform, faces: PLATFORM_MODIFIER_FACES };
  }
  if (ARROW_SET_TOKENS.includes(name)) {
    return { kind: KeyStepKindOptions.Arrows, faces: ARROW_SET_FACES };
  }
  const suffixAt = name.indexOf(KEY_SUFFIX_SEPARATOR);
  if (suffixAt > 0) {
    const head = readKeyStep(name.slice(0, suffixAt));
    return { ...head, suffix: name.slice(suffixAt + 1) };
  }
  const face: KeyFace = KEY_FACES[name] ?? { text: name, label: name };
  return { kind: KeyStepKindOptions.Key, faces: [face] };
}

/** Splits a written combination, such as "Shift+Arrow", into the keys it is made of. */
export function parseKeyCombo(keys: string): KeyCombo {
  return { steps: keys.split(KEY_SEPARATOR).map(readKeyStep) };
}

/** The name screen readers announce for one step. */
export function speakKeyStep({ kind, faces, suffix }: KeyStep): string {
  const joiner =
    kind === KeyStepKindOptions.Platform ? SPOKEN_PLATFORM_JOINER : SPOKEN_ARROW_JOINER;
  const spoken = faces.map(({ label }) => label).join(joiner);
  return suffix ? `${spoken} ${suffix}` : spoken;
}

/** The name screen readers announce for a whole combination, such as "Shift + Tab". */
export function speakKeyCombo({ steps }: KeyCombo): string {
  return steps.map(speakKeyStep).join(SPOKEN_KEY_JOINER);
}
