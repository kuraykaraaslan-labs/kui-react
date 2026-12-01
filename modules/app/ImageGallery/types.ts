'use client';

/* ─── Public types ─────────────────────────────────────────────────────────── */

export type ImageGalleryImage = {
  /**
   * A stable id the caller knows the image by (a record id). It keys the tile and comes back with the image on
   * `onRemove` and `onReorder`, so the caller never has to match an image by its URL (two images may share one).
   */
  id?: string;
  src: string;
  alt: string;
  caption?: string;
  /** Drawn on the tile's top-right corner (a "Primary" badge). */
  badge?: React.ReactNode;
  /**
   * Shown instead of the image when it cannot be shown (a stored file that is gone). Such a tile does not open the
   * lightbox and offers no "Copy image URL"; it can still be moved and removed.
   */
  placeholder?: React.ReactNode;
};

export type GalleryColumns = 2 | 3 | 4;
export type GalleryAspect = 'square' | 'video' | 'portrait' | 'auto';
export type GalleryGap = 'sm' | 'md' | 'lg';

export type ImageGalleryProps = {
  images: ImageGalleryImage[];
  columns?: GalleryColumns;
  aspect?: GalleryAspect;
  gap?: GalleryGap;
  lightbox?: boolean;
  showCaptions?: boolean;
  /**
   * Enable reordering: drag and drop, the tile's "Move earlier" / "Move later" buttons (keyboard reachable) and the
   * right-click context menu.
   */
  reorderable?: boolean;
  /**
   * Offer Remove (the tile's button and the context menu entry). Defaults to `reorderable`, as before; pass `false` to
   * reorder without removing, or `true` to remove without reordering.
   */
  removable?: boolean;
  /**
   * The caller owns the order: the gallery shows `images` exactly as given and only reports a new order through
   * `onReorder`; the caller sets `images` (and puts the old order back when saving it fails). Without it the gallery keeps
   * its own order, re-seeded whenever `images` changes.
   */
  controlled?: boolean;
  /** Called with the new image array whenever the order changes (never on a remove). */
  onReorder?: (images: ImageGalleryImage[]) => void;
  /**
   * Called when a user removes an image. Awaited: an uncontrolled gallery drops the tile only after it resolves, and
   * keeps it when it rejects or resolves `false` (a cancelled confirmation). A controlled gallery drops nothing itself.
   */
  onRemove?: (index: number, image: ImageGalleryImage) => void | boolean | Promise<void | boolean>;
  className?: string;
};

/* ─── Internal shared types ────────────────────────────────────────────────── */

export type RemoveHandler = NonNullable<ImageGalleryProps['onRemove']>;

/** An image's name for buttons and labels: its alt text, else its caption, else "Image n". */
export function imageName(image: ImageGalleryImage, index: number): string {
  return image.alt.trim() || image.caption?.trim() || `Image ${index + 1}`;
}

/** The tile's React key: the caller's id when given, else the URL and position (the old key). */
export function imageKey(image: ImageGalleryImage, index: number): string {
  return image.id ?? `${image.src}-${index}`;
}

export type ReorderDragHandlers = {
  onDragStart: (i: number) => void;
  onDragOver: (e: React.DragEvent, i: number) => void;
  onDragLeave: () => void;
  onDrop: (i: number) => void;
  onDragEnd: () => void;
};
