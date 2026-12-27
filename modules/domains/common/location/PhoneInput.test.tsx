import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { PhoneInput } from './PhoneInput';

function Host({ start = '', country = 'TR', onChange }: { start?: string; country?: string; onChange?: (v: string) => void }) {
  const [v, setV] = useState(start);
  return (
    <form>
      <PhoneInput id="p" name="phone" label="Phone" country={country} value={v} onChange={(x) => { setV(x); onChange?.(x); }} />
      <button type="button">next</button>
    </form>
  );
}
const field = () => screen.getByRole('textbox', { name: 'Phone' });
const flag = (name: RegExp) => screen.getByRole('button', { name });

describe('PhoneInput', () => {
  it('writes a national number with the country in front on leaving the field', async () => {
    const user = userEvent.setup();
    render(<Host />);
    await user.type(field(), '0532 1234567');
    await user.click(screen.getByText('next'));
    expect(field()).toHaveValue('+90 532 123 45 67');
  });

  it('starts with the given country, also when it arrives later, and leaves a stored value alone', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    const { rerender } = render(<Host country="US" onChange={onChange} />);
    expect(flag(/Country: United States \+1/)).toBeInTheDocument();
    rerender(<Host country="DE" onChange={onChange} />);
    expect(flag(/Country: Germany \+49/)).toBeInTheDocument();
    await user.click(field());
    await user.click(screen.getByText('next'));
    expect(onChange).not.toHaveBeenCalled();
  });

  it('a number typed with + moves the flag', async () => {
    const user = userEvent.setup();
    render(<Host />);
    await user.type(field(), '+49171');
    expect(flag(/Germany/)).toBeInTheDocument();
  });

  it('finds a country without accents, and choosing it changes the code only', async () => {
    const user = userEvent.setup();
    render(<Host start="+49 171 1234567" />);
    await user.click(flag(/Germany/));
    await user.type(screen.getByRole('textbox', { name: 'Search…' }), 'turkiye');
    await user.keyboard('{Enter}');
    expect(field()).toHaveValue('+90 171 1234567');
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
  });

  it('Escape closes the list and returns to the flag', async () => {
    const user = userEvent.setup();
    render(<Host />);
    await user.click(flag(/Country/));
    await user.keyboard('{ArrowDown}{Escape}');
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
    expect(flag(/Country/)).toHaveFocus();
  });
});
