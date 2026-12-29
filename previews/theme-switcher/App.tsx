'use client';
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faArrowLeft, faCheck, faCopy, faDice, faExpand, faMoon, faSun, type IconDefinition } from '@fortawesome/free-solid-svg-icons';
import { cn } from '@/libs/utils/cn';
import { AppTopBar } from '@/modules/app/AppTopBar';
import { Button } from '@/modules/ui/Button';
import { Sample, SCREEN } from './Screens';
import { CORNERS, cssOf, isColor, isLook, LETTERS, PRESETS, readings, ROOMS, styleOf, surprise, TONES, tokensOf, type Look, type Mode, type PresetName, type Theme } from './theme';
import { SCREENS, W, type Lang, type Screen } from './words';

const ring = 'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus';
const Icon = ({ icon, className = 'h-3.5 w-3.5' }: { icon: IconDefinition; className?: string }) => <FontAwesomeIcon icon={icon} className={className} aria-hidden="true" />;
const pageIsDark = () => document.documentElement.classList.contains('dark');
const VIEWS = ['theme', 'compare', 'code'] as const;
type View = (typeof VIEWS)[number];

/** One choice out of a few, as a row of buttons. */
function Choice<T extends string | number>({ label, options, value, name, onChange, className }: { label: string; options: readonly T[]; value: T; name: (option: T) => ReactNode; onChange: (option: T) => void; className?: string }) {
  return (
    <div role="group" aria-label={label} className={cn('flex gap-0.5 rounded-lg border border-border bg-surface-base p-0.5', className)}>
      {options.map((o) => <button key={o} type="button" aria-pressed={o === value} onClick={() => onChange(o)} className={cn('flex-auto rounded-md px-2 py-1.5 text-xs whitespace-nowrap', ring, o === value ? 'bg-primary text-primary-fg' : 'text-text-secondary hover:text-text-primary')}>{name(o)}</button>)}
    </div>
  );
}
const Part = ({ title, children }: { title: string; children: ReactNode }) => <section><h2 className="mb-2 text-xs font-semibold text-text-secondary">{title}</h2>{children}</section>;

function Code({ lang, theme }: { lang: Lang; theme: Theme }) {
  const w = W[lang], css = cssOf(theme);
  const [copied, setCopied] = useState(false);
  return (
    <div className="mx-auto flex h-full max-w-3xl flex-col gap-3 p-4">
      <div className="flex items-start gap-3"><p className="flex-1 text-sm text-text-secondary">{w.codeText}</p>
        <Button size="sm" variant="outline" iconLeft={<Icon icon={copied ? faCheck : faCopy} />} onClick={() => { void navigator.clipboard?.writeText(css).then(() => { setCopied(true); setTimeout(() => setCopied(false), 1500); }, () => { /* the browser said no */ }); }}>{copied ? w.copied : w.copy}</Button></div>
      <pre tabIndex={0} aria-label={w.codeLabel} className={cn('min-h-0 flex-1 overflow-auto rounded-md border border-border bg-surface-base p-4 font-mono text-xs leading-relaxed', ring)}>
        {css.split('\n').map((line, i) => { const hex = line.match(/#[0-9a-f]{6}/)?.[0]; return <span key={i} className="flex items-center gap-2"><span aria-hidden="true" className="h-3 w-3 shrink-0 rounded-sm" style={hex ? { background: hex, boxShadow: 'inset 0 0 0 1px rgb(128 128 128 / 0.4)' } : undefined} />{line || ' '}</span>; })}
      </pre>
    </div>
  );
}

export function App({ lang, look = 'themes', back }: { lang: Lang; /** The first view; the page can ask for another with the window event `kui:look`. */ look?: Look; back?: string }) {
  const w = W[lang];
  const [theme, setTheme] = useState<Theme>(PRESETS.forest);
  const [typed, setTyped] = useState<string>();
  const [own, setOwn] = useState<Mode>();
  const [dark, setDark] = useState(pageIsDark);
  const [view, setView] = useState<View>('theme');
  const [screen, setScreen] = useState<Screen>('panel');
  // The samples follow the page's light or dark until the visitor chooses.
  useEffect(() => { const watch = new MutationObserver(() => setDark(pageIsDark())); watch.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] }); return () => watch.disconnect(); }, []);
  const mode: Mode = own ?? (dark ? 'dark' : 'light');

  const wear = (next: Theme) => { setTheme(next); setTyped(undefined); };
  const [shown, setShown] = useState<Look>();
  const show = (next: Look) => { setView(next === 'compare' || next === 'code' ? next : 'theme'); if (next === 'brand') { setOwn('light'); /* the yellow is only hard to read on white */ wear({ ...PRESETS.sea, brand: '#facc15' }); setScreen('form'); } };
  if (shown === undefined) { setShown(look); show(look); }
  useEffect(() => {
    const see = (e: Event) => { const next = String((e as CustomEvent).detail); if (isLook(next)) show(next); };
    window.addEventListener('kui:look', see);
    return () => window.removeEventListener('kui:look', see);
  });

  const tokens = useMemo(() => tokensOf(theme, mode), [theme, mode]);
  const reads = useMemo(() => readings(tokens), [tokens]);
  const number = (n: number) => new Intl.NumberFormat(w.locale, { minimumFractionDigits: 1, maximumFractionDigits: 1 }).format(n);
  const chosen = (Object.keys(PRESETS) as PresetName[]).find((n) => JSON.stringify(PRESETS[n]) === JSON.stringify(theme));
  const paint = (text: string) => { const code = text.startsWith('#') ? text : `#${text}`; setTyped(text); if (isColor(code)) setTheme((t) => ({ ...t, brand: code.toLowerCase() })); };
  const wrong = typed !== undefined && !isColor(typed.startsWith('#') ? typed : `#${typed}`);
  const Now = SCREEN[screen];

  const canFill = document.fullscreenEnabled;
  const fill = () => {
    const top = window.frameElement ?? document.documentElement, doc = top.ownerDocument;
    void (doc.fullscreenElement ? doc.exitFullscreen() : top.requestFullscreen()).catch(() => { /* the browser said no: the frame stays */ });
  };

  const controls = (
    <div className="space-y-5 p-4">
      <Part title={w.presets}>
        <div className="grid grid-cols-4 gap-1.5">
          {(Object.keys(PRESETS) as PresetName[]).map((n) => {
            const t = tokensOf(PRESETS[n], mode);
            return (
              <button key={n} type="button" aria-pressed={n === chosen} onClick={() => wear(PRESETS[n])} className={cn('flex min-w-0 flex-col items-center gap-1 rounded-lg border p-1.5 text-[11px]', ring, n === chosen ? 'border-primary bg-primary-subtle text-primary' : 'border-border bg-surface-base text-text-primary hover:border-border-strong')}>
                <span aria-hidden="true" className="flex h-7 w-full items-end gap-0.5 overflow-hidden border p-1" style={{ background: t['surface-base'], borderColor: t.border, borderRadius: PRESETS[n].corner / 2 }}><span className="h-full flex-1" style={{ background: t.primary, borderRadius: PRESETS[n].corner / 3 }} /><span className="h-3/5 flex-1" style={{ background: t.secondary, borderRadius: PRESETS[n].corner / 3 }} /></span>
                <span className="max-w-full truncate">{w.names[n]}</span>
              </button>
            );
          })}
        </div>
      </Part>
      <Part title={w.brand}>
        <div className="flex gap-2">
          <input type="color" aria-label={w.pick} value={theme.brand} onChange={(e) => paint(e.target.value)} className={cn('h-9 w-12 shrink-0 cursor-pointer rounded-md border border-border bg-surface-base p-1', ring)} />
          <input type="text" aria-label={w.hex} aria-invalid={wrong || undefined} aria-describedby="brand-says" spellCheck={false} maxLength={7} value={typed ?? theme.brand} onChange={(e) => paint(e.target.value)} onBlur={() => setTyped(undefined)} className={cn('h-9 min-w-0 flex-1 rounded-md border bg-surface-base px-3 font-mono text-sm', ring, wrong ? 'border-error' : 'border-border')} />
        </div>
        <p id="brand-says" className={cn('mt-2 text-xs', wrong ? 'text-error' : 'text-text-secondary')}>{wrong ? w.wrong : tokens.primary === theme.brand ? w.kept : w.moved(theme.brand, tokens.primary)}</p>
      </Part>
      <Part title={w.tone}><Choice label={w.tone} options={TONES} value={theme.tone} name={(t) => w.tones[t]} onChange={(tone) => setTheme({ ...theme, tone })} /></Part>
      <Part title={w.corner}><Choice label={w.corner} options={CORNERS} value={theme.corner as (typeof CORNERS)[number]} name={(c) => c} onChange={(corner) => setTheme({ ...theme, corner })} /></Part>
      <Part title={w.room}><Choice label={w.room} options={ROOMS} value={theme.room} name={(r) => w.rooms[r]} onChange={(room) => setTheme({ ...theme, room })} /></Part>
      <Part title={w.letters}><Choice label={w.letters} options={LETTERS} value={theme.letters} name={(l) => w.letter[l]} onChange={(letters) => setTheme({ ...theme, letters })} /></Part>
      <p role="status" className="flex gap-2 rounded-md bg-success-subtle p-3 text-xs text-success-fg"><Icon icon={faCheck} className="mt-0.5 h-3 w-3 shrink-0" />{w.reads(reads.length, number(Math.floor(Math.min(...reads.map((r) => r.ratio)) * 10) / 10))}</p>
      <p className="text-xs text-text-secondary">{w.sample}</p>
    </div>
  );

  return (
    <div className="flex min-h-dvh flex-col lg:h-dvh">
      <header className="flex h-14 shrink-0 items-center border-b border-border bg-surface-raised px-3">
        <AppTopBar
          start={<>{back && <a href={back} target="_top" aria-label={w.back} title={w.back} className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-md text-text-secondary hover:bg-surface-overlay hover:text-text-primary ${ring}`}><Icon icon={faArrowLeft} className="h-4 w-4" /></a>}<h1 className="truncate ps-1 text-sm font-semibold">{w.title}</h1></>}
          end={<>
            <Button size="sm" variant="ghost" iconOnly aria-label={mode === 'dark' ? w.light : w.dark} title={mode === 'dark' ? w.light : w.dark} onClick={() => setOwn(mode === 'dark' ? 'light' : 'dark')}><Icon icon={mode === 'dark' ? faSun : faMoon} /></Button>
            {canFill && <Button size="sm" variant="ghost" iconOnly aria-label={w.full} title={w.full} onClick={fill}><Icon icon={faExpand} /></Button>}
            <Button size="sm" iconLeft={<Icon icon={faDice} />} onClick={() => wear(surprise(Math.random))}>{w.surprise}</Button>
          </>}
        />
      </header>
      <div className="flex min-h-0 flex-1 flex-col lg:flex-row">
        <main className="flex h-[62vh] min-h-80 shrink-0 flex-col lg:order-2 lg:h-auto lg:min-w-0 lg:flex-1 lg:shrink">
          <div className="flex shrink-0 flex-wrap items-center gap-2 border-b border-border bg-surface-base px-3 py-2">
            <Choice label={w.view} options={VIEWS} value={view} name={(v) => w.views[v]} onChange={setView} />
            {view === 'theme' && <Choice label={w.screen} options={SCREENS} value={screen} name={(s) => w.screens[s]} onChange={setScreen} className="sm:ms-auto" />}
          </div>
          {view === 'code' ? <div className="min-h-0 flex-1 bg-surface-sunken"><Code lang={lang} theme={theme} /></div> : view === 'compare' ? (
            <div className="min-h-0 flex-1 overflow-auto bg-surface-sunken p-4">
              <p className="mb-4 max-w-3xl text-sm text-text-secondary">{w.compareText}</p>
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                {(Object.keys(PRESETS) as PresetName[]).map((n) => (
                  <div key={n} data-theme={n} className="flex flex-col gap-3 rounded-lg border border-border p-4" style={styleOf(PRESETS[n], mode)}>
                    <button type="button" aria-label={w.use(w.names[n])} onClick={() => { wear(PRESETS[n]); setView('theme'); }} className={cn('self-start rounded-md text-sm font-semibold text-primary underline-offset-4 hover:underline', ring)}>{w.names[n]}</button>
                    <Sample lang={lang} />
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div data-stage className="min-h-0 flex-1 overflow-auto p-4 transition-colors sm:p-6" style={styleOf(theme, mode)} onClickCapture={(e) => { if ((e.target as Element).closest('a')) e.preventDefault(); }}><Now lang={lang} /></div>
          )}
        </main>
        <aside aria-label={w.controls} className="shrink-0 border-border bg-surface-raised max-lg:border-t lg:w-80 lg:overflow-y-auto lg:border-e">{controls}</aside>
      </div>
    </div>
  );
}
