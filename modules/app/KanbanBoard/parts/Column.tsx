'use client';
import { useRef } from 'react';
import { cn } from '@/libs/utils/cn';
import type { CardId, ColumnId, DropTarget, KanbanCard, KanbanCardSlots, KanbanColumn, KanbanMessages, KanbanVariant } from '../types';
import { Card } from './Card';
import { ColumnDropIndicator } from './ColumnDropIndicator';
import { ColumnHeader, MUTED_ON_SUNKEN } from './ColumnHeader';
import type { ColumnActions } from './ColumnTools';
import { fill } from './fill';

type ColumnProps<T> = {
  column: KanbanColumn<T>;
  cards: KanbanCard<T>[];
  draggingId: CardId | null;
  dropTarget: DropTarget | null;
  isDragActive: boolean;
  onCardDragStart: (e: React.DragEvent<HTMLElement>, card: KanbanCard<T>) => void;
  onCardDragEnd: () => void;
  onColumnDragOver: (
    e: React.DragEvent<HTMLElement>,
    columnId: ColumnId,
    computeIndex: (clientY: number) => number,
  ) => void;
  onColumnDragLeave: (e: React.DragEvent<HTMLElement>, columnId: ColumnId) => void;
  onColumnDrop: (e: React.DragEvent<HTMLElement>, columnId: ColumnId) => void;
  renderCard?: (card: KanbanCard<T>, slots: KanbanCardSlots) => React.ReactNode;
  /** The "Move to" control of a card. */
  moveControl?: (card: KanbanCard<T>) => React.ReactNode;
  onCardClick?: (card: KanbanCard<T>) => void;
  onCardKeyMove?: (card: KanbanCard<T>, key: 'left' | 'right' | 'up' | 'down') => void;
  msgs: KanbanMessages;
  collapsed: boolean;
  onToggle?: () => void;
  variant: KanbanVariant;
  /** The board has a height: the card list scrolls inside the column. */
  scrolls: boolean;
  actions: ColumnActions;
  /** An open form (quick add, rename) between the header and the cards. */
  form?: React.ReactNode;
  headerDragProps?: React.HTMLAttributes<HTMLElement> & { draggable?: boolean };
  isMoving: boolean;
  /** A column is dragged over this one: the side it would land on. */
  dropSide: 'before' | 'after' | null;
};

export function Column<T>({
  column,
  cards,
  draggingId,
  dropTarget,
  isDragActive,
  onCardDragStart,
  onCardDragEnd,
  onColumnDragOver,
  onColumnDragLeave,
  onColumnDrop,
  renderCard,
  moveControl,
  onCardClick,
  onCardKeyMove,
  msgs,
  collapsed,
  onToggle,
  variant,
  scrolls,
  actions,
  form,
  headerDragProps,
  isMoving,
  dropSide,
}: ColumnProps<T>) {
  const board = variant === 'board';
  const listRef = useRef<HTMLUListElement | null>(null);

  // Map pointer Y -> insertion index by inspecting card midpoints.
  const computeIndex = (clientY: number): number => {
    const list = listRef.current;
    if (!list) return cards.length;
    const items = Array.from(list.querySelectorAll<HTMLElement>('[data-card-id]'));
    for (let i = 0; i < items.length; i++) {
      const r = items[i].getBoundingClientRect();
      if (clientY < r.top + r.height / 2) return i;
    }
    return items.length;
  };

  const indicatorActive = (i: number) =>
    !!dropTarget && dropTarget.columnId === column.id && dropTarget.index === i;

  return (
    <section
      role="region"
      aria-label={fill(msgs.column, { title: column.title })}
      aria-dropeffect={isDragActive ? 'move' : undefined}
      data-column-id={column.id}
      className={cn(
        'relative flex flex-col',
        board
          ? cn(
              'rounded-xl border border-border bg-surface-sunken',
              collapsed ? 'w-11 shrink-0' : 'min-w-0 max-w-96 flex-[1_0_17rem] max-md:max-w-none max-md:flex-[0_0_85vw] max-md:snap-center',
            )
          : cn('shrink-0 rounded-lg border border-border bg-surface-overlay', collapsed ? 'w-12' : 'min-w-[16rem] w-72 max-w-xs'),
        scrolls && 'min-h-0',
        isMoving && 'opacity-50',
        'transition-colors',
        column.wipLimit !== undefined && cards.length > column.wipLimit && 'border-error/40',
        dropTarget?.columnId === column.id && 'bg-primary-subtle border-primary/40',
      )}
      style={column.color ? { borderTopColor: column.color, borderTopWidth: 3 } : undefined}
      data-collapsed={collapsed || undefined}
      onDragOver={(e) => onColumnDragOver(e, column.id, computeIndex)}
      onDragLeave={(e) => onColumnDragLeave(e, column.id)}
      onDrop={(e) => onColumnDrop(e, column.id)}
    >
      {dropSide && (
        <span
          aria-hidden="true"
          className={cn('absolute inset-y-0 w-[3px] rounded-full bg-primary', dropSide === 'before' ? '-inset-s-2' : '-inset-e-2')}
          data-part="column-drop"
        />
      )}
      <ColumnHeader
        column={column}
        count={cards.length}
        msgs={msgs}
        variant={variant}
        collapsed={collapsed}
        onToggle={onToggle}
        actions={actions}
        dragProps={headerDragProps}
      />
      {form}
      {!collapsed && (
      <ul
        ref={listRef}
        role="list"
        aria-label={fill(msgs.columnCards, { title: column.title })}
        className={cn(
          'flex-1 flex flex-col min-h-[4rem] overflow-y-auto',
          board ? 'gap-px px-3 pb-3 pt-0.5' : 'gap-1 p-2',
          scrolls && 'overscroll-y-contain [scrollbar-width:thin]',
        )}
      >
        <ColumnDropIndicator active={indicatorActive(0)} />
        {cards.map((card, i) => (
          <div key={card.id} className="contents">
            <Card
              card={card}
              isDragging={draggingId === card.id}
              renderCard={renderCard}
              onClick={onCardClick}
              onKeyMove={onCardKeyMove}
              keyboardHint={msgs.cardKeyboardHint}
              variant={variant}
              moveControl={moveControl?.(card) ?? null}
              onDragStart={onCardDragStart}
              onDragEnd={onCardDragEnd}
            />
            <ColumnDropIndicator active={indicatorActive(i + 1)} />
          </div>
        ))}
        {cards.length === 0 && (
          <li
            aria-hidden="true"
            className={cn(
              'text-xs text-center border border-dashed rounded-md',
              board ? cn('px-2 py-4 border-border-strong', MUTED_ON_SUNKEN) : 'py-6 text-text-disabled italic border-border',
            )}
          >
            {column.emptyText ?? msgs.emptyColumn}
          </li>
        )}
      </ul>
      )}
    </section>
  );
}
