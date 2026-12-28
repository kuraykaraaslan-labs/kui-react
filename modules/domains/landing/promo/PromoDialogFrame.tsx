'use client';
import { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { cn } from '@/libs/utils/cn';
import { useFocusTrap } from '@/modules/ui/Overlays/shared/useFocusTrap';
import { useScrollLock } from '@/modules/ui/Overlays/shared/useScrollLock';
import { usePresence } from '@/modules/ui/Overlays/shared/usePresence';
import { usePortal } from '@/modules/ui/Overlays/shared/usePortal';
import { OPEN_GRACE_MS } from '@/modules/ui/Overlays/Modal';

/*
 * What PromoTicketDialog and PromoImageDialog share (internal): the Modal's overlay (backdrop, focus trap, Escape, scroll
 * lock, portal, the double-click grace on the backdrop) round a panel that draws itself. Mark the element that takes the
 * first focus with `data-autofocus`.
 */

export type PromoDialogFrameProps = {
  open: boolean;
  onClose: () => void;
  labelledBy: string;
  describedBy?: string;
  closeOnBackdropClick?: boolean;
  portalTarget?: Element | string | null;
  className?: string;
  children: React.ReactNode;
};

export function PromoDialogFrame({
  open,
  onClose,
  labelledBy,
  describedBy,
  closeOnBackdropClick = true,
  portalTarget,
  className,
  children,
}: PromoDialogFrameProps) {
  const panelRef = useRef<HTMLDivElement>(null);
  const { mounted, state } = usePresence(open);
  const openedAt = useRef(0);
  useEffect(() => { if (open) openedAt.current = Date.now(); }, [open]);
  const onBackdrop = () => { if (Date.now() - openedAt.current >= OPEN_GRACE_MS) onClose(); };

  useFocusTrap(panelRef, { active: open, onEscape: onClose });
  useScrollLock(open);
  const portalNode = usePortal(portalTarget);

  if (!mounted || !portalNode) return null;

  return createPortal(
    <div
      className={cn(
        'fixed inset-0 z-[100] flex items-end justify-center p-3 transition-opacity duration-200 sm:items-center sm:p-4',
        state === 'open' ? 'opacity-100' : 'opacity-0',
        state === 'closing' && 'pointer-events-none',
      )}
      aria-hidden={state === 'closing' || undefined}
      aria-modal="true"
      role="dialog"
      aria-labelledby={labelledBy}
      aria-describedby={describedBy}
      data-state={state}
    >
      <div className="absolute inset-0 bg-black/50" onClick={closeOnBackdropClick ? onBackdrop : undefined} aria-hidden="true" />
      <div
        ref={panelRef}
        tabIndex={-1}
        data-state={state}
        className={cn(
          'relative z-[101] flex w-full max-w-3xl flex-col focus-visible:outline-none',
          'drop-shadow-[0_25px_25px_color-mix(in_srgb,black_22%,transparent)] transition-transform duration-200 motion-reduce:transition-none',
          state === 'open' ? 'scale-100' : 'scale-95',
          className,
        )}
      >
        {children}
      </div>
    </div>,
    portalNode,
  );
}
