'use client';
// The plan of a hall, to move, size and turn. It draws the same outline the buyer chooses on, so what is saved here is what is sold there.
import { useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { faRotateLeft, faTrashCan } from '@fortawesome/free-solid-svg-icons';
import { cn } from '@/libs/utils/cn';
import { AlertBanner } from '@/modules/ui/AlertBanner';
import { Badge } from '@/modules/ui/Badge';
import { Button } from '@/modules/ui/Button';
import { Card } from '@/modules/ui/Card';
import { Input } from '@/modules/ui/Input';
import { PageHeader } from '@/modules/ui/PageHeader';
import { RadioGroup } from '@/modules/ui/RadioGroup';
import { Select } from '@/modules/ui/Select';
import { Toggle } from '@/modules/ui/Toggle';
import { Go, Icon, ring, useDesk } from './ui';
import { city, holds, newSection, outline, PLAN, pointsOf, removeSection, saveSection, venue, type Section } from './world';

type Drag = { how: 'move' | 'size' | 'turn'; from: [number, number]; was: Section };
const clamp = (n: number, low: number, high: number) => Math.round(Math.min(high, Math.max(low, n)));

export function HallEditor({ id }: { id: string }) {
  const { w, world, act, go } = useDesk(), t = w.hall, v = venue(world, id), [pick, setPick] = useState<string | undefined>(v.sections[0]?.id), [draft, setDraft] = useState<Section | null>(null), [refused, setRefused] = useState(false), svg = useRef<SVGSVGElement>(null), drag = useRef<Drag | null>(null);
  const saved = v.sections.find((s) => s.id === pick), s = draft ?? saved, fresh = draft && !saved, changed = !!draft && JSON.stringify(draft) !== JSON.stringify(saved), shown = [...v.sections.map((x) => (x.id === draft?.id ? draft : x)), ...(fresh ? [draft] : [])];
  const set = (change: Partial<Section>) => { if (s) { setDraft({ ...s, ...change }); setRefused(false); } }, choose = (x: string) => { if (x !== s?.id) { setDraft(null); setRefused(false); setPick(x); } };
  const point = (e: PointerEvent): [number, number] => { const m = svg.current!.getScreenCTM()!.inverse(), p = new DOMPoint(e.clientX, e.clientY).matrixTransform(m); return [p.x, p.y]; };
  const grab = (how: Drag['how'], x: Section, e: PointerEvent) => { e.stopPropagation(); choose(x.id); svg.current!.setPointerCapture(e.pointerId); drag.current = { how, from: point(e), was: x }; };
  const pull = (e: PointerEvent) => {
    const d = drag.current; if (!d) return;
    const [x, y] = point(e), b = d.was, cx = b.x + b.w / 2, cy = b.y + b.h / 2, dx = x - d.from[0], dy = y - d.from[1], a = (b.turn * Math.PI) / 180;
    if (d.how === 'move') setDraft({ ...b, x: clamp(b.x + dx, 0, PLAN.w - b.w), y: clamp(b.y + dy, 0, PLAN.h - b.h) });
    // The corner is pulled along the section's own sides, whichever way it is turned.
    else if (d.how === 'size') setDraft({ ...b, w: clamp(b.w + dx * Math.cos(a) + dy * Math.sin(a), 40, 440), h: clamp(b.h - dx * Math.sin(a) + dy * Math.cos(a), 30, 330) });
    else setDraft({ ...b, turn: clamp((Math.atan2(y - cy, x - cx) * 180) / Math.PI + 90, -180, 270) });
    setRefused(false);
  };
  const nudge = (x: Section, e: KeyboardEvent) => {
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); choose(x.id); return; }
    const by = e.shiftKey ? 10 : 2, to = { ArrowLeft: [-by, 0], ArrowRight: [by, 0], ArrowUp: [0, -by], ArrowDown: [0, by] }[e.key];
    if (!to) return;
    e.preventDefault(); const b = x.id === s?.id ? s : x; choose(x.id); setDraft({ ...b, x: clamp(b.x + to[0], 0, PLAN.w - b.w), y: clamp(b.y + to[1], 0, PLAN.h - b.h) });
  };
  const store = () => { if (!s) return; const r = saveSection(world, id, s); if (r === 'sold') { setRefused(true); return; } act((x) => saveSection(x, id, s) as typeof x); setPick(s.id); setDraft(null); };
  const remove = () => { if (!s) return; if (fresh) { setDraft(null); setPick(v.sections[0]?.id); return; } const r = removeSection(world, id, s.id); if (r === 'sold') { setRefused(true); return; } act((x) => removeSection(x, id, s.id) as typeof x); setDraft(null); setPick(v.sections.find((x) => x.id !== s.id)?.id); };
  const number = (key: 'x' | 'y' | 'w' | 'h' | 'turn' | 'rows' | 'cols' | 'capacity', low: number, high: number) => <Input id={`s-${key}`} type="number" min={low} max={high} label={t[key]} value={String(s![key])} onChange={(e) => set({ [key]: clamp(+e.target.value || 0, low, high) })} />;
  const corner = s && outline({ ...s, form: 'box' }), top = corner && [(corner[0][0] + corner[1][0]) / 2, (corner[0][1] + corner[1][1]) / 2], a = s ? ((s.turn - 90) * Math.PI) / 180 : 0;
  return (
    <div className="space-y-4">
      <Go to={{ page: 'admin', view: 'venues' }} className="text-sm">← {w.admin.venues}</Go>
      <PageHeader className="max-sm:flex-col max-sm:items-start" title={v.name} subtitle={`${v.street}, ${city(world, v.city).name} · ${t.about}`} badge={changed ? <Badge variant="warning" dot>{t.unsaved}</Badge> : undefined} actions={[{ label: t.asBuyer, variant: 'outline', onClick: () => { const n = world.sessions.find((x) => x.venue === id && x.at > world.now); if (n) go({ page: 'checkout', id: n.id }); } }, { label: t.add, onClick: () => { const n = newSection(world, id, t.fresh); setDraft(n); setPick(n.id); setRefused(false); } }]} />
      {refused && <AlertBanner variant="error" title={t.refused} message={t.refusedText} />}
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_19rem]">
        <Card className="self-start">
          <svg ref={svg} viewBox={PLAN.viewBox} role="group" aria-label={w.site.plan(v.name)} onPointerMove={pull} onPointerUp={() => { drag.current = null; }} onPointerCancel={() => { drag.current = null; }} className="mx-auto block w-full max-w-3xl touch-none select-none">
            <defs><pattern id="grid" width="20" height="20" patternUnits="userSpaceOnUse"><path d="M20 0H0V20" fill="none" className="stroke-border" strokeWidth="0.5" /></pattern></defs><rect width={PLAN.w} height={PLAN.h} fill="url(#grid)" />
            <polygon points={PLAN.stage.points} className="fill-surface-overlay stroke-border-strong" /><text x={PLAN.stage.x} y={PLAN.stage.y} textAnchor="middle" dominantBaseline="middle" fontSize="11" className="fill-text-secondary font-semibold">{w.map.stage}</text>
            {shown.map((x) => { const on = x.id === s?.id, cx = x.x + x.w / 2, cy = x.y + x.h / 2, dots = x.kind === 'seats' ? x.rows * x.cols : 0; return (
              <g key={x.id} role="button" tabIndex={0} aria-pressed={on} aria-label={`${x.name}: ${x.kind === 'seats' ? t.seats(x.rows, x.cols) : t.stands(x.capacity)}`} onPointerDown={(e) => grab('move', x, e)} onKeyDown={(e) => nudge(x, e)} className={cn('cursor-move outline-none [&:focus-visible>polygon]:stroke-[4]', x.off && 'opacity-45')}>
                <polygon points={pointsOf(x)} strokeWidth={on ? 2.5 : 1.5} strokeDasharray={x.off || (on && changed) ? '5 4' : undefined} className={cn(on ? 'fill-primary-subtle stroke-primary' : 'fill-surface-raised stroke-border-strong')} />
                {dots > 0 && dots <= 400 && <g transform={`rotate(${x.turn} ${cx} ${cy})`} className={on ? 'fill-primary' : 'fill-text-disabled'} opacity="0.5">{Array.from({ length: dots }, (_, i) => <circle key={i} r={Math.min(2.6, x.w / x.cols / 3, x.h / x.rows / 3)} cx={x.x + x.w * (0.1 + (0.8 * ((i % x.cols) + 0.5)) / x.cols)} cy={x.y + x.h * (0.08 + (0.84 * (Math.floor(i / x.cols) + 0.5)) / x.rows)} />)}</g>}
                <text x={cx} y={cy} textAnchor="middle" dominantBaseline="middle" fontSize="13" className="fill-text-primary font-bold" stroke="var(--surface-raised)" strokeWidth="4" paintOrder="stroke">{x.name}</text>
              </g>); })}
            {s && corner && top && <g className="fill-surface-raised stroke-primary" strokeWidth="2"><line x1={top[0]} y1={top[1]} x2={top[0] + Math.cos(a) * 18} y2={top[1] + Math.sin(a) * 18} /><circle data-turn cx={top[0] + Math.cos(a) * 18} cy={top[1] + Math.sin(a) * 18} r="6" className="cursor-grab" onPointerDown={(e) => grab('turn', s, e)} /><rect data-size x={corner[2][0] - 6} y={corner[2][1] - 6} width="12" height="12" rx="2" className="cursor-nwse-resize" onPointerDown={(e) => grab('size', s, e)} /></g>}
          </svg>
          <p className="mt-3 text-xs text-text-secondary">{t.hint}</p>
        </Card>
        {s ? <Card title={fresh ? t.add : s.name} subtitle={s.kind === 'seats' ? t.seats(s.rows, s.cols) : t.stands(s.capacity)}>
          <form noValidate className="space-y-4" onSubmit={(e) => { e.preventDefault(); store(); }}>
            <Input id="s-name" label={t.name} value={s.name} onChange={(e) => set({ name: e.target.value })} />
            <RadioGroup name="kind" legend={t.kind} value={s.kind} onChange={(k) => set({ kind: k as Section['kind'] })} options={[{ value: 'seats', label: t.numbered }, { value: 'standing', label: w.standing }]} />
            {s.kind === 'seats' ? <div className="grid grid-cols-2 gap-3">{number('rows', 0, 20)}{number('cols', 0, 24)}</div> : number('capacity', 0, 5000)}
            {s.kind === 'seats' && !holds(s) && <p className="text-xs text-warning-fg">{t.ghost}</p>}
            <Select id="s-form" label={t.form} value={s.form} onChange={(e) => set({ form: e.target.value as Section['form'] })} options={(['box', 'fan', 'round'] as const).map((k) => ({ value: k, label: t.forms[k] }))} />
            <details className="text-sm"><summary className={cn('cursor-pointer rounded font-medium', ring)}>{t.exact}</summary><div className="mt-3 grid grid-cols-2 gap-3">{number('x', 0, 440)}{number('y', 0, 380)}{number('w', 40, 440)}{number('h', 30, 330)}{number('turn', -180, 270)}</div></details>
            <Toggle id="s-off" size="sm" label={t.off} description={t.offText} checked={!!s.off} onChange={(off) => set({ off })} />
            <div className="flex flex-wrap gap-2"><Button type="submit" disabled={!changed || !s.name.trim()}>{w.save}</Button>{changed && !fresh && <Button variant="ghost" iconLeft={<Icon icon={faRotateLeft} />} onClick={() => { setDraft(null); setRefused(false); }}>{t.undo}</Button>}<Button variant="ghost" iconOnly aria-label={t.remove} title={t.remove} onClick={remove}><Icon icon={faTrashCan} /></Button></div>
          </form>
        </Card> : <Card><p className="text-sm text-text-secondary">{t.empty}</p></Card>}
      </div>
    </div>
  );
}
