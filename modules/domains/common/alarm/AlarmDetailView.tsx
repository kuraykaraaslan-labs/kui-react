'use client';
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { IconDefinition } from '@fortawesome/fontawesome-svg-core';
import { Drawer } from '@/modules/ui/Drawer';
import { SkeletonText } from '@/modules/ui/Skeleton';
import { Button } from '@/modules/ui/Button';
import { Callout } from '@/modules/ui/Callout';
import { DescriptionList } from '@/modules/ui/DescriptionList';
import { cn } from '@/libs/utils/cn';
import { fill, formatDateTime } from '../format';
import { useAlarmApi, useAlarmCapabilities, useAlarmLiveOrPoll, useAlarmNotify } from './AlarmAdapterProvider';
import { useAlarmText } from './AlarmText';
import { AlarmDetailHeader } from './AlarmDetailHeader';
import { AlarmEventTimeline } from './AlarmEventTimeline';
import { compareMarks, markOf } from './alarm-marks';
import { actionFailedText, unchangedText } from './alarm-results';
import { errorMessage, type Alarm, type AlarmEvent, type AlarmStatus } from './types';

/**
 * AlarmDetailView — one alarm, whatever raised it (NB docs/concepts/alarm 03), read through the alarm adapter: the header with real
 * actions (acknowledge and clear, with an optional note; optimistic, rolled back with a toast when the server refuses or the alarm
 * changed meanwhile) and its assignee, the timeline with a note box, a runbook drawer when the source keeps runbooks (its text, else
 * general steps) and a "Related" panel: what it is about (the source, linked) and the source's own facts. It follows the alarm on the
 * adapter's live topic (its originator's) and re-reads every 30 s without one. Actions and the note box show only with their
 * capabilities.
 *
 * A live event moves the alarm forward only (an older one is ignored) and keeps what it does not carry: the runbook, the facts, the
 * message, the source's name. A snapshot after a reconnect reads the alarm again; a re-read that fails keeps what is shown and says how
 * old it is, with a retry. An action's outcome is told from the host's answer (why nothing changed, or the status read again). A note the
 * host took empties the box even when the timeline cannot be read again (it says the note may not show yet). Capabilities that could
 * not be read say so with a retry. `onNavigate` opens the source and fact links in the host's router (NB 41-ui-fixes/24 1.7, 1.8, 1.12,
 * 1.14, 1.18).
 */

/** The alarm after a live event: the event's fields over what is held, but never what an event does not carry (runbook, facts, message). */
export function mergeLiveAlarm(cur: Alarm, live: Alarm): Alarm {
  return {
    ...cur,
    ...live,
    runbook: live.runbook ?? cur.runbook,
    facts: cur.facts?.length ? cur.facts : live.facts,
    message: live.message ?? cur.message,
    sourceName: live.sourceName ?? cur.sourceName,
    sourceHref: live.sourceHref ?? cur.sourceHref,
    sourceLabel: live.sourceLabel ?? cur.sourceLabel,
  };
}

export type AlarmDetailViewProps = {
  alarmId: string;
  /** Opens a link (the source, a fact) in the host's router on a plain click; without it the links navigate as links. */
  onNavigate?: (href: string) => void;
  /** The icon of what the alarm is about, in the header (a device's chip, a work centre's gear). */
  sourceIcon?: IconDefinition;
  /** The host's own header items for an alarm (each a `<div>` with a `<dt>` and a `<dd>`): a fact it shows up there, for one. */
  headerMeta?: (alarm: Alarm) => React.ReactNode;
  now?: number;
  className?: string;
};

export function AlarmDetailView({ alarmId, onNavigate, sourceIcon, headerMeta, now, className }: AlarmDetailViewProps) {
  const api = useAlarmApi();
  const caps = useAlarmCapabilities();
  const notify = useAlarmNotify();
  const { m, locale, timeZone } = useAlarmText();
  const [alarm, setAlarm] = useState<Alarm | null>(null);
  const [events, setEvents] = useState<AlarmEvent[]>([]);
  const [error, setError] = useState<string | null>(null);
  /** When the shown alarm was last read (the stale notice names it). */
  const [readAt, setReadAt] = useState<number | null>(null);
  const [runbookOpen, setRunbookOpen] = useState(false);
  const alarmRef = useRef<Alarm | null>(null);
  // with the drawing, not after it: a click on the button just drawn must find the alarm
  useLayoutEffect(() => { alarmRef.current = alarm; }, [alarm]);
  // only the newest read is shown (a late answer of an older one is dropped)
  const seqRef = useRef(0);

  /** Reads the alarm and its timeline; resolves with the alarm read, or null when the read failed (the shown one is kept). */
  const load = useCallback((signal?: AbortSignal): Promise<Alarm | null> => {
    const seq = ++seqRef.current;
    return Promise.all([api.get(alarmId, signal), api.events(alarmId, signal)]).then(
      ([a, ev]) => {
        if (signal?.aborted || seq !== seqRef.current) return null;
        setAlarm(a); setEvents(ev); setError(null); setReadAt(Date.now());
        return a;
      },
      (e) => {
        if (!signal?.aborted && seq === seqRef.current) setError(errorMessage(e, m.alarm.loadError));
        return null;
      },
    );
  }, [api, alarmId, m.alarm.loadError]);

  useEffect(() => {
    const ctrl = new AbortController();
    load(ctrl.signal).catch(() => undefined);
    return () => ctrl.abort();
  }, [load]);

  const sourceType = alarm?.sourceType ?? null;
  const sourceId = alarm?.sourceId ?? null;
  const topic = alarm ? (api.liveTopic?.(sourceType && sourceId ? { sourceType, sourceId } : undefined) ?? null) : null;
  const topicKey = topic ? JSON.stringify(topic) : 'none';
  const snapshots = useRef(0);
  useEffect(() => { snapshots.current = 0; }, [topicKey]);
  useAlarmLiveOrPoll({
    enabled: !!alarm,
    key: topicKey,
    subscribe: topic ? (live) => live.subscribe({
      ...topic,
      onLive: (payload) => {
        const ev = api.parseLive?.(payload);
        if (!ev || ev.alarm.alarmId !== alarmId) return;
        const cur = alarmRef.current;
        // an alarm only moves forward: a late event is older than what is shown
        if (cur && compareMarks(markOf(ev.alarm), markOf(cur)) < 0) return;
        const next = cur ? mergeLiveAlarm(cur, ev.alarm) : ev.alarm;
        alarmRef.current = next;
        setAlarm(next);
        void api.events(alarmId).then(setEvents).catch(() => undefined);
      },
      // the first snapshot repeats what was just read; a later one follows a reconnect: read again (events may have been missed)
      onSnapshot: () => { snapshots.current += 1; if (snapshots.current > 1) void load(); },
    }) : undefined,
    poll: () => { void load(); },
  });

  /** The host gives the alarm, then the alarm and its timeline are read again (the new line shows). */
  async function assignTo(userId: string | 'me' | null): Promise<void> {
    if (!api.assign) return;
    await api.assign(alarmId, userId);
    await load();
  }

  /** Acknowledge or clear; answers the words the header announces (the host's outcome). */
  async function act(action: 'acknowledge' | 'clear', note?: string): Promise<string> {
    if (!alarmRef.current) return '';
    const before = alarmRef.current;
    const optimistic: AlarmStatus = action === 'acknowledge' ? 'ACKNOWLEDGED' : 'RESOLVED';
    setAlarm({ ...before, status: optimistic, ...(action === 'acknowledge' ? { acknowledgedAt: new Date() } : { resolvedAt: new Date() }) });
    let result;
    try {
      [result] = action === 'acknowledge' ? await api.acknowledge([alarmId], note) : await api.clear([alarmId], note);
    } catch (e) {
      setAlarm(before);
      notify({ tone: 'error', message: actionFailedText(m, e, action) });
      throw e;
    }
    if (result?.ok) {
      const said = action === 'acknowledge' ? m.alarm.acknowledged : m.alarm.cleared;
      notify({ tone: 'success', message: said });
      await load();
      return said;
    }
    setAlarm(before);
    // why nothing changed: the host's reason, else the status read again now (not the one shown before the action)
    const reread = await load();
    const said = unchangedText(m, result?.reason, reread?.status);
    notify({ tone: 'info', message: said });
    return said;
  }

  /** Posts a note; once the host took it the box empties even when the timeline cannot be read again. */
  async function addNote(text: string) {
    await api.comment(alarmId, text);
    try {
      setEvents(await api.events(alarmId));
      notify({ tone: 'success', message: m.event.noteAdded });
    } catch {
      notify({ tone: 'info', message: m.event.noteAddedStale });
    }
  }

  const link = (href: string) => (onNavigate ? (e: React.MouseEvent) => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    onNavigate(href);
  } : undefined);
  const linkClass = 'rounded hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus';

  if (error && !alarm) {
    return (
      <div role="alert" className="flex flex-col items-center gap-3 rounded-xl border border-border bg-surface-raised p-8 text-center text-sm text-error">
        {error}
        <Button variant="outline" size="sm" onClick={() => void load()}>{m.common.retry}</Button>
      </div>
    );
  }
  if (!alarm) return <SkeletonText lines={6} label={m.common.loading} className={className} />;

  const sourceHref = alarm.sourceId ? (alarm.sourceHref ?? null) : null;
  const hasRunbook = alarm.runbook !== undefined;
  return (
    <div className={cn('grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_18rem]', className)}>
      <div className="min-w-0 space-y-4">
        {caps.ready && caps.failed && (
          <Callout variant="warning" title={null}>
            <span className="flex flex-wrap items-center gap-2">
              {m.common.capabilitiesError}
              <Button variant="outline" size="xs" onClick={caps.retry}>{m.common.retry}</Button>
            </span>
          </Callout>
        )}
        {error && (
          <Callout variant="warning" title={null}>
            <span role="status" className="flex flex-wrap items-center gap-2">
              {fill(m.common.staleRead, { time: readAt !== null ? formatDateTime(readAt, { locale, timeZone }) : '—' })}
              <Button variant="outline" size="xs" onClick={() => void load()}>{m.common.retry}</Button>
            </span>
          </Callout>
        )}
        <AlarmDetailHeader
          title={alarm.title}
          message={alarm.message}
          severity={alarm.severity}
          status={alarm.status}
          sourceName={alarm.sourceName}
          sourceHref={sourceHref}
          sourceLabel={alarm.sourceLabel}
          sourceIcon={sourceIcon}
          onNavigate={onNavigate}
          openedAt={alarm.openedAt}
          occurrences={alarm.occurrences}
          flapping={alarm.flapping}
          backfilled={alarm.backfilled}
          type={alarm.type}
          meta={headerMeta?.(alarm)}
          onAcknowledge={caps.canAcknowledge ? (note) => act('acknowledge', note) : undefined}
          onClear={caps.canClear ? (note) => act('clear', note) : undefined}
          onOpenRunbook={hasRunbook ? () => setRunbookOpen(true) : undefined}
          assigned={!!alarm.assigneeUserId}
          assigneeName={alarm.assigneeName}
          assignedToMe={alarm.assignedToMe}
          onAssign={caps.canAcknowledge && api.assign ? assignTo : undefined}
          searchAssignees={api.assignable ? (text, signal) => api.assignable!(alarm.alarmId, text, signal) : undefined}
          now={now}
        />
        <AlarmEventTimeline events={events} onAddNote={caps.canComment ? addNote : undefined} />
      </div>

      <aside aria-label={m.related.title} className="h-fit space-y-3 rounded-xl border border-border bg-surface-raised p-4 text-sm">
        <h2 className="text-sm font-semibold text-text-primary">{m.related.title}</h2>
        <DescriptionList
          layout="stacked"
          dense
          emptyValue="—"
          items={[
            {
              id: 'source',
              label: alarm.sourceLabel || m.alarm.source,
              value: sourceHref
                ? <a className={linkClass} href={sourceHref} onClick={link(sourceHref)}>{alarm.sourceName ?? alarm.sourceId}</a>
                : alarm.sourceName,
            },
            ...(alarm.facts ?? []).map((f, i) => ({
              id: f.id ?? `fact-${i}`,
              label: f.label,
              value: f.href
                ? <a className={linkClass} href={f.href} onClick={link(f.href)}>{f.value}</a>
                : f.code ? <code className="break-all font-mono text-xs">{f.value}</code> : f.value,
            })),
          ]}
        />
      </aside>

      {hasRunbook && (
        <Drawer open={runbookOpen} onClose={() => setRunbookOpen(false)} title={m.runbook.title} closeLabel={m.common.close}>
          <p className="whitespace-pre-wrap text-sm leading-relaxed text-text-primary">{alarm.runbook?.trim() || m.runbook.generic}</p>
        </Drawer>
      )}
    </div>
  );
}
