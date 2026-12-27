'use client';
import { useId, useMemo, useRef, useState } from 'react';
import { cn } from '@/libs/utils/cn';
import {
  KanbanBoard, type KanbanActionResult, type KanbanCard, type KanbanColumn, type KanbanQuickField, type KanbanVariant,
} from '@/modules/app/KanbanBoard';
import { Badge } from '@/modules/ui/Badge';
import { Checkbox } from '@/modules/ui/Checkbox';
import { ConfirmDialog } from '@/modules/ui/ConfirmDialog';
import type { DropdownItem } from '@/modules/ui/DropdownMenu';
import { SearchBar } from '@/modules/ui/SearchBar';
import { Select } from '@/modules/ui/Select';
import { fillCrmText, formatMoneyList } from '../format';
import { ActivityBar } from './ActivityBar';
import { DealCard, type DealCardMessages, type DealCardProps } from './DealCard';
import { dealActivityState, isRotting, matchesDeal, pipelineTotals, type CrmDealActivityState } from './pipeline';
import type { CrmDeal, CrmStage } from '../types';

export type PipelineBoardMessages = {
  board: string;
  /** `{count}` */
  deals: string;
  /** `{total}` */
  total: string;
  /** `{total}` */
  weighted: string;
  won: string;
  lost: string;
  empty: string;
  owner: string;
  allOwners: string;
  rottingOnly: string;
  lostTitle: string;
  /** `{deal}`, `{stage}` */
  lostMessage: string;
  lostReason: string;
  markLost: string;
  cancel: string;
  /** Screen-reader hint on every card. */
  keyboardHint: string;
  /** `{deal}`, `{from}`, `{to}` */
  moved: string;
  /** Exactly one deal, in the `board` variant; `{count}` */
  deal: string;
  /** `{probability}` */
  probability: string;
  /** A stage whose deals the search or the bar hides. */
  noMatch: string;
  search: string;
  clearSearch: string;
  /** Name of the bar of next activities. */
  activities: string;
  overdue: string;
  today: string;
  planned: string;
  nonePlanned: string;
  /** A part of the bar: `{state}`, `{count}` */
  activityCount: string;
  /** `{stage}` */
  stageOptions: string;
  fold: string;
  unfold: string;
  rename: string;
  moveLeft: string;
  moveRight: string;
  remove: string;
  addStage: string;
  stageName: string;
  /** `{stage}`, `{position}`, `{total}` */
  stageMoved: string;
  /** `{stage}` */
  addDealTo: string;
  /** `{deal}` */
  dealAdded: string;
  moveTo: string;
  /** `{deal}` */
  moveDealTo: string;
  add: string;
  save: string;
  /** An action refused without words of its own. */
  actionFailed: string;
};

export const DEFAULT_PIPELINE_BOARD_MESSAGES: PipelineBoardMessages = {
  board: 'Pipeline',
  deals: '{count} deals',
  total: 'Total {total}',
  weighted: 'Weighted {total}',
  won: 'Won',
  lost: 'Lost',
  empty: 'Drop a deal here',
  owner: 'Owner',
  allOwners: 'All owners',
  rottingOnly: 'Idle too long only',
  lostTitle: 'Mark deal lost',
  lostMessage: '{deal} moves to {stage}. Its quote request is closed as lost.',
  lostReason: 'Reason',
  markLost: 'Mark lost',
  cancel: 'Cancel',
  keyboardHint: 'Alt + Left or Right moves the deal to another stage',
  moved: '{deal} moved from {from} to {to}',
  deal: '{count} deal',
  probability: '{probability} %',
  noMatch: 'No deal fits here',
  search: 'Search the board',
  clearSearch: 'Clear search',
  activities: 'Next activities',
  overdue: 'Overdue',
  today: 'Today',
  planned: 'Planned',
  nonePlanned: 'Nothing planned',
  activityCount: '{state}: {count}',
  stageOptions: 'Options of {stage}',
  fold: 'Fold',
  unfold: 'Unfold',
  rename: 'Rename',
  moveLeft: 'Move left',
  moveRight: 'Move right',
  remove: 'Remove',
  addStage: 'Add stage',
  stageName: 'Stage name',
  stageMoved: '{stage} is now stage {position} of {total}',
  addDealTo: 'Add a deal to {stage}',
  dealAdded: '{deal} is added',
  moveTo: 'Move to',
  moveDealTo: 'Move to: {deal}',
  add: 'Add',
  save: 'Save',
  actionFailed: 'That did not work. Try again.',
};

/** A field of the quick add form. `name` is the key in the values `onDealAdd` gets. */
export type PipelineQuickAddField = KanbanQuickField;
/** The quick add form's texts, trimmed and as typed (`value` too: the host reads the number in its locale). */
export type PipelineQuickAddValues = Record<string, string>;

export const DEFAULT_QUICK_ADD_FIELDS: PipelineQuickAddField[] = [
  { name: 'title', label: 'Deal title' },
  { name: 'company', label: 'Company' },
  { name: 'person', label: 'Contact name' },
  { name: 'email', label: 'E-mail', type: 'email', maxLength: 190 },
  { name: 'value', label: 'Value', inputMode: 'decimal', maxLength: 20 },
];

export type PipelineMoveExtra = { lostReason?: string };

export type PipelineBoardProps = {
  stages: CrmStage[];
  deals: CrmDeal[];
  /**
   * After a drag or Alt + arrow move (optimistic). Return / resolve `false` or throw to put the deal back. A move to a
   * `lost` stage asks for a reason first (ConfirmDialog); cancelling puts the deal back without calling this.
   */
  onDealMove?: (deal: CrmDeal, toStageId: string, index: number, extra: PipelineMoveExtra) => Promise<void | boolean> | void | boolean;
  /** Blocks a drop (a stage's required fields missing). */
  canMove?: (deal: CrmDeal, fromStageId: string, toStageId: string) => boolean;
  /** Click or Enter on a card. */
  onDealOpen?: (deal: CrmDeal) => void;
  /** Order inside a stage carries meaning (default false: deals only move between stages). */
  reorderWithinStage?: boolean;
  /** Hides the filter row (search, owner, idle). */
  hideFilters?: boolean;
  /**
   * `board`: the full pipeline screen. A stage's header has its name, probability, total, count, weighted total and the
   * bar of next activities (with `now`); folding is in its menu and lost stages start folded; cards are the DealCard's
   * `board` variant; on a phone a stage fills 85 % of the screen and snaps, and cards get "Move to". Default `default`.
   */
  variant?: KanbanVariant;
  /** The height of the whole section, filters included (px or a CSS length): stages scroll on their own under their headers. */
  height?: number | string;
  /** The server's "now", for the next activities (overdue / today, by calendar day in `timeZone`). Without it: no bar, no colour. */
  now?: string | Date | number;
  timeZone?: string;
  /** Default: shown in the `board` variant when `now` is given. */
  activityBar?: boolean;
  /** A search box over the cards on the board (title, company, contact, owner, quote, activity, tags). Totals stay. */
  searchable?: boolean;
  /** Controlled folding. Without it the board keeps it itself; in the `board` variant lost stages start folded. */
  foldedStageIds?: readonly string[];
  /** Every fold and unfold, with all folded stages after it (to remember them). */
  onFoldedStagesChange?: (stageIds: string[]) => void;
  /**
   * Stage editing; each control shows only with its callback, and only on open stages (won and lost stay). Return `false`,
   * throw or reject to refuse: an error's message is shown in the form, or over the board for a move or a removal.
   * The board waits for the host's new `stages`.
   */
  onStageAdd?: (name: string) => KanbanActionResult;
  onStageRename?: (stage: CrmStage, name: string) => KanbanActionResult;
  /** From the menu or by dragging a header. Every stage id, in the new order. */
  onStageReorder?: (stageIds: string[], stage: CrmStage) => KanbanActionResult;
  /** The host confirms (ConfirmDialog), or refuses when deals are left in it. */
  onStageRemove?: (stage: CrmStage) => KanbanActionResult;
  /** More entries for a stage's menu ("Stage settings"). */
  stageMenuItems?: (stage: CrmStage) => DropdownItem[];
  /** A "+" on open stages with a quick add form. The host checks the values and adds the deal to `deals`; refuse as above. */
  onDealAdd?: (stage: CrmStage, values: PipelineQuickAddValues) => KanbanActionResult;
  /** The quick add form's fields (their labels are the texts to translate). Default `DEFAULT_QUICK_ADD_FIELDS`. */
  quickAddFields?: PipelineQuickAddField[];
  /** Makes the priority stars of open deals buttons. The host sends the changed deal. */
  onDealPriorityChange?: (deal: CrmDeal, priority: number) => void;
  /** "Move to" on each card on a touch screen. Default: in the `board` variant. */
  moveControl?: boolean;
  locale?: string;
  messages?: Partial<PipelineBoardMessages>;
  dealCardMessages?: Partial<DealCardMessages>;
  /** Translated names of activity kinds and quote statuses on the cards. */
  dealCardLabels?: Pick<DealCardProps, 'kindLabels' | 'quoteStatusLabels'>;
  className?: string;
};

/**
 * PipelineBoard — deals in stages on the app KanbanBoard: drag between stages, or Alt + Left / Right from the
 * keyboard (announced). Each stage shows its count, total and weighted total per currency; won and lost stages are
 * marked. A move to a lost stage asks for the reason in the ConfirmDialog. Filters: owner and "idle too long".
 * `variant="board"` is the full screen: scrolling stages, the bar of next activities, folding, stage editing, quick add.
 */
export function PipelineBoard({
  stages,
  deals,
  onDealMove,
  canMove,
  onDealOpen,
  reorderWithinStage = false,
  hideFilters = false,
  variant = 'default',
  height,
  now,
  timeZone,
  activityBar,
  searchable = false,
  foldedStageIds,
  onFoldedStagesChange,
  onStageAdd,
  onStageRename,
  onStageReorder,
  onStageRemove,
  stageMenuItems,
  onDealAdd,
  quickAddFields = DEFAULT_QUICK_ADD_FIELDS,
  onDealPriorityChange,
  moveControl,
  locale = 'en-US',
  messages,
  dealCardMessages,
  dealCardLabels,
  className,
}: PipelineBoardProps) {
  const m = { ...DEFAULT_PIPELINE_BOARD_MESSAGES, ...messages };
  const uid = useId();
  const board = variant === 'board';
  const withBar = (activityBar ?? board) && now !== undefined;
  const [search, setSearch] = useState('');
  /** The part of the bar pressed in each stage. */
  const [picked, setPicked] = useState<Record<string, CrmDealActivityState | null>>({});
  const [owner, setOwner] = useState('');
  const [rottingOnly, setRottingOnly] = useState(false);
  const [lostAsk, setLostAsk] = useState<{ deal: CrmDeal; stage: CrmStage } | null>(null);
  const resolver = useRef<((reason: string | null) => void) | null>(null);

  const stageById = useMemo(() => new Map(stages.map((s) => [s.id, s])), [stages]);
  const owners = useMemo(
    () => Array.from(new Map(deals.filter((d) => d.owner).map((d) => [d.owner!.id, d.owner!.name]))),
    [deals],
  );

  // The owner and idle filters choose the deals the totals are about; the search and the bar only hide cards.
  const inScope = useMemo(
    () => deals.filter((d) => (!owner || d.owner?.id === owner) && (!rottingOnly || isRotting(d, stageById.get(d.stageId)))),
    [deals, owner, rottingOnly, stageById],
  );
  const totals = pipelineTotals(stages, inScope);

  const counts = useMemo(() => {
    const out = new Map<string, Record<CrmDealActivityState, number>>();
    for (const s of stages) out.set(s.id, { overdue: 0, today: 0, planned: 0, none: 0 });
    if (withBar) for (const d of inScope) {
      const of = out.get(d.stageId);
      if (of) of[dealActivityState(d, now, timeZone)] += 1;
    }
    return out;
  }, [stages, inScope, withBar, now, timeZone]);

  // Kept while nothing they come from changes: new cards replace the board's optimistic copy of a move under way.
  const cards = useMemo<KanbanCard<CrmDeal>[]>(() => {
    const fits = (d: CrmDeal) => {
      if (searchable && !matchesDeal(d, search, locale)) return false;
      const want = picked[d.stageId];
      // A pressed part whose last deal has gone is no filter any more.
      if (!withBar || !want || !counts.get(d.stageId)?.[want]) return true;
      return dealActivityState(d, now, timeZone) === want;
    };
    return inScope.filter(fits).map((d) => ({
      id: d.id,
      columnId: d.stageId,
      title: d.title,
      tone: board && isRotting(d, stageById.get(d.stageId)) ? 'warning' : undefined,
      data: d,
    }));
  }, [inScope, searchable, search, locale, picked, withBar, counts, now, timeZone, board, stageById]);
  const visible = new Map<string, number>();
  for (const c of cards) visible.set(c.columnId, (visible.get(c.columnId) ?? 0) + 1);

  const stateNames: Record<CrmDealActivityState, string> = {
    overdue: m.overdue, today: m.today, planned: m.planned, none: m.nonePlanned,
  };

  const columns: KanbanColumn<CrmDeal>[] = stages.map((stage, i) => {
    const t = totals[i];
    const kind = stage.kind ?? 'open';
    const open = kind === 'open';
    const count = fillCrmText(board && t.count === 1 ? m.deal : m.deals, { count: t.count });
    const shared = {
      id: stage.id,
      locked: !open,
      addable: open,
      menuItems: stageMenuItems?.(stage),
      emptyText: t.count > 0 && !visible.get(stage.id) ? m.noMatch : undefined,
    };
    const bar = withBar && open && (
      <ActivityBar
        counts={counts.get(stage.id)!}
        value={picked[stage.id] && counts.get(stage.id)?.[picked[stage.id]!] ? picked[stage.id]! : null}
        onChange={(next) => setPicked((all) => ({ ...all, [stage.id]: next }))}
        label={m.activities}
        partLabel={(state, n) => fillCrmText(m.activityCount, { state: stateNames[state], count: n })}
      />
    );
    const weighted = open && (
      <span className={cn('w-full', !board && 'text-text-secondary')}>{fillCrmText(m.weighted, { total: formatMoneyList(t.weighted, locale) })}</span>
    );

    if (board) {
      return {
        ...shared,
        title: stage.name,
        meta: open ? fillCrmText(m.probability, { probability: stage.probability }) : undefined,
        color: kind === 'won' ? 'var(--success)' : kind === 'lost' ? 'var(--error)' : undefined,
        collapsed: kind === 'lost',
        countText: count,
        summary: (
          <span className="grid gap-2">
            {bar}
            <span className="flex flex-wrap items-baseline gap-x-2 text-xs" data-part="stage-totals">
              <span className="flex-auto text-sm font-semibold tabular-nums text-text-primary">{formatMoneyList(t.total, locale)}</span>
              <span>{count}</span>
              {weighted}
            </span>
          </span>
        ),
      };
    }
    return {
      ...shared,
      title: open ? `${stage.name} · ${stage.probability} %` : stage.name,
      badge: kind === 'won' ? <Badge variant="success" size="sm">{m.won}</Badge> : kind === 'lost' ? <Badge variant="error" size="sm">{m.lost}</Badge> : undefined,
      summary: (
        <>
          {bar && <div className="py-2">{bar}</div>}
          <span className="flex flex-col gap-0.5 text-xs" data-part="stage-totals">
            <span className="text-text-secondary">{count}</span>
            <span className="font-medium text-text-primary">{fillCrmText(m.total, { total: formatMoneyList(t.total, locale) })}</span>
            {weighted}
          </span>
        </>
      ),
    };
  });

  function askLost(deal: CrmDeal, stage: CrmStage): Promise<string | null> {
    return new Promise((resolve) => {
      resolver.current = resolve;
      setLostAsk({ deal, stage });
    });
  }

  function settleLost(reason: string | null) {
    resolver.current?.(reason);
    resolver.current = null;
    setLostAsk(null);
  }

  async function handleMove(card: KanbanCard<CrmDeal>, _from: string, to: string, index: number) {
    const deal = card.data!;
    const stage = stageById.get(to);
    let extra: PipelineMoveExtra = {};
    if (stage && (stage.kind ?? 'open') === 'lost' && deal.stageId !== to) {
      const reason = await askLost(deal, stage);
      if (reason === null) return false;
      extra = { lostReason: reason };
    }
    if (!onDealMove) return undefined;
    return onDealMove(deal, to, index, extra);
  }

  return (
    <section
      aria-label={m.board}
      className={cn('crm-pipeline-board', height === undefined ? 'space-y-3' : 'flex flex-col gap-3', className)}
      style={height === undefined ? undefined : { height }}
      data-variant={variant}
    >
      {!hideFilters && (searchable || owners.length > 1 || stages.some((s) => s.rottingDays)) && (
        <div className="flex flex-wrap items-end gap-4" data-part="filters">
          {searchable && (
            <SearchBar
              id={`${uid}-search`}
              label={m.search}
              placeholder={m.search}
              clearLabel={m.clearSearch}
              value={search}
              onChange={setSearch}
              className="w-60 max-w-full"
            />
          )}
          {owners.length > 1 && (
            <Select
              id={`${uid}-owner`}
              label={m.owner}
              hideLabel={board}
              value={owner}
              onChange={(e) => setOwner(e.target.value)}
              options={[{ value: '', label: m.allOwners }, ...owners.map(([value, label]) => ({ value, label }))]}
              className="w-56"
            />
          )}
          {stages.some((s) => s.rottingDays) && (
            <Checkbox
              id={`${uid}-rotting`}
              label={m.rottingOnly}
              checked={rottingOnly}
              onChange={(e) => setRottingOnly(e.target.checked)}
              className="pb-2"
            />
          )}
        </div>
      )}
      <KanbanBoard<CrmDeal>
        ariaLabel={m.board}
        columns={columns}
        cards={cards}
        reorderWithinColumn={reorderWithinStage}
        collapsible
        variant={variant}
        height={height === undefined ? undefined : '100%'}
        className={height === undefined ? undefined : 'min-h-0 flex-1'}
        collapsedIds={foldedStageIds}
        onCollapsedChange={onFoldedStagesChange}
        onColumnAdd={onStageAdd}
        onColumnRename={onStageRename ? (c, name) => onStageRename(stageById.get(c.id)!, name) : undefined}
        onColumnRemove={onStageRemove ? (c) => onStageRemove(stageById.get(c.id)!) : undefined}
        onColumnReorder={onStageReorder ? (ids, id) => onStageReorder(ids, stageById.get(id)!) : undefined}
        onCardAdd={onDealAdd ? (c, values) => onDealAdd(stageById.get(c.id)!, values) : undefined}
        cardFields={quickAddFields}
        moveControl={moveControl ?? board}
        canMove={canMove ? (c, from, to) => canMove(c.data!, from, to) : undefined}
        onCardMove={handleMove}
        onCardClick={onDealOpen ? (c) => onDealOpen(c.data!) : undefined}
        renderCard={(c, { moveControl: moveTo }) => {
          const stage = stageById.get(c.columnId);
          return (
            <DealCard
              deal={c.data!}
              stage={stage}
              variant={variant}
              now={now}
              timeZone={timeZone}
              onPriorityChange={(stage?.kind ?? 'open') === 'open' ? onDealPriorityChange : undefined}
              footer={moveTo}
              locale={locale}
              messages={dealCardMessages}
              {...dealCardLabels}
            />
          );
        }}
        messages={{
          emptyColumn: m.empty,
          cardKeyboardHint: m.keyboardHint,
          moveAnnouncement: (deal, from, to) => fillCrmText(m.moved, { deal, from, to }),
          columnOptions: fillCrmText(m.stageOptions, { stage: '{title}' }),
          foldColumn: m.fold,
          unfoldColumn: m.unfold,
          ...(board ? { expandColumn: m.unfold } : {}),
          renameColumn: m.rename,
          moveColumnLeft: m.moveLeft,
          moveColumnRight: m.moveRight,
          removeColumn: m.remove,
          addColumn: m.addStage,
          columnName: m.stageName,
          columnMoved: fillCrmText(m.stageMoved, { stage: '{title}' }),
          addCardTo: fillCrmText(m.addDealTo, { stage: '{title}' }),
          cardAdded: fillCrmText(m.dealAdded, { deal: '{title}' }),
          moveTo: m.moveTo,
          moveCardTo: fillCrmText(m.moveDealTo, { deal: '{title}' }),
          add: m.add,
          save: m.save,
          cancel: m.cancel,
          actionFailed: m.actionFailed,
        }}
      />
      <ConfirmDialog
        open={lostAsk !== null}
        tone="warning"
        title={m.lostTitle}
        message={lostAsk ? fillCrmText(m.lostMessage, { deal: lostAsk.deal.title, stage: lostAsk.stage.name }) : undefined}
        input={{ kind: 'text', label: m.lostReason, required: true }}
        confirmLabel={m.markLost}
        cancelLabel={m.cancel}
        onConfirm={({ value }) => settleLost(value)}
        onCancel={() => settleLost(null)}
      />
    </section>
  );
}

