'use client';
import { useState } from 'react';
import { FontAwesomeIcon as Icon } from '@fortawesome/react-fontawesome';
import { faPaperPlane, faPlus } from '@fortawesome/free-solid-svg-icons';
import { TicketCard } from '@/modules/domains/event/TicketCard';
import { PricingGrid } from '@/modules/domains/landing/pricing/PricingGrid';
import { AlertBanner } from '@/modules/ui/AlertBanner';
import { Avatar } from '@/modules/ui/Avatar';
import { Badge } from '@/modules/ui/Badge';
import { Button } from '@/modules/ui/Button';
import { Card } from '@/modules/ui/Card';
import { AreaChart } from '@/modules/ui/Chart/charts/AreaChart';
import { ChatThread, type ChatThreadMessage } from '@/modules/ui/ChatThread';
import { Checkbox } from '@/modules/ui/Checkbox';
import { Input } from '@/modules/ui/Input';
import { Progress } from '@/modules/ui/Progress';
import { RadioGroup } from '@/modules/ui/RadioGroup';
import { RangeSlider } from '@/modules/ui/RangeSlider';
import { Select } from '@/modules/ui/Select';
import { StatCard } from '@/modules/ui/StatCard';
import { Toggle } from '@/modules/ui/Toggle';
import { W, type Lang, type Screen } from './words';

const WEEKS = [[420, 510, 470, 640, 720, 890, 660], [380, 430, 500, 520, 610, 700, 580]];

function Panel({ lang }: { lang: Lang }) {
  const w = W[lang].panel;
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">{w.stats.map(([label, value], i) => <StatCard key={label} label={label} value={value} accent={i === 1 ? 'text-primary' : undefined} />)}</div>
      <div className="grid gap-4 lg:grid-cols-3">
        <Card title={w.sales} density="compact" className="lg:col-span-2">
          <AreaChart height={190} ariaLabel={w.sales} series={w.series.map((name, s) => ({ id: name, name, fillOpacity: s ? 0.08 : 0.25, lineStyle: s ? 'dashed' as const : 'solid' as const, data: w.days.map((x, i) => ({ x, y: WEEKS[s][i] })) }))} />
        </Card>
        <Card title={w.goal} density="compact"><div className="flex flex-col items-center gap-3 py-2"><Progress value={78} shape="circle" diameter={132} thickness={12} label={w.goal} labelContent={<span className="text-2xl font-bold">{new Intl.NumberFormat(W[lang].locale, { style: 'percent' }).format(0.78)}</span>} /><p className="text-center text-sm text-text-secondary">{w.goalText}</p></div></Card>
      </div>
      <Card title={w.orders} density="compact" headerRight={<Button size="sm" iconLeft={<Icon icon={faPlus} />}>{w.add}</Button>}>
        <ul className="divide-y divide-border">
          {w.rows.map(([who, what, price, tone, state]) => (
            <li key={who} className="flex items-center gap-3 py-2.5">
              <Avatar name={who} size="sm" /><span className="min-w-0 flex-1"><span className="block truncate text-sm font-medium">{who}</span><span className="block truncate text-xs text-text-secondary">{what}</span></span>
              <Badge variant={tone} dot>{state}</Badge><span className="w-16 text-end text-sm font-semibold tabular-nums max-sm:hidden">{price}</span>
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
}

/** Saturday in a week, 20:30. */
const evening = (now = new Date()) => { const d = new Date(now); d.setDate(d.getDate() + 13 - d.getDay()); d.setHours(20, 30, 0, 0); return d; };

function Shop({ lang }: { lang: Lang }) {
  const w = W[lang], s = w.shop;
  return (
    <div className="space-y-6">
      <TicketCard messages={s.ticket} locale={w.locale} event={{ title: s.event, startAt: evening(), venueName: s.hall, venueCity: s.city }} section={{ sectionName: s.section, seatLabel: 'D4' }}
        ticket={{ ticketId: 'DEMO-D4', orderId: 'demo', orderItemId: 'demo', eventId: 'demo', sectionId: 'demo', seatId: 'demo', eventSeatId: 'demo', pricingId: 'demo', attendeeName: s.guest, qrCode: 'DEMO-D4', status: 'VALID' }} />
      <PricingGrid eyebrow={s.small} title={s.title} subtitle={s.text} locale={w.locale} labels={s.labels} showIntervalToggle={false}
        plans={s.plans.map(([name, description, price, points, button], i) => ({ planId: name, name, description, price, currency: w.currency, interval: 'MONTHLY' as const, isPopular: i === 1, cta: { label: button, href: '#' }, features: points.split('|') }))} />
    </div>
  );
}

function Form({ lang }: { lang: Lang }) {
  const w = W[lang].form;
  const [open, setOpen] = useState(true), [news, setNews] = useState(true), [pay, setPay] = useState('0'), [country, setCountry] = useState('0'), [stock, setStock] = useState(12);
  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <AlertBanner variant="success" title={w.ok} message={w.okText} />
      <AlertBanner variant="warning" message={w.warn} />
      <Card title={w.title} subtitle={w.text} footer={<div className="flex flex-wrap items-center gap-2"><Button>{w.save}</Button><Button variant="outline">{w.cancel}</Button><Button variant="danger" className="ms-auto">{w.remove}</Button></div>}>
        <div className="grid gap-5 sm:grid-cols-2">
          <Input id="t-name" label={w.name} defaultValue={w.nameIs} />
          <Input id="t-mail" label={w.mail} defaultValue={w.mailIs} error={w.mailWrong} />
          <Select id="t-country" label={w.country} options={w.countries.map((label, i) => ({ value: String(i), label }))} value={country} onChange={(e) => setCountry(e.target.value)} />
          <RangeSlider label={w.stock} value={stock} max={50} onChange={setStock} showValue />
          <RadioGroup name="t-pay" legend={w.pay} options={w.pays.map((label, i) => ({ value: String(i), label }))} value={pay} onChange={setPay} />
          <div className="space-y-4"><Toggle id="t-open" label={w.open} description={w.openText} checked={open} onChange={setOpen} /><Checkbox id="t-news" label={w.news} checked={news} onChange={(e) => setNews(e.target.checked)} /></div>
        </div>
      </Card>
    </div>
  );
}

const NINE = new Date(2026, 0, 5, 9, 0).getTime();
function Chat({ lang }: { lang: Lang }) {
  const w = W[lang].chat;
  const line = (who: 'me' | 'other', body: string, i: number): ChatThreadMessage => ({ id: String(i), side: who === 'me' ? 'own' : 'other', author: { name: w[who] }, body, at: NINE + i * 60000 });
  const [items, setItems] = useState(() => w.lines.map(([who, body], i) => line(who, body, i)));
  const [text, setText] = useState('');
  const send = () => { if (!text.trim()) return; setItems((all) => [...all, line('me', text.trim(), all.length), line('other', w.reply, all.length + 1)]); setText(''); };
  return (
    <Card className="mx-auto max-w-2xl" density="compact" title={w.title} subtitle={`${w.other}, ${w.status}`} headerRight={<Avatar name={w.other} size="sm" status="online" />}>
      <ChatThread items={items} locale={W[lang].locale} messages={{ label: w.title, typingOne: '{name}' }} className="h-80"
        composer={<form className="flex items-end gap-2 pt-3" onSubmit={(e) => { e.preventDefault(); send(); }}><Input id="t-chat" hideLabel label={w.write} placeholder={w.write} value={text} onChange={(e) => setText(e.target.value)} className="flex-1" /><Button type="submit" iconOnly aria-label={w.send} title={w.send}><Icon icon={faPaperPlane} /></Button></form>} />
    </Card>
  );
}

export const SCREEN: Record<Screen, (props: { lang: Lang }) => React.JSX.Element> = { panel: Panel, shop: Shop, form: Form, chat: Chat };

/** The one card of the comparison. */
export function Sample({ lang }: { lang: Lang }) {
  const w = W[lang].card;
  return (
    <Card density="compact" title={w.title} subtitle={w.text} headerRight={<Badge variant="primary">{w.badge}</Badge>}>
      <Progress value={64} size="sm" label={w.title} />
      <div className="mt-4 flex flex-wrap gap-2"><span className="inline-flex rounded-md bg-primary px-3 py-1.5 text-sm font-medium text-primary-fg">{w.buy}</span><span className="inline-flex rounded-md border border-border px-3 py-1.5 text-sm font-medium">{w.more}</span></div>
    </Card>
  );
}
