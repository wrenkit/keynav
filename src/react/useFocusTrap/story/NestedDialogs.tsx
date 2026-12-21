import { useId, useState } from 'react';
import { showcasesContent } from '@content/showcases';
import { useFocusTrap } from '../useFocusTrap';
import type { FocusTrapEvents } from './useFocusTrap.stories';

const { nested } = showcasesContent;

/**
 * Two dialogs, the second opened from inside the first. Each has its own `useFocusTrap`. Only
 * the trap activated last handles keys, so Tab cycles inside the top dialog, and Escape closes
 * one dialog at a time and returns focus to where it was before that dialog opened.
 */
export function NestedDialogs({ onOpen, onClose, onEscape }: FocusTrapEvents) {
  const [outerOpen, setOuterOpen] = useState(false);
  const [innerOpen, setInnerOpen] = useState(false);
  const outerTitleId = useId();
  const innerTitleId = useId();
  const outerDescriptionId = useId();
  const innerDescriptionId = useId();

  const closeOuter = () => {
    setOuterOpen(false);
    onClose?.(nested.outer.title, 'button');
  };
  const closeInner = () => {
    setInnerOpen(false);
    onClose?.(nested.inner.title, 'button');
  };

  const outerRef = useFocusTrap({
    enabled: outerOpen,
    onDismiss: () => {
      onEscape?.(nested.outer.title);
      setOuterOpen(false);
      onClose?.(nested.outer.title, 'escape');
    },
  });
  const innerRef = useFocusTrap({
    enabled: innerOpen,
    onDismiss: () => {
      onEscape?.(nested.inner.title);
      setInnerOpen(false);
      onClose?.(nested.inner.title, 'escape');
    },
  });

  const depth = Number(outerOpen) + Number(innerOpen);

  return (
    <div className='focus-trap-demo'>
      <button
        type='button'
        className='focus-trap-demo__button'
        onClick={() => {
          setOuterOpen(true);
          onOpen?.(nested.outer.title);
        }}
      >
        {nested.openLabel}
      </button>
      {outerOpen && (
        <div
          ref={outerRef}
          role='dialog'
          aria-modal='true'
          aria-labelledby={outerTitleId}
          aria-describedby={outerDescriptionId}
          className='focus-trap-demo__dialog'
        >
          <h2 id={outerTitleId} className='focus-trap-demo__title'>
            {nested.outer.title}
          </h2>
          <p id={outerDescriptionId}>{nested.outer.description}</p>
          <input
            type='text'
            aria-label={nested.outer.fieldLabel}
            className='focus-trap-demo__field'
          />
          <button
            type='button'
            className='focus-trap-demo__button'
            onClick={() => {
              setInnerOpen(true);
              onOpen?.(nested.inner.title);
            }}
          >
            {nested.outer.openInnerLabel}
          </button>
          <button
            type='button'
            className='focus-trap-demo__button'
            onClick={closeOuter}
          >
            {nested.outer.closeLabel}
          </button>
          {innerOpen && (
            <div
              ref={innerRef}
              role='dialog'
              aria-modal='true'
              aria-labelledby={innerTitleId}
              aria-describedby={innerDescriptionId}
              className='focus-trap-demo__dialog focus-trap-demo__dialog--nested'
            >
              <h2 id={innerTitleId} className='focus-trap-demo__title'>
                {nested.inner.title}
              </h2>
              <p id={innerDescriptionId}>{nested.inner.description}</p>
              <button
                type='button'
                className='focus-trap-demo__button'
                onClick={closeInner}
              >
                {nested.inner.cancelLabel}
              </button>
              <button
                type='button'
                className='focus-trap-demo__button'
                onClick={closeInner}
              >
                {nested.inner.confirmLabel}
              </button>
            </div>
          )}
        </div>
      )}
      <output className='keynav-playground__readout'>
        {nested.depthReadout.label}: {depth}
      </output>
    </div>
  );
}
