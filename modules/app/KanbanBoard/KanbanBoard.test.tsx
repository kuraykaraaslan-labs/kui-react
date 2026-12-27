import { describe, it, expect, vi } from 'vitest';
import { fireEvent, render, screen, within, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { KanbanBoard, type KanbanCard, type KanbanColumn } from './index';
import { reorderColumnIds } from './hooks/useColumnReorder';

// Phase 11.14: what next-boilerplate's pipeline boards need from the board.

const COLUMNS: KanbanColumn[] = [
  { id: 'lead', title: 'Lead', summary: '$12,000', color: '#2457c5' },
  { id: 'won', title: 'Won', badge: <span>✓</span>, wipLimit: 1 },
  { id: 'lost', title: 'Lost', collapsed: true },
];
const CARDS: KanbanCard[] = [
  { id: 'c1', columnId: 'lead', title: 'Acme renewal' },
  { id: 'c2', columnId: 'lead', title: 'Globex pilot' },
  { id: 'c3', columnId: 'won', title: 'Initech' },
  { id: 'c4', columnId: 'won', title: 'Umbrella' },
];

const column = (name: string) => screen.getByRole('region', { name: `Column ${name}` });

describe('KanbanBoard', () => {
  it('shows summaries, badges, the WIP count over its limit, and folded columns as strips', () => {
    render(<KanbanBoard columns={COLUMNS} cards={CARDS} />);
    expect(within(column('Lead')).getByText('$12,000')).toBeInTheDocument();
    expect(within(column('Won')).getByText('✓')).toBeInTheDocument();
    expect(within(column('Won')).getByText('2/1')).toHaveAttribute('aria-label', '2 of 1: over the limit');
    expect(column('Lost')).toHaveAttribute('data-collapsed', 'true');
    expect(within(column('Lost')).queryByRole('list')).toBeNull();
  });

  it('folds and unfolds a column from its header', async () => {
    const user = userEvent.setup();
    render(<KanbanBoard columns={COLUMNS} cards={CARDS} />);
    await user.click(screen.getByRole('button', { name: 'Fold column: Lead' }));
    expect(column('Lead')).toHaveAttribute('data-collapsed', 'true');
    await user.click(screen.getByRole('button', { name: 'Unfold column: Lead' }));
    expect(within(column('Lead')).getByText('Acme renewal')).toBeInTheDocument();
  });

  it('Alt + Right moves a card to the next unfolded column and announces it', async () => {
    const user = userEvent.setup();
    const onCardMove = vi.fn();
    render(<KanbanBoard columns={COLUMNS} cards={CARDS} onCardMove={onCardMove} />);
    const card = screen.getByText('Acme renewal').closest('[data-card-id]') as HTMLElement;
    card.focus();
    await user.keyboard('{Alt>}{ArrowRight}{/Alt}');
    expect(onCardMove).toHaveBeenCalledWith(expect.objectContaining({ id: 'c1', columnId: 'won' }), 'lead', 'won', 2);
    await waitFor(() => expect(screen.getByText('Acme renewal moved from Lead to Won')).toBeInTheDocument());
    expect(within(column('Won')).getByText('Acme renewal')).toBeInTheDocument();
  });

  it('right to left: Alt + Left moves a card to the next column, Alt + Right does not go past the first', async () => {
    const user = userEvent.setup();
    const onCardMove = vi.fn();
    render(<div dir="rtl"><KanbanBoard columns={COLUMNS} cards={CARDS} onCardMove={onCardMove} /></div>);
    const card = screen.getByText('Acme renewal').closest('[data-card-id]') as HTMLElement;
    card.focus();
    await user.keyboard('{Alt>}{ArrowRight}{/Alt}');
    expect(onCardMove).not.toHaveBeenCalled();
    await user.keyboard('{Alt>}{ArrowLeft}{/Alt}');
    expect(onCardMove).toHaveBeenCalledWith(expect.objectContaining({ id: 'c1', columnId: 'won' }), 'lead', 'won', 2);
  });

  it('Alt + Down reorders within the column; a rejected move reverts', async () => {
    const user = userEvent.setup();
    const onCardMove = vi.fn().mockRejectedValueOnce(new Error('no'));
    render(<KanbanBoard columns={COLUMNS} cards={CARDS} onCardMove={onCardMove} />);
    const first = screen.getByText('Acme renewal').closest('[data-card-id]') as HTMLElement;
    first.focus();
    await user.keyboard('{Alt>}{ArrowDown}{/Alt}');
    expect(onCardMove).toHaveBeenCalledWith(expect.objectContaining({ id: 'c1' }), 'lead', 'lead', 1);
    await waitFor(() => {
      const titles = within(column('Lead')).getAllByRole('listitem').map((li) => li.textContent);
      expect(titles[0]).toContain('Acme renewal');
    });
  });

  it('new cards from the host replace the optimistic copy', async () => {
    const user = userEvent.setup();
    const { rerender } = render(<KanbanBoard columns={COLUMNS} cards={CARDS} onCardMove={() => {}} />);
    const card = screen.getByText('Acme renewal').closest('[data-card-id]') as HTMLElement;
    card.focus();
    await user.keyboard('{Alt>}{ArrowRight}{/Alt}');
    await waitFor(() => expect(within(column('Won')).getByText('Acme renewal')).toBeInTheDocument());
    // The server said no: the host sends the old cards again.
    rerender(<KanbanBoard columns={COLUMNS} cards={[...CARDS]} onCardMove={() => {}} />);
    expect(within(column('Lead')).getByText('Acme renewal')).toBeInTheDocument();
  });

  it('opens a card on click and on Enter; messages replace every string', async () => {
    const user = userEvent.setup();
    const onCardClick = vi.fn();
    render(
      <KanbanBoard
        columns={[{ id: 'a', title: 'A' }]}
        cards={[{ id: 'x', columnId: 'a', title: 'X' }]}
        onCardClick={onCardClick}
        messages={{ column: 'Sütun {title}', emptyColumn: 'Boş' }}
      />,
    );
    const card = screen.getByText('X').closest('[data-card-id]') as HTMLElement;
    await user.click(card);
    card.focus();
    await user.keyboard('{Enter}');
    expect(onCardClick).toHaveBeenCalledTimes(2);
    expect(screen.getByRole('region', { name: 'Sütun A' })).toBeInTheDocument();
  });

  it('onCardMove returning false (or resolving false) reverts the move without announcing it (phase 11.16)', async () => {
    const user = userEvent.setup();
    const onCardMove = vi.fn().mockResolvedValueOnce(false).mockReturnValueOnce(false);
    render(<KanbanBoard columns={COLUMNS} cards={CARDS} onCardMove={onCardMove} />);
    const card = () => screen.getByText('Acme renewal').closest('[data-card-id]') as HTMLElement;
    card().focus();
    await user.keyboard('{Alt>}{ArrowRight}{/Alt}');
    await waitFor(() => expect(within(column('Lead')).getByText('Acme renewal')).toBeInTheDocument());
    card().focus();
    await user.keyboard('{Alt>}{ArrowRight}{/Alt}');
    await waitFor(() => expect(within(column('Lead')).getByText('Acme renewal')).toBeInTheDocument());
    expect(onCardMove).toHaveBeenCalledTimes(2);
    expect(screen.queryByText(/moved from/)).toBeNull();
  });

  it('reorderWithinColumn={false}: Alt + Down does nothing, Alt + Right still moves', async () => {
    const user = userEvent.setup();
    const onCardMove = vi.fn();
    render(<KanbanBoard columns={COLUMNS} cards={CARDS} onCardMove={onCardMove} reorderWithinColumn={false} />);
    const card = screen.getByText('Acme renewal').closest('[data-card-id]') as HTMLElement;
    card.focus();
    await user.keyboard('{Alt>}{ArrowDown}{/Alt}');
    expect(onCardMove).not.toHaveBeenCalled();
    await user.keyboard('{Alt>}{ArrowRight}{/Alt}');
    expect(onCardMove).toHaveBeenCalledWith(expect.objectContaining({ id: 'c1' }), 'lead', 'won', 2);
  });
});

describe('KanbanBoard editing (each control only with its callback)', () => {
  const LOCKED: KanbanColumn[] = [
    { id: 'a', title: 'A' }, { id: 'b', title: 'B' }, { id: 'c', title: 'C' }, { id: 'won', title: 'Won', locked: true, addable: false },
  ];
  const openMenu = (user: ReturnType<typeof userEvent.setup>, title: string) =>
    user.click(screen.getByRole('button', { name: `Options of ${title}` }));

  it('offers nothing new without callbacks', () => {
    render(<KanbanBoard columns={COLUMNS} cards={CARDS} />);
    expect(screen.queryByRole('button', { name: /Options of|Add|Move to/ })).toBeNull();
  });

  it('reorderColumnIds: takes the place of the target, around locked columns', () => {
    expect(reorderColumnIds(LOCKED, 'a', 'c')).toEqual(['b', 'c', 'a', 'won']);
    expect(reorderColumnIds(LOCKED, 'c', 'a')).toEqual(['c', 'a', 'b', 'won']);
    expect(reorderColumnIds(LOCKED, 'a', 'won')).toEqual(['b', 'c', 'a', 'won']);
    expect(reorderColumnIds(LOCKED, 'c', 'won')).toBeNull();
    expect(reorderColumnIds(LOCKED, 'won', 'a')).toBeNull();
    expect(reorderColumnIds([LOCKED[3], ...LOCKED.slice(0, 3)], 'b', 'won')).toEqual(['won', 'b', 'a', 'c']);
  });

  it('moves a column from its menu and by dragging its header; a refusal is shown', async () => {
    const user = userEvent.setup();
    const onColumnReorder = vi.fn().mockReturnValueOnce(undefined).mockRejectedValueOnce(new Error('Not allowed.'));
    render(<KanbanBoard columns={LOCKED} cards={[]} onColumnReorder={onColumnReorder} />);
    expect(screen.queryByRole('button', { name: 'Options of Won' })).toBeNull();

    await openMenu(user, 'A');
    expect(screen.getByRole('menuitem', { name: 'Move left' })).toBeDisabled();
    await user.click(screen.getByRole('menuitem', { name: 'Move right' }));
    expect(onColumnReorder).toHaveBeenLastCalledWith(['b', 'a', 'c', 'won'], 'a');
    expect(await screen.findByText('A is now column 2 of 4')).toBeInTheDocument();
    await waitFor(() => expect(screen.getByRole('button', { name: 'Options of A' })).toHaveFocus());

    const dataTransfer = { setData: vi.fn(), getData: () => '', effectAllowed: '', dropEffect: '' };
    const header = column('C').querySelector('[data-part="column-header"]') as HTMLElement;
    fireEvent.dragStart(header, { dataTransfer });
    fireEvent.dragOver(column('A'), { dataTransfer });
    expect(column('A').querySelector('[data-part="column-drop"]')).not.toBeNull();
    fireEvent.drop(column('A'), { dataTransfer });
    expect(onColumnReorder).toHaveBeenLastCalledWith(['c', 'a', 'b', 'won'], 'c');
    expect(await screen.findByRole('alert')).toHaveTextContent('Not allowed.');
  });

  it('right to left: Move left goes to the next place', async () => {
    const user = userEvent.setup();
    const onColumnReorder = vi.fn();
    render(<div dir="rtl"><KanbanBoard columns={LOCKED} cards={[]} onColumnReorder={onColumnReorder} /></div>);
    await openMenu(user, 'A');
    expect(screen.getByRole('menuitem', { name: 'Move right' })).toBeDisabled();
    await user.click(screen.getByRole('menuitem', { name: 'Move left' }));
    expect(onColumnReorder).toHaveBeenLastCalledWith(['b', 'a', 'c', 'won'], 'a');
  });

  it('quick add: a rejection keeps the form open with its words, success closes it and returns focus', async () => {
    const user = userEvent.setup();
    const onCardAdd = vi.fn().mockRejectedValueOnce(new Error('Give the card a title.')).mockResolvedValueOnce(undefined);
    render(<KanbanBoard columns={LOCKED} cards={[]} onCardAdd={onCardAdd} />);
    expect(screen.queryByRole('button', { name: 'Add a card to Won' })).toBeNull();
    await user.click(screen.getByRole('button', { name: 'Add a card to B' }));
    const form = screen.getByRole('form', { name: 'Add a card to B' });
    const field = within(form).getByRole('textbox', { name: 'Add card' });
    await waitFor(() => expect(field).toHaveFocus());
    await user.keyboard('{Enter}');
    expect(await within(form).findByRole('alert')).toHaveTextContent('Give the card a title.');
    await user.type(field, ' New one {Enter}');
    expect(onCardAdd).toHaveBeenLastCalledWith(expect.objectContaining({ id: 'b' }), { title: 'New one' });
    await waitFor(() => expect(screen.queryByRole('form')).toBeNull());
    expect(screen.getByText('New one is added')).toBeInTheDocument();
    await waitFor(() => expect(screen.getByRole('button', { name: 'Add a card to B' })).toHaveFocus());
  });

  it('renames, removes and adds columns; Escape closes a form', async () => {
    const user = userEvent.setup();
    const onColumnRename = vi.fn();
    const onColumnRemove = vi.fn(() => false);
    const onColumnAdd = vi.fn();
    render(<KanbanBoard columns={LOCKED} cards={[]} onColumnRename={onColumnRename} onColumnRemove={onColumnRemove} onColumnAdd={onColumnAdd} />);
    await openMenu(user, 'B');
    await user.click(screen.getByRole('menuitem', { name: 'Rename' }));
    const name = screen.getByRole('textbox', { name: 'Column name' });
    expect(name).toHaveValue('B');
    await user.clear(name);
    await user.type(name, 'Bee{Enter}');
    expect(onColumnRename).toHaveBeenCalledWith(expect.objectContaining({ id: 'b' }), 'Bee');

    await waitFor(() => expect(screen.queryByRole('form')).toBeNull());
    await openMenu(user, 'B');
    await user.click(screen.getByRole('menuitem', { name: 'Remove' }));
    expect(onColumnRemove).toHaveBeenCalledWith(expect.objectContaining({ id: 'b' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('That did not work. Try again.');

    await user.click(screen.getByRole('button', { name: 'Add column' }));
    expect(screen.queryByRole('alert')).toBeNull();
    await user.type(screen.getByRole('textbox', { name: 'Column name' }), 'D{Escape}');
    expect(screen.queryByRole('form')).toBeNull();
    expect(onColumnAdd).not.toHaveBeenCalled();
    await user.click(screen.getByRole('button', { name: 'Add column' }));
    await user.type(screen.getByRole('textbox', { name: 'Column name' }), 'D{Enter}');
    expect(onColumnAdd).toHaveBeenCalledWith('D');
  });

  it('collapsedIds controls folding; the board only reports', async () => {
    const user = userEvent.setup();
    const onCollapsedChange = vi.fn();
    const { rerender } = render(<KanbanBoard variant="board" columns={LOCKED} cards={[]} collapsedIds={['c']} onCollapsedChange={onCollapsedChange} />);
    await openMenu(user, 'A');
    await user.click(screen.getByRole('menuitem', { name: 'Fold' }));
    expect(onCollapsedChange).toHaveBeenLastCalledWith(['a', 'c']);
    expect(column('A')).not.toHaveAttribute('data-collapsed');
    rerender(<KanbanBoard variant="board" columns={LOCKED} cards={[]} collapsedIds={['a', 'c']} onCollapsedChange={onCollapsedChange} />);
    await user.click(screen.getByRole('button', { name: 'Unfold column: A 0 cards' }));
    expect(onCollapsedChange).toHaveBeenLastCalledWith(['c']);
  });

  it('"Move to" moves a card, announces it and keeps focus on it; into a folded column, on its strip', async () => {
    const user = userEvent.setup();
    const onCardMove = vi.fn();
    render(<KanbanBoard columns={COLUMNS} cards={CARDS} onCardMove={onCardMove} moveControl canMove={(_c, _f, to) => to !== 'x'} />);
    await user.click(screen.getByRole('button', { name: 'Move to: Acme renewal' }));
    await user.click(screen.getByRole('menuitem', { name: 'Won' }));
    expect(onCardMove).toHaveBeenLastCalledWith(expect.objectContaining({ id: 'c1' }), 'lead', 'won', 2);
    expect(await screen.findByText('Acme renewal moved from Lead to Won')).toBeInTheDocument();
    await waitFor(() => expect(screen.getByText('Acme renewal').closest('[data-card-id]')).toHaveFocus());
    await user.click(screen.getByRole('button', { name: 'Move to: Acme renewal' }));
    await user.click(screen.getByRole('menuitem', { name: 'Lost' }));
    await waitFor(() => expect(screen.getByRole('button', { name: 'Unfold column: Lost' })).toHaveFocus());
  });

  it('a refused keyboard move keeps focus on the card', async () => {
    const user = userEvent.setup();
    render(<KanbanBoard columns={COLUMNS} cards={CARDS} onCardMove={async () => false} />);
    const card = () => screen.getByText('Acme renewal').closest('[data-card-id]') as HTMLElement;
    card().focus();
    await user.keyboard('{Alt>}{ArrowRight}{/Alt}');
    await waitFor(() => expect(card()).toHaveFocus());
    expect(within(column('Lead')).getByText('Acme renewal')).toBeInTheDocument();
  });

  it('height: the board has it and the columns stretch', () => {
    render(<KanbanBoard columns={COLUMNS} cards={CARDS} height={480} />);
    const board = screen.getByRole('application');
    expect(board).toHaveStyle({ height: '480px' });
    expect(board).toHaveClass('items-stretch');
  });
});
