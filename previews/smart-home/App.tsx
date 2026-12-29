'use client';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faArrowLeft, faBolt, faCube, faExpand, faForwardStep, faHouse, faLightbulb, faPause, faPlay, faRotateLeft, faShieldHalved, faTemperatureHalf,
} from '@fortawesome/free-solid-svg-icons';
import type { IconDefinition } from '@fortawesome/fontawesome-svg-core';
import { cn } from '@/libs/utils/cn';
import { AppShell } from '@/modules/app/AppShell';
import { AppSidebar } from '@/modules/app/AppSidebar';
import { AppTopBar } from '@/modules/app/AppTopBar';
import { Button } from '@/modules/ui/Button';
import { confirmDialog, ConfirmHost } from '@/modules/ui/ConfirmDialog';
import { WidgetBoard } from '@/modules/app/WidgetKit/WidgetBoard';
import { WidgetKitProvider } from '@/modules/app/WidgetKit/WidgetKitContext';
import { exportBoard, type BoardDocument, type BoardPlacement } from '@/modules/app/WidgetKit/settings/board';
import type { ControlRequest, SlotData } from '@/modules/app/WidgetKit/kind';
import { BOARD_IDS, forgetBoards, loadBoards, sampleBoards, saveBoards, type BoardId } from './boards';
import { clockOf, command, END, atLeast, newHouse, pass, RUNS, sources, STEPS, toNextStep, type House, type Source } from './house';
import { renderIcon } from './icons';
import { KINDS, VIEWS } from './kinds';
import { W, type Lang } from './words';
import type { WidgetKitHost } from '@/modules/app/WidgetKit/WidgetKitContext';

const BOARD_ICONS: Record<BoardId, IconDefinition> = { home: faHouse, rooms: faTemperatureHalf, lights: faLightbulb, energy: faBolt, safety: faShieldHalved };
/** One beat a second: four minutes of the evening, one while an alarm waits. */
const BEAT = 1000;

const store = (() => { try { return window.localStorage; } catch { return null; } })();
/** What a link on the page around the frame can ask for: a board, the evening's lights, the alarm, or the cards being set up. */
export const LOOKS = ['home', 'rooms', 'lights', 'energy', 'safety', 'alarm', 'edit'] as const;
export type Look = (typeof LOOKS)[number];
export const isLook = (name: unknown): name is Look => LOOKS.includes(name as Look);
const boardOf = (look: Look): BoardId => (look === 'alarm' || look === 'edit' ? 'home' : look);
const houseFor = (look: Look, h: House): House => (look === 'alarm' ? atLeast(newHouse(), 'leak') : look === 'lights' ? atLeast(h, 'dinner') : h);

const bindingOf = (p: BoardPlacement) => (p.binding ?? {}) as Record<string, string>;
/** The command a control card sends: the value it is bound to, or what its button runs. */
const commandOf = (p: BoardPlacement) => (p.type === 'control.button' ? bindingOf(p).run : bindingOf(p).value);

export function App({ lang, model, back, look = 'home', texts }: { lang: Lang; /** The first view; the page can ask for another with the window event `kui:look`. */ look?: Look; /** Paths on the site around the frame: the 3D house, and the page to go back to. */ model?: string; back?: string; texts?: Pick<WidgetKitHost, 'messages' | 'templateText' | 'kindText'> }) {
  const w = W[lang];
  const [house, setHouse] = useState<House>(() => houseFor(look, newHouse()));
  const [playing, setPlaying] = useState(true);
  const [board, setBoard] = useState<BoardId>(boardOf(look));
  // One more for each view that was asked for, so the board starts again in its edit mode, or out of it.
  const [asked, setAsked] = useState({ look, times: 0 });
  const [boards, setBoards] = useState(() => loadBoards(lang, KINDS, store));
  const [changed, setChanged] = useState<Partial<Record<BoardId, BoardDocument>>>(() => {
    const sample = sampleBoards(lang);
    return Object.fromEntries(BOARD_IDS.filter((id) => JSON.stringify(exportBoard(sample[id], KINDS)) !== JSON.stringify(exportBoard(boards[id], KINDS))).map((id) => [id, boards[id]]));
  });
  const over = house.at >= END;

  useEffect(() => {
    const show = (e: Event) => {
      const next: unknown = (e as CustomEvent).detail;
      if (!isLook(next)) return;
      setBoard(boardOf(next));
      setHouse((h) => houseFor(next, h));
      setAsked((a) => ({ look: next, times: a.times + 1 }));
    };
    window.addEventListener('kui:look', show);
    return () => window.removeEventListener('kui:look', show);
  }, []);

  useEffect(() => {
    if (!playing || over) return;
    const timer = setInterval(() => { if (!document.hidden) setHouse((h) => pass(h, h.alarm && h.valve ? 1 : 4)); }, BEAT);
    return () => clearInterval(timer);
  }, [playing, over]);

  const change = (doc: BoardDocument) => {
    const next = { ...changed, [board]: exportBoard(doc, KINDS) };
    setBoards((all) => ({ ...all, [board]: doc }));
    setChanged(next);
    saveBoards(lang, next, store);
  };
  const reset = async () => {
    const yes = await confirmDialog({ title: w.resetTitle, message: w.resetText, tone: 'warning', confirmLabel: w.reset, cancelLabel: w.resetNo, closeLabel: w.closeQuestion });
    if (!yes) return;
    forgetBoards(lang, store);
    setChanged({});
    setBoards(sampleBoards(lang));
    setHouse(newHouse());
    setBoard('home');
    setPlaying(true);
  };

  const list = useMemo(() => sources(house, lang), [house, lang]);
  const doc = boards[board];
  const data = useMemo(() => {
    const byKey = new Map(list.map((s) => [s.key, s.data]));
    return Object.fromEntries(doc.placements.map((p) => [p.id, Object.fromEntries(Object.entries(bindingOf(p)).map(([slot, key]) => [slot, byKey.get(key)])) as Record<string, SlotData | undefined>]));
  }, [list, doc.placements]);

  const control = async (id: string, request: ControlRequest) => {
    const card = doc.placements.find((p) => p.id === id);
    const key = card && commandOf(card);
    if (!key) throw new Error(w.notSet);
    if (key === 'locks.front' && request.value === false) {
      const yes = await confirmDialog({ title: w.unlockTitle, message: w.unlockText, tone: 'warning', confirmLabel: w.unlockYes, cancelLabel: w.resetNo, closeLabel: w.closeQuestion });
      if (!yes) throw new DOMException('cancelled', 'AbortError');
    }
    setHouse((h) => command(h, key, request.value));
  };

  const host = useMemo<WidgetKitHost>(() => ({ renderIcon, locale: lang === 'tr' ? 'tr-TR' : 'en-GB', ...texts }), [lang, texts]);
  const now = clockOf(house.at).getTime();
  const time = new Intl.DateTimeFormat(host.locale, { hour: '2-digit', minute: '2-digit' }).format(now);
  const closeWater = () => setHouse((h) => command(h, 'water.valve', false));
  const canFill = typeof document !== 'undefined' && document.fullscreenEnabled;
  const fill = useCallback(() => {
    const top = window.frameElement ?? document.documentElement;
    const page = top.ownerDocument;
    void (page.fullscreenElement ? page.exitFullscreen() : top.requestFullscreen()).catch(() => { /* the browser said no: the frame stays */ });
  }, []);

  return (
    <WidgetKitProvider value={host}>
      <AppShell
        activeView={board}
        mobileSidebarTitle={w.nav}
        openSidebarLabel={w.openNav}
        closeSidebarLabel={w.closeNav}
        logo={
          <span className="flex min-w-0 items-center gap-2.5">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-fg"><FontAwesomeIcon icon={faHouse} className="h-3.5 w-3.5" aria-hidden="true" /></span>
            <span className="min-w-0 leading-tight">
              <span className="block truncate text-sm font-semibold text-text-primary">{w.title}</span>
              <span className="block truncate text-xs text-text-secondary">{w.subtitle}</span>
            </span>
          </span>
        }
        sidebar={
          <AppSidebar
            navItems={BOARD_IDS.map((id) => ({
              id, label: w.boards[id], icon: <FontAwesomeIcon icon={BOARD_ICONS[id]} className="h-4 w-4" aria-hidden="true" />,
              ...(id === 'safety' && house.alarm ? { badge: 1 } : {}),
            }))}
            activeId={board}
            searchable={false}
            messages={{ navigation: w.nav, collapseSidebar: w.closeNav, expandSidebar: w.openNav }}
            onSelect={(id) => { setBoard(id as BoardId); setAsked((a) => ({ ...a, look: id as BoardId })); }}
            footer={({ collapsed }) => (collapsed ? null : (
              <div className="space-y-2 p-3 text-xs text-text-secondary">
                {model && (
                  <a href={model} target="_top" className="inline-flex items-center gap-2 rounded-md font-medium text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus">
                    <FontAwesomeIcon icon={faCube} className="h-3.5 w-3.5" aria-hidden="true" /> {w.model}
                  </a>
                )}
                <p>{w.sample}</p>
              </div>
            ))}
          />
        }
        topbar={
          <AppTopBar
            start={
              <>
                {back && (
                  <a href={back} target="_top" aria-label={w.back} title={w.back} className="inline-flex h-9 w-9 items-center justify-center rounded-md text-text-secondary hover:bg-surface-overlay hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus">
                    <FontAwesomeIcon icon={faArrowLeft} className="h-4 w-4" aria-hidden="true" />
                  </a>
                )}
                <span className="ps-1 text-sm tabular-nums text-text-primary"><span className="sr-only">{w.time}: </span><strong className="font-semibold">{time}</strong></span>
              </>
            }
            end={
              <>
                <Button size="sm" variant="ghost" onClick={() => setPlaying((p) => !p)} disabled={over} aria-label={playing ? w.pause : w.play} iconOnly>
                  <FontAwesomeIcon icon={playing && !over ? faPause : faPlay} className="h-3.5 w-3.5" aria-hidden="true" />
                </Button>
                <Button size="sm" variant="ghost" onClick={() => setHouse(toNextStep)} disabled={over || Boolean(house.alarm && house.valve)} aria-label={w.next} iconOnly>
                  <FontAwesomeIcon icon={faForwardStep} className="h-3.5 w-3.5" aria-hidden="true" />
                </Button>
                <Button size="sm" variant="ghost" onClick={() => void reset()} aria-label={w.reset} iconOnly>
                  <FontAwesomeIcon icon={faRotateLeft} className="h-3.5 w-3.5" aria-hidden="true" />
                </Button>
                {canFill && (
                  <Button size="sm" variant="ghost" onClick={fill} aria-label={w.full} iconOnly>
                    <FontAwesomeIcon icon={faExpand} className="h-3.5 w-3.5" aria-hidden="true" />
                  </Button>
                )}
              </>
            }
          />
        }
      >
        <Story house={house} lang={lang} onClose={closeWater} onLook={board === 'safety' ? undefined : () => setBoard('safety')} />
        <WidgetBoard
          key={`${board}:${asked.times}`}
          defaultEditing={asked.look === 'edit' && board === 'home'}
          doc={doc}
          onChange={change}
          data={data}
          kinds={KINDS}
          views={VIEWS}
          now={now}
          onControl={control}
          controlDisabledReason={(p) => (p.type.startsWith('control.') && !commandOf(p) ? w.notSet : undefined)}
          renderDataEditor={(p, update) => <DataEditor placement={p} update={update} list={list} lang={lang} />}
        />
      </AppShell>
      <ConfirmHost />
    </WidgetKitProvider>
  );
}

/** Where the evening is: one line, a dot for each part, and the alarm's answer when it waits. */
function Story({ house, lang, onClose, onLook }: { house: House; lang: Lang; onClose: () => void; onLook?: () => void }) {
  const w = W[lang];
  const alarm = house.alarm;
  const open = Boolean(alarm && house.valve);
  const [title, text] = alarm ? [w.alarmTitle, !house.valve ? w.alarmClosed : alarm.seen ? w.alarmSeen : w.alarmText] : w.story[house.step];
  return (
    <section role={open ? 'alert' : 'status'} className={cn('mb-4 flex flex-wrap items-center gap-x-4 gap-y-3 rounded-lg border px-4 py-3', open ? 'border-error bg-error-subtle text-error-fg' : 'border-border bg-surface-raised text-text-primary')}>
      <div className="min-w-0 flex-1 basis-64 text-sm">
        <p className="font-semibold">{title}</p>
        <p className={cn(!open && 'text-text-secondary')}>{text}</p>
      </div>
      {open ? (
        <div className="flex flex-wrap gap-2">
          <Button size="sm" variant="danger" onClick={onClose}>{w.close}</Button>
          {onLook && <Button size="sm" variant="outline" onClick={onLook}>{w.look}</Button>}
        </div>
      ) : (
        <span className="flex gap-1.5" aria-hidden="true">
          {STEPS.map((s, i) => <span key={s} className={cn('h-1.5 w-1.5 rounded-full', i <= STEPS.indexOf(house.step) ? 'bg-primary' : 'bg-border-strong')} />)}
        </span>
      )}
    </section>
  );
}

const selectClass = 'rounded-md border border-border bg-surface-raised px-2 py-1.5 text-sm text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus';

/** The Data tab: which value of the house a card shows, and what a control changes. */
function DataEditor({ placement, update, list, lang }: { placement: BoardPlacement; update: (p: BoardPlacement) => void; list: Source[]; lang: Lang }) {
  const w = W[lang];
  const kind = KINDS.find((k) => k.type === placement.type);
  const isControl = placement.type.startsWith('control.');
  const slots = placement.type === 'control.button'
    ? [{ key: 'run', label: w.action, options: RUNS.map((r) => [r, w.runs[r]] as const) }]
    : (kind?.slots ?? []).map((slot) => ({
        key: slot.key,
        label: kind!.slots.length === 1 ? w.source : (host(slot.key) ?? slot.label),
        options: list.filter((s) => s.data.shape === slot.shape && (!isControl || (s.writable && fits(placement.type, s)))).map((s) => [s.key, s.label] as const),
      }));
  function host(key: string) { return key === 'compare' ? w.compare : key === 'target' ? w.goal : undefined; }
  if (slots.length === 0) return null;
  return (
    <fieldset className="space-y-3 rounded-lg border border-border p-3">
      <legend className="px-1 text-xs font-medium text-text-secondary">{w.dataHint}</legend>
      {slots.map((slot) => (
        <label key={slot.key} className="flex flex-col gap-1 text-xs text-text-secondary">
          {slot.label}
          <select value={bindingOf(placement)[slot.key] ?? ''} className={selectClass}
            onChange={(e) => {
              const next = { ...bindingOf(placement) };
              if (e.target.value) next[slot.key] = e.target.value; else delete next[slot.key];
              update({ ...placement, binding: next });
            }}>
            <option value="">{w.none}</option>
            {slot.options.map(([key, label]) => <option key={key} value={key}>{label}</option>)}
          </select>
        </label>
      ))}
    </fieldset>
  );
}

/** A switch sets on or off, a slider and a set point set a number. */
const fits = (type: string, s: Source) => (type === 'control.switch') === (typeof s.data.value === 'boolean');
