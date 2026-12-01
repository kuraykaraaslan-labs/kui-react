'use client';
import { useState, useCallback } from 'react';
import { GalleryGrid } from './parts/GalleryGrid';
import { Lightbox } from './parts/Lightbox';
import { useReorder } from './hooks/useReorder';
import { useContextMenu } from './hooks/useContextMenu';
import type { ImageGalleryImage, ImageGalleryProps } from './types';

export type { ImageGalleryImage, ImageGalleryProps } from './types';

export function ImageGallery({
  images: imagesProp,
  columns = 3,
  aspect = 'square',
  gap = 'md',
  lightbox = true,
  showCaptions = false,
  reorderable = false,
  removable = reorderable,
  controlled = false,
  onReorder,
  onRemove,
  className,
}: ImageGalleryProps) {
  /* — Image order state — */
  // Uncontrolled: the gallery's own order, re-seeded (during render, no effect) whenever the caller passes a new
  // images array. Controlled: the caller's `images` as given; a move is only reported (`onReorder`).
  const [ownImages, setOwnImages] = useState<ImageGalleryImage[]>(imagesProp);
  const [prevImagesProp, setPrevImagesProp] = useState(imagesProp);
  if (!controlled && imagesProp !== prevImagesProp) {
    setPrevImagesProp(imagesProp);
    setOwnImages(imagesProp);
  }
  const images = controlled ? imagesProp : ownImages;

  /* — Lightbox state — */
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const [zoomed, setZoomed] = useState(false);
  const isOpen = activeIndex !== null;

  const openLightbox = useCallback((i: number) => {
    setActiveIndex(i);
    setZoomed(false);
  }, []);
  const closeLightbox = useCallback(() => {
    setActiveIndex(null);
    setZoomed(false);
  }, []);
  const prevImage = useCallback(() => {
    setActiveIndex((i) => (i === null ? null : (i - 1 + images.length) % images.length));
    setZoomed(false);
  }, [images.length]);
  const nextImage = useCallback(() => {
    setActiveIndex((i) => (i === null ? null : (i + 1) % images.length));
    setZoomed(false);
  }, [images.length]);
  const selectIndex = useCallback((i: number) => {
    setActiveIndex(i);
    setZoomed(false);
  }, []);
  const toggleZoom = useCallback(() => setZoomed((z) => !z), []);

  /* — Drag-and-drop reorder + helpers — */
  const { dragFrom, dragOver, handlers, moveToIndex, removing, removeAt } = useReorder({
    images,
    setImages: controlled ? undefined : setOwnImages,
    onReorder,
  });
  const removeImage = useCallback((i: number) => { void removeAt(i, onRemove); }, [removeAt, onRemove]);

  /* — Context menu — */
  const { buildItems } = useContextMenu({
    images,
    reorderable,
    removable,
    lightbox,
    openLightbox,
    moveToIndex,
    removeAt: removeImage,
  });

  return (
    <>
      <GalleryGrid
        images={images}
        columns={columns}
        aspect={aspect}
        gap={gap}
        reorderable={reorderable}
        removable={removable}
        removing={removing}
        lightbox={lightbox}
        showCaptions={showCaptions}
        dragFrom={dragFrom}
        dragOver={dragOver}
        dragHandlers={handlers}
        onOpenLightbox={openLightbox}
        onMove={moveToIndex}
        onRemove={removeImage}
        buildMenuItems={buildItems}
        className={className}
      />

      {lightbox && isOpen && (
        <Lightbox
          images={images}
          activeIndex={activeIndex}
          zoomed={zoomed}
          onClose={closeLightbox}
          onPrev={prevImage}
          onNext={nextImage}
          onSelectIndex={selectIndex}
          onToggleZoom={toggleZoom}
        />
      )}
    </>
  );
}
