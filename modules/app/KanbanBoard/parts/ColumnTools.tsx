'use client';
import { useRef, useState } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faEllipsis, faPlus } from '@fortawesome/free-solid-svg-icons';
import { Button } from '@/modules/ui/Button';
import { DropdownMenu, type DropdownItem } from '@/modules/ui/DropdownMenu';
import { isRtlElement } from '@/modules/ui/_shared/dom';
import type { KanbanColumn, KanbanMessages } from '../types';
import { fill } from './fill';

/** What the user may do with one column; an absent action is not offered. */
export type ColumnActions = {
  onAdd?: () => void;
  onRename?: () => void;
  /** To the neighbouring free place: -1 towards the start, 1 towards the end. Absent at that end. */
  onMoveBack?: () => void;
  onMoveOn?: () => void;
  onRemove?: () => void;
};

type ColumnToolsProps<T> = {
  column: KanbanColumn<T>;
  actions: ColumnActions;
  /** Folding as a menu entry. */
  fold?: { collapsed: boolean; onToggle: () => void };
  msgs: KanbanMessages;
};

/** The "+" and the menu of a column. Nothing to offer draws nothing. */
export function ColumnTools<T>({ column, actions, fold, msgs }: ColumnToolsProps<T>) {
  const ref = useRef<HTMLSpanElement>(null);
  // Left and right are the screen's: right to left, the previous column is on the right.
  const [rtl, setRtl] = useState(false);
  const left = rtl ? actions.onMoveOn : actions.onMoveBack;
  const right = rtl ? actions.onMoveBack : actions.onMoveOn;
  const movable = Boolean(actions.onMoveBack || actions.onMoveOn);

  const items: DropdownItem[] = [];
  if (fold) items.push({ id: 'fold', label: fold.collapsed ? msgs.unfoldColumn : msgs.foldColumn, onClick: fold.onToggle });
  if (actions.onRename) items.push({ id: 'rename', label: msgs.renameColumn, onClick: actions.onRename });
  if (movable) {
    items.push(
      { id: 'move-left', label: msgs.moveColumnLeft, onClick: left, disabled: !left },
      { id: 'move-right', label: msgs.moveColumnRight, onClick: right, disabled: !right },
    );
  }
  if (actions.onRemove) items.push({ id: 'remove', label: msgs.removeColumn, danger: true, onClick: actions.onRemove });
  if (column.menuItems) items.push(...column.menuItems);

  if (items.length === 0 && !actions.onAdd) return null;
  return (
    <span ref={ref} className="inline-flex shrink-0 items-center">
      {actions.onAdd && !fold?.collapsed && (
        <Button
          variant="ghost"
          size="sm"
          iconOnly
          onClick={actions.onAdd}
          aria-label={fill(msgs.addCardTo, { title: column.title })}
          className="h-7 w-7 text-text-secondary hover:text-text-primary pointer-coarse:h-9 pointer-coarse:w-9"
          data-part="column-add"
        >
          <FontAwesomeIcon icon={faPlus} className="h-3.5 w-3.5" aria-hidden="true" />
        </Button>
      )}
      {items.length > 0 && (
        <DropdownMenu
          portal
          align="right"
          menuClassName="min-w-44"
          onOpenChange={(open) => { if (open) setRtl(isRtlElement(ref.current)); }}
          items={items}
          trigger={
            <Button
              variant="ghost"
              size="sm"
              iconOnly
              aria-label={fill(msgs.columnOptions, { title: column.title })}
              className="h-7 w-7 text-text-secondary hover:text-text-primary pointer-coarse:h-9 pointer-coarse:w-9"
              data-part="column-menu"
            >
              <FontAwesomeIcon icon={faEllipsis} className="h-3.5 w-3.5" aria-hidden="true" />
            </Button>
          }
        />
      )}
    </span>
  );
}
