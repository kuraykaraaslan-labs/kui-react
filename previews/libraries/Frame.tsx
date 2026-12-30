'use client';
import { useEffect, useState, type ReactNode } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faGithub, faNpm } from '@fortawesome/free-brands-svg-icons';
import { faArrowLeft, faChevronLeft, faExpand, faMoon, faSun, type IconDefinition } from '@fortawesome/free-solid-svg-icons';
import { cn } from '@/libs/utils/cn';
import { Button } from '@/modules/ui/Button';
import { isLook, LOOKS, W, type Lang, type Library, type Look } from './words';

export const ring = 'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus';
export const Icon = ({ icon, className = 'h-3.5 w-3.5' }: { icon: IconDefinition; className?: string }) => <FontAwesomeIcon icon={icon} className={className} aria-hidden="true" />;
export const Part = ({ title, children }: { title: string; children: ReactNode }) => <section><h3 className="mb-2 text-[11px] font-semibold tracking-wider text-text-secondary uppercase">{title}</h3>{children}</section>;

/** One choice out of a few, as a row of buttons. */
export function Choice<T extends string>({ label, options, value, name, onChange, className }: { label: string; options: readonly T[]; value: T; name: (option: T) => ReactNode; onChange: (option: T) => void; className?: string }) {
  return (
    <div role="group" aria-label={label} className={cn('flex flex-wrap gap-0.5 rounded-lg border border-border bg-surface-base p-0.5', className)}>
      {options.map((o) => <button key={o} type="button" aria-pressed={o === value} onClick={() => onChange(o)} className={cn('flex-auto rounded-md px-2 py-1.5 text-xs whitespace-nowrap', ring, o === value ? 'bg-primary text-primary-fg' : 'text-text-secondary hover:text-text-primary')}>{name(o)}</button>)}
    </div>
  );
}

/** The same, one under the other, as the family's demos list their views. */
export const List = <T extends string>({ label, options, value, name, onChange }: { label: string; options: readonly T[]; value: T; name: (option: T) => ReactNode; onChange: (option: T) => void }) => (
  <div role="group" aria-label={label} className="flex flex-col gap-1">{options.map((o) => <button key={o} type="button" aria-pressed={o === value} onClick={() => onChange(o)} className={cn('rounded-lg px-3 py-2 text-start text-[13px] font-medium', ring, o === value ? 'bg-primary-subtle text-primary' : 'text-text-primary hover:bg-surface-overlay')}>{name(o)}</button>)}</div>
);

/** What the page asked for: index.html?lang=tr&back=/tr#week, and later the window event `kui:look`. */
export function asked<L extends Library>(library: L): { lang: Lang; back?: string; look: Look<L> } {
  const query = new URLSearchParams(location.search), page = query.get('back') ?? '', hash = location.hash.slice(1);
  return { lang: query.get('lang') === 'tr' ? 'tr' : 'en', back: /^\/(?!\/)[\w/#-]*$/.test(page) ? page : undefined, look: isLook(library, hash) ? hash : (LOOKS[library][0] as Look<L>) };
}
export function useLook<L extends Library>(library: L, show: (look: Look<L>) => void) {
  useEffect(() => {
    const see = (e: Event) => { const to = (e as CustomEvent<unknown>).detail; if (isLook(library, to)) show(to); };
    window.addEventListener('kui:look', see);
    return () => window.removeEventListener('kui:look', see);
  });
}

/** The page's own class decides light or dark; the button here turns only the demo. */
export function useDark(): [boolean, () => void] {
  const root = document.documentElement;
  const [dark, setDark] = useState(() => root.classList.contains('dark'));
  useEffect(() => {
    const watch = new MutationObserver(() => setDark(root.classList.contains('dark')));
    watch.observe(root, { attributes: true, attributeFilter: ['class'] });
    return () => watch.disconnect();
  }, [root]);
  // In a frame the page lends its colours for its own mode only, so there the page's switch is the one to press.
  return [dark, () => root.classList.toggle('dark')];
}

type Brand = { /** As on the library's own demo site. */ name: string; version: string; github?: string; npm?: string };
const LINK = `inline-flex h-8 items-center gap-1.5 rounded-md px-3 text-xs font-medium text-text-secondary hover:bg-surface-overlay hover:text-text-primary max-sm:hidden ${ring}`;
/** The frame that KUIviewer, KUIplayer, KUIcalendar and KUIgantt have on their own demo sites: brand and links above, a panel that folds, the library on
 *  a white stage, and a status line below. On a phone the panel stands under the stage. */
export function Frame({ lang, back, brand, panel, count, status, actions, side, children }: { lang: Lang; back?: string; brand: Brand; /** The panel's name, and how much is in it. */ panel: string; count?: ReactNode; status: { text: ReactNode; more?: ReactNode; busy?: boolean }; actions?: ReactNode; side: ReactNode; children: ReactNode }) {
  const w = W[lang], [dark, turn] = useDark(), [open, setOpen] = useState(true), alone = window.parent === window;
  const fill = () => {
    const top = window.frameElement ?? document.documentElement, doc = top.ownerDocument;
    void (doc.fullscreenElement ? doc.exitFullscreen() : top.requestFullscreen()).catch(() => { /* the browser said no: the frame stays */ });
  };
  return (
    <div className="flex min-h-screen flex-col bg-surface-base text-text-primary lg:h-screen">
      <header className="flex h-12 shrink-0 items-center gap-1.5 border-b border-border bg-surface-raised px-3 sm:px-5">
        {back && <a href={back} target="_top" aria-label={w.back} title={w.back} className={`-ms-2 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-text-secondary hover:bg-surface-overlay hover:text-text-primary ${ring}`}><Icon icon={faArrowLeft} /></a>}
        <span aria-hidden="true" className="grid h-[26px] w-[26px] shrink-0 place-items-center rounded-lg bg-linear-135 from-primary to-[#a78bfa] text-xs font-bold text-primary-fg shadow-sm">K</span>
        <h1 className="ms-1 truncate text-sm font-semibold tracking-tight">{brand.name}</h1><span className="ms-1.5 rounded-full bg-surface-overlay px-2 py-0.5 font-mono max-sm:hidden text-[10.5px] font-medium text-text-secondary">v{brand.version}</span>
        <div className="ms-auto flex shrink-0 items-center gap-1">
          {brand.github && <a href={brand.github} target="_blank" rel="noopener noreferrer" className={LINK}><Icon icon={faGithub} />GitHub</a>}
          {brand.npm && <a href={`https://www.npmjs.com/package/${brand.npm}`} target="_blank" rel="noopener noreferrer" className={LINK}><Icon icon={faNpm} />npm</a>}
          {alone && <Button size="sm" variant="ghost" iconOnly aria-label={dark ? w.light : w.dark} title={dark ? w.light : w.dark} onClick={turn}><Icon icon={dark ? faSun : faMoon} /></Button>}
          {document.fullscreenEnabled && <Button className="max-sm:hidden" size="sm" variant="ghost" iconOnly aria-label={w.full} title={w.full} onClick={fill}><Icon icon={faExpand} /></Button>}
          {actions}
        </div>
      </header>
      <div className="flex min-h-0 flex-1 flex-col lg:flex-row">
        <main className="flex min-w-0 flex-col bg-surface-base p-3 sm:p-4 lg:order-2 lg:min-h-0 lg:flex-1 lg:overflow-auto">{children}</main>
        <aside aria-label={w.controls} className={cn('flex shrink-0 flex-col border-border bg-surface-raised max-lg:border-t lg:border-e', open ? 'lg:w-[280px]' : 'lg:w-10')}>
          <div className={cn('flex h-11 shrink-0 items-center gap-2 border-b border-border text-[13px]', open ? 'px-3.5' : 'px-3.5 lg:justify-center lg:px-0')}>
            <h2 className={cn('truncate font-semibold tracking-tight', !open && 'lg:hidden')}>{panel}</h2>{count !== undefined && <span className={cn('rounded-full bg-surface-overlay px-2 py-px text-[10.5px] font-medium whitespace-nowrap text-text-secondary', !open && 'lg:hidden')}>{count}</span>}
            <button type="button" aria-expanded={open} aria-label={open ? w.fold : w.unfold} title={open ? w.fold : w.unfold} onClick={() => setOpen(!open)} className={cn('grid h-[26px] w-[26px] place-items-center rounded-md text-text-secondary hover:bg-surface-overlay hover:text-text-primary max-lg:hidden', ring, open && 'ms-auto')}><Icon icon={faChevronLeft} className={cn('h-3 w-3', !open && 'rotate-180')} /></button>
          </div>
          <div className={cn('space-y-5 p-3.5 lg:min-h-0 lg:flex-1 lg:overflow-y-auto', !open && 'lg:hidden')}>{side}</div>
        </aside>
      </div>
      <footer className="flex min-h-7 shrink-0 items-center gap-3 border-t border-border bg-surface-raised px-4 text-[11.5px] text-text-secondary">
        <span aria-hidden="true" className={cn('h-2 w-2 shrink-0 rounded-full ring-3', status.busy ? 'bg-primary ring-primary/25' : 'bg-success ring-success/25')} /><span className="truncate">{status.text}</span>
        {status.more && <><span aria-hidden="true" className="h-3.5 w-px bg-border" /><span className="truncate">{status.more}</span></>}
        <span className="ms-auto truncate max-sm:hidden">{w.made}</span>
      </footer>
    </div>
  );
}
/** The demo keeps its own colours: the page around it lends it only the font. */
export const ownColours = () => { document.documentElement.dataset.own = ''; };
