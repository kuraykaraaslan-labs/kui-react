'use client';
import { useMemo, useState } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faPlus } from '@fortawesome/free-solid-svg-icons';
import { cn } from '@/libs/utils/cn';
import { InlineAlert } from '@/modules/app/InlineAlert';
import { Button } from '@/modules/ui/Button';
import { useBoardFocus } from './hooks/useBoardFocus';
import { reorderColumnIds, useColumnReorder } from './hooks/useColumnReorder';
import { useDnD } from './hooks/useDnD';
import { Column } from './parts/Column';
import type { ColumnActions } from './parts/ColumnTools';
import { fill } from './parts/fill';
import { InlineForm } from './parts/InlineForm';
import { MoveToMenu } from './parts/MoveToMenu';
import {
  DEFAULT_KANBAN_MESSAGES,
  type ColumnId,
  type KanbanActionResult,
  type KanbanBoardProps,
  type KanbanCard,
  type KanbanColumn,
} from './types';

export type {
  CardId,
  ColumnId,
  KanbanActionResult,
  KanbanAssignee,
  KanbanBoardProps,
  KanbanCard,
  KanbanCardSlots,
  KanbanColumn,
  KanbanFilters,
  KanbanLabel,
  KanbanMessages,
  KanbanPriority,
  KanbanQuickField,
  KanbanTelemetry,
  KanbanVariant,
  Swimlane,
} from './types';
export { DEFAULT_KANBAN_MESSAGES } from './types';

/** The open form: a quick add or a rename in a column, or the new column's name after the last one. */
type OpenForm = { kind: 'card' | 'rename'; columnId: ColumnId } | { kind: 'column' } | null;

export function KanbanBoard<T = unknown>({
  columns,
  cards,
  onCardMove,
  canMove,
  reorderWithinColumn = true,
  renderCard,
  onCardClick,
  collapsible = true,
  variant = 'default',
  height,
  collapsedIds,
  onCollapsedChange,
  onColumnReorder,
  onColumnRename,
  onColumnRemove,
  onColumnAdd,
  onCardAdd,
  cardFields,
  moveControl = false,
  messages,
  ariaLabel = 'Kanban board',
  className,
}: KanbanBoardProps<T>) {
  const msgs = { ...DEFAULT_KANBAN_MESSAGES, ...messages };
  const { rootRef, focusPart, focusCard } = useBoardFocus();
  const [form, setForm] = useState<OpenForm>(null);
  const [boardError, setBoardError] = useState<string | null>(null);
  const {
    cards: effectiveCards,
    performMove,
    draggingId,
    dropTarget,
    onCardDragStart,
    onCardDragEnd,
    onColumnDragOver,
    onColumnDragLeave,
    onColumnDrop,
  } = useDnD<T>({ cards, onCardMove, canMove, reorderWithinColumn });

  // Folded columns: the host's `collapsedIds`, else each column's `collapsed` as the starting state.
  const [folded, setFolded] = useState<Record<ColumnId, boolean>>({});
  const isFolded = (id: ColumnId) =>
    collapsedIds ? collapsedIds.includes(id) : folded[id] ?? columns.find((c) => c.id === id)?.collapsed ?? false;
  function setColumnFolded(id: ColumnId, on: boolean) {
    if (isFolded(id) === on) return;
    if (!collapsedIds) setFolded((f) => ({ ...f, [id]: on }));
    onCollapsedChange?.(columns.map((c) => c.id).filter((c) => (c === id ? on : isFolded(c))));
  }

  // Group cards by columnId once per render.
  const cardsByColumn = useMemo(() => {
    const map = new Map<ColumnId, KanbanCard<T>[]>();
    columns.forEach((c) => map.set(c.id, []));
    effectiveCards.forEach((card) => {
      const list = map.get(card.columnId);
      if (list) list.push(card);
    });
    return map;
  }, [columns, effectiveCards]);

  // Keyboard moves (Alt + arrows) go through the same optimistic move as a drop, and are announced.
  const [announcement, setAnnouncement] = useState('');
  function keyMove(card: KanbanCard<T>, key: 'left' | 'right' | 'up' | 'down') {
    const from = card.columnId;
    const colIndex = columns.findIndex((c) => c.id === from);
    const inColumn = cardsByColumn.get(from) ?? [];
    const at = inColumn.findIndex((c) => c.id === card.id);
    let to = from;
    let index = at;
    if (key === 'left' || key === 'right') {
      // The next column that is not folded.
      const step = key === 'left' ? -1 : 1;
      let i = colIndex + step;
      while (columns[i] && isFolded(columns[i].id)) i += step;
      if (!columns[i]) return;
      to = columns[i].id;
      index = cardsByColumn.get(to)?.length ?? 0;
    } else {
      if (!reorderWithinColumn) return;
      index = key === 'up' ? at - 1 : at + 1;
      if (index < 0 || index >= inColumn.length) return;
    }
    if (canMove && !canMove(card, from, to)) return;
    moveCard(card, to, index);
  }

  const titleOf = (id: ColumnId) => columns.find((c) => c.id === id)?.title ?? id;
  /** A move without a pointer (keys, "Move to"): announced, and focus stays on the card, also when it was put back. */
  function moveCard(card: KanbanCard<T>, to: ColumnId, index: number) {
    const from = card.columnId;
    void performMove(card, from, to, index).then((moved) => {
      // A refused move was reverted: nothing to announce.
      if (moved) setAnnouncement(msgs.moveAnnouncement(card.title, titleOf(from), titleOf(to)));
      focusCard(card.id, moved ? to : from);
    });
  }

  /** Runs a host action; the words of its refusal, or null when it went through. */
  async function settle(run: () => KanbanActionResult): Promise<string | null> {
    try {
      return (await run()) === false ? msgs.actionFailed : null;
    } catch (err) {
      return (err instanceof Error ? err.message : typeof err === 'string' ? err : '') || msgs.actionFailed;
    }
  }

  async function reorder(ids: ColumnId[], id: ColumnId, keepFocus: boolean) {
    if (!onColumnReorder) return;
    const refusal = await settle(() => onColumnReorder(ids, id));
    setBoardError(refusal);
    if (refusal === null) {
      setAnnouncement(fill(msgs.columnMoved, { title: titleOf(id), position: ids.indexOf(id) + 1, total: ids.length }));
    }
    if (keepFocus) focusPart(id, 'column-menu');
  }
  const columnDrag = useColumnReorder({
    columns,
    onReorder: onColumnReorder ? (ids, id) => void reorder(ids, id, false) : undefined,
  });

  async function remove(column: KanbanColumn<T>) {
    if (!onColumnRemove) return;
    setBoardError(await settle(() => onColumnRemove(column)));
  }

  function openForm(next: OpenForm) {
    setBoardError(null);
    if (next && next.kind !== 'column') setColumnFolded(next.columnId, false);
    setForm(next);
  }
  function closeForm() {
    if (form?.kind === 'column') {
      focusPart(null, 'add-column');
    } else if (form) focusPart(form.columnId, form.kind === 'card' ? 'column-add' : 'column-menu');
    setForm(null);
  }
  async function submitForm(run: () => KanbanActionResult, done?: string): Promise<string | null> {
    const refusal = await settle(run);
    if (refusal === null) {
      if (done) setAnnouncement(done);
      closeForm();
    }
    return refusal;
  }

  const fields = cardFields ?? [{ name: 'title', label: msgs.addCard }];
  const nameField = [{ name: 'name', label: msgs.columnName, maxLength: 80 }];
  function formOf(column: KanbanColumn<T>): React.ReactNode {
    if (!form || form.kind === 'column' || form.columnId !== column.id) return null;
    const place = variant === 'board' ? 'mx-3 mb-3' : 'm-2 mb-0';
    if (form.kind === 'rename') {
      return onColumnRename && (
        <InlineForm
          key="rename"
          label={`${msgs.renameColumn}: ${column.title}`}
          fields={nameField}
          initial={{ name: column.title }}
          submitLabel={msgs.save}
          cancelLabel={msgs.cancel}
          onSubmit={({ name }) => submitForm(() => onColumnRename(column, name))}
          onCancel={closeForm}
          className={place}
        />
      );
    }
    return onCardAdd && (
      <InlineForm
        key="card"
        label={fill(msgs.addCardTo, { title: column.title })}
        fields={fields}
        submitLabel={msgs.add}
        cancelLabel={msgs.cancel}
        onSubmit={(values) => submitForm(() => onCardAdd(column, values), fill(msgs.cardAdded, { title: values[fields[0].name] }))}
        onCancel={closeForm}
        className={place}
      />
    );
  }

  const movable = columns.filter((c) => !c.locked);
  function actionsOf(column: KanbanColumn<T>): ColumnActions {
    const actions: ColumnActions = {};
    if (onCardAdd && column.addable !== false) actions.onAdd = () => openForm({ kind: 'card', columnId: column.id });
    if (column.locked) return actions;
    if (onColumnRename) actions.onRename = () => openForm({ kind: 'rename', columnId: column.id });
    if (onColumnRemove) actions.onRemove = () => void remove(column);
    if (onColumnReorder) {
      const at = movable.findIndex((c) => c.id === column.id);
      const step = (by: number) => {
        const ids = movable[at + by] && reorderColumnIds(columns, column.id, movable[at + by].id);
        return ids ? () => void reorder(ids, column.id, true) : undefined;
      };
      actions.onMoveBack = step(-1);
      actions.onMoveOn = step(1);
    }
    return actions;
  }

  const isDragActive = draggingId !== null;

  const board = (
    <div
      ref={rootRef}
      role="application"
      aria-label={ariaLabel}
      data-variant={variant}
      className={cn(
        'kanban-board w-full overflow-x-auto flex gap-3',
        variant === 'board'
          ? 'items-stretch px-0.5 pb-2 pt-1 max-md:snap-x max-md:snap-mandatory'
          : cn('p-2', height === undefined ? 'items-start' : 'items-stretch'),
        height !== undefined && 'overflow-y-hidden',
        className,
      )}
      style={height !== undefined ? { height } : undefined}
    >
      {columns.map((column) => (
        <Column<T>
          key={column.id}
          column={column}
          cards={cardsByColumn.get(column.id) ?? []}
          draggingId={draggingId}
          dropTarget={dropTarget}
          isDragActive={isDragActive}
          renderCard={renderCard}
          onCardClick={onCardClick}
          onCardKeyMove={keyMove}
          msgs={msgs}
          collapsed={isFolded(column.id)}
          onToggle={collapsible ? () => {
            const on = !isFolded(column.id);
            setColumnFolded(column.id, on);
            // The header is drawn anew: focus goes to the button that undoes this.
            if (on) focusPart(column.id, 'column-unfold', 'column-header');
            else focusPart(column.id, 'column-fold', 'column-menu');
          } : undefined}
          variant={variant}
          scrolls={height !== undefined}
          actions={actionsOf(column)}
          form={formOf(column)}
          headerDragProps={columnDrag.headerProps(column)}
          isMoving={columnDrag.movingId === column.id}
          dropSide={columnDrag.dropSide(column.id)}
          moveControl={moveControl ? (card) => (
            <MoveToMenu card={card} columns={columns} canMove={canMove} msgs={msgs} onMove={(c, to) => moveCard(c, to, cardsByColumn.get(to)?.length ?? 0)} />
          ) : undefined}
          onCardDragStart={onCardDragStart}
          onCardDragEnd={onCardDragEnd}
          onColumnDragOver={(e, id, computeIndex) => { if (!columnDrag.onDragOver(e, id)) onColumnDragOver(e, id, computeIndex); }}
          onColumnDragLeave={onColumnDragLeave}
          onColumnDrop={(e, id) => { if (!columnDrag.onDrop(e, id)) void onColumnDrop(e, id); }}
        />
      ))}
      {onColumnAdd && (
        <div className={cn('w-52 shrink-0', variant === 'board' && 'pt-2')}>
          <Button
            variant="outline"
            size="sm"
            iconLeft={<FontAwesomeIcon icon={faPlus} className="h-3 w-3" />}
            onClick={() => openForm({ kind: 'column' })}
            data-part="add-column"
          >
            {msgs.addColumn}
          </Button>
          {form?.kind === 'column' && (
            <InlineForm
              label={msgs.addColumn}
              fields={nameField}
              submitLabel={msgs.save}
              cancelLabel={msgs.cancel}
              onSubmit={({ name }) => submitForm(() => onColumnAdd(name))}
              onCancel={closeForm}
              className="mt-2"
            />
          )}
        </div>
      )}
      <p className="sr-only" aria-live="polite" data-part="announcer">{announcement}</p>
      {/*
        TODO M3: swimlane rows wrap columns; filter/search bar above.
        TODO M6: react-window virtualized lists per column.
      */}
    </div>
  );

  // Always the same place in the tree, so the board does not mount anew when an error comes or goes.
  return (
    <>
      {boardError !== null && (
        <div role="alert" data-part="board-error">
          <InlineAlert variant="error" message={boardError} />
        </div>
      )}
      {board}
    </>
  );
}
