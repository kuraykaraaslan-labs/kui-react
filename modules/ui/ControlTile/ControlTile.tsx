'use client';
import { useEffect, useRef, type ReactNode, type RefObject } from 'react';
import { cn } from '@/libs/utils/cn';
import { Tooltip } from '../Tooltip';
import type { AsyncControlState } from '@/libs/hooks/useAsyncControl';

export type ControlMessages = {
  pending: string;
  confirmed: string;
  mismatch: string;
  failed: string;
  readOnly: string;
  retry: string;
};

export const DEFAULT_CONTROL_MESSAGES: ControlMessages = {
  pending: 'Sending…',
  confirmed: 'Done',
  mismatch: 'The device reports a different value.',
  failed: 'The change failed.',
  readOnly: 'You do not have permission to use this control.',
  retry: 'Retry',
};

export type ControlTileProps = {
  title?: string;
  state: AsyncControlState;
  /** Failure text; falls back to `messages.failed`. */
  error?: string | null;
  /** Show the read-only notice (the user may not use the control). */
  readOnly?: boolean;
  /** The value the other side reports, shown as a quiet line under the control. */
  reportedText?: string;
  /** Wired to the state line's "Retry" button on failure / mismatch. Omit to hide the button. */
  onRetry?: () => void;
  messages?: Partial<ControlMessages>;
  /**
   * Draw the tile's own frame (border, background, padding). Default `true`. Pass `false` when
   * the control sits inside a host card (e.g. a dashboard `WidgetCard`) that already frames it.
   */
  framed?: boolean;
  /**
   * Why the control is disabled (no command, old data, unknown state …). Shown in a tooltip over
   * the control (its text stays in the accessibility tree). The control itself must also be disabled.
   */
  disabledReason?: string;
  /** Unframed only: centre the control in the space (default) or put it at the bottom. */
  bodyAlign?: 'center' | 'end';
  /** Unframed only: the control slot takes the whole height the status line leaves (a tile that fills its card). */
  fill?: boolean;
  /**
   * Keep the status line's room while it is empty (default), so the control never moves under the pointer when a
   * status shows. `false`: it takes room only while it has a status, so a control can centre in (or fill) its space
   * (`ControlButton`, whose press is one click).
   */
  reserveStatus?: boolean;
  children: ReactNode;
  className?: string;
};

const FOCUSABLE = 'button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';
const inDialog = (t: EventTarget | null) => t instanceof Element && !!t.closest('[role="dialog"],[role="alertdialog"]');

/**
 * Gives the focus back to a control that lost it to the page by its own doing: a button or field disabled while its write is
 * sent, or a button swapped for its confirmation and back. Without it a keyboard user who pressed Enter or Space found the
 * focus on the page, at its start (next-boilerplate phase 57, part 2). It acts only while the focus was last in the tile (or
 * in a dialog opened from it) and is now on nothing: a click elsewhere or a Tab out forgets the tile, so it never takes the
 * focus from anywhere.
 */
function useFocusReturn(ref: RefObject<HTMLElement | null>) {
  const keep = useRef<{ inside: boolean; last: HTMLElement | null }>({ inside: false, last: null });
  useEffect(() => {
    const onIn = (e: FocusEvent) => {
      const root = ref.current;
      if (root?.contains(e.target as Node)) keep.current = { inside: true, last: e.target as HTMLElement };
      else if (!inDialog(e.target)) keep.current = { inside: false, last: null };
    };
    const onDown = (e: PointerEvent) => {
      if (!ref.current?.contains(e.target as Node) && !inDialog(e.target)) keep.current = { inside: false, last: null };
    };
    document.addEventListener('focusin', onIn);
    document.addEventListener('pointerdown', onDown, true);
    return () => { document.removeEventListener('focusin', onIn); document.removeEventListener('pointerdown', onDown, true); };
  }, [ref]);
  // after every render (the state or the confirmation changed): two frames, so the browser has dropped a disabled element's focus
  // and a closing dialog has handed its focus back first
  useEffect(() => {
    if (!keep.current.inside) return undefined;
    let frame = requestAnimationFrame(() => {
      frame = requestAnimationFrame(() => {
        const root = ref.current; const k = keep.current; const at = document.activeElement;
        if (!root || !k.inside || (at && at !== document.body)) return;
        const last = k.last as (HTMLElement & { disabled?: boolean }) | null;
        const back = last && last.isConnected && root.contains(last) && last.disabled !== true ? last : root.querySelector<HTMLElement>(FOCUSABLE);
        back?.focus({ preventScroll: true });
      });
    });
    return () => cancelAnimationFrame(frame);
  });
}

/**
 * ControlTile — the frame every async control shares: title, the control slot, and one
 * live status line (pending / confirmed / mismatch / failed / read-only). One place, so
 * the controls cannot drift on what "pending" or "failed" looks like. With `reserveStatus={false}`
 * the status line takes room only while it has something to say, so a control can centre in (or
 * fill) its space; its live region stays mounted (out of the flow) so the next status is still announced.
 */
export function ControlTile({
  title, state, error, readOnly, reportedText, onRetry, messages, framed = true, disabledReason, bodyAlign = 'center', fill = false, reserveStatus = true, children, className,
}: ControlTileProps) {
  const m = { ...DEFAULT_CONTROL_MESSAGES, ...messages };
  // A host-written failure text leads; the reason the write failed follows it.
  const failText = messages?.failed ? (error ? `${messages.failed} (${error})` : messages.failed) : error || m.failed;
  const hasStatus = reserveStatus || state !== 'idle' || !!readOnly;
  const fills = fill && !framed;
  const root = useRef<HTMLDivElement>(null);
  useFocusReturn(root);
  return (
    <div
      ref={root}
      className={cn(framed ? 'rounded-lg border border-border bg-surface-raised p-3' : 'flex h-full min-h-0 flex-col', className)}
      data-disabled-reason={disabledReason || undefined}
    >
      {title && <h3 className="mb-2 text-sm font-semibold text-text-primary">{title}</h3>}
      <div className={cn('flex flex-col', framed ? 'gap-2' : 'min-h-0 flex-1 gap-1.5', !framed && (bodyAlign === 'end' ? 'justify-end-safe' : 'justify-center-safe'))}>
        {disabledReason ? (
          <Tooltip
            content={disabledReason}
            className={cn(
              'flex w-full [&>span:first-child]:min-w-0 [&>span:first-child]:flex-1',
              fills && 'min-h-0 flex-1 items-stretch [&>span:first-child]:flex [&>span:first-child]:flex-col',
            )}
          >
            {children}
          </Tooltip>
        ) : children}
        {reportedText && <p className="text-xs text-text-secondary">{reportedText}</p>}
        <div
          className={cn(!hasStatus ? 'sr-only' : framed ? 'flex min-h-5 items-center gap-2 text-xs' : 'flex min-h-4 items-center gap-2 text-[11px] leading-4')}
          aria-live="polite"
        >
          {state === 'pending' && (
            <>
              <span aria-hidden="true" className="inline-block h-3 w-3 animate-spin rounded-full border-2 border-border border-t-primary motion-reduce:animate-none" />
              <span className="text-text-secondary">{m.pending}</span>
            </>
          )}
          {state === 'confirmed' && <span className="text-success">{m.confirmed}</span>}
          {state === 'mismatch' && <span className="text-warning">{m.mismatch}</span>}
          {state === 'failed' && <span role="alert" className="text-error">{failText}</span>}
          {(state === 'failed' || state === 'mismatch') && onRetry && (
            <button
              type="button"
              onClick={onRetry}
              className="rounded-sm text-primary underline underline-offset-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
            >
              {m.retry}
            </button>
          )}
          {readOnly && state === 'idle' && <span className="text-text-secondary">{m.readOnly}</span>}
        </div>
      </div>
    </div>
  );
}
