'use client';
import { useState } from 'react';
import type { ColumnId, KanbanColumn } from '../types';

const MIME = 'application/x-kanban-column';

/**
 * Every column id in the order after `id` took the place of `targetId`; `null` when nothing changes. Locked columns
 * keep their places, the others move around them; a locked target means the free place nearest to it.
 */
export function reorderColumnIds(columns: readonly KanbanColumn[], id: ColumnId, targetId: ColumnId): ColumnId[] | null {
  const movable = columns.filter((c) => !c.locked).map((c) => c.id);
  const from = movable.indexOf(id);
  const targetAt = columns.findIndex((c) => c.id === targetId);
  if (from < 0 || targetAt < 0) return null;
  let to = movable.indexOf(targetId);
  if (to < 0) {
    const before = columns.slice(0, targetAt).filter((c) => !c.locked).length;
    to = targetAt > columns.findIndex((c) => c.id === id) ? before - 1 : before;
  }
  if (to === from) return null;
  movable.splice(to, 0, ...movable.splice(from, 1));
  let next = 0;
  return columns.map((c) => (c.locked ? c.id : movable[next++]));
}

type UseColumnReorderOptions = {
  columns: readonly KanbanColumn[];
  /** Absent: headers do not drag. */
  onReorder?: (ids: ColumnId[], columnId: ColumnId) => void;
};

/** HTML5 drag and drop of column headers. The drag handlers return `true` when a column (not a card) is being dragged. */
export function useColumnReorder({ columns, onReorder }: UseColumnReorderOptions) {
  const [movingId, setMovingId] = useState<ColumnId | null>(null);
  const [overId, setOverId] = useState<ColumnId | null>(null);

  function clear() {
    setMovingId(null);
    setOverId(null);
  }

  return {
    movingId,
    /** Which side of the column under the pointer the dragged one would land on. */
    dropSide(id: ColumnId): 'before' | 'after' | null {
      if (movingId === null || overId !== id || !reorderColumnIds(columns, movingId, id)) return null;
      const at = (x: ColumnId) => columns.findIndex((c) => c.id === x);
      return at(movingId) < at(id) ? 'after' : 'before';
    },
    /** Spread on a header. */
    headerProps(column: KanbanColumn): React.HTMLAttributes<HTMLElement> & { draggable?: boolean } {
      if (!onReorder || column.locked) return {};
      return {
        draggable: true,
        onDragStart: (e) => {
          if (e.target !== e.currentTarget) return;
          try {
            e.dataTransfer.setData(MIME, column.id);
          } catch {
            // setData can throw in some sandboxed contexts: the drag still works from state.
          }
          e.dataTransfer.effectAllowed = 'move';
          setMovingId(column.id);
        },
        onDragEnd: clear,
      };
    },
    onDragOver(e: React.DragEvent<HTMLElement>, id: ColumnId): boolean {
      if (movingId === null) return false;
      if (reorderColumnIds(columns, movingId, id)) {
        e.preventDefault();
        e.dataTransfer.dropEffect = 'move';
      }
      if (overId !== id) setOverId(id);
      return true;
    },
    onDrop(e: React.DragEvent<HTMLElement>, id: ColumnId): boolean {
      if (movingId === null) return false;
      e.preventDefault();
      const ids = reorderColumnIds(columns, movingId, id);
      if (ids) onReorder?.(ids, movingId);
      clear();
      return true;
    },
  };
}
