import { describe, it, expect, afterEach, vi } from 'vitest';
import { render, screen, cleanup, fireEvent } from '@testing-library/react';
import { TopicPicker } from './TopicPicker';

afterEach(cleanup);
const T = [
  { id: 'water', title: 'Su', hint: 'Seviye', href: '?topic=water', image: '/w.svg' },
  { id: 'meters', title: 'Sayaçlar', href: '?topic=meters' },
];

describe('TopicPicker', () => {
  it('tiles are links; the active one is marked and the others are not', () => {
    render(<TopicPicker topics={T} activeId="meters" label="Konular" />);
    expect(screen.getByRole('navigation', { name: 'Konular' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Su/ })).toHaveAttribute('href', '?topic=water');
    expect(screen.getByRole('link', { name: /Sayaçlar/ })).toHaveAttribute('aria-current', 'true');
    expect(screen.getByRole('link', { name: /Su/ })).not.toHaveAttribute('aria-current');
  });

  it('calls onSelect with the id and shows the more chips', () => {
    const onSelect = vi.fn((_id: string, e: { preventDefault: () => void }) => e.preventDefault());
    render(<TopicPicker topics={T} onSelect={onSelect} moreLabel="Diğer" more={[{ label: 'Otopark', href: '?topic=parking' }]} />);
    fireEvent.click(screen.getByRole('link', { name: /Su/ }));
    expect(onSelect).toHaveBeenCalledWith('water', expect.anything());
    expect(screen.getByText('Diğer')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Otopark' })).toHaveAttribute('href', '?topic=parking');
  });

  it('draws nothing without topics', () => {
    const { container } = render(<TopicPicker topics={[]} />);
    expect(container.innerHTML).toBe('');
  });
});
