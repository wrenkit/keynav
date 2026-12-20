import type { Decorator } from '@storybook/react-vite';
import { keyLegendContent } from '@content/keyLegend';
import { KeyLegend } from './KeyLegend';
import { pickLegendGroups } from './utils';

const { heading, keyColumn, behaviorColumn, alternativeSeparator } = keyLegendContent;

/**
 * Puts the key legend under a story. It reads the story's title and args on every render, so the
 * legend changes with the Controls panel: pick another layout and the keys change with it.
 */
export const withKeyLegend: Decorator = (Story, { title, name, args }) => (
  <>
    <Story />
    <KeyLegend
      heading={heading}
      storyName={name}
      keyColumn={keyColumn}
      behaviorColumn={behaviorColumn}
      alternativeSeparator={alternativeSeparator}
      groups={pickLegendGroups({ title, args }, keyLegendContent)}
    />
  </>
);
