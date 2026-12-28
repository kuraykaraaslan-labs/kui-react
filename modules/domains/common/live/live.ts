/*
 * The live contract of the domain views (moved from the IoT kit, docs/concepts/iot-platform/phases/00 §0.3): a source of live events a view
 * subscribes to by topic (`{ kind, params }`). It says nothing about the wire: NB maps it onto its Socket.IO namespaces, a demo onto an
 * in-memory source. Events are not replayed; after a reconnect each subscription gets a new snapshot, which is how a view catches up. The IoT
 * kit's `IotLive` is this contract under its old name.
 */

export type LiveState = 'idle' | 'connecting' | 'live' | 'polling' | 'closed';

/** A topic of a live source: what to subscribe to. */
export type LiveTopic = { kind: string; params: Record<string, unknown> };

export interface LiveSubscription<L = unknown, S = unknown> {
  kind: string;
  params: Record<string, unknown>;
  onLive(payload: L): void;
  onSnapshot?(payload: S): void;
  /**
   * The source refused this subscription (`forbidden`, `not_found`, `limit`, `unavailable`, …). A view then polls for it, whatever the
   * connection's state, until the subscription delivers again (`useLiveOrPoll`): a source that retries a passing refusal (`limit`,
   * `unavailable`) keeps it and sends its snapshot when it is taken; a lasting one ends it (NB 41-ui-fixes/23 1.10).
   */
  onError?(code: string): void;
  /**
   * The source took the subscription (NB: the gateway's `subscribed`). A topic without a snapshot sends nothing else when it is taken again
   * after a refusal, so this is how a view learns it is live again (NB 41-ui-fixes/23 C6).
   */
  onSubscribed?(): void;
}

export interface LiveSource {
  readonly state: LiveState;
  /** Subscribe; returns the unsubscribe. */
  subscribe<L = unknown, S = unknown>(sub: LiveSubscription<L, S>): () => void;
  onState(listener: (state: LiveState) => void): () => void;
}

/** How often a view re-reads over HTTP while no live source delivers (00 §0.3, NB 05 §5.4). */
export const POLL_FALLBACK_MS = 30_000;
