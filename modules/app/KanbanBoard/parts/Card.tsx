'use client';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faGripVertical } from '@fortawesome/free-solid-svg-icons';
import { cn } from '@/libs/utils/cn';
import { isRtlElement } from '@/modules/ui/_shared/dom';
import type { KanbanCard, KanbanCardSlots, KanbanPriority, KanbanVariant } from '../types';

type CardProps<T> = {
  card: KanbanCard<T>;
  isDragging: boolean;
  variant: KanbanVariant;
  renderCard?: (card: KanbanCard<T>, slots: KanbanCardSlots) => React.ReactNode;
  moveControl: React.ReactNode;
  onClick?: (card: KanbanCard<T>) => void;
  /** Alt + arrow keys: move to the neighbouring column or one slot up / down. Left and right follow the reading
   *  direction: in a right-to-left board Alt + Left moves to the next column. */
  onKeyMove?: (card: KanbanCard<T>, key: 'left' | 'right' | 'up' | 'down') => void;
  keyboardHint?: string;
  onDragStart: (e: React.DragEvent<HTMLElement>, card: KanbanCard<T>) => void;
  onDragEnd: () => void;
};

const PRIORITY_TONE: Record<KanbanPriority, string> = {
  low: 'bg-info-subtle text-info border-info/30',
  medium: 'bg-primary-subtle text-primary border-primary/30',
  high: 'bg-warning-subtle text-warning border-warning/30',
  urgent: 'bg-error-subtle text-error border-error/30',
};

const LABEL_TONE: Record<NonNullable<KanbanCard['labels']>[number]['tone'] & string, string> = {
  primary: 'bg-primary-subtle text-primary',
  success: 'bg-success-subtle text-success-fg',
  warning: 'bg-warning-subtle text-warning',
  error: 'bg-error-subtle text-error',
  info: 'bg-info-subtle text-info',
  neutral: 'bg-surface-overlay text-text-secondary',
};

const CARD_TONE: Record<NonNullable<KanbanCard['tone']>, string> = {
  primary: 'border-s-[3px] border-s-primary',
  success: 'border-s-[3px] border-s-success',
  warning: 'border-s-[3px] border-s-warning',
  error: 'border-s-[3px] border-s-error',
  info: 'border-s-[3px] border-s-info',
};

export function Card<T>({
  card,
  isDragging,
  variant,
  renderCard,
  moveControl,
  onClick,
  onKeyMove,
  keyboardHint,
  onDragStart,
  onDragEnd,
}: CardProps<T>) {
  const KEYS = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down' } as const;
  return (
    <li
      role="listitem"
      draggable
      onDragStart={(e) => onDragStart(e, card)}
      onDragEnd={onDragEnd}
      // aria-grabbed is deprecated but assistive tech still uses it as a hint
      // alongside the live region announcement (M5).
      aria-grabbed={isDragging || undefined}
      data-card-id={card.id}
      aria-description={onKeyMove ? keyboardHint : undefined}
      onClick={onClick ? (e) => {
        if ((e.target as HTMLElement).closest('a,button,input,select,textarea')) return;
        onClick(card);
      } : undefined}
      onKeyDown={(e) => {
        if (e.target !== e.currentTarget) return;
        if (e.altKey && e.key in KEYS && onKeyMove) {
          e.preventDefault();
          let key: 'left' | 'right' | 'up' | 'down' = KEYS[e.key as keyof typeof KEYS];
          // 'left' / 'right' mean the previous / next column, which sit the other way round right to left.
          if ((key === 'left' || key === 'right') && isRtlElement(e.currentTarget)) key = key === 'left' ? 'right' : 'left';
          onKeyMove(card, key);
        } else if ((e.key === 'Enter' || e.key === ' ') && onClick) {
          e.preventDefault();
          onClick(card);
        }
      }}
      className={cn(
        'group select-none cursor-grab active:cursor-grabbing',
        'border border-border bg-surface-base shadow-sm',
        variant === 'board' ? 'shrink-0 rounded-lg p-3 transition hover:shadow-md' : 'rounded-md px-3 py-2 transition-opacity',
        'hover:border-border-strong',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus',
        card.tone && CARD_TONE[card.tone],
        isDragging && 'opacity-50',
      )}
      tabIndex={0}
    >
      {renderCard ? (
        renderCard(card, { moveControl })
      ) : (
        <div className="flex items-start gap-2">
          <FontAwesomeIcon
            icon={faGripVertical}
            aria-hidden="true"
            className="mt-0.5 w-3 h-3 text-text-disabled group-hover:text-text-secondary shrink-0"
          />
          <div className="min-w-0 flex-1">
            <p className="text-sm font-medium text-text-primary leading-snug break-words">
              {card.title}
            </p>
            {card.description && (
              <p className="mt-0.5 text-xs text-text-secondary line-clamp-2">
                {card.description}
              </p>
            )}
            {(card.priority || (card.labels && card.labels.length > 0) ||
              (card.assignees && card.assignees.length > 0)) && (
              <div className="mt-2 flex flex-wrap items-center gap-1.5">
                {card.priority && (
                  <span
                    className={cn(
                      'inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-medium border',
                      PRIORITY_TONE[card.priority],
                    )}
                  >
                    {card.priority}
                  </span>
                )}
                {card.labels?.map((l) => (
                  <span
                    key={l.id}
                    className={cn(
                      'inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-medium',
                      LABEL_TONE[l.tone ?? 'neutral'],
                    )}
                  >
                    {l.label}
                  </span>
                ))}
                {card.assignees && card.assignees.length > 0 && (
                  <span className="ms-auto inline-flex items-center gap-0.5 text-[10px] text-text-secondary">
                    {card.assignees.slice(0, 3).map((a) => (
                      <span
                        key={a.id}
                        title={a.name}
                        className={cn(
                          'inline-flex items-center justify-center',
                          'w-5 h-5 rounded-full bg-surface-overlay',
                          'text-[9px] font-medium text-text-primary',
                          'border border-border',
                        )}
                      >
                        {a.name
                          .split(/\s+/)
                          .map((p) => p[0])
                          .slice(0, 2)
                          .join('')
                          .toUpperCase()}
                      </span>
                    ))}
                    {card.assignees.length > 3 && (
                      <span className="text-text-secondary">+{card.assignees.length - 3}</span>
                    )}
                  </span>
                )}
              </div>
            )}
            {moveControl}
          </div>
        </div>
      )}
    </li>
  );
}
