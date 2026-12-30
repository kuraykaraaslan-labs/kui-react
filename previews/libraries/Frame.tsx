'use client';
import { useEffect, useState, type ReactNode } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faArrowLeft, faExpand, faMoon, faSun, type IconDefinition } from '@fortawesome/free-solid-svg-icons';
import { cn } from '@/libs/utils/cn';
import { AppTopBar } from '@/modules/app/AppTopBar';
import { Button } from '@/modules/ui/Button';
import { isLook, LOOKS, W, type Lang, type Library, type Look } from './words';

export const ring = 'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus';
export const Icon = ({ icon, className = 'h-3.5 w-3.5' }: { icon: IconDefinition; className?: string }) => <FontAwesomeIcon icon={icon} className={className} aria-hidden="true" />;
export const Part = ({ title, children }: { title: string; children: ReactNode }) => <section><h2 className="mb-2 text-xs font-semibold text-text-secondary">{title}</h2>{children}</section>;

/** One choice out of a few, as a row of buttons. */
export function Choice<T extends string>({ label, options, value, name, onChange, className }: { label: string; options: readonly T[]; value: T; name: (option: T) => ReactNode; onChange: (option: T) => void; className?: string }) {
  return (
    <div role="group" aria-label={label} className={cn('flex flex-wrap gap-0.5 rounded-lg border border-border bg-surface-base p-0.5', className)}>
      {options.map((o) => <button key={o} type="button" aria-pressed={o === value} onClick={() => onChange(o)} className={cn('flex-auto rounded-md px-2 py-1.5 text-xs whitespace-nowrap', ring, o === value ? 'bg-primary text-primary-fg' : 'text-text-secondary hover:text-text-primary')}>{name(o)}</button>)}
    </div>
  );
}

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

export function Frame({ lang, back, title, version, actions, side, children }: { lang: Lang; back?: string; title: string; version: string; actions?: ReactNode; side: ReactNode; children: ReactNode }) {
  const w = W[lang];
  const [dark, turn] = useDark();
  const alone = window.parent === window;
  const fill = () => {
    const top = window.frameElement ?? document.documentElement, doc = top.ownerDocument;
    void (doc.fullscreenElement ? doc.exitFullscreen() : top.requestFullscreen()).catch(() => { /* the browser said no: the frame stays */ });
  };
  return (
    <div className="flex min-h-screen flex-col bg-surface-base text-text-primary lg:h-screen">
      <header className="shrink-0 border-b border-border">
        <AppTopBar
          start={<>{back && <a href={back} target="_top" aria-label={w.back} title={w.back} className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-md text-text-secondary hover:bg-surface-overlay hover:text-text-primary ${ring}`}><Icon icon={faArrowLeft} className="h-4 w-4" /></a>}<h1 className="truncate ps-1 text-sm font-semibold">{title} <span className="font-normal text-text-secondary">{version}</span></h1></>}
          end={<>
            {alone && <Button size="sm" variant="ghost" iconOnly aria-label={dark ? w.light : w.dark} title={dark ? w.light : w.dark} onClick={turn}><Icon icon={dark ? faSun : faMoon} /></Button>}
            {document.fullscreenEnabled && <Button size="sm" variant="ghost" iconOnly aria-label={w.full} title={w.full} onClick={fill}><Icon icon={faExpand} /></Button>}
            {actions}
          </>}
        />
      </header>
      <div className="flex min-h-0 flex-1 flex-col lg:flex-row">
        <main className="flex min-w-0 flex-col bg-surface-sunken p-3 sm:p-4 lg:order-2 lg:min-h-0 lg:flex-1 lg:overflow-auto">{children}</main>
        <aside aria-label={w.controls} className="shrink-0 space-y-5 border-border bg-surface-raised p-4 max-lg:border-t lg:w-72 lg:overflow-y-auto lg:border-e">{side}<p className="text-xs text-text-secondary">{w.made}</p></aside>
      </div>
    </div>
  );
}
