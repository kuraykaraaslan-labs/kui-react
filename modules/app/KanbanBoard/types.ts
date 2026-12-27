import type { DropdownItem } from '@/modules/ui/DropdownMenu';

// Type definitions for KanbanBoard (M1 — Core DnD).
// Future milestones extend these without breaking the M1 surface.

export type ColumnId = string;
export type CardId = string;

export type KanbanPriority = 'low' | 'medium' | 'high' | 'urgent';

export type KanbanAssignee = {
  id: string;
  name: string;
  avatarUrl?: string;
};

export type KanbanLabel = {
  id: string;
  label: string;
  /** Optional Tailwind classes for the label chip — defaults handled by Card. */
  tone?: 'primary' | 'success' | 'warning' | 'error' | 'info' | 'neutral';
};

export type KanbanCard<T = unknown> = {
  id: CardId;
  columnId: ColumnId;
  title: string;
  description?: string;
  priority?: KanbanPriority;
  labels?: KanbanLabel[];
  assignees?: KanbanAssignee[];
  /** A coloured line on the card's start side (a deal that waits too long). */
  tone?: 'primary' | 'success' | 'warning' | 'error' | 'info';
  /** Caller-defined opaque payload (issue link, raw row, etc.). */
  data?: T;
};

export type KanbanColumn<T = unknown> = {
  id: ColumnId;
  title: string;
  /** Work-in-progress limit: the count shows "3/5" and the column tints once it is over. */
  wipLimit?: number;
  /** A CSS colour for the stripe on top of the column. */
  color?: string;
  /** Starts folded (a narrow strip with the title and the count). */
  collapsed?: boolean;
  /** A line under the header: totals, an amount per currency, a hint. */
  summary?: React.ReactNode;
  /** Next to the title (a "Won" / "Lost" badge). */
  badge?: React.ReactNode;
  /** Small text beside the title (a stage's probability). */
  meta?: React.ReactNode;
  /** The count in words ("3 deals"), for a board that shows it in `summary`: no count pill; a folded strip shows it. */
  countText?: string;
  /** Replaces `messages.emptyColumn` for this column ("No deal fits here" under a filter). */
  emptyText?: string;
  /** Not renamed, moved or removed by the user, and other columns do not push it from its place ("Won", "Lost"). */
  locked?: boolean;
  /** `false`: no quick add in this column. */
  addable?: boolean;
  /** Entries after the board's own in the column's menu ("Stage settings"). */
  menuItems?: DropdownItem[];
  // Phantom type parameter to keep generics aligned with KanbanCard<T>.
  _t?: T;
};

// TODO M3: Swimlane (group rows by assignee / priority / label).
export type Swimlane = {
  id: string;
  title: string;
  groupBy?: 'assignee' | 'priority' | 'label';
};

// TODO M3: KanbanFilters (assignee, label, priority, due date chips + search).
export type KanbanFilters = {
  assignees?: string[];
  labels?: string[];
  priorities?: KanbanPriority[];
};

export type KanbanMessages = {
  emptyColumn: string;
  addCard: string;
  wipExceeded: (current: number, limit: number) => string;
  moveAnnouncement: (cardTitle: string, fromTitle: string, toTitle: string) => string;
  /** Accessible name of a column; `{title}`. */
  column: string;
  /** Accessible name of a column's card list; `{title}`. */
  columnCards: string;
  /** Accessible count; `{count}`. */
  cardCount: string;
  collapseColumn: string;
  expandColumn: string;
  /** Screen-reader hint on every card. */
  cardKeyboardHint: string;
  /** Accessible name of a column's menu button; `{title}`. */
  columnOptions: string;
  /** Menu entry that folds a column (`expandColumn` unfolds it). */
  foldColumn: string;
  unfoldColumn: string;
  renameColumn: string;
  moveColumnLeft: string;
  moveColumnRight: string;
  removeColumn: string;
  addColumn: string;
  /** Label of the name field when a column is added or renamed. */
  columnName: string;
  /** Announced after a column moved; `{title}`, `{position}`, `{total}`. */
  columnMoved: string;
  /** Accessible name of a column's quick add button and form; `{title}`. */
  addCardTo: string;
  /** Announced after a quick add; `{title}` is the first field's text. */
  cardAdded: string;
  /** The "Move to" button on a card. */
  moveTo: string;
  /** Its accessible name; `{title}`. */
  moveCardTo: string;
  add: string;
  save: string;
  cancel: string;
  /** Shown when an action is refused without words of its own. */
  actionFailed: string;
};

export const DEFAULT_KANBAN_MESSAGES: KanbanMessages = {
  emptyColumn: 'Drop cards here',
  addCard: 'Add card',
  wipExceeded: (current, limit) => `${current} of ${limit}: over the limit`,
  moveAnnouncement: (card, from, to) => `${card} moved from ${from} to ${to}`,
  column: 'Column {title}',
  columnCards: '{title} cards',
  cardCount: '{count} cards',
  collapseColumn: 'Fold column',
  expandColumn: 'Unfold column',
  cardKeyboardHint: 'Alt + arrow keys move the card',
  columnOptions: 'Options of {title}',
  foldColumn: 'Fold',
  unfoldColumn: 'Unfold',
  renameColumn: 'Rename',
  moveColumnLeft: 'Move left',
  moveColumnRight: 'Move right',
  removeColumn: 'Remove',
  addColumn: 'Add column',
  columnName: 'Column name',
  columnMoved: '{title} is now column {position} of {total}',
  addCardTo: 'Add a card to {title}',
  cardAdded: '{title} is added',
  moveTo: 'Move to',
  moveCardTo: 'Move to: {title}',
  add: 'Add',
  save: 'Save',
  cancel: 'Cancel',
  actionFailed: 'That did not work. Try again.',
};

/** What an action callback may answer: `false`, a promise of `false`, a throw or a rejection refuses; an error's message is shown. */
export type KanbanActionResult = Promise<void | boolean> | void | boolean;

/** One field of the quick add form in a column. The form does not validate: `onCardAdd` refuses with a message. */
export type KanbanQuickField = {
  name: string;
  label: string;
  type?: 'text' | 'email' | 'tel' | 'url';
  inputMode?: React.HTMLAttributes<HTMLInputElement>['inputMode'];
  maxLength?: number;
};

export type KanbanVariant = 'default' | 'board';

/** What the board hands a custom card renderer beside the card. */
export type KanbanCardSlots = {
  /** The "Move to" control (`moveControl`), for the renderer to place; `null` without it. */
  moveControl: React.ReactNode;
};

// TODO M6: telemetry hook.
export type KanbanTelemetry =
  | { kind: 'card-move'; cardId: CardId; from: ColumnId; to: ColumnId; index: number }
  | { kind: 'card-move-rejected'; cardId: CardId; from: ColumnId; to: ColumnId; reason: string };

export type KanbanBoardProps<T = unknown> = {
  columns: KanbanColumn<T>[];
  cards: KanbanCard<T>[];
  /**
   * Runs after the board has moved the card (optimistically). The move is reverted when it returns `false`, resolves
   * to `false`, throws or rejects; anything else (`undefined`, `true`) keeps it. The host may also send new `cards`,
   * which replace the board's copy either way.
   */
  onCardMove?: (
    card: KanbanCard<T>,
    from: ColumnId,
    to: ColumnId,
    index: number,
  ) => Promise<void | boolean> | void | boolean;
  /** Validation hook — return false to block the drop entirely. */
  canMove?: (card: KanbanCard<T>, from: ColumnId, to: ColumnId) => boolean;
  /**
   * `false`: a card only moves between columns (for an API with no order inside a column): dropping it back into its
   * own column does nothing and Alt + Up / Down do not reorder. Default `true`.
   */
  reorderWithinColumn?: boolean;
  /** Custom card renderer — receives the card; return JSX. */
  renderCard?: (card: KanbanCard<T>, slots: KanbanCardSlots) => React.ReactNode;
  /** Click (or Enter on a focused card). */
  onCardClick?: (card: KanbanCard<T>) => void;
  /** Columns fold to a strip from their header. Default `true`. */
  collapsible?: boolean;
  /**
   * `board`: columns share the width (17 to 24rem), a header without a rule under it, folding in the column's menu, and
   * on a phone columns of 85 % of the screen that snap into place. Default `default`.
   */
  variant?: KanbanVariant;
  /** The board's height (px or any CSS length): it fills it and each column scrolls on its own under its header. */
  height?: number | string;
  /** Controlled folding: the ids of the folded columns. Without it the board keeps them, starting from `column.collapsed`. */
  collapsedIds?: readonly ColumnId[];
  /** Every fold and unfold, with the ids folded after it (to remember them). */
  onCollapsedChange?: (ids: ColumnId[]) => void;
  /**
   * Columns move by dragging their header and from their menu. Gets every column id in the new order; the board waits
   * for the host's new `columns`. An error's message is shown over the board. Without it columns stay in place.
   */
  onColumnReorder?: (ids: ColumnId[], columnId: ColumnId) => KanbanActionResult;
  /** "Rename" in the column's menu: a name form in the column. Refuse with an error to show its message there. */
  onColumnRename?: (column: KanbanColumn<T>, name: string) => KanbanActionResult;
  /** "Remove" in the column's menu. The host confirms (ConfirmDialog) or refuses with an error; it is shown over the board. */
  onColumnRemove?: (column: KanbanColumn<T>) => KanbanActionResult;
  /** "Add column" after the last column. */
  onColumnAdd?: (name: string) => KanbanActionResult;
  /** A "+" in each column (not `addable: false`) that opens a form in it. Refuse with an error to show its message there. */
  onCardAdd?: (column: KanbanColumn<T>, values: Record<string, string>) => KanbanActionResult;
  /** The quick add form's fields. Default: a title. */
  cardFields?: KanbanQuickField[];
  /**
   * A "Move to" menu on every card, shown on a touch screen (coarse pointer), where a card cannot be dragged. A custom
   * `renderCard` places it (`slots.moveControl`). Default `false`.
   */
  moveControl?: boolean;
  /** Translated strings; any left out keep their English default. */
  messages?: Partial<KanbanMessages>;
  /** Board-level ARIA label for the wrapping region. */
  ariaLabel?: string;
  className?: string;

  // TODO M3: swimlanes, filters, search.
  // TODO M4: onCardUpdate, bulkSelectable.
  // TODO M6: virtualize, onTelemetry.
};

/** Drag payload kept in dataTransfer (JSON-encoded). */
export type KanbanDragData = {
  cardId: CardId;
  fromColumnId: ColumnId;
};

/** Internal: which slot inside a column the pointer is hovering. */
export type DropTarget = {
  columnId: ColumnId;
  /** Insert index (0-based) within the destination column's card list. */
  index: number;
};
