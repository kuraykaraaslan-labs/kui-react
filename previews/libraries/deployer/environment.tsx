'use client';
import { useRef, useState, type ClipboardEvent, type FormEvent } from 'react';
import { faPlus, faXmark } from '@fortawesome/free-solid-svg-icons';
import { Badge } from '@/modules/ui/Badge';
import { Button } from '@/modules/ui/Button';
import { Card } from '@/modules/ui/Card';
import { Input } from '@/modules/ui/Input';
import { Select } from '@/modules/ui/Select';
import { Textarea } from '@/modules/ui/Textarea';
import { Icon } from '../Frame';
import { Dark, Form, Mono, Rows, save, Says, Sure, useDesk, Window, type Question } from './ui';
import { isKey, note, parseEnv, project, removeEnv, setEnv, type Scope, type Variable } from './world';

const SCOPES: Scope[] = ['both', 'build', 'run'];
const useScopes = () => { const { w } = useDesk(); return SCOPES.map((value) => ({ value, label: w.env.scopes[value] })); };
type Row = { id: number; key: string; value: string };
const blank = (r: Row) => !r.key.trim() && !r.value;

/** New variables as rows; a .env text pasted into a name fills them. */
function NewRows({ app, stored }: { app: string; stored: string[] }) {
  const { w, act } = useDesk(), t = w.env, next = useRef(1), [rows, setRows] = useState<Row[]>([{ id: 0, key: '', value: '' }]), [scope, setScope] = useState<Scope>('both'), [tried, setTried] = useState(false), scopes = useScopes();
  const fresh = (key = '', value = ''): Row => ({ id: next.current++, key, value }), change = (id: number, part: Partial<Row>) => setRows((all) => all.map((r) => (r.id === id ? { ...r, ...part } : r))), filled = rows.filter((r) => !blank(r));
  const paste = (e: ClipboardEvent, id: number) => {
    const found = parseEnv(e.clipboardData.getData('text'));
    if (!found.length) return;
    e.preventDefault();
    setRows((all) => { const at = all.findIndex((r) => r.id === id); return [...all.slice(0, at), ...found.map((f) => fresh(f.key, f.value)), ...all.slice(at + 1)].filter((r) => !blank(r)); });
  };
  const send = (e: FormEvent) => { e.preventDefault(); setTried(true); if (!filled.length || filled.some((r) => !isKey(r.key.trim()))) return; act((x) => setEnv(x, app, filled.map((r) => ({ key: r.key.trim(), value: r.value })), scope)); setRows([fresh()]); setTried(false); };
  return (
    <form onSubmit={send} noValidate className="space-y-3">
      <div aria-hidden="true" className="hidden gap-2 text-sm font-medium text-text-primary sm:grid sm:grid-cols-[2fr_3fr_2.25rem]"><span>{t.name}</span><span>{t.value}</span></div>
      {rows.map((r, i) => (
        <div key={r.id} className="grid grid-cols-[1fr_2.25rem] items-start gap-2 border-b border-border pb-3 sm:grid-cols-[2fr_3fr_2.25rem] sm:border-0 sm:pb-0">
          <Input id={`key-${r.id}`} label={`${t.name} ${i + 1}`} hideLabel placeholder="DATABASE_URL" className="font-mono" autoComplete="off" spellCheck={false} value={r.key} error={tried && !blank(r) && !isKey(r.key.trim()) ? t.bad : undefined} hint={stored.includes(r.key.trim()) ? t.replaces : undefined} onChange={(e) => change(r.id, { key: e.target.value })} onPaste={(e) => paste(e, r.id)} />
          <div className="max-sm:col-span-2 max-sm:row-start-2"><Input id={`value-${r.id}`} label={`${t.value} ${i + 1}`} hideLabel placeholder={t.value} className="font-mono" autoComplete="off" spellCheck={false} value={r.value} onChange={(e) => change(r.id, { value: e.target.value })} /></div>
          <Button variant="ghost" iconOnly aria-label={t.removeRow(i + 1)} className="max-sm:col-start-2 max-sm:row-start-1" onClick={() => setRows((all) => (all.length > 1 ? all.filter((x) => x.id !== r.id) : [fresh()]))}><Icon icon={faXmark} className="h-4 w-4" /></Button>
        </div>
      ))}
      {tried && !filled.length && <Says kind="error">{t.one}</Says>}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <Button size="sm" variant="outline" iconLeft={<Icon icon={faPlus} className="h-3 w-3" />} onClick={() => setRows((all) => [...all, fresh()])}>{t.another}</Button>
        <div className="flex flex-wrap items-end gap-2"><Select id="new-scope" label={t.used} options={scopes} value={scope} onChange={(e) => setScope(e.target.value as Scope)} /><Button type="submit">{filled.length > 1 ? t.saveMany(filled.length) : w.save}</Button></div>
      </div>
      <p className="text-xs text-text-secondary">{t.tip}</p>
    </form>
  );
}
function Change({ v, close }: { v: Variable; close: () => void }) {
  const { w, act } = useDesk(), t = w.env, [value, setValue] = useState(''), [scope, setScope] = useState(v.scope), scopes = useScopes();
  return <Form title={t.changeOf(v.key)} label={w.save} close={close} send={() => { act((x) => setEnv(x, v.app, [{ key: v.key, value: value || undefined }], scope)); }}><Textarea id="new-value" label={t.newValue} rows={3} className="font-mono" spellCheck={false} hint={t.keep} value={value} onChange={(e) => setValue(e.target.value)} /><Select id="scope" label={t.used} options={scopes} value={scope} onChange={(e) => setScope(e.target.value as Scope)} /></Form>;
}
export function Environment({ app }: { app: string }) {
  const { w, world, f, act } = useDesk(), t = w.env, [editing, setEditing] = useState<Variable | null>(null), [shown, setShown] = useState<Variable | null>(null), [ask, setAsk] = useState<Question | null>(null), rows = world.env.filter((v) => v.app === app), p = project(world, app)!;
  return (
    <Card title={t.title} subtitle={t.about}>
      <NewRows app={app} stored={rows.map((v) => v.key)} />
      <div className="mt-6 mb-3 flex flex-wrap items-center justify-between gap-2 border-t border-border pt-4"><h3 className="text-sm font-semibold text-text-primary">{t.stored}</h3>{rows.length > 0 && <Button size="sm" variant="outline" onClick={() => { save(`${app}.env`, rows.map((v) => `${v.key}="${v.value}"`).join('\n')); act((x) => note(x, 'envExported', p.name)); }}>{t.export}</Button>}</div>
      <Rows caption={t.title} rows={rows} size={25} empty={t.empty} name={(v) => v.key} columns={[{ key: 'key', header: t.name, render: (v) => <Mono>{v.key}</Mono> }, { key: 'scope', header: t.used, render: (v) => <Badge>{t.scopes[v.scope]}</Badge> }, { key: 'at', header: t.changed, hideBelow: 'md', render: (v) => f.time(v.at) }]}
        actions={[{ id: 'show', label: t.showValue, onClick: (v) => { setShown(v); act((x) => note(x, 'envShown', p.name, v.key)); } }, { id: 'change', label: t.change, onClick: setEditing }, { id: 'delete', label: w.delete, destructive: true, onClick: (v) => setAsk({ title: t.deleteTitle, text: t.deleteNote(v.key), yes: w.delete, then: () => act((x) => removeEnv(x, v.id)) }) }]} />
      {editing && <Change v={editing} close={() => setEditing(null)} />}
      {shown && <Window title={shown.key} about={t.audit} close={() => setShown(null)}><Dark>{shown.value}</Dark></Window>}
      <Sure ask={ask} close={() => setAsk(null)} />
    </Card>
  );
}
