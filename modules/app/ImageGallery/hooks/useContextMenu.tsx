'use client';
import { useCallback } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faExpand,
  faCopy,
  faAnglesLeft,
  faAnglesRight,
  faTrash,
} from '@fortawesome/free-solid-svg-icons';
import type { ContextMenuItem } from '../../ContextMenu';
import type { ImageGalleryImage } from '../types';

type UseContextMenuArgs = {
  images: ImageGalleryImage[];
  /** Offer the Reorder group (Move to first / last). */
  reorderable: boolean;
  /** Offer Remove. */
  removable: boolean;
  /** The lightbox is on: offer "Open in lightbox". */
  lightbox: boolean;
  openLightbox: (i: number) => void;
  moveToIndex: (from: number, to: number) => void;
  removeAt: (i: number) => void;
};

type UseContextMenuResult = {
  buildItems: (i: number) => ContextMenuItem[];
};

/**
 * Builds per-image right-click ContextMenu items: Open, Copy URL, Move to first/last (when reorderable), Remove (when
 * removable). An image shown by its placeholder (it cannot be shown) offers neither Open nor Copy URL.
 */
export function useContextMenu({
  images,
  reorderable,
  removable,
  lightbox,
  openLightbox,
  moveToIndex,
  removeAt,
}: UseContextMenuArgs): UseContextMenuResult {
  const copyUrl = useCallback((src: string) => {
    navigator.clipboard?.writeText(src).catch(() => {});
  }, []);

  const buildItems = useCallback(
    (i: number): ContextMenuItem[] => {
      const shown = !images[i]?.placeholder;
      const items: ContextMenuItem[] = [];
      if (shown && lightbox) {
        items.push({
          label: 'Open in lightbox',
          icon: <FontAwesomeIcon icon={faExpand} className="w-3.5 h-3.5" aria-hidden="true" />,
          onClick: () => openLightbox(i),
        });
      }
      if (shown) {
        items.push({
          label: 'Copy image URL',
          icon: <FontAwesomeIcon icon={faCopy} className="w-3.5 h-3.5" aria-hidden="true" />,
          shortcut: '⌘C',
          onClick: () => copyUrl(images[i].src),
        });
      }
      if (reorderable) {
        if (items.length) items.push({ type: 'separator' });
        items.push(
          { type: 'group', label: 'Reorder' },
          {
            label: 'Move to first',
            icon: <FontAwesomeIcon icon={faAnglesLeft} className="w-3.5 h-3.5" aria-hidden="true" />,
            disabled: i === 0,
            onClick: () => moveToIndex(i, 0),
          },
          {
            label: 'Move to last',
            icon: <FontAwesomeIcon icon={faAnglesRight} className="w-3.5 h-3.5" aria-hidden="true" />,
            disabled: i === images.length - 1,
            onClick: () => moveToIndex(i, images.length - 1),
          },
        );
      }
      if (removable) {
        if (items.length) items.push({ type: 'separator' });
        items.push({
          label: 'Remove',
          icon: <FontAwesomeIcon icon={faTrash} className="w-3.5 h-3.5" aria-hidden="true" />,
          danger: true,
          onClick: () => removeAt(i),
        });
      }
      return items;
    },
    [images, reorderable, removable, lightbox, openLightbox, moveToIndex, removeAt, copyUrl],
  );

  return { buildItems };
}
