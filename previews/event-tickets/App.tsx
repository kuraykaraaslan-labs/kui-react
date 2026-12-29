'use client';
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import QRCode from 'qrcode';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faArrowLeft, faCircleCheck, faCircleXmark, faClock, faExpand, faQrcode, faRotateLeft, faXmark } from '@fortawesome/free-solid-svg-icons';
import { cn } from '@/libs/utils/cn';
import { Button } from '@/modules/ui/Button';
import { Stepper } from '@/modules/ui/Stepper';
import { SeatMapPicker } from '@/modules/domains/event/SeatMapPicker';
import { TicketCard } from '@/modules/domains/event/TicketCard';
import { back, isLook, LOOKS, MAP, MAX, newOffice, officeFor, pass, pay, priceOf, review, scan, seatOf, toDoor, toggle, treeOf, type Look, type Office, type Ticket } from './hall';
import { W, type Lang } from './words';

/** The next Saturday, 20:30. */
const evening = (now = new Date()) => { const d = new Date(now); d.setDate(d.getDate() + ((6 - d.getDay() + 7) % 7 || 7)); d.setHours(20, 30, 0, 0); return d; };
const clock = (left: number) => `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`;
const iconLink = 'inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-md text-text-secondary hover:bg-surface-overlay hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus';

export function App({ lang, look = 'seats', back: page }: { lang: Lang; /** The first view; the page can ask for another with the window event `kui:look`. */ look?: Look; /** The page around the frame to go back to. */ back?: string }) {
  const w = W[lang];
  const locale = lang === 'tr' ? 'tr-TR' : 'en-GB';
  const [office, setOffice] = useState<Office>(() => officeFor(look));
  // One more for each fresh start, so the map opens on the whole hall again.
  const [starts, setStarts] = useState(0);
  const start = useMemo(() => evening(), []);
  const money = useMemo(() => new Intl.NumberFormat(locale, { style: 'currency', currency: lang === 'tr' ? 'TRY' : 'EUR', maximumFractionDigits: 0 }), [locale, lang]);
  const formatPrice = useMemo(() => (n: number) => money.format(n), [money]);
  const time = (at: number | Date) => new Intl.DateTimeFormat(locale, { hour: '2-digit', minute: '2-digit' }).format(at);

  useEffect(() => {
    const show = (e: Event) => { const next: unknown = (e as CustomEvent).detail; if (isLook(next)) { setOffice(officeFor(next)); setStarts((n) => n + 1); } };
    window.addEventListener('kui:look', show);
    return () => window.removeEventListener('kui:look', show);
  }, []);
  const running = office.step === 'seats' || office.step === 'hold';
  useEffect(() => {
    if (!running) return;
    const timer = setInterval(() => { if (!document.hidden) setOffice((o) => pass(o)); }, 1000);
    return () => clearInterval(timer);
  }, [running]);

  // A new step starts at its heading, for the eye and for a screen reader.
  const heading = useRef<HTMLHeadingElement>(null);
  const before = useRef(office.step);
  useEffect(() => { if (before.current !== office.step) { before.current = office.step; heading.current?.focus(); window.scrollTo?.(0, 0); } }, [office.step]);

  const tree = useMemo(() => treeOf(office, lang, w.sections), [office.seats, lang, w.sections]); // eslint-disable-line react-hooks/exhaustive-deps -- only the seats change the hall
  const name = (id: string) => { const s = seatOf(id); return w.seat(w.sections[s.section], s.row + s.number); };
  const total = money.format(office.mine.reduce((sum, id) => sum + priceOf(id, lang), 0));
  const at = LOOKS.indexOf(office.step);
  const canFill = typeof document !== 'undefined' && document.fullscreenEnabled;
  const fill = () => {
    const top = window.frameElement ?? document.documentElement;
    const doc = top.ownerDocument;
    void (doc.fullscreenElement ? doc.exitFullscreen() : top.requestFullscreen()).catch(() => { /* the browser said no: the frame stays */ });
  };
  const h2 = (text: string) => <h2 ref={heading} tabIndex={-1} className="text-lg font-semibold text-text-primary outline-none">{text}</h2>;

  const seats = (
    <section aria-label={w.yours} className="space-y-3 rounded-xl border border-border bg-surface-raised p-4">
      <h3 className="text-sm font-semibold text-text-primary">{w.yours}</h3>
      {office.expired && <p role="alert" className="rounded-lg border border-warning bg-warning-subtle p-3 text-sm text-warning-fg"><strong className="block font-semibold">{w.expired}</strong>{w.expiredText}</p>}
      {office.mine.length === 0 ? <p className="text-sm text-text-secondary">{w.none}</p> : (
        <>
          <ul className="divide-y divide-border text-sm">
            {office.mine.map((id) => (
              <li key={id} className="flex items-center gap-2 py-2">
                <span className="min-w-0 flex-1 text-text-primary">{name(id)}</span>
                <span className="tabular-nums text-text-secondary">{money.format(priceOf(id, lang))}</span>
                {office.step === 'seats' && <button type="button" onClick={() => setOffice((o) => toggle(o, id))} aria-label={w.remove(name(id))} className={cn(iconLink, 'h-7 w-7')}><FontAwesomeIcon icon={faXmark} className="h-3.5 w-3.5" aria-hidden="true" /></button>}
              </li>
            ))}
            <li className="flex justify-between py-2 font-semibold text-text-primary"><span>{w.total}</span><span className="tabular-nums">{total}</span></li>
          </ul>
          {office.left !== undefined && (
            <div className="rounded-lg bg-surface-overlay p-3 text-sm">
              <p className="flex items-center gap-2 font-semibold text-text-primary"><FontAwesomeIcon icon={faClock} className="h-3.5 w-3.5" aria-hidden="true" />{w.held}<span role="timer" className={cn('ms-auto tabular-nums', office.left <= 60 && 'text-error-fg')}>{clock(office.left)}</span></p>
              <p className="mt-1 text-text-secondary">{w.heldText}</p>
              <button type="button" onClick={() => setOffice((o) => pass(o, o.left ?? 0))} className="mt-2 rounded text-xs font-medium text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus">{w.skip}</button>
            </div>
          )}
        </>
      )}
      {office.step === 'seats' && <Button className="w-full" disabled={!office.mine.length} onClick={() => setOffice(review)}>{w.review}</Button>}
    </section>
  );

  const views: Record<Look, () => ReactNode> = {
    seats: () => (
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <SeatMapPicker key={starts} sections={tree} selectedSeatIds={office.mine} onSeatToggle={(id) => setOffice((o) => toggle(o, id))} maxSelectable={MAX}
          mapShapes={MAP.shapes} mapViewBox={MAP.viewBox} mapMaxWidth={680} stagePoints={MAP.stage.points} stageLabel={w.map.stage} stageLabelX={MAP.stage.x} stageLabelY={MAP.stage.y}
          messages={w.map} formatPrice={formatPrice} className="self-start" />
        {seats}
      </div>
    ),
    hold: () => (
      <div className="mx-auto grid max-w-3xl gap-4 md:grid-cols-2">
        <section className="space-y-3 rounded-xl border border-border bg-surface-raised p-4">
          {h2(w.payTitle)}
          <p className="text-sm text-text-secondary">{w.payText}</p>
          <div className="flex flex-wrap gap-2"><Button onClick={() => setOffice(pay)}>{w.pay} · {total}</Button><Button variant="outline" onClick={() => setOffice(back)}>{w.change}</Button></div>
        </section>
        {seats}
      </div>
    ),
    ticket: () => (
      <div className="mx-auto max-w-3xl space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3"><div>{h2(w.ready)}<p className="text-sm text-text-secondary">{w.readyText}</p></div><Button onClick={() => setOffice(toDoor)}>{w.toDoor}</Button></div>
        {office.tickets.filter((t) => !t.other).map((t) => (
          <TicketCard key={t.code} messages={w.card} locale={locale} code={<Qr code={t.code} label={w.qr(t.code)} />}
            ticket={{ ticketId: t.code, orderId: 'demo', orderItemId: t.code, eventId: 'evening', sectionId: seatOf(t.seat!).section, seatId: t.seat!, eventSeatId: t.seat!, pricingId: seatOf(t.seat!).section, attendeeName: w.visitor, qrCode: t.code, status: t.usedAt === undefined ? 'VALID' : 'USED' }}
            event={{ title: w.event, startAt: start, venueName: w.hall, venueCity: w.city }}
            section={{ sectionName: w.sections[seatOf(t.seat!).section], seatLabel: seatOf(t.seat!).row + seatOf(t.seat!).number }} />
        ))}
      </div>
    ),
    door: () => {
      const a = office.answer;
      const good = a?.result === 'in';
      return (
        <div className="mx-auto grid max-w-3xl gap-4 md:grid-cols-2">
          <section className="space-y-3 rounded-xl border border-border bg-surface-raised p-4">
            {h2(w.doorTitle)}
            <p className="text-sm text-text-secondary">{w.doorText}</p>
            <ul className="space-y-2">
              {office.tickets.map((t: Ticket) => (
                <li key={t.code} className="flex items-center gap-3 rounded-lg border border-border p-2.5 text-sm">
                  <span className="min-w-0 flex-1"><span className="block font-medium text-text-primary">{t.seat ? name(t.seat) : w.otherNight}</span><span className="block truncate font-mono text-xs text-text-secondary">{t.code}</span></span>
                  <Button size="sm" variant="outline" aria-label={`${w.scan}: ${t.seat ? name(t.seat) : w.otherNight}`} onClick={() => setOffice((o) => scan(o, t.code, Date.now()))}>{w.scan}</Button>
                </li>
              ))}
            </ul>
            <Button size="sm" variant="ghost" onClick={() => setOffice(back)}>{w.toTickets}</Button>
          </section>
          <section role="status" className={cn('flex min-h-56 flex-col items-center justify-center gap-2 rounded-xl border p-6 text-center', !a ? 'border-dashed border-border-strong text-text-secondary' : good ? 'border-success bg-success-subtle text-success-fg' : 'border-error bg-error-subtle text-error-fg')}>
            <FontAwesomeIcon icon={!a ? faQrcode : good ? faCircleCheck : faCircleXmark} className="h-12 w-12" aria-hidden="true" />
            {a && <><p className="text-xl font-semibold">{w.answers[a.result][0]}</p><p className="text-sm">{w.answers[a.result][1]}{a.usedAt !== undefined && ` ${time(a.usedAt)}`}</p></>}
          </section>
        </div>
      );
    },
  };

  return (
    <div className="min-h-screen bg-surface-base text-text-primary">
      <header className="sticky top-0 z-20 flex items-center gap-2 border-b border-border bg-surface-raised px-3 py-2">
        {page && <a href={page} target="_top" aria-label={w.back} title={w.back} className={iconLink}><FontAwesomeIcon icon={faArrowLeft} className="h-4 w-4" aria-hidden="true" /></a>}
        <div className="min-w-0 flex-1 ps-1 leading-tight">
          <h1 className="truncate text-sm font-semibold">{w.event}</h1>
          <p className="truncate text-xs text-text-secondary">{new Intl.DateTimeFormat(locale, { weekday: 'short', day: 'numeric', month: 'long' }).format(start)}, {time(start)} · {w.hall}</p>
        </div>
        <Button size="sm" variant="ghost" iconOnly aria-label={w.reset} onClick={() => { setOffice(newOffice()); setStarts((n) => n + 1); }}><FontAwesomeIcon icon={faRotateLeft} className="h-3.5 w-3.5" aria-hidden="true" /></Button>
        {canFill && <Button size="sm" variant="ghost" iconOnly aria-label={w.full} onClick={fill}><FontAwesomeIcon icon={faExpand} className="h-3.5 w-3.5" aria-hidden="true" /></Button>}
      </header>
      <main className="mx-auto max-w-6xl space-y-5 p-4">
        <Stepper steps={w.steps.map((label, i) => ({ label, state: i < at ? 'complete' : i === at ? 'active' : 'pending' }))} className="mx-auto max-w-xl" />
        {views[office.step]()}
        <p className="text-center text-xs text-text-secondary">{w.sample}</p>
      </main>
    </div>
  );
}

/** A code a phone can really read; it says only the ticket's demo number. */
function Qr({ code, label }: { code: string; label: string }) {
  const [src, setSrc] = useState('');
  useEffect(() => {
    let live = true;
    void QRCode.toString(code, { type: 'svg', margin: 1 }).then((svg) => { if (live) setSrc(`data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`); });
    return () => { live = false; };
  }, [code]);
  return src ? <img src={src} alt={label} className="h-full w-full rounded bg-white" /> : null;
}
