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
import { Toggle } from '@/modules/ui/Toggle';
import { DataTable } from '@/modules/ui/Table/DataTable';
import type { Column } from '@/modules/ui/Table/types';
import { insightsFormat } from '../insights/format';
import { fillInsights } from '../insights/messages';
import type { SecurityFirewall, SecurityFirewallAllow, SecurityFirewallHit, SecurityFirewallMode } from './types';
import { DEFAULT_SECURITY_TOOLS_MESSAGES, type SecurityToolsMessages } from './toolsMessages';

export type SecurityFirewallRate = SecurityFirewall['rate'] & { challenge: boolean };

type SecurityFirewallViewProps = {
  firewall: SecurityFirewall;
  /** Date and number formats (BCP 47). Default = the browser's. */
  locale?: string;
  messages?: Partial<SecurityToolsMessages>;
  /** Without these the screen is read-only. */
  onModeChange?: (mode: SecurityFirewallMode) => void;
  onEarlyChange?: (on: boolean) => void;
  onRateSave?: (value: SecurityFirewallRate) => void;
  /** Lets this hit's first rule pass for its field under its path. */
  onAllow?: (allow: SecurityFirewallAllow) => void;
  onRemoveAllow?: (index: number) => void;
  className?: string;
};

type Row = SecurityFirewallHit & { _id: string };

const MODE: Record<SecurityFirewallMode, { variant: 'neutral' | 'warning' | 'success'; icon: typeof faCircleCheck }> = {
  off: { variant: 'neutral', icon: faCircleMinus },
  learn: { variant: 'warning', icon: faTriangleExclamation },
  block: { variant: 'success', icon: faCircleCheck },
};

/**
 * SecurityFirewallView — the PHP firewall's screen: its mode in words and an icon (off, learning with the day it
 * starts blocking, blocking), early protection, today's counts, the signed rule feed's state; the rate limits and the sign-in challenge (with a note
 * when the site cannot count requests cheaply); what it noticed (outcome, rules, request, field, excerpt, address and
 * the reference a refused visitor can quote) with Allow; and the exceptions. Read-only without the callbacks.
 */
export function SecurityFirewallView({ firewall, locale, messages, onModeChange, onEarlyChange, onRateSave, onAllow, onRemoveAllow, className }: SecurityFirewallViewProps) {
  const m = useMemo(() => ({ ...DEFAULT_SECURITY_TOOLS_MESSAGES, ...messages }), [messages]);
  const fmt = useMemo(() => insightsFormat(locale), [locale]);
  const id = useId();
  const word = (k: string) => (m as Record<string, string>)[k] ?? k;
  const [all, setAll] = useState(String(firewall.rate.all));
  const [notfound, setNotfound] = useState(String(firewall.rate.notfound));
  const [action, setAction] = useState(firewall.rate.action);
  const [challenge, setChallenge] = useState(firewall.challenge);
  const toInt = (v: string) => Math.max(0, Math.min(100000, Number.parseInt(v, 10) || 0));

  const rows: Row[] = firewall.hits.map((h, i) => ({ ...h, _id: `${i}` }));
  const columns: Column<Row>[] = [
    { key: 'at', header: m.when, sortable: true, searchable: false, sortValue: (r) => r.at, render: (r) => <span className="whitespace-nowrap tabular-nums">{fmt.dateTime(r.at)}</span> },
    { key: 'outcome', header: m.outcome, sortable: true, render: (r) => <Badge variant={r.outcome === 'blocked' ? 'error' : 'warning'} size="sm">{word(`outcome_${r.outcome}`)}</Badge> },
    { key: 'rules', header: m.rule, sortable: true, render: (r) => <code className="text-xs">{r.rules}</code> },
    { key: 'path', header: m.request, sortable: true, render: (r) => <code className="inline-block min-w-48 text-xs [overflow-wrap:anywhere]">{r.method} {r.path}</code> },
    { key: 'param', header: m.field, render: (r) => <code className="text-xs">{r.param || '—'}</code> },
    { key: 'excerpt', header: m.detail, render: (r) => <code className="inline-block min-w-48 text-xs text-text-secondary [overflow-wrap:anywhere]">{r.excerpt}</code> },
    { key: 'ip', header: m.address, searchValue: (r) => `${r.ip} ${r.country} ${r.ref}`, render: (r) => <span className="flex flex-col"><code className="text-xs">{r.ip}{r.country ? ` (${r.country})` : ''}</code><span className="text-xs text-text-secondary">{r.ref}</span></span> },
    ...(onAllow ? [{ key: '_allow', header: '', searchable: false, render: (r: Row) => <Button size="xs" variant="outline" onClick={() => onAllow({ rule: r.rules.split(',')[0], param: r.param, path: r.path })}>{m.allowHit}</Button> }] : []),
  ];
  const mode = MODE[firewall.mode];

  return (
    <section className={cn('@container flex w-full min-w-0 flex-col gap-4', className)} aria-label={m.firewallTitle}>
      <h2 className="text-xl font-bold text-text-primary">{m.firewallTitle}</h2>
      <Card title={m.firewallTitle}>
        <div className="flex flex-col gap-3">
          <div className="flex flex-wrap items-center gap-3">
            <Badge variant={mode.variant}><FontAwesomeIcon icon={mode.icon} className="mr-1" aria-hidden="true" />{word(`modeShort_${firewall.mode}`)}</Badge>
            {firewall.mode === 'learn' && firewall.learnUntil && <span className="text-sm text-text-secondary">{fillInsights(m.learnUntil, { date: fmt.dateTime(firewall.learnUntil) })}</span>}
          </div>
          {onModeChange && (
            <Select id={`${id}-mode`} label={m.mode} value={firewall.mode} onChange={(e) => onModeChange(e.target.value as SecurityFirewallMode)} options={(['off', 'learn', 'block'] as const).map((k) => ({ value: k, label: word(`mode_${k}`) }))} className="w-96 max-w-full" />
          )}
          <p className="text-sm text-text-secondary">{m.firewallNote}</p>
          <div className="flex flex-wrap items-center gap-3">
            <span className="text-sm text-text-primary">{firewall.early ? m.earlyOn : m.earlyOff}</span>
            {onEarlyChange && <Button size="sm" variant="outline" onClick={() => onEarlyChange(!firewall.early)}>{firewall.early ? m.earlyTurnOff : m.earlyTurnOn}</Button>}
          </div>
          <dl className="grid grid-cols-[repeat(auto-fit,minmax(9rem,1fr))] gap-3">
            <div><dt className="text-sm text-text-secondary">{m.blockedToday}</dt><dd className="text-2xl font-semibold tabular-nums text-text-primary">{fmt.int(firewall.blockedToday)}</dd></div>
            <div><dt className="text-sm text-text-secondary">{m.learnedToday}</dt><dd className="text-2xl font-semibold tabular-nums text-text-primary">{fmt.int(firewall.learnedToday)}</dd></div>
          </dl>
          <p className="text-sm text-text-secondary">
            {!firewall.feed.on
              ? m.feedOff
              : !firewall.feed.issuedAt
                ? m.feedNone
                : fillInsights(m.feedState, { count: fmt.int(firewall.feed.rules), date: fmt.dateTime(firewall.feed.issuedAt) })}
            {firewall.feed.on && firewall.feed.issuedAt && firewall.feed.disabled.length > 0 && ` ${fillInsights(m.feedDisabled, { list: firewall.feed.disabled.join(', ') })}`}
            {firewall.feed.on && firewall.feed.error && ` ${fillInsights(m.feedError, { error: firewall.feed.error })}`} {m.feedNote}
          </p>
        </div>
      </Card>
      <Card title={m.rateTitle}>
        <form
          className="flex flex-col gap-4"
          onSubmit={(e) => {
            e.preventDefault();
            onRateSave?.({ all: toInt(all), notfound: toInt(notfound), action, challenge });
          }}
        >
          {!firewall.fastCounter && <Callout variant="warning" title={null}>{m.noFastCounter}</Callout>}
          <div className="grid gap-3 @2xl:grid-cols-3">
            <Input id={`${id}-all`} label={m.rateAll} hint={m.rateAllHint} inputMode="numeric" value={all} onChange={(e) => setAll(e.target.value)} readOnly={!onRateSave} />
            <Input id={`${id}-404`} label={m.rateNotfound} hint={m.rateNotfoundHint} inputMode="numeric" value={notfound} onChange={(e) => setNotfound(e.target.value)} readOnly={!onRateSave} />
            <Select id={`${id}-act`} label={m.rateAction} value={action} onChange={(e) => setAction(e.target.value as 'throttle' | 'block')} options={(['throttle', 'block'] as const).map((k) => ({ value: k, label: word(`rateAction_${k}`) }))} disabled={!onRateSave} />
          </div>
          <Toggle id={`${id}-challenge`} label={m.challengeLabel} description={m.challengeHint} checked={challenge} onChange={setChallenge} disabled={!onRateSave} />
          {onRateSave && <div><Button type="submit" variant="primary">{m.save}</Button></div>}
          <p className="text-sm text-text-secondary">{fillInsights(m.limitedToday, { count: fmt.int(firewall.limitedToday) })}</p>
        </form>
      </Card>
      <Card title={m.noticed}>
        {rows.length > 0 && <p className="mb-3 text-sm text-text-secondary">{m.noticedNote}</p>}
        <DataTable mode="paginated" className="overflow-x-auto" caption={m.noticed} columns={columns} rows={rows} rowId={(r) => r._id} searchable pageSize={20} emptyMessage={m.nothingNoticed} />
      </Card>
      {firewall.allow.length > 0 && (
        <Card title={m.exceptions}>
          <ul className="flex flex-col gap-2">
            {firewall.allow.map((a, i) => (
              <li key={`${a.rule}-${a.param}-${a.path}-${i}`} className="flex flex-wrap items-center gap-2 text-sm">
                {onRemoveAllow && <Button size="xs" variant="outline" onClick={() => onRemoveAllow(i)}>{m.remove}</Button>}
                <code className="text-xs">{a.rule}</code>
                <span className="text-text-secondary">· {a.param || m.anyField} · {a.path || m.anyPath}</span>
              </li>
            ))}
          </ul>
        </Card>
      )}
    </section>
  );
}
