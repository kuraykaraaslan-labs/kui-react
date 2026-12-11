import { MgmtApiError, type MgmtAdapter } from './mgmt-adapter';
import type { MgmtAvailability, MgmtJob, MgmtLogLine, MgmtStatus } from './types';

const LEVEL_RANK: Record<string, number> = { debug: 0, info: 1, warn: 2, error: 3 };

/**
 * An in-memory device for the showcase and the tests: a few values, one alarm, one running job that can be cancelled, a log of `lines`
 * lines and a diagnostics object. `management` other than available makes every read refuse with `management_unavailable`.
 */
export function createDemoMgmtAdapter(o: { management?: MgmtAvailability; canCancel?: boolean; lines?: number; offline?: boolean; now?: number } = {}): MgmtAdapter {
  const now = o.now ?? Date.UTC(2026, 11, 11, 9, 0, 0);
  const management = o.management ?? { state: 'available' };
  const jobs: MgmtJob[] = [{ jobId: '118', command: 'esim.download', state: 'running', progress: 40, startedAt: now - 90_000 }];
  const log: MgmtLogLine[] = Array.from({ length: o.lines ?? 150 }, (_, i) => ({
    seq: 9000 + i, ts: now - (150 - i) * 60_000, level: ['info', 'debug', 'warn', 'info', 'error'][i % 5], src: i % 3 ? 'net' : 'io',
    msg: i % 5 === 4 ? `LTE attach failed (${i})` : `Line ${i}`,
  }));
  const guard = () => {
    if (management.state !== 'available') throw new MgmtApiError('management unavailable', 409, 'management_unavailable');
    if (o.offline) throw new MgmtApiError('offline', 409, 'device_offline');
  };
  const wait = () => new Promise((r) => setTimeout(r, 0));
  return {
    async view() {
      await wait();
      return { management, can: { read: true, cancelJobs: o.canCancel ?? true } };
    },
    async status(): Promise<MgmtStatus> {
      await wait(); guard();
      return {
        points: { 'ai1.value': 3.2, 'do1.state': false, 'sys.heap_free': 81234 },
        alarms: [{ id: 'ai1_open_loop', since_s: 42, arg: 'AI1' }],
        jobs: jobs.map((j) => ({ ...j })),
      };
    },
    async log(_d, q) {
      await wait(); guard();
      const min = q.level ? LEVEL_RANK[q.level] : 0;
      const max = Math.min(100, q.max ?? 50);
      const from = log.filter((l) => l.seq >= q.since && (LEVEL_RANK[l.level] ?? 1) >= min);
      const page = from.slice(0, max);
      const next = page.length ? page[page.length - 1].seq + 1 : q.since;
      return { lines: page, next, more: from.length > max, truncated: q.since > 0 && q.since < log[0].seq };
    },
    async diag() {
      await wait(); guard();
      return { reset_reason: 'power_on', heap_free: 81234, heap_min: 60112, tasks: 23, uplink: { kind: 'lte', rsrp: -98, operator: '28601' } };
    },
    async job(_d, jobId) {
      await wait(); guard();
      const j = jobs.find((x) => x.jobId === jobId);
      if (!j) throw new MgmtApiError('not found', 0, 'not_found');
      if (j.state === 'running') j.progress = Math.min(100, (j.progress ?? 0) + 10);
      return { ...j };
    },
    async cancelJob(_d, jobId) {
      await wait(); guard();
      const j = jobs.find((x) => x.jobId === jobId);
      if (!j) throw new MgmtApiError('not found', 0, 'not_found');
      j.state = 'cancelled';
      return { ...j };
    },
  };
}
