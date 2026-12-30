'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import '@/libs/config/fontawesome';
import './preview.css';
import { VideoPlayer } from '@player/react/index';
import { ar, de, es, fr, tr } from '@player/react/i18n/locales/index';
import { mountSkin } from '@player/embed/mountSkin';
import type { PlayerTheme } from '@player/modules/videoplayer/videoplayer.types';
import { Select } from '@/modules/ui/Select';
import { Toggle } from '@/modules/ui/Toggle';
import { asked, Choice, Frame, List, ownColours, Part, ring, useLook } from './Frame';
import { LOOKS, W, type Lang, type Look } from './words';

const TONGUES = { en: undefined, tr, de, fr, es, ar } as const;
type Tongue = keyof typeof TONGUES;
const COLOURS = ['#3b82f6', '#f97316', '#10b981', '#f43f5e'] as const;
const THEMES: readonly PlayerTheme[] = ['default', 'minimal', 'broadcast', 'cinema'];
const CUTS = [0, 9, 18, 26.4, 36];

/** How often this page asked another host for something. */
function useOutside() {
  const [n, setN] = useState(0);
  useEffect(() => {
    const seen = new PerformanceObserver((list) => { const other = list.getEntries().filter((e) => /^https?:/.test(e.name) && new URL(e.name).origin !== location.origin).length; if (other) setN((x) => x + other); });
    seen.observe({ type: 'resource', buffered: true });
    return () => seen.disconnect();
  }, []);
  return n;
}

/** An ordinary video of the page, with the controls put on it and taken off. */
function Dressed({ on, colour, title, tongue }: { on: boolean; colour: string; title: string; tongue: Tongue }) {
  const video = useRef<HTMLVideoElement>(null);
  useEffect(() => { if (on && video.current) return mountSkin(video.current, { accent: colour, title, locale: TONGUES[tongue] }); }, [on, colour, title, tongue]);
  // KUIplayer also covers a box centred on the video (a letterbox); the caption keeps this one off centre.
  return <figure><video ref={video} src="town.mp4" poster="poster.webp" controls playsInline preload="metadata" className="aspect-video w-full rounded-xl bg-black"><track kind="subtitles" src="town.en.vtt" srcLang="en" label="English" /><track kind="subtitles" src="town.tr.vtt" srcLang="tr" label="Türkçe" /></video><figcaption className="mt-3 text-sm text-text-secondary">{title}</figcaption></figure>;
}

function Player({ lang, back, look }: { lang: Lang; back?: string; look: Look<'player'> }) {
  const w = W[lang], p = w.player;
  const [mode, setMode] = useState(look);
  const [theme, setTheme] = useState<PlayerTheme>('default');
  const [colour, setColour] = useState<string>(COLOURS[0]);
  const [tongue, setTongue] = useState<Tongue>(lang);
  const [on, setOn] = useState(true);
  const outside = useOutside();
  useLook('player', setMode);
  const subtitles = useMemo(() => { const all = [{ label: 'English', srclang: 'en', src: 'town.en.vtt' }, { label: 'Türkçe', srclang: 'tr', src: 'town.tr.vtt' }]; return lang === 'tr' ? all.reverse() : all; }, [lang]);
  const chapters = useMemo(() => p.chapters.map((title, i) => ({ title, start: CUTS[i], end: CUTS[i + 1] })), [p]);
  const name = new Intl.DisplayNames([lang], { type: 'language' });
  return (
    <Frame lang={lang} back={back} brand={{ name: 'KUI Player', version: __PLAYER__, github: 'https://github.com/kuraykaraaslan/kui-player' }} panel={p.panel} status={{ text: p.film, more: p.mode[mode] }} side={<>
      <Part title={p.modes}><List label={p.modes} options={LOOKS.player} value={mode} name={(m) => p.mode[m]} onChange={setMode} /><p className="mt-2 text-sm text-text-secondary">{p.about[mode]}</p></Part>
      {mode === 'dress' ? <Toggle id="dressed" label={p.dressed} checked={on} onChange={setOn} /> : <Part title={p.theme}><Choice label={p.theme} options={THEMES} value={theme} name={(t) => p.themes[t]} onChange={setTheme} className="grid grid-cols-2" /></Part>}
      <Part title={p.colour}><div role="group" aria-label={p.colour} className="flex gap-2">{COLOURS.map((c, i) => <button key={c} type="button" aria-label={p.colours[i]} title={p.colours[i]} aria-pressed={c === colour} onClick={() => setColour(c)} className={`h-8 w-8 rounded-full border-2 border-surface-raised ${ring} ${c === colour ? 'outline-2 outline-offset-1 outline-text-primary' : ''}`} style={{ background: c }} />)}</div></Part>
      <Select id="tongue" label={p.language} value={tongue} onChange={(e) => setTongue(e.target.value as Tongue)} options={(Object.keys(TONGUES) as Tongue[]).map((t) => ({ value: t, label: name.of(t) ?? t }))} />
      <Part title={p.keys}><dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1.5 text-sm">{p.keyList.map(([key, what]) => <div key={key} className="contents"><dt><kbd className="rounded border border-border bg-surface-base px-1.5 py-0.5 text-xs">{key}</kbd></dt><dd className="text-text-secondary">{what}</dd></div>)}</dl></Part>
      <p className="flex items-center justify-between rounded-md border border-border px-3 py-2 text-sm"><span>{p.outside}</span><strong data-outside className="tabular-nums">{outside}</strong></p>
    </>}>
      <div className="m-auto w-full max-w-5xl" style={{ '--kui-accent': colour } as React.CSSProperties}>
        {mode === 'dress' ? <Dressed on={on} colour={colour} title={p.film} tongue={tongue} /> : (
          <VideoPlayer key={mode} src="town.mp4" poster="poster.webp" title={p.film} chapters={chapters} subtitles={subtitles} thumbnails="seek.vtt" theme={theme} locale={TONGUES[tongue]} audioOnly={mode === 'transcript'} waveform={mode === 'transcript' ? 'decode' : undefined} learning={mode === 'study'} mediaSession={false} />
        )}
      </div>
    </Frame>
  );
}

declare const __PLAYER__: string;
const { lang, back, look } = asked('player');
document.documentElement.lang = lang;
ownColours();
document.title = W[lang].player.title;
if (window.parent === window) document.documentElement.classList.toggle('dark', matchMedia('(prefers-color-scheme: dark)').matches);
createRoot(document.getElementById('root')!).render(<Player lang={lang} back={back} look={look} />);
