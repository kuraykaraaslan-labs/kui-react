'use client';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faChevronLeft, faChevronRight, faExpand, faGripVertical, faTrash } from '@fortawesome/free-solid-svg-icons';
import { cn } from '@/libs/utils/cn';
import { imageName, type ImageGalleryImage, type ReorderDragHandlers } from '../types';

type GalleryItemProps = {
  image: ImageGalleryImage;
  index: number;
  /** How many images the gallery shows (the last one cannot move later). */
  count: number;
  aspectClass: string;
  aspectIsAuto: boolean;
  reorderable: boolean;
  removable: boolean;
  /** Its removal is in flight: the buttons are disabled. */
  removing: boolean;
  isDragging: boolean;
  isDropTarget: boolean;
  lightbox: boolean;
  showCaptions: boolean;
  onOpenLightbox: (i: number) => void;
  onMove: (from: number, to: number) => void;
  onRemove: (i: number) => void;
  dragHandlers: ReorderDragHandlers;
};

const toolButton = cn(
  'w-7 h-7 flex items-center justify-center rounded bg-black/60 text-white hover:bg-black/80 transition-colors',
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white',
  'disabled:opacity-40 disabled:cursor-not-allowed',
);

export function GalleryItem({
  image,
  index,
  count,
  aspectClass,
  aspectIsAuto,
  reorderable,
  removable,
  removing,
  isDragging,
  isDropTarget,
  lightbox,
  showCaptions,
  onOpenLightbox,
  onMove,
  onRemove,
  dragHandlers,
}: GalleryItemProps) {
  const name = imageName(image, index);
  const shown = !image.placeholder;
  return (
    <div
      role="listitem"
      aria-label={name}
      draggable={reorderable}
      onDragStart={reorderable ? () => dragHandlers.onDragStart(index) : undefined}
      onDragOver={reorderable ? (e) => dragHandlers.onDragOver(e, index) : undefined}
      onDragLeave={reorderable ? dragHandlers.onDragLeave : undefined}
      onDrop={reorderable ? () => dragHandlers.onDrop(index) : undefined}
      onDragEnd={reorderable ? dragHandlers.onDragEnd : undefined}
      className={cn(
        'group relative overflow-hidden rounded-lg bg-surface-sunken transition-all duration-200',
        !aspectIsAuto && aspectClass,
        reorderable && 'cursor-grab active:cursor-grabbing',
        isDragging && 'opacity-40 scale-95 ring-2 ring-[var(--primary)] ring-inset',
        isDropTarget && 'ring-2 ring-[var(--primary)] shadow-lg scale-[1.02]',
      )}
    >
      {shown ? (
        <img
          src={image.src}
          alt={image.alt}
          loading="lazy"
          draggable={false}
          className={cn(
            'w-full h-full object-cover transition-transform duration-300 group-hover:scale-105',
            aspectIsAuto && 'aspect-square',
            isDragging && 'pointer-events-none',
          )}
        />
      ) : (
        <div className={cn('w-full h-full flex items-center justify-center', aspectIsAuto && 'aspect-square')}>
          {image.placeholder}
        </div>
      )}

      {/* Drag handle badge */}
      {reorderable && (
        <div
          aria-hidden="true"
          className="absolute top-1.5 left-1.5 z-10 w-6 h-6 flex items-center justify-center rounded bg-black/40 text-white opacity-0 group-hover:opacity-100 transition-opacity duration-200"
        >
          <FontAwesomeIcon icon={faGripVertical} className="w-3 h-3" />
        </div>
      )}

      {/* Caller's badge (e.g. "Primary") */}
      {image.badge && <div className="absolute top-1.5 right-1.5 z-10 pointer-events-none">{image.badge}</div>}

      {/* Hover overlay → open lightbox */}
      {lightbox && shown && (
        <button
          type="button"
          onClick={() => onOpenLightbox(index)}
          aria-label={`Open ${name} in lightbox`}
          className={cn(
            'absolute inset-0 flex flex-col items-center justify-center gap-2',
            'bg-black/0 group-hover:bg-black/40 transition-all duration-300',
            'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus focus-visible:ring-inset',
          )}
        >
          <FontAwesomeIcon
            icon={faExpand}
            aria-hidden="true"
            className="text-white text-xl opacity-0 group-hover:opacity-100 transition-opacity duration-300 drop-shadow-md"
          />
          {image.caption && (
            <span className="text-white text-xs font-medium px-2 text-center opacity-0 group-hover:opacity-100 transition-opacity duration-300 line-clamp-2 drop-shadow-md">
              {image.caption}
            </span>
          )}
        </button>
      )}

      {/* Keyboard-reachable move / remove (the drag and the context menu need a pointer) */}
      {(reorderable || removable) && (
        <div
          className={cn(
            'absolute right-1.5 z-10 flex gap-1 opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity duration-200',
            showCaptions && image.caption ? 'bottom-7' : 'bottom-1.5',
          )}
        >
          {reorderable && (
            <>
              <button
                type="button"
                className={toolButton}
                disabled={removing || index === 0}
                onClick={() => onMove(index, index - 1)}
                aria-label={`Move ${name} earlier`}
              >
                <FontAwesomeIcon icon={faChevronLeft} className="w-3 h-3" aria-hidden="true" />
              </button>
              <button
                type="button"
                className={toolButton}
                disabled={removing || index === count - 1}
                onClick={() => onMove(index, index + 1)}
                aria-label={`Move ${name} later`}
              >
                <FontAwesomeIcon icon={faChevronRight} className="w-3 h-3" aria-hidden="true" />
              </button>
            </>
          )}
          {removable && (
            <button
              type="button"
              className={toolButton}
              disabled={removing}
              onClick={() => onRemove(index)}
              aria-label={`Remove ${name}`}
            >
              <FontAwesomeIcon icon={faTrash} className="w-3 h-3" aria-hidden="true" />
            </button>
          )}
        </div>
      )}

      {/* Static caption */}
      {showCaptions && image.caption && (
        <p className="absolute bottom-0 inset-x-0 bg-black/50 text-white text-xs px-2 py-1 line-clamp-1 pointer-events-none">
          {image.caption}
        </p>
      )}
    </div>
  );
}
