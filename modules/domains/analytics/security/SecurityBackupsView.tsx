'use client';
import { useId, useMemo, useState } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faCircleCheck, faCircleMinus, faTriangleExclamation } from '@fortawesome/free-solid-svg-icons';
import { cn } from '@/libs/utils/cn';
import { Badge } from '@/modules/ui/Badge';
import { Button } from '@/modules/ui/Button';
import { Callout } from '@/modules/ui/Callout';
import { Card } from '@/modules/ui/Card';
import { Input } from '@/modules/ui/Input';
import { Select } from '@/modules/ui/Select';
import { Textarea } from '@/modules/ui/Textarea';
import { Toggle } from '@/modules/ui/Toggle';
import { DataTable } from '@/modules/ui/Table/DataTable';
import type { Column } from '@/modules/ui/Table/types';
import { insightsFormat } from '../insights/format';
import { fillInsights } from '../insights/messages';
import type { SecurityBackupRun, SecurityBackups } from './types';
import { DEFAULT_SECURITY_TOOLS_MESSAGES, type SecurityToolsMessages } from './toolsMessages';

/** What Save sends: the storage as typed (secret '' = keep the stored one). */
export type SecurityBackupsValue = {
  on: boolean;
  endpoint: string;
  region: string;
  bucket: string;
  prefix: string;
  access: string;
  secret: string;
  hour: number;
  keepDays: number;
  maxMb: number;
  exclude: string[];
};

type SecurityBackupsViewProps = {
  backups: SecurityBackups;
  /** Date and number formats (BCP 47). Default = the browser's. */
  locale?: string;
  messages?: Partial<SecurityToolsMessages>;
  /** Without these the screen is read-only. */
  onSave?: (value: SecurityBackupsValue) => void;
  onBackupNow?: () => void;
  onRestoreFiles?: (snapshot: string) => void;
  /** Called only once the snapshot's date was typed. */
  onRestoreDatabase?: (snapshot: string) => void;
  onDownloadDatabase?: (snapshot: string) => void;
  onUseRecoveryKey?: (text: string) => void;
  saving?: boolean;
  className?: string;
};

const clampInt = (v: string, min: number, max: number, fallback: number) => {
  const n = Number.parseInt(v, 10);
  return Number.isFinite(n) ? Math.max(min, Math.min(max, n)) : fallback;
};

/** Bytes in the largest unit that keeps the number at least 1 (B, KB, MB, GB, TB; 1024-based). */
export function formatBytes(n: number, locale?: string): string {
  const units = ['B', 'KB', 'MB', 'GB', 'TB'];
  let v = Math.max(0, n);
  let i = 0;
  while (v >= 1024 && i < units.length - 1) {
    v /= 1024;
    i += 1;
  }
  return `${new Intl.NumberFormat(locale, { maximumFractionDigits: i ? 1 : 0 }).format(v)} ${units[i]}`;
}

/** The snapshot's date as the confirmation asks for it (YYYY-MM-DD, UTC). */
export const snapshotDay = (iso: string) => iso.slice(0, 10);

type SnapRow = { _id: string; key: string; takenAt: string };
type RunRow = SecurityBackupRun & { _id: string };

/**
 * SecurityBackupsView — off-site backups: the state (not set up, storage error, off, on with the next run, last
 * backup failed), the storage form (endpoint, region, bucket, folder, access key, a secret that is never shown back,
 * the hour, retention, the largest file, exclusions), the current run's progress, a queued backup or Back up now, the recovery key
 * behind a disclosure with a field to use another site's key, the snapshots (restore files, download or restore the
 * database — the last only once the snapshot's date is typed) and the last runs. Read-only without the callbacks.
 */
export function SecurityBackupsView({ backups, locale, messages, onSave, onBackupNow, onRestoreFiles, onRestoreDatabase, onDownloadDatabase, onUseRecoveryKey, saving = false, className }: SecurityBackupsViewProps) {
  const m = useMemo(() => ({ ...DEFAULT_SECURITY_TOOLS_MESSAGES, ...messages }), [messages]);
  const fmt = useMemo(() => insightsFormat(locale), [locale]);
  const id = useId();
  const word = (k: string) => (m as Record<string, string>)[k] ?? k;
  const st = backups.storage;
  const [on, setOn] = useState(backups.on);
  const [endpoint, setEndpoint] = useState(st.endpoint);
  const [region, setRegion] = useState(st.region);
  const [bucket, setBucket] = useState(st.bucket);
  const [prefix, setPrefix] = useState(st.prefix);
  const [access, setAccess] = useState(st.access);
  const [secret, setSecret] = useState('');
  const [hour, setHour] = useState(String(st.hour));
  const [keep, setKeep] = useState(String(st.keepDays));
  const [maxMb, setMaxMb] = useState(String(st.maxMb));
  const [exclude, setExclude] = useState(st.exclude.join('\n'));
  const [recovery, setRecovery] = useState('');
  const [confirm, setConfirm] = useState<Record<string, string>>({});
  const readOnly = !onSave;
  const endpointError = endpoint.trim() !== '' && !/^https?:\/\/[A-Za-z0-9.-]+(:\d+)?(\/[A-Za-z0-9._/-]*)?$/.test(endpoint.trim()) ? m.backupEndpointInvalid : undefined;
  const recoveryError = recovery.trim() !== '' && !/^kuib1-[A-Za-z0-9_-]{43}$/.test(recovery.trim()) ? m.backupRecoveryInvalid : undefined;

  const lastFailed = backups.runs.length > 0 && !backups.runs[0].ok;
  const state = !backups.configured
    ? { variant: 'neutral' as const, icon: faCircleMinus, text: m.backupNotSetUp }
    : backups.error
      ? { variant: 'error' as const, icon: faTriangleExclamation, text: m.backupStorageError }
      : !backups.on
        ? { variant: 'neutral' as const, icon: faCircleMinus, text: m.backupOff }
        : lastFailed
          ? { variant: 'error' as const, icon: faTriangleExclamation, text: m.backupLastFailed }
          : { variant: 'success' as const, icon: faCircleCheck, text: m.backupOn };

  const snapRows: SnapRow[] = backups.snapshots.map((s) => ({ ...s, _id: s.key }));
  const snapColumns: Column<SnapRow>[] = [
    { key: 'takenAt', header: m.backupTaken, sortable: true, searchable: false, sortValue: (r) => r.takenAt, render: (r) => <span className="whitespace-nowrap tabular-nums">{fmt.dateTime(r.takenAt)}</span> },
    ...(onRestoreFiles || onRestoreDatabase || onDownloadDatabase
      ? [
          {
            key: '_actions',
            header: '',
            searchable: false,
            render: (r: SnapRow) => {
              const typed = (confirm[r.key] ?? '').trim() === snapshotDay(r.takenAt);
              return (
                <div className="flex flex-wrap items-center gap-2">
                  {onRestoreFiles && <Button size="xs" variant="outline" onClick={() => onRestoreFiles(r.key)}>{m.backupRestoreFiles}</Button>}
                  {onDownloadDatabase && <Button size="xs" variant="outline" onClick={() => onDownloadDatabase(r.key)}>{m.backupDownloadDb}</Button>}
                  {onRestoreDatabase && (
                    <>
                      <Input id={`${id}-confirm-${r.key}`} label={m.backupConfirmDate} hideLabel placeholder={snapshotDay(r.takenAt)} value={confirm[r.key] ?? ''} onChange={(e) => setConfirm((c) => ({ ...c, [r.key]: e.target.value }))} autoComplete="off" className="w-36" />
                      <Button size="xs" variant="danger" disabled={!typed} onClick={() => typed && onRestoreDatabase(r.key)}>{m.backupRestoreDb}</Button>
                    </>
                  )}
                </div>
              );
            },
          },
        ]
      : []),
  ];

  const runRows: RunRow[] = backups.runs.map((r, i) => ({ ...r, _id: `${i}` }));
  const runColumns: Column<RunRow>[] = [
    { key: 'at', header: m.backupStarted, sortable: true, searchable: false, sortValue: (r) => r.at, render: (r) => <span className="whitespace-nowrap tabular-nums">{fmt.dateTime(r.at)}</span> },
    { key: 'ok', header: m.outcome, sortable: true, sortValue: (r) => (r.ok ? 1 : 0), render: (r) => <Badge variant={r.ok ? 'success' : 'error'} size="sm">{r.ok ? m.backupOutcome_ok : m.backupOutcome_failed}</Badge> },
    { key: 'files', header: m.backupFiles, sortable: true, render: (r) => <span className="tabular-nums">{fmt.int(r.files)}</span> },
    { key: 'uploaded', header: m.backupUploaded, sortable: true, render: (r) => <span className="whitespace-nowrap tabular-nums">{fmt.int(r.uploaded)} · {formatBytes(r.bytes, locale)}</span> },
    { key: 'skipped', header: m.backupLeftOut, sortable: true, render: (r) => <span className="tabular-nums">{fmt.int(r.skipped)}</span> },
    { key: 'error', header: m.backupError, render: (r) => <span className="text-sm text-text-secondary [overflow-wrap:anywhere]">{r.error || '—'}</span> },
  ];

  const run = backups.running;

  return (
    <section className={cn('@container flex w-full min-w-0 flex-col gap-4', className)} aria-label={m.backupsTitle}>
      <h2 className="text-xl font-bold text-text-primary">{m.backupsTitle}</h2>
      <Card title={m.backupStorage}>
        <form
          className="flex flex-col gap-4"
          onSubmit={(e) => {
            e.preventDefault();
            if (!onSave || endpointError) return;
            onSave({
              on, endpoint: endpoint.trim(), region: region.trim(), bucket: bucket.trim(), prefix: prefix.trim(), access: access.trim(), secret: secret.trim(),
              hour: clampInt(hour, 0, 23, 3), keepDays: clampInt(keep, 7, 3650, 30), maxMb: clampInt(maxMb, 1, 4096, 256),
              exclude: exclude.split(/\r?\n/).map((l) => l.trim().replace(/^\/+|\/+$/g, '')).filter(Boolean),
            });
            setSecret('');
          }}
        >
          <div className="flex flex-wrap items-center gap-3">
            <Badge variant={state.variant}><FontAwesomeIcon icon={state.icon} className="mr-1" aria-hidden="true" />{state.text}</Badge>
            {backups.on && backups.next && <span className="text-sm text-text-secondary">{fillInsights(m.backupNext, { date: fmt.dateTime(backups.next) })}</span>}
          </div>
          {backups.error && <Callout variant="danger" title={null}>{backups.error}</Callout>}
          <Toggle id={`${id}-on`} label={m.backupDaily} description={m.backupDailyHint} checked={on} onChange={setOn} disabled={readOnly} />
          <div className="grid gap-3 @2xl:grid-cols-3">
            <Input id={`${id}-endpoint`} label={m.backupEndpoint} hint={m.backupEndpointHint} error={endpointError} inputMode="url" placeholder="https://" value={endpoint} onChange={(e) => setEndpoint(e.target.value)} readOnly={readOnly} spellCheck={false} />
            <Input id={`${id}-region`} label={m.backupRegion} hint={m.backupRegionHint} value={region} onChange={(e) => setRegion(e.target.value)} readOnly={readOnly} spellCheck={false} />
            <Input id={`${id}-bucket`} label={m.backupBucket} hint={m.backupBucketHint} value={bucket} onChange={(e) => setBucket(e.target.value)} readOnly={readOnly} spellCheck={false} />
            <Input id={`${id}-prefix`} label={m.backupPrefix} hint={m.backupPrefixHint} placeholder={st.defaultPrefix} value={prefix} onChange={(e) => setPrefix(e.target.value)} readOnly={readOnly} spellCheck={false} />
            <Input id={`${id}-access`} label={m.backupAccess} hint={m.backupAccessHint} value={access} onChange={(e) => setAccess(e.target.value)} readOnly={readOnly} autoComplete="off" spellCheck={false} />
            <Input id={`${id}-secret`} label={m.backupSecret} hint={m.backupSecretHint} type="password" placeholder={st.secretSaved ? m.backupSecretSaved : ''} value={secret} onChange={(e) => setSecret(e.target.value)} readOnly={readOnly} autoComplete="new-password" />
            <Select id={`${id}-hour`} label={m.backupHour} hint={m.backupHourHint} value={hour} onChange={(e) => setHour(e.target.value)} options={Array.from({ length: 24 }, (_, h) => ({ value: String(h), label: `${String(h).padStart(2, '0')}:17` }))} disabled={readOnly} />
            <Input id={`${id}-keep`} label={m.backupKeep} hint={m.backupKeepHint} inputMode="numeric" value={keep} onChange={(e) => setKeep(e.target.value)} readOnly={readOnly} />
            <Input id={`${id}-max`} label={m.backupMax} hint={m.backupMaxHint} inputMode="numeric" value={maxMb} onChange={(e) => setMaxMb(e.target.value)} readOnly={readOnly} />
          </div>
          <Textarea id={`${id}-exclude`} label={m.backupExclude} hint={m.backupExcludeHint} rows={2} value={exclude} onChange={(e) => setExclude(e.target.value)} readOnly={readOnly} spellCheck={false} className="font-mono" />
          {onSave && <div><Button type="submit" variant="primary" loading={saving} disabled={saving || Boolean(endpointError)}>{m.backupSaveTest}</Button></div>}
        </form>
      </Card>

      {run ? (
        <Card title={m.backupRunning}>
          <p className="text-sm text-text-primary">
            {run.kind === 'restore'
              ? fillInsights(m.backupRestoreProgress, { done: fmt.int(run.done), total: fmt.int(run.total) })
              : fillInsights(m.backupProgress, { phase: word(`backupPhase_${run.phase}`), done: fmt.int(run.done), total: fmt.int(run.total), uploaded: fmt.int(run.uploaded) })}
          </p>
          <p className="mt-1 text-sm text-text-secondary">{m.backupRunningHint}</p>
        </Card>
      ) : backups.queued ? (
        <Card title={m.backupNow}>
          <p className="text-sm text-text-primary">{m.backupQueued}</p>
        </Card>
      ) : (
        backups.configured && !backups.error && onBackupNow && (
          <Card title={m.backupNow}>
            <div className="flex flex-col gap-2">
              <div><Button variant="primary" onClick={onBackupNow}>{m.backupNow}</Button></div>
              <p className="text-sm text-text-secondary">{m.backupNowHint}</p>
            </div>
          </Card>
        )
      )}

      {backups.recovery && (
        <Card title={m.backupRecoveryTitle}>
          <div className="flex flex-col gap-3">
            <p className="text-sm text-text-primary">{m.backupRecoveryNote}</p>
            <details className="text-sm">
              <summary className="w-max cursor-pointer text-primary">{m.backupRecoveryShow}</summary>
              <code className="mt-2 block text-xs [overflow-wrap:anywhere]">{backups.recovery}</code>
            </details>
            {onUseRecoveryKey && (
              <form
                className="flex flex-col gap-2"
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!recoveryError && recovery.trim()) onUseRecoveryKey(recovery.trim());
                }}
              >
                <Input id={`${id}-recovery`} label={m.backupRecoveryUse} hint={m.backupRecoveryUseHint} error={recoveryError} type="password" placeholder="kuib1-…" value={recovery} onChange={(e) => setRecovery(e.target.value)} autoComplete="off" />
                <div><Button type="submit" variant="outline" disabled={!recovery.trim() || Boolean(recoveryError)}>{m.backupRecoveryUseButton}</Button></div>
              </form>
            )}
          </div>
        </Card>
      )}

      {backups.configured && !backups.error && (
        <Card title={m.backupSnapshots}>
          {snapRows.length > 0 && <p className="mb-3 text-sm text-text-secondary">{m.backupSnapshotsNote}</p>}
          <DataTable mode="paginated" className="overflow-x-auto" caption={m.backupSnapshots} columns={snapColumns} rows={snapRows} rowId={(r) => r._id} pageSize={10} emptyMessage={m.backupNoSnapshots} />
        </Card>
      )}

      {runRows.length > 0 && (
        <Card title={m.backupRuns}>
          <DataTable mode="paginated" className="overflow-x-auto" caption={m.backupRuns} columns={runColumns} rows={runRows} rowId={(r) => r._id} pageSize={10} />
        </Card>
      )}
    </section>
  );
}
