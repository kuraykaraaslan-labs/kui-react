'use client';
import { cn } from '@/libs/utils/cn';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faLock } from '@fortawesome/free-solid-svg-icons';

// A lock that marks something only some people may see (a doc section for partners, a members-only forum).
// 'overlay' sits on the top-right corner of a picture or cover (its parent must be `relative`); 'inline' follows a
// title. The label is what a screen reader hears and the tooltip shows, e.g. "Only for partners". It marks
// visibility, not a closed topic: TopicStatusBadge's "locked" means no more replies.

type RestrictedMarkProps = {
  /** What the lock means, e.g. "Only for partners". Read by screen readers and shown as the tooltip. */
  label?: string;
  /** 'overlay' (on a picture) or 'inline' (after a title). Default 'inline'. */
  variant?: 'overlay' | 'inline';
  /** Overlay only: also print the label beside the lock. Default false (the lock alone). */
  showLabel?: boolean;
  className?: string;
};

export function RestrictedMark({ label = 'Restricted', variant = 'inline', showLabel = false, className }: RestrictedMarkProps) {
  if (variant === 'overlay') {
    return (
      <span
        title={label}
        className={cn(
          'absolute right-3 top-3 z-[1] inline-flex items-center gap-1.5 rounded-full border border-border bg-surface-base/90 text-text-primary shadow-sm backdrop-blur-sm',
          showLabel ? 'h-8 px-3 text-xs font-semibold' : 'h-8 w-8 justify-center',
          className
        )}
      >
        <FontAwesomeIcon icon={faLock} className="h-3.5 w-3.5" aria-hidden="true" />
        {showLabel ? <span>{label}</span> : <span className="sr-only">{label}</span>}
      </span>
    );
  }
  return (
    <span title={label} className={cn('inline-flex shrink-0 items-center text-text-secondary', className)}>
      <FontAwesomeIcon icon={faLock} className="h-3 w-3" aria-hidden="true" />
      <span className="sr-only">{label}</span>
    </span>
  );
}
