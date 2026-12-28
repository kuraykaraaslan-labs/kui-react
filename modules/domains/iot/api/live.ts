/*
 * The IoT live contract (docs/concepts/iot-platform/phases/00 §0.3) is the domain views' live contract (`domains/common/live/live.ts`),
 * under the names the kit has always used, with the IoT topics. NB maps it onto its Socket.IO `/iot` namespace (`IotLiveClient`), the demo
 * onto an in-memory source.
 */
import type { LiveSource, LiveState, LiveSubscription } from '../../common/live/live';

export type IotLiveState = LiveState;
export type IotLiveSubscription<L = unknown, S = unknown> = LiveSubscription<L, S>;
export type IotLive = LiveSource;

/** Topic helpers: `{ kind, params }` for `subscribe`. */
export const iotTopics = {
  /** One device's connection state, or every device of the tenant (`'*'`). */
  deviceState: (deviceId: string) => ({ kind: 'deviceState', params: { deviceId } as Record<string, unknown> }),
  /** The tenant's alarms, or one device's. */
  alarms: (scope: 'tenant' | { deviceId: string }) => ({
    kind: 'alarms',
    params: (scope === 'tenant' ? { scope: 'tenant' } : { deviceId: scope.deviceId }) as Record<string, unknown>,
  }),
  /** One device's RPC requests (with `rpcId`: one request), or every request of the tenant (`'*'`). */
  rpc: (deviceId: string, rpcId?: string) => ({
    kind: 'rpc',
    params: { deviceId, ...(rpcId ? { rpcId } : {}) } as Record<string, unknown>,
  }),
  telemetry: (deviceId: string, keys?: readonly string[]) => ({
    kind: 'telemetry',
    params: { deviceId, ...(keys?.length ? { keys: [...keys] } : {}) } as Record<string, unknown>,
  }),
};

export { POLL_FALLBACK_MS } from '../../common/live/live';
