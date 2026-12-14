import type { FocusTrapContent } from '@content/focusTrap';
import focusTrap from '@content/focusTrap/focusTrap.json' with { type: 'json' };

/**
 * The focus trap story's content, read from the same JSON the story renders, so the tests find
 * the controls by the names the story gives them. The compiler checks it against its type.
 */
export const focusTrapContent: FocusTrapContent = focusTrap;
