# PipelineBoard

- **id:** `crm-pipeline-board`
- **layer:** domain
- **category:** Domain
- **filePath:** `modules/domains/crm/pipeline/PipelineBoard.tsx`
- **status:** stable
- **since:** 2026-12

Deals in stages on the KanbanBoard: drag or Alt + Left / Right, totals and weighted totals per currency, a lost move asks for the reason. `variant="board"` is the full pipeline screen: stages that scroll under their headers, a bar of next activities that filters its stage, folding, search, and (each with its callback) quick add, priority stars and stage editing.

## Variants

### With owner and idle filters

```tsx
<PipelineBoard stages={stages} deals={deals} onDealMove={move} onDealOpen={open} />
```

### Board only

```tsx
<PipelineBoard stages={stages} deals={deals} hideFilters onDealMove={move} />
```

### Full board: next activities, folding, quick add, stage editing

```tsx
<PipelineBoard
  variant="board"
  height="calc(100dvh - 12rem)"      // stages scroll on their own under their headers
  searchable
  stages={stages}
  deals={deals}                       // priority, quote, nextActivity: { kind, subject, dueAt }
  now={serverNow}                     // overdue / today of the next activities
  foldedStageIds={folded}             // optional: without it the board keeps it, lost starts folded
  onFoldedStagesChange={remember}
  onDealMove={move}
  onDealPriorityChange={(deal, priority) => api.setPriority(deal.id, priority)}
  onDealAdd={async (stage, values) => { await api.addDeal(stage.id, values); }}  // a rejection's message shows in the form
  onStageAdd={(name) => api.addStage(name)}
  onStageRename={(stage, name) => api.renameStage(stage.id, name)}
  onStageReorder={(ids) => api.orderStages(ids)}
  onStageRemove={(stage) => api.removeStage(stage.id)}   // a rejection's message shows over the board
/>
```

## Full source

```tsx
import { PipelineBoard } from '@/modules/domains/crm';
<PipelineBoard stages={stages} deals={deals} onDealMove={move} />
```
