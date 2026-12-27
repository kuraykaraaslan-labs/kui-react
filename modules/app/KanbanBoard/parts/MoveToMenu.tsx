'use client';
import { Button } from '@/modules/ui/Button';
import { DropdownMenu } from '@/modules/ui/DropdownMenu';
import type { ColumnId, KanbanCard, KanbanColumn, KanbanMessages } from '../types';
import { fill } from './fill';

type MoveToMenuProps<T> = {
  card: KanbanCard<T>;
  columns: KanbanColumn<T>[];
  canMove?: (card: KanbanCard<T>, from: ColumnId, to: ColumnId) => boolean;
  onMove: (card: KanbanCard<T>, to: ColumnId) => void;
  msgs: KanbanMessages;
};

/** "Move to" on a card: the columns as a menu. Only on a touch screen, where HTML drag and drop does not start. */
export function MoveToMenu<T>({ card, columns, canMove, onMove, msgs }: MoveToMenuProps<T>) {
  return (
    <DropdownMenu
      portal
      className="hidden pointer-coarse:inline-block"
      items={columns.map((c) => {
        const here = c.id === card.columnId;
        return {
          id: c.id,
          label: c.title,
          selected: here,
          disabled: !here && canMove !== undefined && !canMove(card, card.columnId, c.id),
          onClick: here ? undefined : () => onMove(card, c.id),
        };
      })}
      trigger={
        <Button variant="outline" size="xs" aria-label={fill(msgs.moveCardTo, { title: card.title })} data-part="move-to">
          {msgs.moveTo}
        </Button>
      }
    />
  );
}
