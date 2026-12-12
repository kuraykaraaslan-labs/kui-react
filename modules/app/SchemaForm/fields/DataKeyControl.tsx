'use client';
import { useState } from 'react';
import { cn } from '@/libs/utils/cn';
import type { FieldSchema } from '../types';
import { useDataKeyChoices, useSchemaFormMessages, type DataKeyChoice } from '../schema-form.context';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faXmark } from '@fortawesome/free-solid-svg-icons';

const controlCls =
  'w-full px-3 py-2 rounded-md text-sm bg-surface-raised text-text-primary border border-border ' +
  'placeholder:text-text-disabled focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus ' +
  'disabled:opacity-50';

/** The free entry of the picker (never a key: it has a control character). */
const OTHER = '\u0000other';

export interface DataKeyList {
  columns: DataKeyChoice[];
  params: DataKeyChoice[];
}

/** The words a choice shows: its name, its unit, and its key when the name is not the key itself. Pure. */
export function dataKeyText(c: DataKeyChoice): string {
  const unit = c.unit ? ` (${c.unit})` : '';
  return c.label && c.label !== c.key ? `${c.label}${unit} · ${c.key}` : `${c.key}${unit}`;
}

/** The keys a `data-key` field picks from, or undefined when none are known (then it is a text input). Pure. */
export function dataKeyListOf(field: FieldSchema, choices: { slots: Record<string, DataKeyChoice[]>; params?: DataKeyChoice[] } | undefined): DataKeyList | undefined {
  if (!choices) return undefined;
  const columns = field.slot !== undefined ? choices.slots[field.slot] : undefined;
  const params = field.params ? choices.params ?? [] : [];
  if (columns === undefined && params.length === 0) return undefined;
  return { columns: columns ?? [], params };
}

export function useDataKeyList(field: FieldSchema): DataKeyList | undefined {
  return dataKeyListOf(field, useDataKeyChoices());
}

/**
 * The key picker of a `data-key` field (the standard of next-boilerplate phase 87, KP-5): the keys of the data bound to its slot,
 * each by its name, unit and key, the board's parameters too for a field with `params`, and "Another value…" for a key the data does
 * not carry yet. A stored key the data does not carry stays picked and is flagged. One key, or chips for `multiple` (`max` caps them).
 */
export function DataKeyControl({ id, field, value, onChange, list, aria }: {
  id: string;
  field: FieldSchema;
  value: unknown;
  onChange: (value: unknown) => void;
  list: DataKeyList;
  aria: { 'aria-invalid'?: true; 'aria-describedby'?: string };
}) {
  const m = useSchemaFormMessages();
  const [typing, setTyping] = useState(false);
  const [typed, setTyped] = useState('');
  const multiple = !!field.multiple;
  const picked: string[] = multiple
    ? (Array.isArray(value) ? (value as unknown[]).filter((x): x is string => typeof x === 'string') : [])
    : (typeof value === 'string' && value ? [value] : typeof field.value === 'string' && value === undefined && field.value ? [field.value] : []);
  const all = [...list.columns, ...list.params];
  const known = new Map(all.map((c) => [c.key, c]));
  const textOf = (k: string) => { const c = known.get(k); return c ? dataKeyText(c) : k; };
  // a list with nothing in it yet (the data not read) judges nothing
  const missing = all.length > 0 ? picked.filter((k) => k !== '*' && !known.has(k)) : [];
  const full = multiple && field.max !== undefined && picked.length >= field.max;
  const set = (k: string) => {
    if (!k) { if (!multiple) onChange(undefined); return; }
    if (!multiple) onChange(k);
    else if (!picked.includes(k) && !full) onChange([...picked, k]);
  };
  const open = (c: DataKeyChoice[]) => c.filter((x) => multiple ? !picked.includes(x.key) : true);
  return (
    <div className="space-y-1.5" data-testid="data-key-picker">
      {multiple && picked.length > 0 && (
        <ul className="flex flex-wrap gap-1.5">
          {picked.map((k) => (
            <li key={k} className={cn('inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs',
              missing.includes(k) ? 'border-warning/40 bg-warning-subtle text-warning-fg' : 'border-primary/20 bg-primary/10 text-primary')}>
              {textOf(k)}
              <button type="button" aria-label={m.clearLabel(textOf(k))} className="leading-none hover:text-error"
                onClick={() => onChange(picked.filter((x) => x !== k))}><FontAwesomeIcon icon={faXmark} className="h-2.5 w-2.5" aria-hidden="true" /></button>
            </li>
          ))}
        </ul>
      )}
      {!full && (
        <select id={id} className={controlCls} {...aria}
          value={multiple ? '' : picked[0] ?? ''}
          onChange={(e) => { if (e.target.value === OTHER) setTyping(true); else set(e.target.value); }}>
          <option value="">{m.dataKeyChoose}</option>
          {!multiple && picked[0] && !known.has(picked[0]) && <option value={picked[0]}>{picked[0]}</option>}
          {list.columns.length > 0 && (
            <optgroup label={m.dataKeyColumns}>
              {open(list.columns).map((c) => <option key={c.key} value={c.key}>{dataKeyText(c)}</option>)}
            </optgroup>
          )}
          {list.params.length > 0 && (
            <optgroup label={m.dataKeyParams}>
              {open(list.params).map((c) => <option key={`p:${c.key}`} value={c.key}>{dataKeyText(c)}</option>)}
            </optgroup>
          )}
          <option value={OTHER}>{m.dataKeyOther}</option>
        </select>
      )}
      {typing && !full && (
        <div className="flex gap-2">
          <input type="text" aria-label={m.dataKeyOther} className={controlCls} maxLength={128} value={typed}
            placeholder={field.placeholder} onChange={(e) => setTyped(e.target.value)} />
          <button type="button" className="text-sm text-primary hover:underline"
            onClick={() => { set(typed.trim()); setTyped(''); setTyping(false); }}>{m.dataKeyAdd}</button>
        </div>
      )}
      {missing.map((k) => <p key={k} role="note" className="text-xs text-warning-fg">{m.dataKeyMissing(k)}</p>)}
    </div>
  );
}
