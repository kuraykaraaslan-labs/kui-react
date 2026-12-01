'use client';
import { cn } from '@/libs/utils/cn';
import { ContextMenu } from '../../ContextMenu';
import type { ContextMenuItem } from '../../ContextMenu';
import { columnClasses, gapClasses, aspectClasses } from '../constants';
import {
  imageKey,
  type GalleryAspect,
  type GalleryColumns,
  type GalleryGap,
  type ImageGalleryImage,
  type ReorderDragHandlers,
} from '../types';
import { GalleryItem } from './GalleryItem';

type GalleryGridProps = {
  images: ImageGalleryImage[];
  columns: GalleryColumns;
  aspect: GalleryAspect;
  gap: GalleryGap;
  reorderable: boolean;
  removable: boolean;
  /** Keys (`imageKey`) of the images whose removal is in flight. */
  removing: ReadonlySet<string>;
  lightbox: boolean;
  showCaptions: boolean;
  dragFrom: number | null;
  dragOver: number | null;
  dragHandlers: ReorderDragHandlers;
  onOpenLightbox: (i: number) => void;
  onMove: (from: number, to: number) => void;
  onRemove: (i: number) => void;
  buildMenuItems: (i: number) => ContextMenuItem[];
  className?: string;
};

export function GalleryGrid({
  images,
  columns,
  aspect,
  gap,
  reorderable,
  removable,
  removing,
  lightbox,
  showCaptions,
  dragFrom,
  dragOver,
  dragHandlers,
  onOpenLightbox,
  onMove,
  onRemove,
  buildMenuItems,
  className,
}: GalleryGridProps) {
  const aspectIsAuto = aspect === 'auto';

  return (
    <div
      className={cn('grid', columnClasses[columns], gapClasses[gap], className)}
      role="list"
      aria-label="Image gallery"
    >
      {images.map((img, i) => {
        const isDragging = dragFrom === i;
        const isDropTarget = dragOver === i && dragFrom !== null && dragFrom !== i;
        const key = imageKey(img, i);

        const tile = (
          <GalleryItem
            image={img}
            index={i}
            count={images.length}
            aspectClass={aspectClasses[aspect]}
            aspectIsAuto={aspectIsAuto}
            reorderable={reorderable}
            removable={removable}
            removing={removing.has(key)}
            isDragging={isDragging}
            isDropTarget={isDropTarget}
            lightbox={lightbox}
            showCaptions={showCaptions}
            onOpenLightbox={onOpenLightbox}
            onMove={onMove}
            onRemove={onRemove}
            dragHandlers={dragHandlers}
          />
        );

        return reorderable || removable ? (
          <ContextMenu key={key} items={buildMenuItems(i)}>
            {tile}
          </ContextMenu>
        ) : (
          <div key={key}>{tile}</div>
        );
      })}
    </div>
  );
}
