'use client';
// Posters drawn in code: no pictures to load, and none to ask anyone for.
import { cn } from '@/libs/utils/cn';
import type { Category } from './data';
import { outline, PLAN, pointsOf, type Section } from './world';

type Motif = Category | 'rings' | 'boats';
const MOTIFS: Record<Motif, (c: string) => React.ReactNode> = {
  concert: (c) => <g fill="none" stroke={c} strokeWidth="1.5">{Array.from({ length: 9 }, (_, i) => <path key={i} opacity={0.35 + i * 0.07} d={`M-10 ${50 + i * 11} C 80 ${10 + i * 20}, 170 ${150 - i * 12}, 330 ${30 + i * 14}`} />)}<circle cx="246" cy="66" r="26" fill={c} opacity="0.85" stroke="none" /></g>,
  boats: (c) => <g fill={c}><g opacity="0.9"><path d="M196 92 L232 40 L232 92Z" /><path d="M236 92 L236 54 L262 92Z" opacity="0.7" /><path d="M184 98h92l-16 20h-60Z" /></g><g opacity="0.45" transform="translate(-118 22) scale(.7)"><path d="M196 92 L232 40 L232 92Z" /><path d="M184 98h92l-16 20h-60Z" /></g>{[0, 1, 2, 3].map((i) => <path key={i} opacity={0.4 - i * 0.07} fill="none" stroke={c} strokeWidth="2" d={`M-20 ${126 + i * 14} q20 -10 40 0 t40 0 t40 0 t40 0 t40 0 t40 0 t40 0 t40 0 t40 0`} />)}</g>,
  theatre: (c) => <g><path d="M236 62 L-20 20 L-20 110Z" fill={c} opacity="0.28" /><path d="M236 62 L340 40 L340 88Z" fill={c} opacity="0.28" /><path d="M224 74h24l8 90h-40Z" fill="#fff" opacity="0.9" /><path d="M221 104h30l2 20h-34Z" fill={c} /><rect x="222" y="50" width="28" height="22" rx="2" fill={c} /><path d="M218 50 L236 34 L254 50Z" fill="#fff" /><path d="M150 180 Q236 130 340 170 V180Z" fill="#000" opacity="0.4" /></g>,
  standup: (c) => <g><ellipse cx="236" cy="168" rx="80" ry="12" fill="#fff" opacity="0.25" /><path d="M160 -10h152l44 180H116Z" fill={c} opacity="0.2" /><path d="M233 78h6v88h-6Z" fill="#fff" opacity="0.85" /><rect x="222" y="34" width="28" height="42" rx="14" fill={c} /><path d="M222 50h28M222 58h28" stroke="#000" strokeOpacity="0.4" strokeWidth="2" /></g>,
  festival: (c) => <g><circle cx="240" cy="70" r="34" fill={c} /><path d="M0 130 Q60 90 130 124 T330 108 V180 H0Z" fill="#000" opacity="0.28" /><path d="M0 150 Q90 124 180 146 T330 138 V180 H0Z" fill="#000" opacity="0.32" /><path d="M-5 12 Q160 52 330 8" fill="none" stroke="#fff" strokeOpacity="0.6" />{Array.from({ length: 11 }, (_, i) => { const x = 8 + i * 30, y = 14 + 25 * (1 - ((x - 162) / 170) ** 2); return <path key={i} d={`M${x} ${y} h16 l-8 16Z`} fill={i % 2 ? c : '#fff'} opacity="0.9" />; })}</g>,
  sport: (c) => <g fill="none" stroke="#fff" strokeOpacity="0.75" strokeWidth="2"><path d="M96 180 L140 40 H330" /><path d="M140 40 L96 180 M236 40 V180" /><ellipse cx="236" cy="108" rx="46" ry="28" /><circle cx="236" cy="108" r="10" fill={c} stroke="none" /></g>,
  conference: (c) => <g stroke={c} strokeWidth="2">{[[170, 50], [230, 34], [286, 70], [250, 116], [186, 130]].map(([x, y], i, all) => <g key={i}>{all.slice(i + 1).map(([a, b], k) => <path key={k} d={`M${x} ${y}L${a} ${b}`} opacity="0.4" />)}<rect x={x - 13} y={y - 9} width="26" height="18" rx="4" fill={i % 2 ? c : '#fff'} stroke="none" /></g>)}</g>,
  rings: (c) => <g fill="none" stroke={c}>{Array.from({ length: 10 }, (_, i) => <circle key={i} cx="236" cy="86" r={8 + i * 15} strokeWidth={i % 3 ? 1 : 4} opacity={0.95 - i * 0.08} />)}</g>,
};
const OWN: Record<string, Motif> = { boats: 'boats', engine: 'rings' };
export function Poster({ id, category, hue, className }: { id: string; category: Category; hue: number; className?: string }) {
  return (
    <svg viewBox="0 0 320 180" preserveAspectRatio="xMidYMid slice" aria-hidden="true" className={cn('block h-full w-full', className)} style={{ background: `linear-gradient(135deg, oklch(0.42 0.13 ${hue}), oklch(0.2 0.07 ${hue + 40}))` }}>{MOTIFS[OWN[id] ?? category](`oklch(0.82 0.15 ${(hue + 50) % 360})`)}</svg>
  );
}
export const Face = ({ name, hue, className }: { name: string; hue: number; className?: string }) => <span aria-hidden="true" className={cn('grid h-12 w-12 shrink-0 place-items-center rounded-full font-black text-white', className)} style={{ background: `linear-gradient(135deg, oklch(0.52 0.15 ${hue}), oklch(0.35 0.12 ${hue + 50}))` }}>{name.split(' ').slice(-2).map((x) => x[0]).join('')}</span>;

/** The hall as a small drawing. */
export const Plan = ({ sections, label, className }: { sections: Section[]; label: string; className?: string }) => (
  <svg viewBox={PLAN.viewBox} role="img" aria-label={label} className={cn('block w-full', className)}><polygon points={PLAN.stage.points} className="fill-surface-overlay stroke-border-strong" />{sections.filter((s) => !s.off).map((s) => <g key={s.id}><polygon points={pointsOf(s)} className="fill-primary-subtle stroke-primary" strokeWidth="1.5" /><text x={middle(s)[0]} y={middle(s)[1]} textAnchor="middle" dominantBaseline="middle" fontSize="13" className="fill-text-primary font-semibold">{s.name}</text></g>)}</svg>
);
const middle = (s: Section) => { const p = outline(s); return [0, 1].map((k) => p.reduce((n, q) => n + q[k], 0) / p.length); };
