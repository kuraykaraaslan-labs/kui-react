'use client';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faRotate } from '@fortawesome/free-solid-svg-icons';
import { cn } from '@/libs/utils/cn';
import { Badge } from '@/modules/ui/Badge';
import { Button } from '@/modules/ui/Button';
import { Callout } from '@/modules/ui/Callout';
import { ConfirmDialog } from '@/modules/ui/ConfirmDialog';
import { DescriptionList } from '@/modules/ui/DescriptionList';
import { EmptyState } from '@/modules/ui/EmptyState';
import { LogViewer, type LogLine } from '@/modules/ui/LogViewer';
import { Select } from '@/modules/ui/Select';
import { Spinner } from '@/modules/ui/Spinner';
import { TabGroup } from '@/modules/ui/TabGroup';
import { fill, formatDateTime } from '../format';
import type { MgmtAdapter } from './mgmt-adapter';
import type { MgmtMessages, MgmtMessagesInput } from './messages';
import { mgmtErrorText, useMgmtText } from './MgmtText';
import {
  MGMT_JOB_ENDED, MGMT_LOG_LEVELS, appendLogPage, flattenDiag, logSeverityOf, valueText,
  type MgmtDiag, type MgmtJob, type MgmtLogLevel, type MgmtLogLine, type MgmtStatus, type MgmtView,
} from './types';

export interface DeviceManagementPanelProps {
  adapter: MgmtAdapter;
  deviceId: string;
  /** The section open first. Default `status`. */
  defaultSection?: 'status' | 'logs' | 'diagnostics';
  /** Lines per `getLog` page (1–100). Default 100. */
  logPageSize?: number;
  messages?: MgmtMessagesInput;
  locale?: string;
  className?: string;
}

const JOB_TONE: Record<string, 'info' | 'warning' | 'success' | 'error' | 'neutral'> = {
  running: 'info', confirm_due: 'warning', done: 'success', failed: 'error', cancelled: 'neutral',
};

/**
 * DeviceManagementPanel — what a device managed over MQTT (`mgmt/1`) says about itself, read on demand (NB phase 88 MQ1.9): **Status**
 * (`getStatus`: its current values, active alarms and running jobs; a job can be read again with `getJob` and cancelled with `cancelJob`
 * behind a confirmation), **Logs** (`getLog`, page after page from the oldest line it holds, filtered by lowest level, in the LogViewer)
 * and **Diagnostics** (`getDiag` as label/value rows). Nothing is read in the background: each section reads when it opens and on
 * "Read again", since every read is a request to the device. A device without `mgmt` says why (no capability, or which ones it lacks).
 */
export function DeviceManagementPanel({ adapter, deviceId, defaultSection = 'status', logPageSize = 100, messages, locale, className }: DeviceManagementPanelProps) {
  const { m, locale: lang } = useMgmtText(messages, locale);
  const [view, setView] = useState<MgmtView | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [tick, setTick] = useState(0);

  useEffect(() => {
    const ac = new AbortController();
    adapter.view(deviceId, ac.signal).then((v) => setView(v), (e) => { if (!ac.signal.aborted) setError(mgmtErrorText(m, e)); });
    return () => ac.abort();
  }, [adapter, deviceId, tick, m]);

  if (error) {
    return (
      <div className={cn('space-y-3', className)} data-mgmt-panel>
        <Callout variant="danger" title={null}>{error}</Callout>
        <Button variant="outline" size="sm" onClick={() => { setError(null); setTick((t) => t + 1); }}>{m.common.retry}</Button>
      </div>
    );
  }
  if (!view) return <div className={cn('flex items-center gap-2 text-sm text-text-secondary', className)} data-mgmt-panel><Spinner size="sm" />{m.common.loading}</div>;
  const mg = view.management;
  if (mg.state !== 'available') {
    const text = mg.state === 'missing' ? fill(m.unavailable.missing, { missing: mg.missing.join(', ') }) : m.unavailable.none;
    return <div className={className} data-mgmt-panel data-mgmt-state={mg.state}><EmptyState title={m.panel.label} description={text} /></div>;
  }
  if (!view.can.read) return <div className={className} data-mgmt-panel><Callout variant="info" title={null}>{m.unavailable.noRead}</Callout></div>;

  return (
    // a container: the value lists and the log follow the panel's own width (a drawer, a narrow column), not the window's
    <div className={cn('@container w-full min-w-0', className)} data-mgmt-panel data-mgmt-state="available">
      <TabGroup label={m.panel.label} defaultTab={defaultSection} lazy tabs={[
        { id: 'status', label: m.panel.status, content: <StatusSection adapter={adapter} deviceId={deviceId} m={m} locale={lang} canCancel={!!view.can.cancelJobs} /> },
        { id: 'logs', label: m.panel.logs, content: <LogsSection adapter={adapter} deviceId={deviceId} m={m} pageSize={logPageSize} /> },
        { id: 'diagnostics', label: m.panel.diagnostics, content: <DiagSection adapter={adapter} deviceId={deviceId} m={m} locale={lang} /> },
      ]} />
    </div>
  );
}

type SectionProps = { adapter: MgmtAdapter; deviceId: string; m: MgmtMessages; locale?: string };

/** A read of the device that runs when the section opens and on "Read again": the value, when it was read, the error. */
function useDeviceRead<T>(read: (signal: AbortSignal) => Promise<T>, m: MgmtMessages, auto = true) {
  const [state, setState] = useState<{ value: T | null; at: number | null; error: string | null; busy: boolean }>({ value: null, at: null, error: null, busy: auto });
  const [tick, setTick] = useState(auto ? 1 : 0);
  useEffect(() => {
    if (!tick) return;
    const ac = new AbortController();
    read(ac.signal).then(
      (value) => { if (!ac.signal.aborted) setState({ value, at: Date.now(), error: null, busy: false }); },
      (e) => { if (!ac.signal.aborted) setState((s) => ({ ...s, error: mgmtErrorText(m, e), busy: false })); },
    );
    return () => ac.abort();
  }, [tick, read, m]);
  const again = useCallback(() => { setState((s) => ({ ...s, busy: true, error: null })); setTick((t) => t + 1); }, []);
  return { ...state, again };
}

function ReadBar({ m, locale, at, busy, onRead, label }: { m: MgmtMessages; locale?: string; at: number | null; busy: boolean; onRead: () => void; label?: string }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2">
      <p className="text-xs text-text-secondary" aria-live="polite">{at ? fill(m.common.readAt, { time: formatDateTime(at, { locale }) }) : ''}</p>
      <Button variant="outline" size="sm" loading={busy} iconLeft={<FontAwesomeIcon icon={faRotate} />} onClick={onRead}>{label ?? m.common.refresh}</Button>
    </div>
  );
}

function durationText(s: number, locale?: string): string {
  const fmt = (n: number, unit: 'second' | 'minute' | 'hour' | 'day') => new Intl.NumberFormat(locale, { style: 'unit', unit, unitDisplay: 'long', maximumFractionDigits: 0 }).format(n);
  if (s < 60) return fmt(s, 'second');
  if (s < 3600) return fmt(Math.floor(s / 60), 'minute');
  if (s < 86400) return fmt(Math.floor(s / 3600), 'hour');
  return fmt(Math.floor(s / 86400), 'day');
}

function StatusSection({ adapter, deviceId, m, locale, canCancel }: SectionProps & { canCancel: boolean }) {
  const read = useCallback((signal: AbortSignal) => adapter.status(deviceId, signal), [adapter, deviceId]);
  const r = useDeviceRead<MgmtStatus>(read, m);
  // single job reads, kept for the status they were made on: a fresh status replaces them
  const [jobReads, setJobReads] = useState<{ of: MgmtStatus | null; jobs: Record<string, MgmtJob> }>({ of: null, jobs: {} });
  const jobs = jobReads.of === r.value ? jobReads.jobs : {};
  const putJob = (j: MgmtJob) => setJobReads((cur) => ({ of: r.value, jobs: { ...(cur.of === r.value ? cur.jobs : {}), [j.jobId]: j } }));
  const [jobError, setJobError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [ask, setAsk] = useState<MgmtJob | null>(null);
  const [busy, setBusy] = useState(false);
  const [askError, setAskError] = useState<string | undefined>(undefined);

  const points = useMemo(() => Object.entries(r.value?.points ?? {}).sort(([a], [b]) => a.localeCompare(b)), [r.value]);
  const shownJobs = (r.value?.jobs ?? []).map((j) => jobs[j.jobId] ?? j);

  const readJob = async (j: MgmtJob) => {
    setJobError(null); setNotice(null);
    try {
      const fresh = await adapter.job(deviceId, j.jobId);
      putJob(fresh);
    } catch (e) { setJobError(mgmtErrorText(m, e)); }
  };
  const cancel = async () => {
    if (!ask) return;
    setBusy(true); setAskError(undefined);
    try {
      const fresh = await adapter.cancelJob(deviceId, ask.jobId);
      putJob(fresh);
      setNotice(m.status.cancelled);
      setAsk(null);
    } catch (e) { setAskError(mgmtErrorText(m, e)); } finally { setBusy(false); }
  };

  return (
    <div className="min-w-0 space-y-5" data-mgmt-section="status">
      <ReadBar m={m} locale={locale} at={r.at} busy={r.busy} onRead={r.again} />
      {r.error && <Callout variant="danger" title={null}>{r.error}</Callout>}
      {!r.value && r.busy && <div className="flex items-center gap-2 text-sm text-text-secondary"><Spinner size="sm" />{m.common.loading}</div>}
      {r.value && (
        <>
          <section aria-labelledby="mgmt-points" className="space-y-2">
            <h3 id="mgmt-points" className="text-sm font-semibold text-text-primary">{m.status.points}</h3>
            <p className="text-xs text-text-secondary">{m.status.pointsHint}</p>
            {points.length
              ? <DescriptionList columns={1} className="@2xl:grid-cols-2" dense items={points.map(([k, v]) => ({ id: k, label: <span className="font-mono">{k}</span>, value: valueText(v), mono: true }))} />
              : <p className="text-sm text-text-secondary">{m.status.noPoints}</p>}
          </section>
          <section aria-labelledby="mgmt-alarms" className="space-y-2">
            <h3 id="mgmt-alarms" className="text-sm font-semibold text-text-primary">{m.status.alarms}</h3>
            {(r.value.alarms ?? []).length ? (
              <ul className="divide-y divide-border rounded-md border border-border">
                {(r.value.alarms ?? []).map((a, i) => (
                  <li key={`${a.id}:${a.arg ?? ''}:${i}`} className="flex flex-wrap items-center gap-2 px-3 py-2 text-sm">
                    <Badge variant="warning" dot>{a.id}</Badge>
                    {a.arg && <span className="font-mono text-text-secondary">{a.arg}</span>}
                    {typeof a.since_s === 'number' && <span className="ms-auto text-xs text-text-secondary">{fill(m.status.alarmSince, { duration: durationText(a.since_s, locale) })}</span>}
                  </li>
                ))}
              </ul>
            ) : <p className="text-sm text-text-secondary">{m.status.noAlarms}</p>}
          </section>
          <section aria-labelledby="mgmt-jobs" className="space-y-2">
            <h3 id="mgmt-jobs" className="text-sm font-semibold text-text-primary">{m.status.jobs}</h3>
            {jobError && <Callout variant="danger" title={null}>{jobError}</Callout>}
            {notice && <Callout variant="tip" title={null}>{notice}</Callout>}
            {shownJobs.length ? (
              <ul className="divide-y divide-border rounded-md border border-border" data-mgmt-jobs>
                {shownJobs.map((j) => {
                  const ended = MGMT_JOB_ENDED.includes(j.state);
                  return (
                    <li key={j.jobId} className="flex flex-wrap items-center gap-x-4 gap-y-1 px-3 py-2 text-sm" data-mgmt-job={j.jobId}>
                      <span className="font-mono">{j.command}</span>
                      <Badge variant={JOB_TONE[j.state] ?? 'neutral'}>{(m.jobState as Record<string, string>)[j.state] ?? j.state}</Badge>
                      {typeof j.progress === 'number' && !ended && (
                        <span className="flex items-center gap-2 text-xs text-text-secondary">
                          <progress className="h-1.5 w-24" max={100} value={j.progress} aria-label={m.status.progress} />{j.progress} %
                        </span>
                      )}
                      {j.startedAt && <span className="text-xs text-text-secondary">{m.status.started}: {formatDateTime(j.startedAt, { locale })}</span>}
                      {j.confirmBy && j.state === 'confirm_due' && <span className="text-xs text-warning-fg">{fill(m.status.confirmBy, { time: formatDateTime(j.confirmBy, { locale }) })}</span>}
                      <span className="ms-auto flex gap-1">
                        <Button variant="ghost" size="xs" onClick={() => void readJob(j)} aria-label={`${m.status.refreshJob}: ${j.command}`}>
                          <FontAwesomeIcon icon={faRotate} />
                        </Button>
                        {canCancel && !ended && <Button variant="outline" size="xs" onClick={() => { setAskError(undefined); setAsk(j); }}>{m.status.cancelJob}</Button>}
                      </span>
                    </li>
                  );
                })}
              </ul>
            ) : <p className="text-sm text-text-secondary">{m.status.noJobs}</p>}
          </section>
        </>
      )}
      <ConfirmDialog open={!!ask} tone="warning" title={m.status.cancelTitle} message={ask ? fill(m.status.cancelBody, { command: ask.command }) : undefined}
        confirmLabel={m.status.cancelConfirm} cancelLabel={m.status.keep} busy={busy} error={askError}
        onConfirm={() => void cancel()} onCancel={() => setAsk(null)} />
    </div>
  );
}

function LogsSection({ adapter, deviceId, m, pageSize }: SectionProps & { pageSize: number }) {
  const [level, setLevel] = useState<MgmtLogLevel | ''>('');
  const [lines, setLines] = useState<MgmtLogLine[]>([]);
  const [next, setNext] = useState<number | null>(null);
  const [more, setMore] = useState(false);
  const [truncated, setTruncated] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const read = async (from: number, fresh: boolean) => {
    setBusy(true); setError(null);
    try {
      const page = await adapter.log(deviceId, { since: from, max: Math.min(100, Math.max(1, pageSize)), ...(level ? { level } : {}) });
      setLines((cur) => appendLogPage(fresh ? [] : cur, page.lines));
      setNext(page.next); setMore(page.more); setTruncated((t) => (fresh ? !!page.truncated : t || !!page.truncated));
    } catch (e) { setError(mgmtErrorText(m, e)); } finally { setBusy(false); }
  };
  // a new lowest level starts again from the oldest line
  const changeLevel = (v: MgmtLogLevel | '') => { setLevel(v); setLines([]); setNext(null); setMore(false); setTruncated(false); };

  const shown: LogLine[] = useMemo(() => lines.map((l) => ({
    id: String(l.seq), ts: l.ts, severity: logSeverityOf(String(l.level)), message: l.msg, ...(l.src ? { source: l.src } : {}),
  })), [lines]);
  const levelOptions = [{ value: '', label: m.logs.levelAll }, ...MGMT_LOG_LEVELS.map((lv) => ({ value: lv, label: m.logs.levels[lv] }))];

  return (
    <div className="min-w-0 space-y-3" data-mgmt-section="logs">
      <div className="flex flex-wrap items-end gap-3">
        <Select id={`mgmt-log-level-${deviceId}`} label={m.logs.level} options={levelOptions} value={level}
          onChange={(e: React.ChangeEvent<HTMLSelectElement>) => changeLevel(e.target.value as MgmtLogLevel | '')} className="w-48" />
        <Button variant="outline" size="sm" loading={busy && next === null} iconLeft={<FontAwesomeIcon icon={faRotate} />} onClick={() => void read(0, true)}>{m.logs.read}</Button>
        {next !== null && (
          <Button variant="ghost" size="sm" loading={busy && next !== null} onClick={() => void read(next, false)}>{m.logs.more}</Button>
        )}
        {next !== null && <span className="text-xs text-text-secondary">{fill(m.logs.count, { count: lines.length })}{!more ? ` · ${m.logs.noMore}` : ''}</span>}
      </div>
      {error && <Callout variant="danger" title={null}>{error}</Callout>}
      {truncated && <Callout variant="warning" title={null}>{m.logs.truncated}</Callout>}
      {next === null && !busy ? <p className="text-sm text-text-secondary">{m.logs.empty}</p> : <div className="min-w-0 max-w-full overflow-hidden"><LogViewer lines={shown} height={420} /></div>}
    </div>
  );
}

function DiagSection({ adapter, deviceId, m, locale }: SectionProps) {
  const read = useCallback((signal: AbortSignal) => adapter.diag(deviceId, signal), [adapter, deviceId]);
  const r = useDeviceRead<MgmtDiag>(read, m);
  const rows = useMemo(() => (r.value ? flattenDiag(r.value) : []), [r.value]);
  return (
    <div className="min-w-0 space-y-3" data-mgmt-section="diagnostics">
      <ReadBar m={m} locale={locale} at={r.at} busy={r.busy} onRead={r.again} label={m.diagnostics.read} />
      {r.error && <Callout variant="danger" title={null}>{r.error}</Callout>}
      {!r.value && r.busy && <div className="flex items-center gap-2 text-sm text-text-secondary"><Spinner size="sm" />{m.common.loading}</div>}
      {r.value && (rows.length
        ? <DescriptionList columns={1} className="@2xl:grid-cols-2" dense items={rows.map((x) => ({ id: x.key, label: <span className="font-mono">{x.key}</span>, value: x.value, mono: true }))} />
        : <p className="text-sm text-text-secondary">{m.diagnostics.noValues}</p>)}
    </div>
  );
}
