import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { RestrictedMark } from './RestrictedMark';

describe('RestrictedMark', () => {
  it('inline: a lock with its label for screen readers and as the tooltip', () => {
    render(<RestrictedMark label="Only for partners" />);
    const text = screen.getByText('Only for partners');
    expect(text).toHaveClass('sr-only');
    expect(text.parentElement).toHaveAttribute('title', 'Only for partners');
    expect(text.parentElement!.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
  });

  it('overlay: sits on the corner of its relative parent, lock only by default', () => {
    render(<RestrictedMark variant="overlay" label="Only for partners" />);
    const mark = screen.getByTitle('Only for partners');
    expect(mark).toHaveClass('absolute', 'right-3', 'top-3', 'w-8');
    expect(screen.getByText('Only for partners')).toHaveClass('sr-only');
  });

  it('overlay with showLabel prints the label', () => {
    render(<RestrictedMark variant="overlay" label="Partners" showLabel />);
    expect(screen.getByText('Partners')).not.toHaveClass('sr-only');
    expect(screen.getByTitle('Partners')).not.toHaveClass('w-8');
  });

  it('defaults the label to "Restricted"', () => {
    render(<RestrictedMark />);
    expect(screen.getByText('Restricted')).toBeInTheDocument();
  });
});
