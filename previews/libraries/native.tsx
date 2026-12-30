'use client';
import { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import '@/libs/config/fontawesome';
import './preview.css';
import { Toggle } from '@/modules/ui/Toggle';
import { asked, Choice, Frame, ownColours, Part, ring, useLook } from './Frame';
import { W, type Lang, type Look } from './words';

const SIZES = ['phone', 'two', 'tablet'] as const;
type Size = (typeof SIZES)[number];
const COLOURS = { clay: '#c2410c', blue: '#2563eb', green: '#047857', plum: '#7e22ce' } as const;
type Colour = keyof typeof COLOURS;
type Set = { tab?: string; dark?: boolean; rtl?: boolean; colour?: Colour };

/** One device: the app in a frame of the device's own size, made smaller when the page has less room. */
function Device({ name, lang, width, height, set }: { name: string; lang: Lang; width: number; height: number; set: Set }) {
  const box = useRef<HTMLDivElement>(null), frame = useRef<HTMLIFrameElement>(null);
  const [first] = useState(set); // the address says it once; changes are told to the running app
  const [scale, setScale] = useState(1);
  useEffect(() => {
    const room = box.current!, fit = () => setScale(Math.min(1, room.clientWidth / (width + 20), Math.max(400, room.clientHeight) / (height + 20)));
    const watch = new ResizeObserver(fit); watch.observe(room); fit();
    return () => watch.disconnect();
  }, [width, height]);
  const { tab, dark, rtl, colour } = set;
  const tell = () => (frame.current?.contentWindow as (Window & { bakery?: (s: Set) => void }) | null)?.bakery?.({ tab, dark, rtl, colour });
  useEffect(tell, [tab, dark, rtl, colour]);
  const { tab: t0, dark: d0, colour: c0 } = first;
  return (
    <div ref={box} className="flex min-h-[34rem] min-w-0 flex-1 items-center justify-center lg:min-h-0">
      <div style={{ width: (width + 20) * scale, height: (height + 20) * scale }}>
        <div className="origin-top-left overflow-hidden rounded-[2.75rem] border-[10px] border-neutral-900 bg-neutral-900 shadow-xl outline-1 outline-border-strong rtl:origin-top-right" style={{ width: width + 20, height: height + 20, transform: `scale(${scale})` }}>
          <iframe ref={frame} title={name} src={`native/index.html?lang=${lang}&dark=${d0 ? 1 : 0}&colour=${c0}&v=${__BAKERY__}#${t0}`} onLoad={tell} className="block rounded-[2.1rem] border-0" style={{ width, height }} />
        </div>
      </div>
    </div>
  );
}

function Phones({ lang, back, look }: { lang: Lang; back?: string; look: Look<'native'> }) {
  const w = W[lang], n = w.native, root = document.documentElement;
  const [size, setSize] = useState<Size>('phone'), [tab, setTab] = useState({ name: look, times: 0 }), [colour, setColour] = useState<Colour>('clay'), [rtl, setRtl] = useState(false);
  const [dark, setDark] = useState(() => root.classList.contains('dark'));
  useLook('native', (name) => setTab((t) => ({ name, times: t.times + 1 })));
  // The page's own switch turns the device too.
  useEffect(() => { const watch = new MutationObserver(() => setDark(root.classList.contains('dark'))); watch.observe(root, { attributes: true, attributeFilter: ['class'] }); return () => watch.disconnect(); }, [root]);
  const all = { tab: tab.name, rtl, colour };
  return (
    <Frame lang={lang} back={back} brand={{ name: 'KUI Native', version: __NATIVE__ }} panel={n.app} status={{ text: n.running, more: n.size[size] }} side={<>
      <Part title={n.sizes}><Choice label={n.sizes} options={SIZES} value={size} name={(s) => n.size[s]} onChange={setSize} /><p className="mt-2 text-sm text-text-secondary">{n.about}</p></Part>
      <Part title={n.colour}><div role="group" aria-label={n.colour} className="flex gap-2">{(Object.keys(COLOURS) as Colour[]).map((c) => <button key={c} type="button" aria-label={n.colours[c]} title={n.colours[c]} aria-pressed={c === colour} onClick={() => setColour(c)} className={`h-8 w-8 rounded-full border-2 border-surface-raised ${ring} ${c === colour ? 'outline-2 outline-offset-1 outline-text-primary' : ''}`} style={{ background: COLOURS[c] }} />)}</div></Part>
      {size !== 'two' && <Toggle id="dark" label={n.dark} checked={dark} onChange={setDark} />}
      <Toggle id="rtl" label={n.rtl} checked={rtl} onChange={setRtl} />
      <Part title={n.tasks}><ul className="list-disc space-y-1.5 ps-4 text-sm text-text-secondary">{n.hints.map((h) => <li key={h}>{h}</li>)}</ul></Part>
    </>}>
      <div key={size} className="flex min-h-0 flex-1 flex-col gap-4 lg:flex-row">
        {size === 'tablet' ? <Device key={tab.times} name={n.app} lang={lang} width={1024} height={720} set={{ ...all, dark }} />
          : (size === 'two' ? [false, true] : [dark]).map((d, i) => <Device key={`${i}.${tab.times}`} name={size === 'two' ? `${n.app}, ${d ? w.dark : w.light}` : n.app} lang={lang} width={390} height={780} set={{ ...all, dark: d }} />)}
      </div>
    </Frame>
  );
}

declare const __NATIVE__: string;
declare const __BAKERY__: string;
const { lang, back, look } = asked('native');
document.documentElement.lang = lang;
ownColours();
document.title = W[lang].native.title;
if (window.parent === window) document.documentElement.classList.toggle('dark', matchMedia('(prefers-color-scheme: dark)').matches);
createRoot(document.getElementById('root')!).render(<Phones lang={lang} back={back} look={look} />);
