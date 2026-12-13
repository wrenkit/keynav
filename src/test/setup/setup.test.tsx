import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, it } from 'vitest';

function Counter() {
  const [count, setCount] = useState(0);
  return <button onClick={() => setCount(count + 1)}>{`clicked ${count}`}</button>;
}

describe('test setup', () => {
  it('renders React, drives it with user-event and asserts with jest-dom', async () => {
    render(<Counter />);
    await userEvent.click(screen.getByRole('button'));

    expect(screen.getByRole('button')).toHaveTextContent('clicked 1');
  });

  it('unmounts between tests', () => {
    expect(document.body).toBeEmptyDOMElement();
  });
});
