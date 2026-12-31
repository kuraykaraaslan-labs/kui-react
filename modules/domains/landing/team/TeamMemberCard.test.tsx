import { describe, it, expect, afterEach } from 'vitest';
import { render, screen, cleanup } from '@testing-library/react';
import { TeamMemberCard } from './TeamMemberCard';

afterEach(cleanup);

const M = { memberId: 'm1', name: 'Elena Markov', role: 'CEO' };

describe('TeamMemberCard', () => {
  it('shows the round photo, and the first letter when there is none', () => {
    const { rerender } = render(<TeamMemberCard member={{ ...M, avatar: '/a.jpg' }} />);
    expect(screen.getByRole('img', { name: 'Elena Markov' })).toHaveClass('rounded-full');
    rerender(<TeamMemberCard member={M} />);
    expect(screen.queryByRole('img')).toBeNull();
    expect(screen.getByText('E')).toBeInTheDocument();
  });

  it('draws a silhouette instead of the letter when asked', () => {
    const { container } = render(<TeamMemberCard member={M} fallback="silhouette" />);
    expect(screen.queryByText('E')).toBeNull();
    expect(container.querySelector('svg ellipse')).not.toBeNull();
  });

  it('fills the card with the photo in the full variant, name and role on it', () => {
    const { container } = render(<TeamMemberCard member={{ ...M, avatar: '/a.jpg' }} variant="full" />);
    expect(screen.getByRole('img', { name: 'Elena Markov' })).toHaveClass('absolute', 'inset-0', 'object-cover');
    expect(container.firstElementChild).toHaveClass('aspect-[4/5]', 'h-full');
    expect(screen.getByRole('heading', { name: 'Elena Markov' })).toHaveClass('text-white');
    expect(screen.getByText('CEO')).toBeInTheDocument();
  });

  it('puts the photo across the top and the text below it in the top variant', () => {
    render(<TeamMemberCard member={{ ...M, avatar: '/a.jpg' }} variant="top" />);
    const photo = screen.getByRole('img', { name: 'Elena Markov' });
    expect(photo).toHaveClass('w-full', 'aspect-square');
    expect(photo).not.toHaveClass('absolute');
    expect(photo).not.toHaveClass('rounded-full');
    expect(screen.getByRole('heading', { name: 'Elena Markov' })).toHaveClass('text-text-primary');
  });

  it('keeps known social links only, in every variant', () => {
    const links = [{ platform: 'LinkedIn', url: 'https://linkedin.com/in/e' }, { platform: 'myspace', url: 'https://myspace.com/e' }];
    for (const variant of ['avatar', 'top', 'full'] as const) {
      render(<TeamMemberCard member={{ ...M, socialLinks: links }} variant={variant} />);
      expect(screen.getAllByRole('link').map((a) => a.getAttribute('aria-label'))).toEqual(['Elena Markov on LinkedIn']);
      cleanup();
    }
  });
});
