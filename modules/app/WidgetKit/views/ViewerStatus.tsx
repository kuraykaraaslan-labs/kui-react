'use client';
import { cn } from '@/libs/utils/cn';
import { IconTile, Meta } from './ui';

/** The kit's in-body status: a centred line of meta text, with a spinner or a warning tile. */
export function ViewerStatus({ kind, text, className }: { kind: 'loading' | 'error'; text: string; className?: string }) {
  return (
    <div role={kind === 'error' ? 'alert' : 'status'} data-part={`viewer-${kind}`}
      className={cn('absolute inset-0 flex flex-col items-center justify-center gap-3 bg-surface-sunken/40 p-4 text-center', className)}>
      {kind === 'loading'
        ? <span aria-hidden="true" className="h-6 w-6 animate-spin rounded-full border-2 border-border border-t-primary" />
        : <IconTile name="fas fa-cube" color="var(--warning)" />}
      <Meta className="max-w-xs text-xs">{text}</Meta>
    </div>
  );
}
