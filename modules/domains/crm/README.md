# modules/domains/crm

CRM domain: the memory of people and companies. Records with an owner, tags and key facts; the timeline of activities
and of events other plugins write; leads and deals in pipelines; tasks and their due dates; merging duplicates;
segments; the consent ledger; service cases and code cases (a case's checklist, a partner's case rate); the report cards; and the partner portal's "My customers". Generic: no
product, site or company name; every text comes in through `messages` (and `kindLabels`, `operatorLabels`) with English
defaults. These are admin screens: kui-wordpress-saas `kui-crm` ports them to WordPress admin pages and mirrors the
markup, the `crm-*` root classes and the `data-part` / `data-*` hooks.

## Subdirectories

```
record/      RecordHeader
activity/    ActivityTimeline, ActivityComposer, TaskList, DueCalendar, activityKinds (icon, tone, label per kind)
pipeline/    PipelineBoard, DealCard, ActivityBar (internal), pipeline.ts (stage totals, weighted forecast, rotting, next
             activity state, search, quote status tones)
lead/        LeadCard, leadSla
merge/       MergeDialog, merge.ts (default choice, preview, conflicts)
segment/     SegmentBuilder, segment.ts (operators per field type, validate, describe, match)
consent/     ConsentList, consent.ts (latest row per channel and purpose; channels: e-mail, SMS, call, WhatsApp)
case/        CaseThread, CaseChecklist (caseChecklistState), CaseRateCard (caseRate)
dashboard/   CrmDashboard
partner/     PartnerCustomerList
format.ts    text, date, money (per currency, never summed across currencies), due state and hours helpers
types.ts     Zod schemas and types
```

## Rules the parts keep

- **Lists are the kui `DataTable`** (search, sortable columns, paging, filters for the categorical fields): TaskList,
  the consent ledger, PartnerCustomerList. Boards and timelines use their own kui parts (KanbanBoard, Timeline,
  ChatThread, Calendar).
- **Every confirmation is the kui `ConfirmDialog`**: deleting a task, the lost reason on the board, the irreversible
  merge (with an acknowledgement), a staff consent entry (with the required "how"), a partner removing a customer.
- **Editors save on their button only**: ActivityComposer (Save note, Send e-mail …), SegmentBuilder (Save segment /
  Discard changes), CaseThread (Send reply, Apply for the status). No autosave.
- **No tab rows**: the composer's kinds and the case's reply / internal note are segmented controls (`ButtonGroup`).
- **Times are judged against the server's `now`** (prop), never the browser clock: due states, lead and case SLAs,
  deal protection.
- **Logical CSS properties** (`ms-`, `ps-`, `start-`, `text-start`) so the parts read right in RTL; theme tokens only.

## Partner scope (owner RD-13 … RD-16)

A partner (distributor) sees only the records it added: the server scopes the data, and `PartnerCustomerList` takes
partner-scoped `PartnerCustomer` rows that carry no staff field (owner, notes, other partners). A partner's "Remove from
my list" hides the record for that partner only; staff still see it, and `RecordHeader` shows "Removed by <partner>"
from `record.removedByPartner` (pass `removedBadge={null}` on any partner view).

## Code cases

A partner (distributor) that buys codes opens a **case** for the installation each used code went into: the customer,
the location, system and device photos, the invoice, serials. Nothing is mandatory and nothing is locked; the case is
"complete" when every item that counts is there. The word is **Case** in every default text (and the ports keep it).

**`CaseChecklist`** (`case/CaseChecklist.tsx`): the items of one case, beside the partner's form or on a case screen.

- Props: `items: CrmCaseItem[]`, `onItemAction?(item)`, `headingLevel` (2 / 3 / 4, default 3), `hideTitle`, `messages`,
  plus any section attribute.
- `CrmCaseItem`: `id`, `label`, `state` (`done` | `missing` | `optional`; an optional item that is there is `done`),
  `counts?` (default: `done` and `missing` count, `optional` does not; `true` makes an optional item count, `false`
  leaves a done optional item out), `countLabel?` ("3 photos", the host's plural), `hint?`, `action?: { label, href? }`
  (a link with `href`, else a button calling `onItemAction`; its accessible name is "{action} {item}", "Add Invoice").
- Shows a row per item with an icon and the state in words, a completeness bar (done of the items that count), and the
  summary as a polite live region: "Case complete", or "Case open" and "Missing: {items}" (empty, with the `empty`
  text below, when there are no items).
- `caseChecklistState(items)` → `{ state: 'complete' | 'open', total, done, percent, missing }`: percent rounded down
  (100 only when complete); no item that counts reads complete. `caseItemCounts(item)` is the counting rule.
- Hooks: root `crm-case-checklist` with `data-state` (`complete` | `open`, `empty` when there are no items); `data-part` `summary`, `missing`, `progress`, `items`, `item`
  (`data-item`, `data-item-state`, `data-counts`), `count`, `hint`, `item-state`, `item-action`, `empty`.
- Messages (`DEFAULT_CASE_CHECKLIST_MESSAGES`): `title` "Case checklist", `items`, `done`, `missing`, `optional`,
  `complete` "Case complete", `open` "Case open", `missingList` "Missing: {items}", `listSeparator` ", ", `progress`
  "{done} of {total} items done" (`{percent}` too), `itemAction` "{action} {item}", `empty`.

**`CaseRateCard`** (`case/CaseRateCard.tsx`): one partner's figures, staff only (a company record's card, a report).

- Props: `figures: CrmCaseRateFigures` (`bought`, `used`, `withCase`, `complete`, `cases?`, `openFlags?`), `partner?`
  (in the title), `period?`, `flagsHref?` (the open-flags line becomes a link when there are flags), `casesHref?` (a
  "Show the cases" link), `headingLevel`, `locale` (number format), `messages`, plus any section attribute.
- Shows codes bought, used, used with a case and cases complete ("5 of 7" when `cases` is given) on `StatCard` tiles,
  the case rate as a figure with a `Progress` meter and the numbers in words ("9 of 12 used codes have a case (3
  without)"), "—" and no meter when no code is used, and the open flags ("No open flags", "1 open flag", "{count} open
  flags"). Figures only: no ranking, no colour verdict; a flag or a low rate changes nothing by itself.
- `caseRate(used, withCase)` → whole percent rounded down, or `null` when nothing is used; `withCase` above `used` reads
  as `used`.
- Hooks: root `crm-case-rate-card` with `data-state` (`ready` | `empty`); `data-part` `header`, `period`, `figures`
  (`data-figure` `bought` | `used` | `with-case` | `complete`), `rate`, `rate-value`, `rate-line`, `flags`
  (`data-count`), `cases-link`.
- Messages (`DEFAULT_CASE_RATE_CARD_MESSAGES`): `title` "Code cases", `titleFor` "Code cases: {partner}", `figures`,
  `bought`, `used`, `withCase`, `complete`, `completeOf` "{complete} of {cases}", `rate` "Case rate", `ratePercent`
  "{rate} %", `noRate` "—", `rateLine` (`{rate}`, `{withCase}`, `{used}`, `{without}`), `noneUsed`, `flagsNone`,
  `flagsOne`, `flagsMany` "{count} open flags", `showCases`.

## Pipeline moves

`PipelineBoard` moves a deal by drag or by Alt + Left / Right (announced). The board moves the card at once and calls
`onDealMove(deal, toStageId, index, { lostReason? })`; returning or resolving `false`, or throwing, puts it back. A move
into a `lost` stage asks for the reason first; cancelling puts the deal back without calling the host.

## The full pipeline board

`<PipelineBoard variant="board">` is the pipeline screen (brought back from the WordPress port); without `variant` the
board looks and works as it did. Every control below shows only when its callback is given.

- `height` (px or CSS length): the whole section, filters included; each stage scrolls under its header.
- Header: name, probability, total, count, weighted total, and (with `now`) the bar of next activities: overdue, today,
  planned, nothing planned. A part of it shows only those deals of its stage; pressed again, all. `dealActivityState`
  goes by calendar day in `timeZone`. The owner and idle filters change the totals; the search (`searchable`) and the
  bar only hide cards.
- Folding from the stage's menu; lost stages start folded. `foldedStageIds` + `onFoldedStagesChange` to control or
  remember it.
- `onDealAdd(stage, values)`: "+" on open stages, a form with `quickAddFields`. Values are trimmed text; the host checks
  them and adds the deal to `deals`.
- `onStageAdd(name)`, `onStageRename(stage, name)`, `onStageReorder(stageIds, stage)`, `onStageRemove(stage)` on open
  stages, `stageMenuItems(stage)` for more entries. The host confirms a removal (`ConfirmDialog`).
- A refusal is `false`, a throw or a rejection; an `Error`'s message is shown, in the form for an add or a rename, over
  the board for a move of a stage or a removal.
- `onDealPriorityChange(deal, 0..3)`: the priority stars. `moveControl`: "Move to" on a card, on touch screens.
- Texts: `messages` (board), `dealCardMessages`, `dealCardLabels` (activity kinds, quote statuses), and the labels of
  `quickAddFields`.

## Parity

React-only by design, no kui-ejs or KUInative counterpart. The WordPress admin (kui-wordpress-saas `kui-crm`, plan
`docs/plans/kui-crm.md` there) ports it; keep the statuses, the segment operators and the consent rule in step with its
pure PHP classes.

See [/AGENTS.md](../../../AGENTS.md).
