'use client';
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { POLL_FALLBACK_MS, type LiveSource, type LiveState, type LiveSubscription } from './live';

/** The live source's state, kept current (`none` without a source). */
export function useLiveState(live: LiveSource | null): LiveState | 'none' {
  const subscribe = useCallback((cb: () => void) => (live ? live.onState(cb) : () => undefined), [live]);
  const read = useCallback(() => (live ? live.state : 'none'), [live]);
  return useSyncExternalStore(subscribe, read, read);
}

export type LiveOrPollOptions = {
  subscribe?: (live: LiveSource) => () => void;
  poll: () => void;
  enabled?: boolean;
  intervalMs?: number;
  /** Re-subscribe when this changes (the topic's params). */
  key?: string;
};

/**
 * Live with a polling fallback (NB 05 §5.4) on the given source: `subscribe` runs while there is a live source; `poll` runs every
 * `intervalMs` (30 s) whenever the source is absent or not `live` (connecting, reconnecting, refused). The latest callbacks are used
 * without re-subscribing.
 *
 * A subscription the source refuses (its `onError`) is polled too, though the connection is live: the view would otherwise sit under
 * "Live" with nothing arriving. It goes back to live when the subscription delivers again (a snapshot or an event: a source retries a
 * passing refusal), and a new `key` starts afresh. The answer is then `polling`, so an indicator tells the truth (NB 41-ui-fixes/23 1.10).
 * The source saying it took the subscription (`onSubscribed`) ends the refusal too, and a subscription that ends forgets its refusal, so
 * a key subscribed again later (A → B → A) starts live (C6).
 */
export function useLiveOrPoll(live: LiveSource | null, opts: LiveOrPollOptions): LiveState | 'none' {
  const state = useLiveState(live);
  const pollRef = useRef(opts.poll);
  const subRef = useRef(opts.subscribe);
  useEffect(() => {
    pollRef.current = opts.poll;
    subRef.current = opts.subscribe;
  });
  const enabled = opts.enabled ?? true;
  const intervalMs = opts.intervalMs ?? POLL_FALLBACK_MS;
  const hasSubscribe = typeof opts.subscribe === 'function';
  const key = opts.key ?? '';
  // the key whose subscription the source refused (null: none); a delivery clears it, another key is not refused
  const [refusedKey, setRefusedKey] = useState<string | null>(null);
  // the same, for the callbacks: a delivery re-renders the view only when it ends a refusal
  const refusedRef = useRef<string | null>(null);

  useEffect(() => {
    if (!enabled || !live || !hasSubscribe) return;
    let active = true;
    const refuse = (k: string | null) => { refusedRef.current = k; setRefusedKey(k); };
    const delivered = () => { if (active && refusedRef.current === key) refuse(null); };
    // the views' own callbacks, with the refusal and the deliveries noted on the way
    const watched: LiveSource = {
      get state() { return live.state; },
      onState: (listener) => live.onState(listener),
      subscribe: <L, S>(sub: LiveSubscription<L, S>) => live.subscribe<L, S>({
        ...sub,
        onLive: (payload: L) => { delivered(); sub.onLive(payload); },
        onSnapshot: (payload: S) => { delivered(); sub.onSnapshot?.(payload); },
        onSubscribed: () => { delivered(); sub.onSubscribed?.(); },
        onError: (code: string) => { if (active) refuse(key); sub.onError?.(code); },
      }),
    };
    const off = subRef.current!(watched);
    return () => {
      active = false;
      off();
      // this subscription's refusal goes with it: the next one of the key starts afresh
      if (refusedRef.current === key) refuse(null);
    };
  }, [enabled, live, hasSubscribe, key]);

  const refused = hasSubscribe && refusedKey === key;
  const polling = enabled && (state !== 'live' || !hasSubscribe || refused);
  const tick = useCallback(() => pollRef.current(), []);
  useEffect(() => {
    if (!polling) return;
    const id = setInterval(tick, intervalMs);
    return () => clearInterval(id);
  }, [polling, intervalMs, tick]);

  return refused && state === 'live' ? 'polling' : state;
}
