// @vitest-environment node
import { renderToString } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { useFocusTrap } from './useFocusTrap';

function Dialog() {
  const ref = useFocusTrap({ onDismiss: () => undefined });
  return (
    <div ref={ref}>
      <button>one</button>
    </div>
  );
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe('useFocusTrap on the server', () => {
  it('renders without window or document and without warnings', () => {
    expect(typeof window).toBe('undefined');
    expect(typeof document).toBe('undefined');
    const error = vi.spyOn(console, 'error');
    const warn = vi.spyOn(console, 'warn');

    expect(renderToString(<Dialog />)).toBe('<div><button>one</button></div>');
    expect(error).not.toHaveBeenCalled();
    expect(warn).not.toHaveBeenCalled();
  });
});
