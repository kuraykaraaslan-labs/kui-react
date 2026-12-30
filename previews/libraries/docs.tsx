'use client';
import { useMemo, useRef, useState, type MouseEvent } from 'react';
import { createRoot } from 'react-dom/client';
import { faArrowDown, faArrowUp, faPlus, faRotateLeft } from '@fortawesome/free-solid-svg-icons';
import '@/libs/config/fontawesome';
import './preview.css';
import { defineDocsConfig } from '@docs/config/schema';
import { getDocNeighbors, loadCollection } from '@docs/content/loader';
import type { DocsCollection } from '@docs/content/types';
import { splitBlocks } from '@docs/markdown/blocks';
import { extractHeadings } from '@docs/markdown/headings';
import { createMarkdownProcessor } from '@docs/markdown/processor';
import { DocPage } from '@docs/ui/DocPage';
import { AppFooter } from '@docs/ui/kui/app/AppFooter';
import { AppSidebar } from '@docs/ui/kui/app/AppSidebar';
import { AppTopBar } from '@docs/ui/kui/app/AppTopBar';
import { toNavGroups } from '@docs/ui/sidebar-groups';
import { cn } from '@/libs/utils/cn';
import { Button } from '@/modules/ui/Button';
import { asked, Choice, Frame, Icon, ownColours, Part, ring, useLook } from './Frame';
import { ROOT, setFiles } from './disk';
import { added, beside, HANDBOOK, moved, type Handbook } from './handbook';
import { W, type Lang, type Look } from './words';

const markdown = createMarkdownProcessor();
type View = 'write' | 'read';
const SITE = 'weather-station';
const SITE_LINK = `rounded-md px-2 py-1 text-sm font-medium text-primary ${ring}`;
const VALUES = '02-use/01-values.md';
const opened = (look: Look<'docs'>): { view: View; path: string } => (look === 'menu' ? { view: 'read', path: '01-start/02-place.md' } : { view: 'write', path: look === 'boxes' ? VALUES : 'index.md' });

/** The engine reads the folder as it would at a build. What it refuses, it says in its own words. */
function read(files: Handbook): { site: DocsCollection } | { error: string } {
  setFiles(files);
  try {
    const config = defineDocsConfig({ site: { title: SITE, url: 'https://example.com' }, collections: [{ id: 'docs', dir: 'docs', routeBasePath: 'docs' }] });
    return { site: loadCollection(config, 'docs', { rootDir: ROOT }) };
  } catch (e) { return { error: e instanceof Error ? e.message : String(e) }; }
}

function Site({ lang, back, look }: { lang: Lang; back?: string; look: Look<'docs'> }) {
  const w = W[lang], d = w.docs;
  const [files, setAll] = useState<Handbook>(HANDBOOK[lang]);
  const [{ view, path }, setAt] = useState(() => opened(look));
  const [shut, setShut] = useState(false);
  const text = useRef<HTMLTextAreaElement>(null), paper = useRef<HTMLDivElement>(null);
  useLook('docs', (to) => { setAll(HANDBOOK[lang]); setAt(opened(to)); });
  const result = useMemo(() => read(files), [files]);
  // While a page is broken the last good site stays in sight, with the reason above it.
  const [good, setGood] = useState<DocsCollection | null>(null);
  if ('site' in result && result.site !== good) setGood(result.site);
  const site = 'site' in result ? result.site : good, doc = site?.docs.find((x) => x.filePath === path) ?? site?.docs[0];
  const page = useMemo(() => { if (!doc) return null; const tree = markdown.toHast(doc.body); return { blocks: splitBlocks(tree, { idPrefix: 'block', liftCallouts: true }), headings: extractHeadings(tree) }; }, [doc]);
  const open = (to: string) => { setAt((a) => ({ ...a, path: to })); paper.current?.scrollTo({ top: 0 }); };
  const row = beside(files, path), place = row.indexOf(path);

  const follow = (e: MouseEvent) => {
    const href = (e.target as Element).closest('a')?.getAttribute('href');
    if (href == null) return;
    e.preventDefault(); // nothing a visitor writes can take the page away
    if (href.startsWith('#')) return document.getElementById(decodeURIComponent(href.slice(1)))?.scrollIntoView({ block: 'start' });
    const to = site?.docs.find((x) => x.href === href);
    if (to) open(to.filePath); else if (/^https?:\/\//.test(href)) window.open(href, '_blank', 'noopener,noreferrer');
  };
  const insert = (part: keyof typeof d.parts) => {
    const box = text.current, at = box?.selectionEnd ?? files[path].length, now = files[path];
    setAll({ ...files, [path]: now.slice(0, at) + d.snippets[part] + now.slice(at) });
    requestAnimationFrame(() => { box?.focus(); box?.setSelectionRange(at + d.snippets[part].length, at + d.snippets[part].length); });
  };
  const move = (by: -1 | 1) => { const [next, to] = moved(files, path, by); setAll(next); open(to); };
  const name = path.split('/').at(-1)!;

  return (
    <Frame lang={lang} back={back} brand={{ name: 'docs-engine', version: __DOCS__, github: 'https://github.com/kuraykaraaslan-labs/docs-engine' }} panel={d.files} count={Object.keys(files).filter((f) => f.endsWith('.md')).length} status={{ text: 'error' in result ? d.stopped : d.built, more: `example.com${doc?.href ?? ''}`, busy: 'error' in result }}
      actions={<Button size="sm" variant="outline" iconLeft={<Icon icon={faRotateLeft} />} onClick={() => { setAll(HANDBOOK[lang]); setAt(opened('write')); }}>{w.reset}</Button>}
      side={<>
        <Part title={d.views}><Choice label={d.views} options={['write', 'read'] as const} value={view} name={(v) => d.view[v]} onChange={(v) => setAt((a) => ({ ...a, view: v }))} /></Part>
        <div>
          <ul className="space-y-0.5 font-mono text-xs">
            {Object.keys(files).filter((f) => f.endsWith('.md')).sort((a, b) => (a.includes('/') ? 1 : 0) - (b.includes('/') ? 1 : 0) || a.localeCompare(b)).map((f) => (
              <li key={f}><button type="button" data-file={f} aria-current={f === path} onClick={() => open(f)} className={cn('w-full truncate rounded-md px-2 py-1.5 text-start', ring, f === path ? 'bg-primary-subtle font-semibold text-primary' : 'text-text-secondary hover:bg-surface-overlay hover:text-text-primary')}>{f}</button></li>
            ))}
          </ul>
          <div className="mt-2 flex flex-wrap gap-1.5">
            <Button size="sm" variant="outline" iconOnly disabled={place < 1} aria-label={d.up(name)} title={d.up(name)} onClick={() => move(-1)}><Icon icon={faArrowUp} /></Button>
            <Button size="sm" variant="outline" iconOnly disabled={place < 0 || place === row.length - 1} aria-label={d.down(name)} title={d.down(name)} onClick={() => move(1)}><Icon icon={faArrowDown} /></Button>
            <Button size="sm" variant="outline" iconLeft={<Icon icon={faPlus} />} onClick={() => { const [next, to] = added(files, d.fresh, d.freshText); setAll(next); open(to); }}>{d.add}</Button>
          </div>
        </div>
        <ul className="list-disc space-y-1.5 ps-4 text-sm text-text-secondary">{d.hints.map((h) => <li key={h}>{h}</li>)}</ul>
      </>}>
      <div className={cn('grid min-h-0 flex-1 gap-3', view === 'write' && 'lg:grid-cols-2')}>
        {view === 'write' && (
          <section aria-label={d.file} className="flex min-h-72 min-w-0 flex-col overflow-hidden rounded-lg border border-border bg-surface-base">
            <div className="flex flex-wrap items-center gap-1.5 border-b border-border px-3 py-2"><span className="me-auto truncate font-mono text-xs text-text-secondary">{path}</span>
              {(Object.keys(d.parts) as (keyof typeof d.parts)[]).map((p) => <Button key={p} size="sm" variant="ghost" iconLeft={<Icon icon={faPlus} className="h-3 w-3" />} aria-label={`${d.insert}: ${d.parts[p]}`} onClick={() => insert(p)}>{d.parts[p]}</Button>)}
            </div>
            <textarea ref={text} aria-label={d.file} spellCheck={false} value={files[path]} onChange={(e) => setAll({ ...files, [path]: e.target.value })} className="min-h-72 flex-1 resize-none bg-transparent p-3 font-mono text-[13px] leading-6 text-text-primary focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-border-focus" />
          </section>
        )}
        <section aria-label={d.page} className="flex min-h-0 min-w-0 flex-col overflow-hidden rounded-lg border border-border bg-surface-base">
          <p className="truncate border-b border-border bg-surface-raised px-3 py-2.5 font-mono text-xs text-text-secondary" data-address>example.com{doc?.href}</p>
          {'error' in result && <div role="alert" className="border-b border-error bg-error-subtle px-4 py-3 text-sm text-error-fg"><p className="font-semibold">{d.broken}</p><p className="mt-1 font-mono text-xs break-words">{result.error.replaceAll(`${ROOT}/`, '')}</p></div>}
          {/* The site as DocsShell builds it: the name above the menu, the links above the page, a footer below. The engine's own links are caught
              here, so that they turn the pages of this sample. */}
          <div onClickCapture={follow} className="flex min-h-0 flex-1 bg-surface-base">
            {view === 'read' && site && (
              <div className="hidden shrink-0 flex-col border-e border-border bg-surface-raised md:flex" data-menu>
                <p className="flex h-14 shrink-0 items-center border-b border-border px-4 font-semibold">{SITE}</p>
                <div className="flex min-h-0 flex-1"><AppSidebar key={site.order.join()} navGroups={toNavGroups(site.sidebar)} activeId={doc?.href} collapsed={shut} onCollapsedChange={setShut} /></div>
              </div>
            )}
            <div className="flex min-w-0 flex-1 flex-col">
              <div className="shrink-0 border-b border-border bg-surface-raised px-3"><AppTopBar logo={<span className={cn('font-semibold', view === 'read' && 'md:hidden')}>{SITE}</span>} start={[{ id: 'docs', node: <a href={site?.docs[0]?.href} className={SITE_LINK} data-home>{d.handbook}</a> }]} end={[{ id: 'git', node: <span className="px-2 text-sm text-text-secondary">GitHub</span> }]} /></div>
              <div ref={paper} className="relative min-w-0 flex-1 p-5 sm:p-6 lg:overflow-y-auto" data-page>
                {doc && page && <DocPage title={doc.title} description={doc.description} blocks={page.blocks} toc={view === 'read' ? page.headings : []} {...getDocNeighbors(site!, doc)} />}
                <AppFooter copyright={d.rights} className="mt-10" />
              </div>
            </div>
          </div>
        </section>
      </div>
    </Frame>
  );
}

declare const __DOCS__: string;
const { lang, back, look } = asked('docs');
document.documentElement.lang = lang;
ownColours();
document.title = W[lang].docs.title;
if (window.parent === window) document.documentElement.classList.toggle('dark', matchMedia('(prefers-color-scheme: dark)').matches);
createRoot(document.getElementById('root')!).render(<Site lang={lang} back={back} look={look} />);
