import { describe, it, expect, afterEach } from 'vitest';
import { render, screen, cleanup } from '@testing-library/react';
import { CompareLists } from './CompareLists';

afterEach(cleanup);

describe('CompareLists', () => {
  it('draws both sides with their headings and lines', () => {
    const { container } = render(
      <CompareLists before={{ label: 'Bugün', items: ['Sahaya gidiliyor'] }} after={{ label: 'Bizimle', items: ['Canlı ekranda', 'Anında alarm'] }} />,
    );
    expect(screen.getByRole('heading', { name: 'Bugün' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Bizimle' })).toBeInTheDocument();
    expect(container.querySelectorAll('[data-compare-side="before"] li')).toHaveLength(1);
    expect(container.querySelectorAll('[data-compare-side="after"] li')).toHaveLength(2);
  });

  it('draws nothing when both lists are empty', () => {
    const { container } = render(<CompareLists before={{ label: 'A', items: [] }} after={{ label: 'B', items: [] }} />);
    expect(container.innerHTML).toBe('');
  });
});
