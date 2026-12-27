import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { StarRating } from './StarRating';

describe('StarRating', () => {
  it('is five radios by default; the chosen one stays chosen', async () => {
    const onChange = vi.fn();
    render(<StarRating value={2} readonly={false} onChange={onChange} />);
    expect(screen.getAllByRole('radio')).toHaveLength(5);
    await userEvent.click(screen.getByRole('radio', { name: '2 stars' }));
    expect(onChange).toHaveBeenCalledWith(2);
  });

  it('clearable: toggle buttons, and the chosen star again gives 0', async () => {
    const onChange = vi.fn();
    render(<StarRating value={2} max={3} readonly={false} clearable onChange={onChange} starLabel={(n) => `Priority ${n} of 3`} />);
    expect(screen.getAllByRole('button')).toHaveLength(3);
    const two = screen.getByRole('button', { name: 'Priority 2 of 3' });
    expect(two).toHaveAttribute('aria-pressed', 'true');
    await userEvent.click(two);
    expect(onChange).toHaveBeenLastCalledWith(0);
    await userEvent.click(screen.getByRole('button', { name: 'Priority 3 of 3' }));
    expect(onChange).toHaveBeenLastCalledWith(3);
  });

  it('read only: max is in its name', () => {
    render(<StarRating value={7} max={3} />);
    expect(screen.getByRole('img', { name: '3.0 out of 3 stars' })).toBeInTheDocument();
  });
});
