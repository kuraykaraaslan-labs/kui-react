'use client';
import { useMemo } from 'react';
import { cn } from '@/libs/utils/cn';
import { Card } from '@/modules/ui/Card';
import { DataTable } from '@/modules/ui/Table/DataTable';
import type { Column } from '@/modules/ui/Table/types';
import { fillInsights } from '../insights/messages';
import type { TrafficVisit } from './types';
import { CountryName, PagePath, type TrafficCtx } from './parts';
import { CHANNEL_COLOR, trafficLabel, trafficPeople, visitSource, visitTech, type TrafficPerson } from './trafficReport';

type Ctx = Pick<TrafficCtx, 'fmt' | 'm' | 'siteUrl'>;
type PersonRow = TrafficPerson & Record<string, unknown>;

const Sub = ({ children }: { children: React.ReactNode }) => <span className="text-xs text-text-secondary">{children}</span>;

/** One visit in a visitor's details: when and from where, then its pages in order. */
function Visit({ v, fmt, m, siteUrl }: { v: TrafficVisit } & Ctx) {
  const facts = [
    fillInsights(m.visitArrived, { date: fmt.dateTime(v.startedAt) }),
    `${visitSource(m, v)}${v.refPath && v.refPath !== '/' ? v.refPath : ''}`,
    v.campaign && fillInsights(m.visitCampaign, { campaign: v.campaign }),
    v.returning && m.visitReturning,
  ].filter(Boolean);
  return (
    <div className="flex min-w-0 flex-col gap-2">
      <p className="break-words text-xs text-text-secondary">{facts.join(' · ')}</p>
      {v.pages.length > 0 && v.pages.length < v.views && <p className="text-xs text-text-secondary">{m.visitEarlier}</p>}
      <ol className="flex flex-col gap-2 border-s-2 border-border ps-3 text-sm" aria-label={m.visitSteps}>
        {v.pages.map((p, i) => (
          <li key={`${p.at}|${i}`} className="flex min-w-0 flex-col">
            <PagePath path={p.path} siteUrl={siteUrl} m={m} />
            <Sub>
              {[
                fmt.dateTime(p.at),
                p.notFound && m.visitMissing,
                v.active && i === v.pages.length - 1 && m.visitHere,
                // Active time and scroll arrive when the page is left or hidden: nothing to say before that.
                p.engagedSeconds > 0 && fillInsights(m.visitActive, { duration: fmt.duration(p.engagedSeconds) }),
                p.scroll > 0 && fillInsights(m.visitScroll, { share: fmt.share(p.scroll / 100) }),
                p.leftTo && fillInsights(m.wentTo, { site: p.leftTo }),
              ].filter(Boolean).join(' · ')}
            </Sub>
          </li>
        ))}
      </ol>
    </div>
  );
}

/**
 * TrafficVisitorsCard — the latest visitors one by one, a row per person: who (country and device), where from, the page
 * they entered by and the page they left by (with the other site they went on to) or are on now. A row opens to the
 * person's visits and their pages in order. Source, entry and exit are the latest visit's; pages and time add up.
 */
export function TrafficVisitorsCard({ visits, fmt, m, siteUrl }: { visits: TrafficVisit[] } & Ctx) {
  const rows = useMemo(() => trafficPeople(visits) as PersonRow[], [visits]);
  const country = (p: PersonRow) => fmt.country(p.latest.country, m.unknown);
  const columns: Column<PersonRow>[] = [
    {
      key: 'visitor', header: m.visitor, sortable: true, tdClass: 'min-w-[12rem] align-top',
      sortValue: country,
      searchValue: (p) => `${p.latest.country} ${country(p)} ${visitTech(m, p.latest)}`,
      render: (p) => (
        <span className="flex items-start gap-2">
          <span aria-hidden="true" className={cn('mt-1.5 inline-flex h-2 w-2 shrink-0 rounded-full', p.latest.active ? 'bg-success' : 'bg-text-disabled')} />
          <span className="flex min-w-0 flex-col">
            <CountryName code={p.latest.country} fmt={fmt} m={m} />
            <Sub>{visitTech(m, p.latest)}</Sub>
            {p.visits.length > 1 && <Sub>{fillInsights(m.visitCount, { count: fmt.int(p.visits.length) })}</Sub>}
          </span>
        </span>
      ),
    },
    {
      key: 'source', header: m.cameFrom, sortable: true, tdClass: 'min-w-[9rem] align-top',
      sortValue: (p) => visitSource(m, p.latest),
      searchValue: (p) => `${visitSource(m, p.latest)} ${trafficLabel(m, 'channel', p.latest.channel)}`,
      render: (p) => {
        const name = visitSource(m, p.latest);
        const channel = trafficLabel(m, 'channel', p.latest.channel);
        return (
          <span className="flex flex-col">
            <span className="inline-flex items-center gap-1.5">
              <span aria-hidden="true" className="inline-block h-2.5 w-2.5 shrink-0 rounded-sm" style={{ background: CHANNEL_COLOR[p.latest.channel] }} />
              <span className="break-words">{name}</span>
            </span>
            {channel !== name && <Sub>{channel}</Sub>}
          </span>
        );
      },
    },
    {
      key: 'entry', header: m.entryPage, sortable: true, tdClass: 'min-w-[9rem] align-top',
      sortValue: (p) => p.latest.landing,
      searchValue: (p) => p.latest.landing,
      render: (p) => <PagePath path={p.latest.landing} siteUrl={siteUrl} m={m} />,
    },
    {
      key: 'exit', header: m.exitPage, sortable: true, tdClass: 'min-w-[9rem] align-top',
      sortValue: (p) => p.latest.page,
      searchValue: (p) => `${p.latest.page} ${p.leftTo}`,
      render: (p) => (
        <span className="flex flex-col">
          <PagePath path={p.latest.page} siteUrl={siteUrl} m={m} />
          {p.latest.active && <Sub>{fillInsights(m.visitOnPage, { duration: fmt.duration(p.latest.onPageSeconds) })}</Sub>}
          {p.leftTo && <Sub>{fillInsights(m.wentTo, { site: p.leftTo })}</Sub>}
        </span>
      ),
    },
    { key: 'views', header: m.pagesOpened, align: 'right', sortable: true, searchable: false, tdClass: 'align-top', render: (p) => <span className="tabular-nums">{fmt.int(p.views)}</span> },
    { key: 'engagedSeconds', header: m.activeTime, align: 'right', sortable: true, searchable: false, tdClass: 'align-top', render: (p) => <span className="whitespace-nowrap tabular-nums">{fmt.duration(p.engagedSeconds)}</span> },
    {
      key: 'lastAt', header: m.lastSeen, align: 'right', sortable: true, searchable: false, tdClass: 'align-top',
      sortValue: (p) => Date.parse(p.latest.lastAt),
      render: (p) => <span className="whitespace-nowrap tabular-nums">{p.latest.active ? m.visitNow : fmt.dateTime(p.latest.lastAt)}</span>,
    },
  ];
  return (
    <Card title={m.visitsTitle} subtitle={m.visitsHint}>
      <DataTable<PersonRow>
        mode="paginated"
        className="overflow-x-auto"
        caption={m.visitsTitle}
        columns={columns}
        rows={rows}
        rowId={(p) => p.person}
        searchable
        pageSize={10}
        searchPlaceholder={m.searchPlaceholder}
        emptyMessage={m.visitsEmpty}
        expandOnRowClick
        renderExpanded={(p) => (
          <div className="flex flex-col gap-4 py-2">
            {p.visits.map((v) => <Visit key={v.id} v={v} fmt={fmt} m={m} siteUrl={siteUrl} />)}
          </div>
        )}
      />
    </Card>
  );
}
