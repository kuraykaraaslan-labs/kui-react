'use client';
import { useSyncExternalStore } from 'react';
import { toPartnerDate } from './format';

const DAY_MS = 86_400_000;
const subscribe = () => () => {};

/**
 * The start (UTC) of today in milliseconds, for day-level comparisons (a review that is near, an apply-again date
 * that has passed). Stable within a day, so render stays pure. When the host passes `now` it owns the clock and that
 * day is used everywhere; without it the client reads its own clock and the server render returns null.
 */
export function useTodayMs(now?: string | Date): number | null {
  const given = toPartnerDate(now ?? null);
  const serverDay = given ? Math.floor(given.getTime() / DAY_MS) * DAY_MS : null;
  return useSyncExternalStore(
    subscribe,
    () => (given ? serverDay : Math.floor(Date.now() / DAY_MS) * DAY_MS),
    () => serverDay,
  );
}
