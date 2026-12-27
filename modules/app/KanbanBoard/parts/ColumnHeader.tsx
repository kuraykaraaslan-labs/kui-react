'use client';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faChevronLeft, faChevronRight } from '@fortawesome/free-solid-svg-icons';
import { cn } from '@/libs/utils/cn';
import type { KanbanColumn, KanbanMessages, KanbanVariant } from '../types';
import { ColumnTools, type ColumnActions } from './ColumnTools';
import { fill } from './fill';

/** text-secondary on surface-sunken is 3.9:1; a step toward the primary text reaches 4.5:1 (as the neutral Badge does). */
export const MUTED_ON_SUNKEN = 'text-[color-mix(in_srgb,var(--text-secondary)_60%,var(--text-primary))]';

type ColumnHeaderProps<T> = {
  column: KanbanColumn<T>;
  count: number;
  msgs: KanbanMessages;
  variant: KanbanVariant;
  collapsed: boolean;
  /** Present when the column can fold. */
  onToggle?: () => void;
  actions: ColumnActions;
  /** The header drags its column (`draggable` and its handlers). */
  dragProps?: React.HTMLAttributes<HTMLElement> & { draggable?: boolean };
  className?: string;
};

export function ColumnHeader<T>({ column, count, msgs, variant, collapsed, onToggle, actions, dragProps, className }: ColumnHeaderProps<T>) {
  const board = variant === 'board';
  const over = column.wipLimit !== undefined && count > column.wipLimit;
  const countLabel = column.wipLimit !== undefined ? `${count}/${column.wipLimit}` : String(count);
  const countPill = column.countText === undefined && (
    <span
      className={cn(
        'inline-flex items-center justify-center min-w-[1.5rem] h-5 px-1.5',
        'text-[11px] font-medium rounded-full',
        over ? 'bg-error-subtle text-error' : 'bg-surface-overlay text-text-secondary',
      )}
      aria-label={over && column.wipLimit !== undefined ? msgs.wipExceeded(count, column.wipLimit) : fill(msgs.cardCount, { count })}
      data-part="column-count"
    >
      {countLabel}
    </span>
  );
  const tools = (
    <ColumnTools
      column={column}
      actions={actions}
      fold={board && onToggle ? { collapsed, onToggle } : undefined}
      msgs={msgs}
    />
  );

  if (collapsed && board) {
    const words = column.countText ?? fill(msgs.cardCount, { count });
    return (
      <div className="flex h-full flex-col items-center gap-1 py-2" data-part="column-header">
        {tools}
        <button
          type="button"
          onClick={onToggle}
          disabled={!onToggle}
          aria-expanded={false}
          className="flex w-full flex-1 items-center justify-start gap-2 rounded-lg py-1 text-text-primary [writing-mode:vertical-rl] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-border-focus"
          data-part="column-unfold"
        >
          <span className="sr-only">{msgs.expandColumn}:</span>{' '}
          <span className="text-sm font-semibold">{column.title}</span>{' '}
          <span className={cn('text-xs', MUTED_ON_SUNKEN)}>{words}</span>
        </button>
      </div>
    );
  }

  if (collapsed) {
    return (
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={false}
        aria-label={`${msgs.expandColumn}: ${column.title}`}
        className="flex h-full flex-col items-center gap-2 px-1 py-3 text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus rounded-lg"
        data-part="column-header"
       
      >
        <FontAwesomeIcon icon={faChevronRight} className="h-3 w-3 text-text-secondary" aria-hidden="true" />
        {countPill}
        <span className="text-sm font-semibold [writing-mode:vertical-rl]">{column.title}</span>
      </button>
    );
  }

  if (board) {
    return (
      <div
        className={cn('grid shrink-0 gap-2 px-3 pb-2.5 pt-3', dragProps?.draggable && 'cursor-grab active:cursor-grabbing', className)}
        data-part="column-header"
        {...dragProps}
      >
        <div className="flex min-w-0 items-center gap-2">
          <h3 className="min-w-0 truncate text-sm font-semibold text-text-primary" title={column.title}>{column.title}</h3>
          {column.meta !== undefined && <span className={cn('shrink-0 whitespace-nowrap text-xs', MUTED_ON_SUNKEN)}>{column.meta}</span>}
          {column.badge}
          <span className="ms-auto flex shrink-0 items-center gap-1">
            {countPill}
            {tools}
          </span>
        </div>
        {column.summary && <div className={cn('text-xs', MUTED_ON_SUNKEN)} data-part="column-summary">{column.summary}</div>}
      </div>
    );
  }

  return (
    <div
      className={cn('shrink-0 border-b border-border bg-surface-raised rounded-t-lg', dragProps?.draggable && 'cursor-grab active:cursor-grabbing', className)}
      data-part="column-header"
      {...dragProps}
    >
      <div className="flex items-center justify-between gap-2 px-3 py-2">
        <h3 className="flex min-w-0 items-center gap-2 text-sm font-semibold text-text-primary">
          <span className="truncate">{column.title}</span>
          {column.meta !== undefined && <span className="shrink-0 whitespace-nowrap text-xs font-normal text-text-secondary">{column.meta}</span>}
          {column.badge}
        </h3>
        <span className="flex shrink-0 items-center gap-1">
          {countPill}
          {tools}
          {onToggle && (
            <button
              type="button"
              onClick={onToggle}
              aria-expanded
              aria-label={`${msgs.collapseColumn}: ${column.title}`}
              className="inline-flex h-5 w-5 items-center justify-center rounded text-text-secondary hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
              data-part="column-fold"
            >
              <FontAwesomeIcon icon={faChevronLeft} className="h-2.5 w-2.5" aria-hidden="true" />
            </button>
          )}
        </span>
      </div>
      {column.summary && (
        <div className="px-3 pb-2 text-xs text-text-secondary" data-part="column-summary">{column.summary}</div>
      )}
    </div>
  );
}
