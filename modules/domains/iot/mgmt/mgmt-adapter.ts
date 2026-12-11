import type { MgmtDiag, MgmtJob, MgmtLogLevel, MgmtLogPage, MgmtStatus, MgmtView } from './types';

/**
 * What the device management views read through. The host implements it over its API (next-boilerplate: `iot_rpc`'s
 * `/api/iot/devices/[deviceId]/management` for the view and the device's RPC route with `wait` for each call); the kui-react demo
 * implements it in memory (`demo-mgmt.ts`). Each call asks the device itself; a refusal or a device error rejects with a `MgmtApiError`
 * carrying a `reason` the views put into plain words (`device_offline`, `no_answer`, `not_found`, `busy`, …).
 */
export interface MgmtAdapter {
  view(deviceId: string, signal?: AbortSignal): Promise<MgmtView>;
  status(deviceId: string, signal?: AbortSignal): Promise<MgmtStatus>;
  /** One page from `since` (the previous page's `next`; 0 = the oldest line the device still holds). */
  log(deviceId: string, q: { since: number; max?: number; level?: MgmtLogLevel }, signal?: AbortSignal): Promise<MgmtLogPage>;
  diag(deviceId: string, signal?: AbortSignal): Promise<MgmtDiag>;
  job(deviceId: string, jobId: string, signal?: AbortSignal): Promise<MgmtJob>;
  cancelJob(deviceId: string, jobId: string): Promise<MgmtJob>;
}

/** A refused call or a device error: the HTTP status (0 for a device error) and the reason code. */
export class MgmtApiError extends Error {
  readonly status: number;
  readonly reason?: string;
  /** What the device itself said, when it said more. */
  readonly detail?: string;
  constructor(message: string, status: number, reason?: string, detail?: string) {
    super(message);
    this.name = 'MgmtApiError';
    this.status = status;
    this.reason = reason;
    this.detail = detail;
  }
}

export function isMgmtApiError(e: unknown): e is MgmtApiError {
  return e instanceof MgmtApiError || (typeof e === 'object' && e !== null && (e as { name?: string }).name === 'MgmtApiError');
}
