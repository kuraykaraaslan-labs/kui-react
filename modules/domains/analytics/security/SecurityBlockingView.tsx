'use client';
import { useId, useMemo, useState } from 'react';
import { cn } from '@/libs/utils/cn';
import { Button } from '@/modules/ui/Button';
import { Card } from '@/modules/ui/Card';
import { Textarea } from '@/modules/ui/Textarea';
import { Toggle } from '@/modules/ui/Toggle';
import { insightsFormat } from '../insights/format';
import { fillInsights } from '../insights/messages';
import type { SecurityBlocking } from './types';
import { DEFAULT_SECURITY_TOOLS_MESSAGES, type SecurityToolsMessages } from './toolsMessages';
import { netsContain, parseAgents, parseCountries, parseNets } from './tools';

export type SecurityBlockingValue = { nets: string[]; agents: string[]; crawlers: boolean; countries: string[]; reputation: boolean };

type SecurityBlockingViewProps = {
  /** The saved settings and today's counts. */
  blocking: SecurityBlocking;
  /** Number formats (BCP 47). Default = the browser's. */
  locale?: string;
  /** Any subset of the view's words. */
  messages?: Partial<SecurityToolsMessages>;
  /** Receives the cleaned settings; without it the form is read-only. */
  onSave?: (value: SecurityBlockingValue) => void;
  /** A save is in flight. */
  saving?: boolean;
  className?: string;
};

const REASONS = ['address', 'agent', 'fake-crawler', 'country', 'reputation'] as const;
const LISTS = ['spamhaus', 'feed'] as const;

/**
 * SecurityBlockingView — manual blocking: addresses and ranges, user-agent patterns, the fake-crawler check and the
 * reputation list (with each source's state), and what each refused today. The address list is checked as it is typed: lines that are not an address or a range are
 * named, and a list that contains the viewer's own address cannot be saved (it would lock them out). The patterns are
 * cleaned the way the host stores them (trimmed, lower case, 3 to 200 characters, unique).
 */
export function SecurityBlockingView({ blocking, locale, messages, onSave, saving = false, className }: SecurityBlockingViewProps) {
  const m = useMemo(() => ({ ...DEFAULT_SECURITY_TOOLS_MESSAGES, ...messages }), [messages]);
  const fmt = useMemo(() => insightsFormat(locale), [locale]);
  const id = useId();
  const [netsText, setNetsText] = useState(blocking.nets.join('\n'));
  const [agentsText, setAgentsText] = useState(blocking.agents.join('\n'));
  const [crawlers, setCrawlers] = useState(blocking.crawlers);
  const [countriesText, setCountriesText] = useState(blocking.countries.join(', '));
  const [reputation, setReputation] = useState(blocking.reputation);
  const word = (k: string) => (m as Record<string, string>)[k] ?? k;
  const listLine = (source: (typeof LISTS)[number]) => {
    const l = blocking.lists.find((x) => x.source === source);
    if (!l || (!l.updatedAt && !l.error)) return m.listNever;
    const parts = l.updatedAt ? [fillInsights(m.listState, { count: fmt.int(l.ranges), date: fmt.dateTime(l.updatedAt) })] : [];
    if (l.expired) parts.push(m.listExpired);
    if (l.error) parts.push(fillInsights(m.listError, { error: l.error }));
    return parts.join(' · ');
  };
  const parsed = parseNets(netsText);
  const self = netsContain(blocking.selfIp, parsed.nets);
  const netsError = parsed.invalid.length
    ? fillInsights(m.netsInvalid, { list: parsed.invalid.join(', ') })
    : self
      ? fillInsights(m.netsSelf, { ip: blocking.selfIp })
      : undefined;
  const readOnly = !onSave;

  return (
    <section className={cn('@container flex w-full min-w-0 flex-col gap-4', className)} aria-label={m.blockingTitle}>
      <h2 className="text-xl font-bold text-text-primary">{m.blockingTitle}</h2>
      <Card>
        <form
          className="flex flex-col gap-4"
          onSubmit={(e) => {
            e.preventDefault();
            if (onSave && !netsError) onSave({ nets: parsed.nets, agents: parseAgents(agentsText), crawlers, countries: parseCountries(countriesText), reputation });
          }}
        >
          <Textarea id={`${id}-nets`} label={m.nets} hint={m.netsHint} error={netsError} rows={4} value={netsText} onChange={(e) => setNetsText(e.target.value)} readOnly={readOnly} spellCheck={false} className="font-mono" />
          <Textarea id={`${id}-agents`} label={m.agents} hint={m.agentsHint} rows={3} value={agentsText} onChange={(e) => setAgentsText(e.target.value)} readOnly={readOnly} spellCheck={false} className="font-mono" />
          <Textarea id={`${id}-countries`} label={m.countries} hint={m.countriesHint} rows={2} value={countriesText} onChange={(e) => setCountriesText(e.target.value)} readOnly={readOnly} spellCheck={false} className="font-mono" />
          <Toggle id={`${id}-crawlers`} label={m.crawlers} description={m.crawlersHint} checked={crawlers} onChange={setCrawlers} disabled={readOnly} />
          <Toggle id={`${id}-reputation`} label={m.reputation} description={m.reputationHint} checked={reputation} onChange={setReputation} disabled={readOnly} />
          <ul className="flex flex-col gap-1 text-sm text-text-secondary">
            {LISTS.map((s) => (
              <li key={s}>
                {word(`list_${s}`)}: {listLine(s)}
              </li>
            ))}
          </ul>
          {onSave && (
            <div>
              <Button type="submit" variant="primary" loading={saving} disabled={saving || Boolean(netsError)}>
                {saving ? m.saving : m.save}
              </Button>
            </div>
          )}
        </form>
      </Card>
      <Card title={m.today}>
        <dl className="grid grid-cols-[repeat(auto-fit,minmax(9rem,1fr))] gap-3">
          {REASONS.map((r) => (
            <div key={r} className="flex flex-col gap-0.5">
              <dt className="text-sm text-text-secondary">{word(`today_${r}`)}</dt>
              <dd className="text-2xl font-semibold tabular-nums text-text-primary">{fmt.int(blocking.today[r])}</dd>
            </div>
          ))}
        </dl>
      </Card>
    </section>
  );
}
