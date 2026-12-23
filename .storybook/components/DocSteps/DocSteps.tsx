import type { DocStepsProps } from './types';

/** Numbered steps as a vertical list of cards, for a walkthrough. */
export function DocSteps({ steps }: DocStepsProps) {
  return (
    <ol className='doc-steps'>
      {steps.map(({ title, text }, index) => (
        <li key={title} className='doc-steps__item'>
          <span className='doc-steps__number' aria-hidden='true'>
            {index + 1}
          </span>
          <span className='doc-steps__body'>
            <span className='doc-steps__title'>{title}</span>
            <span className='doc-steps__text'>{text}</span>
          </span>
        </li>
      ))}
    </ol>
  );
}
