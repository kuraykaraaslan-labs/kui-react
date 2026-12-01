'use client';
import { useState, useCallback } from 'react';
import { imageKey, type ImageGalleryImage, type RemoveHandler, type ReorderDragHandlers } from '../types';

type UseReorderArgs = {
  images: ImageGalleryImage[];
  /** The gallery's own order setter; a controlled gallery passes none and only reports through `onReorder`. */
  setImages?: React.Dispatch<React.SetStateAction<ImageGalleryImage[]>>;
  onReorder?: (images: ImageGalleryImage[]) => void;
};

type UseReorderResult = {
  dragFrom: number | null;
  dragOver: number | null;
  handlers: ReorderDragHandlers;
  moveToIndex: (from: number, to: number) => void;
  /** Keys (`imageKey`) of the images whose removal is in flight: their buttons are disabled meanwhile. */
  removing: ReadonlySet<string>;
  removeAt: (i: number, onRemove?: RemoveHandler) => Promise<void>;
};

export function useReorder({ images, setImages, onReorder }: UseReorderArgs): UseReorderResult {
  const [dragFrom, setDragFrom] = useState<number | null>(null);
  const [dragOver, setDragOver] = useState<number | null>(null);
  const [removing, setRemoving] = useState<ReadonlySet<string>>(() => new Set());

  const commit = useCallback(
    (next: ImageGalleryImage[]) => {
      setImages?.(next);
      onReorder?.(next);
    },
    [onReorder, setImages],
  );

  const onDragStart = useCallback((i: number) => setDragFrom(i), []);

  const onDragOver = useCallback(
    (e: React.DragEvent, i: number) => {
      e.preventDefault();
      if (i !== dragFrom) setDragOver(i);
    },
    [dragFrom],
  );

  const onDragLeave = useCallback(() => setDragOver(null), []);

  const onDrop = useCallback(
    (dropIdx: number) => {
      if (dragFrom === null || dragFrom === dropIdx) {
        setDragFrom(null);
        setDragOver(null);
        return;
      }
      const next = [...images];
      const [moved] = next.splice(dragFrom, 1);
      next.splice(dropIdx, 0, moved);
      commit(next);
      setDragFrom(null);
      setDragOver(null);
    },
    [dragFrom, images, commit],
  );

  const onDragEnd = useCallback(() => {
    setDragFrom(null);
    setDragOver(null);
  }, []);

  const moveToIndex = useCallback(
    (from: number, to: number) => {
      if (from === to || to < 0 || to >= images.length) return;
      const next = [...images];
      const [moved] = next.splice(from, 1);
      next.splice(to, 0, moved);
      commit(next);
    },
    [images, commit],
  );

  /**
   * Removes an image. The caller's `onRemove` is awaited first; only an uncontrolled gallery (one with `setImages`) drops
   * the tile, and only after it resolved with anything but `false`. A rejection or `false` keeps the tile. A remove never
   * reports a reorder: the order of the remaining images did not change.
   */
  const removeAt = useCallback(
    async (i: number, onRemove?: RemoveHandler) => {
      const image = images[i];
      if (!image) return;
      const key = imageKey(image, i);
      setRemoving((s) => new Set(s).add(key));
      let removed = true;
      try {
        removed = (await onRemove?.(i, image)) !== false;
      } catch {
        removed = false;
      } finally {
        setRemoving((s) => {
          const next = new Set(s);
          next.delete(key);
          return next;
        });
      }
      // the current order, not the one this remove started from (a move may have happened meanwhile)
      if (removed && setImages) setImages((current) => current.filter((img) => img !== image));
    },
    [images, setImages],
  );

  return {
    dragFrom,
    dragOver,
    handlers: { onDragStart, onDragOver, onDragLeave, onDrop, onDragEnd },
    moveToIndex,
    removing,
    removeAt,
  };
}
