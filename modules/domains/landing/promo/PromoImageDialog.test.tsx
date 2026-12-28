import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, act } from '@testing-library/react';
import { PromoImageDialog } from './PromoImageDialog';
import { ImagePromoSchema, type ImagePromo } from '../types';

const promo: ImagePromo = { headline: 'The new office opens at 9', image: { src: '/wide.png', mobileSrc: '/tall.png' } };

/** jsdom loads no pictures: this one waits for the test to say how it went. */
let pictures: { src: string; onload: (() => void) | null; onerror: (() => void) | null }[] = [];
let phone = false;
beforeEach(() => {
  pictures = [];
  phone = false;
  vi.stubGlobal('Image', class { src = ''; onload = null; onerror = null; constructor() { pictures.push(this); } });
  vi.stubGlobal('matchMedia', () => ({ matches: phone, addEventListener() {}, removeEventListener() {} }));
});
afterEach(() => vi.unstubAllGlobals());
const arrive = () => act(() => { pictures.at(-1)!.onload?.(); });

describe('PromoImageDialog', () => {
  it('opens once the picture has loaded; the headline names the dialog and describes the picture', async () => {
    render(<PromoImageDialog open onClose={() => {}} promo={promo} />);
    expect(screen.queryByRole('dialog')).toBeNull();
    arrive();
    await act(async () => { await new Promise((r) => setTimeout(r, 0)); });
    expect(screen.getByRole('dialog', { name: promo.headline })).toHaveAttribute('aria-modal', 'true');
    expect(screen.getByRole('img')).toHaveAttribute('alt', promo.headline);
    expect(document.querySelector('source')).toHaveAttribute('srcset', '/tall.png');
    expect(screen.getByRole('heading')).toHaveClass('sr-only');
    expect(document.activeElement).toHaveAttribute('data-part', 'image-promo');
  });

  it('stays shut and says so when the picture cannot be loaded; loads nothing while closed', () => {
    const onImageError = vi.fn();
    const { rerender } = render(<PromoImageDialog open={false} onClose={() => {}} promo={promo} onImageError={onImageError} />);
    expect(pictures).toHaveLength(0);
    rerender(<PromoImageDialog open onClose={() => {}} promo={promo} onImageError={onImageError} />);
    act(() => { pictures[0].onerror?.(); });
    expect(onImageError).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('waits for the phone picture on a phone', () => {
    phone = true;
    render(<PromoImageDialog open onClose={() => {}} promo={promo} />);
    expect(pictures[0].src).toBe('/tall.png');
  });

  it('Escape and the close button close it', () => {
    const onClose = vi.fn();
    render(<PromoImageDialog open onClose={onClose} promo={promo} closeLabel="Kapat" />);
    arrive();
    fireEvent.keyDown(document, { key: 'Escape' });
    fireEvent.click(screen.getByRole('button', { name: 'Kapat' }));
    expect(onClose).toHaveBeenCalledTimes(2);
  });

  it('draws the text and buttons when there are any; a link to another tab closes it', () => {
    const onClose = vi.fn();
    const onLink = vi.fn();
    render(<PromoImageDialog open onClose={onClose} onLinkClick={onLink} promo={{ ...promo, body: 'Come and see.', cta: { label: 'Plan a visit', href: '/visit' }, secondaryCta: { label: 'Map', href: 'https://example.org/map', external: true } }} />);
    arrive();
    expect(screen.getByRole('dialog')).toHaveAccessibleDescription('Come and see.');
    expect(screen.getByRole('heading')).not.toHaveClass('sr-only');
    for (const name of ['Plan a visit', 'Map']) {
      const a = screen.getByRole('link', { name });
      a.addEventListener('click', (e) => e.preventDefault());
      fireEvent.click(a);
    }
    expect(onLink.mock.calls).toEqual([['/visit'], ['https://example.org/map']]);
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('with a link and no button the picture is the link', () => {
    render(<PromoImageDialog open onClose={() => {}} promo={{ ...promo, link: { href: '/news' } }} />);
    arrive();
    expect(screen.getByRole('link', { name: promo.headline })).toHaveAttribute('href', '/news');
  });

  it('the schema needs a picture', () => {
    expect(ImagePromoSchema.parse(promo)).toEqual(promo);
    expect(ImagePromoSchema.safeParse({ headline: 'x' }).success).toBe(false);
  });
});
