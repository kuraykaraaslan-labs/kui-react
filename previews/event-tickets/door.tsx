'use client';
import { useState } from 'react';
import { faCircleCheck, faCircleXmark, faClock, faQrcode } from '@fortawesome/free-solid-svg-icons';
import { cn } from '@/libs/utils/cn';
import { AlertBanner } from '@/modules/ui/AlertBanner';
import { Button } from '@/modules/ui/Button';
import { Card } from '@/modules/ui/Card';
import { Input } from '@/modules/ui/Input';
import { PageHeader } from '@/modules/ui/PageHeader';
import { Progress } from '@/modules/ui/Progress';
import { Select } from '@/modules/ui/Select';
import { Icon, Quiet, ring, useDesk } from './ui';
import { codeOf, event, inside, jump, mine, MIN, order, placeOf, scan, section, session, taken, venue, zoneOf, type Scan, type Session, type World } from './world';

/** Codes worth trying: the visitor's own first, then each kind of ticket the door must refuse. */
function useTries(s: Session): { key: string; code: string; label: string; note: string }[] {
  const { w, world } = useDesk(), t = w.door, of = (test: (o: World['orders'][number]) => boolean) => world.orders.find((o) => !o.mine && test(o)), first = (key: 'guest' | 'refunded' | 'night' | 'venue', o = of(() => false)) => (o ? [{ key, code: codeOf(o, 0), label: t.tries[key], note: o.buyer }] : []);
  const own = mine(world).filter((o) => o.status === 'completed').flatMap((o) => o.lines.map((l, i) => ({ key: codeOf(o, i), code: codeOf(o, i), label: t.yours, note: `${section(world, session(world, o.session), l.section)?.name ?? ''} ${l.seat ? placeOf(l.seat) : ''}${o.session === s.id ? '' : ` · ${event(world, session(world, o.session).event).name}`}` })));
  const [guest] = useState(() => of((o) => o.session === s.id && o.status === 'completed' && !o.lines[0].usedAt)?.id);
  const other = (same: boolean) => of((o) => { const x = session(world, o.session); return o.status === 'completed' && x.id !== s.id && (x.venue === s.venue) === same; });
  return [...own, ...(own.length < 2 ? first('guest', order(world, guest ?? -1)) : []), ...first('refunded', of((o) => o.status === 'refunded' && session(world, o.session).venue === s.venue)), ...first('night', other(true)), ...first('venue', other(false)), { key: 'payload', code: 'HTTPS://EXAMPLE.COM/MENU', label: t.tries.payload, note: t.menu }];
}

export function useSays() {
  const { w, world, f } = useDesk();
  return (x: Scan) => { const zone = zoneOf(world, session(world, x.session)), [head, text] = x.reason ? w.door.reasons[x.reason] : w.door.welcome; return { head, text: text.replace('{when}', x.when ? (x.reason === 'night' ? `${f.long(x.when, zone)}, ${f.hour(x.when, zone)}` : f.hour(x.when, zone)) : '') }; };
}

export function Door({ s, list, choose }: { s: Session; list: Session[]; choose: (id: number) => void }) {
  const { w, world, f, act } = useDesk(), t = w.door, [text, setText] = useState(''), tries = useTries(s), says = useSays(), zone = zoneOf(world, s), opens = s.at - world.settings.early * MIN, mineToo = world.scans.filter((x) => x.session === s.id), last = mineToo[0], went = inside(world, s.id), sold = taken(world, s.id).sold;
  const ask = (code: string) => act((x) => scan(x, s.id, code));
  return (
    <div className="space-y-4">
      <PageHeader title={w.owner.door} subtitle={t.about} />
      <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_16rem]"><Select id="night" label={t.night} value={String(s.id)} onChange={(e) => choose(+e.target.value)} options={list.map((x) => ({ value: String(x.id), label: `${event(world, x.event).name}, ${f.day(x.at, zoneOf(world, x))} ${f.hour(x.at, zoneOf(world, x))} · ${venue(world, x.venue).name}` }))} /><div className="self-end"><p className="mb-1 flex justify-between text-sm"><span>{t.inside}</span><span className="font-bold tabular-nums">{f.n(went)} / {f.n(sold)}</span></p><Progress value={sold ? (went / sold) * 100 : 0} label={t.inside} /></div></div>
      {world.now < opens && <AlertBanner variant="info" title={t.closed(f.long(opens, zone), f.hour(opens, zone))} message={t.closedText} action={{ label: t.jump, onClick: () => act((x) => jump(x, opens + 20 * MIN)) }} />}
      <div className="grid gap-4 lg:grid-cols-2">
        <section role="status" aria-label={t.answer} className={cn('flex min-h-64 flex-col items-center justify-center gap-2 rounded-2xl border-2 p-6 text-center', !last ? 'border-dashed border-border-strong text-text-secondary' : last.ok ? 'border-success bg-success-subtle text-success-fg' : last.reason === 'early' ? 'border-warning bg-warning-subtle text-warning-fg' : 'border-error bg-error-subtle text-error-fg')}>
          <Icon icon={!last ? faQrcode : last.ok ? faCircleCheck : last.reason === 'early' ? faClock : faCircleXmark} className="h-14 w-14" />
          {last ? <><p className="text-2xl font-black">{says(last).head}</p><p className="text-sm">{says(last).text}</p>{last.place && <p className="mt-2 text-lg font-bold">{last.place}</p>}{last.who && <p className="text-sm">{last.who}</p>}<p className="font-mono text-xs break-all">{last.text}</p></> : <p className="text-sm">{t.wait}</p>}
        </section>
        <Card title={t.scan} subtitle={t.scanText}>
          <ul className="space-y-2">{tries.map((x) => <li key={x.key}><button type="button" onClick={() => ask(x.code)} className={cn('flex w-full items-center gap-3 rounded-lg border border-border px-3 py-2 text-start hover:border-primary hover:bg-primary-subtle', ring)}><Icon icon={faQrcode} className="h-5 w-5 text-text-secondary" /><span className="min-w-0 flex-1 text-sm"><span className="block font-semibold">{x.label}</span><span className="block truncate text-xs text-text-secondary">{x.note}</span></span><span className="max-w-28 truncate font-mono text-xs">{x.code}</span></button></li>)}</ul>
          <form className="mt-4 flex items-end gap-2" onSubmit={(e) => { e.preventDefault(); if (text.trim()) { ask(text); setText(''); } }}><Input id="code" label={t.typed} placeholder="ABC234-1" value={text} onChange={(e) => setText(e.target.value)} className="flex-1 font-mono" /><Button type="submit" variant="outline">{t.check}</Button></form>
        </Card>
      </div>
      <Card title={t.log}>{mineToo.length ? <ol className="divide-y divide-border text-sm">{mineToo.slice(0, 12).map((x) => <li key={x.id} className="flex flex-wrap items-center gap-x-3 py-2"><time className="text-text-secondary tabular-nums">{f.hour(x.at, zone)}</time><span className={cn('font-semibold', x.ok ? 'text-success-fg' : 'text-error-fg')}>{says(x).head}</span><Quiet>{[x.place, x.who].filter(Boolean).join(' · ')}</Quiet><span className="ms-auto font-mono text-xs break-all">{x.text}</span></li>)}</ol> : <p className="text-sm text-text-secondary">{t.noLog}</p>}</Card>
    </div>
  );
}
