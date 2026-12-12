'use client';
import { Callout } from '@/modules/ui/Callout';
import { fillInsights } from '../insights/messages';
import type { TrafficCheck } from './types';
import type { SiteTrafficMessages } from './messages';
import { CHECK_ERRORS, CHECK_WARNINGS, checkProblemText, trafficCheckState, type TrafficFormat } from './trafficReport';

/** Whether the home page came from the page cache, in words ("from the page cache", "not cached", "cache not known"). */
export function checkCacheText(m: SiteTrafficMessages, cached: boolean | null | undefined): string {
  return cached === true ? m.checkCached : cached === false ? m.checkNotCached : m.checkCacheUnknown;
}

/** Errors first, then warnings, then the rest; each group keeps the host's order. */
const rank = (p: string) => ((CHECK_ERRORS as readonly string[]).includes(p) ? 0 : (CHECK_WARNINGS as readonly string[]).includes(p) ? 1 : 2);

/**
 * The counting self-test's callout, above the tabs (also when nothing was counted yet, which is when it matters most):
 * red for a problem that stops counting, amber for one that may lose some visits, with every problem in words and when
 * the check ran. Nothing for a passing check, one that could not look (`unknown`) or none at all.
 */
export function TrafficCheckCallout({ check, m, fmt }: { check: TrafficCheck | null | undefined; m: SiteTrafficMessages; fmt: TrafficFormat }) {
  if (!check) return null;
  const problems = [...(check.problems ?? [])].sort((a, b) => rank(a) - rank(b));
  const state = trafficCheckState(problems);
  if (state !== 'error' && state !== 'warning') return null;
  return (
    <Callout variant={state === 'error' ? 'danger' : 'warning'} title={state === 'error' ? m.checkTitleError : m.checkTitleWarning} className="my-0" data-traffic-check={state}>
      <ul className="flex list-disc flex-col gap-1 pl-5">
        {problems.map((p) => <li key={p}>{checkProblemText(m, check, p)}</li>)}
      </ul>
      <p className="mt-2 text-xs opacity-80">{fillInsights(m.checkAt, { date: fmt.dateTime(check.at), cached: checkCacheText(m, check.cached) })}</p>
    </Callout>
  );
}
