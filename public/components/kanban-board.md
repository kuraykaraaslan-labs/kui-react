# KanbanBoard

- **id:** `kanban-board`
- **layer:** app
- **category:** App
- **filePath:** `modules/app/KanbanBoard/index.tsx`
- **status:** beta
- **since:** 2026-05

Trello / Linear-style kanban board. M1 ships HTML5-native drag and drop between columns with an inline drop-position indicator (thin line between cards) and full optimistic-UI rewind on rejected onCardMove. Use the canMove hook to gate transitions client-side, or return false (or a promise of false) or throw from onCardMove to revert; `reorderWithinColumn={false}` limits moves to between columns. `variant="board"` with `height` fills the screen: columns scroll under their headers, snap on a phone and fold from their menu; quick add, column add / rename / reorder / remove and a touch "Move to" each come with their callback. Future milestones: swimlanes + filters + search (M3), bulk select + card detail panel (M4), virtualization + auto-archive + dependencies (M6). EJS sibling at modules/app/KanbanBoard/KanbanBoard.ejs (the default variant).

## Depends on

- `badge`
- `avatar`
- `button`
- `input`
- `dropdown-menu`
- `inline-alert`

## Accessibility

- WCAG: AA
- ARIA patterns: region, list, listitem, application
- Keyboard:
  - `Tab` — Move focus across cards / columns
  - `Drag (mouse)` — Pick up a card and drop on any column slot
  - `Alt + Arrow keys` — Move the focused card to the neighbouring column, or up / down in its own
  - `Enter / Space` — Open the focused card (onCardClick)
  - `Escape` — Close a quick add or name form; focus returns to its button

M1 uses HTML5 drag-and-drop; each column is role="region" with aria-label, the list is role="list", cards are role="listitem". aria-grabbed (deprecated but still announced by some screen readers) flips on the active card; aria-dropeffect="move" is set on all columns while a drag is in flight. Moves with Alt + arrows, from the "Move to" menu and of columns are announced in a polite live region, and focus stays on what moved. Columns also move from their menu, not only by dragging the header.

## Design tokens consumed

- `--surface-base`
- `--surface-raised`
- `--surface-overlay`
- `--text-primary`
- `--text-secondary`
- `--text-disabled`
- `--border`
- `--border-strong`
- `--border-focus`
- `--primary`
- `--primary-subtle`
- `--info-subtle`
- `--warning-subtle`
- `--error-subtle`
- `--success-subtle`

## Variants

### Three columns (basic)

```tsx
const columns = [
  { id: 'todo',  title: 'To Do' },
  { id: 'doing', title: 'In Progress' },
  { id: 'done',  title: 'Done' },
];
const [cards, setCards] = useState(initialCards);
<KanbanBoard
  columns={columns}
  cards={cards}
  onCardMove={(card, from, to) =>
    setCards((prev) =>
      prev.map((c) => (c.id === card.id ? { ...c, columnId: to } : c)),
    )
  }
/>
```

### canMove validation (no exit from Done)

```tsx
<KanbanBoard
  columns={columns}
  cards={cards}
  canMove={(card, from, to) => from !== 'done' || to === 'done'}
  onCardMove={persist}
/>
```

### Pipeline: totals, badges, WIP limit, folding, keyboard

```tsx
<KanbanBoard
  columns={[
    { id: 'lead', title: 'Lead', summary: '$18,400 · 3 deals', color: '#2457c5' },
    { id: 'proposal', title: 'Proposal', wipLimit: 2 },
    { id: 'won', title: 'Won', badge: <Badge variant="success">Won</Badge> },
    { id: 'lost', title: 'Lost', collapsed: true },
  ]}
  cards={cards}
  onCardClick={open}        // click or Enter
  onCardMove={persist}      // drag, or Alt + arrow keys
  messages={{ column: 'Sütun {title}', emptyColumn: 'Kart yok' }}
/>
```

### Async onCardMove with rollback

```tsx
<KanbanBoard
  columns={columns}
  cards={cards}
  onCardMove={async (card, from, to) => {
    const res = await fetch('/api/move', { method: 'POST', body: JSON.stringify({ card, to }) });
    // Throw (or return false) to revert the optimistic update.
    if (!res.ok) throw new Error('Server rejected');
    setCards(next);
  }}
/>
```

### Stages only, refused by returning false (reorderWithinColumn)

```tsx
<KanbanBoard
  columns={stages}
  cards={applicants}
  reorderWithinColumn={false}   // the API has no order inside a stage: no drop back, no Alt + Up / Down
  onCardMove={(card, from, to) => {
    if (!allowed(from, to)) return false;   // false, a promise of false, or a throw reverts the card
    return api.setStage(card.id, to);
  }}
/>
```

### Fills a height: scrolling columns, column menu, quick add

```tsx
<KanbanBoard
  variant="board"
  height="calc(100dvh - 12rem)"
  columns={[…columns, { id: 'archive', title: 'Archive', locked: true, addable: false, collapsed: true }]}
  cards={cards}
  moveControl                                  // "Move to" on touch screens
  onCardMove={persist}
  onCardAdd={(column, { title }) => api.add(column.id, title)}   // throw to show a message in the form
  onColumnReorder={(ids) => api.order(ids)}    // header drag, and Move left / right in the menu
  onColumnRename={(column, name) => api.rename(column.id, name)}
  onColumnRemove={(column) => api.remove(column.id)}
  onColumnAdd={(name) => api.addColumn(name)}
/>
```

## Full source

```tsx
import { useState } from 'react';
import { KanbanBoard, type KanbanCard, type KanbanColumn } from '@/modules/app/KanbanBoard';

const columns: KanbanColumn[] = [
  { id: 'todo',  title: 'To Do' },
  { id: 'doing', title: 'In Progress' },
  { id: 'done',  title: 'Done' },
];

const initialCards: KanbanCard[] = [
  { id: 'c1', columnId: 'todo',  title: 'Audit dark-mode tokens', priority: 'medium' },
  { id: 'c2', columnId: 'doing', title: 'Refactor Quill toolbar', assignees: [{ id: 'u1', name: 'Jane Doe' }] },
];

function Board() {
  const [cards, setCards] = useState(initialCards);
  return (
    <KanbanBoard
      columns={columns}
      cards={cards}
      onCardMove={async (card, from, to, index) => {
        // Optimistic: KanbanBoard already moved the card. Persist remotely;
        // throw to revert. `index` is the destination insertion index.
        await fetch('/api/cards/' + card.id, {
          method: 'PATCH',
          body: JSON.stringify({ columnId: to, index }),
        }).then((r) => { if (!r.ok) throw new Error(r.statusText); });
        setCards((prev) =>
          prev.map((c) => (c.id === card.id ? { ...c, columnId: to } : c)),
        );
      }}
      canMove={(card, from, to) => from !== 'done' || to === 'done'}
    />
  );
}
```
