/**
 * ImageGallery's order and remove contract (NB 41-ui-fixes/46 G2.2, G3.1, G3.8, G5.3): an `id` per image comes back on
 * remove and reorder, a controlled gallery shows the caller's order, a remove is awaited and never reports a reorder, and
 * move / remove are reachable by keyboard with names.
 */
import { describe, it, expect, vi } from 'vitest';
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { ImageGallery, type ImageGalleryImage } from '.';

const imgs: ImageGalleryImage[] = [
  { id: 'a', src: '/same.jpg', alt: 'Alpha' },
  { id: 'b', src: '/same.jpg', alt: 'Beta' },
  { id: 'c', src: '/c.jpg', alt: '', caption: 'Gamma caption' },
];
const alts = () => within(screen.getByRole('list')).getAllByRole('listitem').map((li) => li.getAttribute('aria-label'));

describe('ImageGallery order and remove', () => {
  it('names each tile and its keyboard buttons, falling back to the caption', () => {
    render(<ImageGallery images={imgs} reorderable />);
    expect(alts()).toEqual(['Alpha', 'Beta', 'Gamma caption']);
    expect(screen.getByRole('button', { name: 'Move Alpha earlier' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Move Gamma caption later' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Remove Beta' })).toBeEnabled();
  });

  it('a keyboard move reports the new order with the ids', () => {
    const onReorder = vi.fn();
    render(<ImageGallery images={imgs} reorderable onReorder={onReorder} />);
    fireEvent.click(screen.getByRole('button', { name: 'Move Alpha later' }));
    expect(onReorder.mock.calls[0][0].map((i: ImageGalleryImage) => i.id)).toEqual(['b', 'a', 'c']);
    expect(alts()).toEqual(['Beta', 'Alpha', 'Gamma caption']);
  });

  it('a controlled gallery shows the caller\'s order and only reports a move', () => {
    const onReorder = vi.fn();
    const { rerender } = render(<ImageGallery images={imgs} reorderable controlled onReorder={onReorder} />);
    fireEvent.click(screen.getByRole('button', { name: 'Move Alpha later' }));
    expect(onReorder).toHaveBeenCalledTimes(1);
    expect(alts()).toEqual(['Alpha', 'Beta', 'Gamma caption']);
    rerender(<ImageGallery images={[imgs[1], imgs[0], imgs[2]]} reorderable controlled onReorder={onReorder} />);
    expect(alts()).toEqual(['Beta', 'Alpha', 'Gamma caption']);
  });

  it('awaits onRemove, drops the tile only after it resolves and never reports a reorder', async () => {
    let resolve!: () => void;
    const onRemove = vi.fn(() => new Promise<void>((r) => { resolve = r; }));
    const onReorder = vi.fn();
    render(<ImageGallery images={imgs} reorderable onRemove={onRemove} onReorder={onReorder} />);
    fireEvent.click(screen.getByRole('button', { name: 'Remove Beta' }));
    expect(onRemove).toHaveBeenCalledWith(1, imgs[1]);
    expect(alts()).toHaveLength(3);
    expect(screen.getByRole('button', { name: 'Remove Beta' })).toBeDisabled();
    await act(async () => { resolve(); });
    expect(alts()).toEqual(['Alpha', 'Gamma caption']);
    expect(onReorder).not.toHaveBeenCalled();
  });

  it('keeps the tile when onRemove rejects or answers false', async () => {
    const onRemove = vi.fn().mockRejectedValueOnce(new Error('no')).mockResolvedValueOnce(false);
    render(<ImageGallery images={imgs} reorderable onRemove={onRemove} />);
    await act(async () => { fireEvent.click(screen.getByRole('button', { name: 'Remove Alpha' })); });
    await act(async () => { fireEvent.click(screen.getByRole('button', { name: 'Remove Alpha' })); });
    expect(alts()).toHaveLength(3);
  });

  it('removable={false} keeps reordering but offers no Remove', () => {
    render(<ImageGallery images={imgs} reorderable removable={false} />);
    expect(screen.queryByRole('button', { name: /^Remove/ })).toBeNull();
    fireEvent.contextMenu(within(screen.getByRole('list')).getAllByRole('listitem')[0], { clientX: 5, clientY: 5 });
    expect(screen.queryByRole('menuitem', { name: 'Remove' })).toBeNull();
    expect(screen.getByRole('menuitem', { name: 'Move to last' })).toBeTruthy();
  });

  it('a placeholder tile shows the placeholder, a badge, and no lightbox button', () => {
    render(<ImageGallery images={[{ id: 'm', src: '', alt: 'Gone', placeholder: <span>File missing</span>, badge: <span>Primary</span> }]} />);
    expect(screen.getByText('File missing')).toBeTruthy();
    expect(screen.getByText('Primary')).toBeTruthy();
    expect(screen.queryByRole('button', { name: /lightbox/ })).toBeNull();
    expect(screen.queryByRole('img')).toBeNull();
  });
});
