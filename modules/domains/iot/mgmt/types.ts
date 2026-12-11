/*
 * The device's own management reads (NB phase 88 MQ1.9; protocol `mgmt/1`, 15 §4.6, §4.8–§4.10): its status (points, alarms, jobs), its
 * log and its diagnostics, read on demand over the device's MQTT session. Shapes follow `contracts/management-rpc.schema.json`.
 */

/** Whether the device manages itself with `mgmt/1`: `missing` names the capabilities `mgmt` needs and the device lacks. */
export type MgmtAvailability = { state: 'available' } | { state: 'missing'; missing: string[] } | { state: 'none' };

/** What the viewer may do: read (`getStatus`, `getLog`, `getDiag`, `getJob`) and cancel a job (`cancelJob`). */
export type MgmtAbilities = { read?: boolean; cancelJobs?: boolean };

export type MgmtView = { management: MgmtAvailability; can: MgmtAbilities };

export type MgmtJobState = 'running' | 'confirm_due' | 'done' | 'failed' | 'cancelled';

export type MgmtJob = {
  jobId: string;
  command: string;
  state: MgmtJobState;
  progress?: number;
  /** Epoch ms. */
  startedAt?: number;
  /** Epoch ms: a trial the person must confirm by then. */
  confirmBy?: number;
};

export type MgmtAlarm = { id: string; since_s?: number; arg?: string | null };

export type MgmtStatus = { points?: Record<string, unknown>; alarms?: MgmtAlarm[]; jobs?: MgmtJob[] };

export type MgmtLogLevel = 'debug' | 'info' | 'warn' | 'error';
export const MGMT_LOG_LEVELS: readonly MgmtLogLevel[] = ['debug', 'info', 'warn', 'error'];

export type MgmtLogLine = { seq: number; ts: number; level: MgmtLogLevel | string; src?: string; msg: string };

/** One page of `getLog`: `next` is the cursor of the following page, `more` whether the device has more now. */
export type MgmtLogPage = { lines: MgmtLogLine[]; next: number; more: boolean; truncated?: boolean };

export type MgmtDiag = Record<string, unknown>;

export const MGMT_JOB_ENDED: readonly MgmtJobState[] = ['done', 'failed', 'cancelled'];

/**
 * A diagnostics object as label/value rows: nested objects become dotted keys (`uplink.rsrp`), arrays and other values are shown as text.
 * At most `max` rows (the schema allows 128 top-level keys).
 */
export function flattenDiag(d: MgmtDiag, max = 256): Array<{ key: string; value: string }> {
  const out: Array<{ key: string; value: string }> = [];
  const walk = (v: unknown, at: string, depth: number) => {
    if (out.length >= max) return;
    if (v && typeof v === 'object' && !Array.isArray(v) && depth < 4) {
      for (const [k, x] of Object.entries(v as Record<string, unknown>)) walk(x, at ? `${at}.${k}` : k, depth + 1);
      return;
    }
    out.push({ key: at, value: valueText(v) });
  };
  walk(d, '', 0);
  return out;
}

/** A point or diagnostics value as text: booleans and numbers as they are, null as an empty value, the rest as JSON. */
export function valueText(v: unknown): string {
  if (v === null || v === undefined) return '';
  if (typeof v === 'string') return v;
  if (typeof v === 'number' || typeof v === 'boolean') return String(v);
  try {
    return JSON.stringify(v);
  } catch {
    return String(v);
  }
}

/** A device log level as the LogViewer's severity. */
export function logSeverityOf(level: string): 'debug' | 'info' | 'warn' | 'error' {
  return level === 'debug' || level === 'warn' || level === 'error' ? level : 'info';
}

/** Appends a page to what is shown, each line once (by `seq`), oldest first, keeping at most `cap` (the newest). */
export function appendLogPage(shown: readonly MgmtLogLine[], page: readonly MgmtLogLine[], cap = 2000): MgmtLogLine[] {
  const seen = new Set(shown.map((l) => l.seq));
  const merged = [...shown, ...page.filter((l) => !seen.has(l.seq))].sort((a, b) => a.seq - b.seq);
  return merged.length > cap ? merged.slice(merged.length - cap) : merged;
}
