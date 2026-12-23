import type { Decorator } from '@storybook/react-vite';
import { keyLegendContent } from '@content/keyLegend';
import { KeyLegend } from './KeyLegend';
import type { KeyLegendGroupOptions } from './enums';
import { pickLegendGroups } from './utils';

const { heading, keyColumn, behaviorColumn, alternativeSeparator, subtitle } =
  keyLegendContent;

/** Reads `parameters.keyLegend` when it is a list of groups. */
function readGroups(value: unknown): readonly KeyLegendGroupOptions[] | undefined {
  return Array.isArray(value) ? (value as KeyLegendGroupOptions[]) : undefined;
}

/**
 * Puts the key legend card above a story. It reads the story's title, name, parameters and args
 * on every render, so the legend changes with the Controls panel: pick another layout and the
 * keys change with it.
 */
export const withKeyLegend: Decorator = (Story, { title, name, args, parameters }) => (
  <div className='story-with-legend'>
    <KeyLegend
      heading={heading}
      storyName={name}
      subtitle={subtitle}
      keyColumn={keyColumn}
      behaviorColumn={behaviorColumn}
      alternativeSeparator={alternativeSeparator}
      groups={pickLegendGroups(
        { title, name, args, groups: readGroups(parameters.keyLegend) },
        keyLegendContent,
      )}
    />
    <Story />
  </div>
);
