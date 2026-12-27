'use client';
import { useState } from 'react';
import { InlineAlert } from '@/modules/app/InlineAlert';
import { PipelineBoard } from '@/modules/domains/crm/pipeline/PipelineBoard';
import { formatMoneyList } from '@/modules/domains/crm/format';
import { weightedForecast } from '@/modules/domains/crm/pipeline/pipeline';
import { confirmDialog, ConfirmHost } from '@/modules/ui/ConfirmDialog';
import type { CrmDeal, CrmStage } from '@/modules/domains/crm/types';
import { DEALS, DEMO_NOW, DEMO_TZ, STAGES } from '../crm.data';

export default function CrmPipelinePage() {
  const [stages, setStages] = useState<CrmStage[]>(STAGES);
  const [deals, setDeals] = useState<CrmDeal[]>(DEALS);
  const [notice, setNotice] = useState<string | null>(null);
  const stageName = (id: string) => stages.find((s) => s.id === id)?.name ?? id;
  const checkName = (name: string) => {
    if (!name) throw new Error('Give the stage a name.');
  };

  return (
    <>
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-lg font-semibold text-text-primary">Pipeline: Hardware</h2>
        <p className="text-sm text-text-secondary">Weighted forecast: {formatMoneyList(weightedForecast(stages, deals), 'en-US')}</p>
      </div>
      <div role="status">{notice && <InlineAlert variant="success" message={notice} />}</div>
      <PipelineBoard
        variant="board"
        height="44rem"
        searchable
        stages={stages}
        deals={deals}
        now={DEMO_NOW}
        timeZone={DEMO_TZ}
        locale="en-US"
        onDealMove={(deal, to, _index, extra) => {
          setDeals((all) => all.map((d) => (d.id === deal.id ? { ...d, stageId: to, idleDays: 0 } : d)));
          setNotice(`${deal.title} moved to ${stageName(to)}${extra.lostReason ? ` (reason: ${extra.lostReason})` : ''}.`);
        }}
        onDealPriorityChange={(deal, priority) => setDeals((all) => all.map((d) => (d.id === deal.id ? { ...d, priority } : d)))}
        onDealAdd={(stage, v) => {
          if (!v.title) throw new Error('Give the deal a title.');
          if (!v.company && !v.person && !v.email) throw new Error('Give a name, an e-mail or a company for the deal.');
          setDeals((all) => [
            { id: `d-${Date.now()}`, title: v.title, stageId: stage.id, value: { amount: Number(v.value) || 0, currency: 'EUR' }, company: v.company, person: v.person, idleDays: 0 },
            ...all,
          ]);
        }}
        onStageAdd={(name) => {
          checkName(name);
          setStages((all) => {
            const at = all.findIndex((s) => (s.kind ?? 'open') !== 'open');
            return [...all.slice(0, at), { id: `s-${Date.now()}`, name, probability: 50 }, ...all.slice(at)];
          });
        }}
        onStageRename={(stage, name) => {
          checkName(name);
          setStages((all) => all.map((s) => (s.id === stage.id ? { ...s, name } : s)));
        }}
        onStageReorder={(ids) => setStages((all) => ids.map((id) => all.find((s) => s.id === id)!))}
        onStageRemove={async (stage) => {
          if (deals.some((d) => d.stageId === stage.id)) throw new Error(`Move the deals out of ${stage.name} first.`);
          if (!(await confirmDialog({ title: 'Remove stage', message: `${stage.name} is removed from the pipeline.`, tone: 'danger', confirmLabel: 'Remove' }))) return;
          setStages((all) => all.filter((s) => s.id !== stage.id));
        }}
      />
      <ConfirmHost />
    </>
  );
}
