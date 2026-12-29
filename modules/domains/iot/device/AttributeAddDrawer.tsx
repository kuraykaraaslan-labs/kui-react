'use client';
import { useRef, useState } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faPlus, faXmark } from '@fortawesome/free-solid-svg-icons';
import { Button } from '@/modules/ui/Button';
import { Drawer } from '@/modules/ui/Drawer';
import { Input } from '@/modules/ui/Input';
import { Select } from '@/modules/ui/Select';
import { TabGroup } from '@/modules/ui/TabGroup';
import { Textarea } from '@/modules/ui/Textarea';
import { confirmDialog } from '@/modules/ui/ConfirmDialog';
import { errorMessage, IotApiError } from '../api/adapter';
import { useIotText } from '../api/IotAdapterProvider';
import { fill } from '../format';
import type { AttributeScope } from '../types/device';
import type { IotMessages, IotMessagesInput } from '../messages';
import { attributeKeyProblem, jsonDepth, MAX_VALUE_DEPTH, parseValue, valueToText } from './attribute-values';

/**
 * AttributeAddDrawer — the Attributes tab's "Add attribute" and a row's pencil (NB, owner 2026-12-14): a side drawer that adds keys to
 * the Server or Shared scope in one of three ways, picked in the drawer: Single (one key and its value), Multiple (rows of key and value,
 * "Add key" for another row) and From JSON (a pasted object: each top-level field is one attribute and keeps its JSON type). The scope is
 * chosen in the drawer too (preselected from the open scope tab; Client is the device's and never offered).
 *
 * Every key goes through the host's key rules (`attributeKeyProblem`: `cfg.*` in Shared only, the reserved keys, a shared key's length)
 * and every value through the host's nesting limit; in Single and Multiple a value is read by `parseValue` (JSON first, any other text a
 * string). A key twice in one save, a JSON text that is not an object, broken or empty, and more keys than the host takes in one write are
 * refused here, before any request. A key the scope already holds asks once before its value is replaced. Saving sends ALL keys in ONE
 * request (`onSave(scope, values)`); the host's own refusal (a settings-managed `cfg.*`, a key it rejects) is shown in the drawer, which
 * stays open with the draft. The pencil opens it in Single mode with the key read only and the value prefilled (`valueToText`; a
 * write-only value starts empty). The drawer cannot close while its request runs; closing it drops the draft.
 */

/** The scopes a person writes. */
export type AttributeWriteScope = Exclude<AttributeScope, 'CLIENT'>;
export type AttributeAddMode = 'single' | 'multiple' | 'json';
export const ATTRIBUTE_ADD_MODES: readonly AttributeAddMode[] = ['single', 'multiple', 'json'];
/** The most keys one write holds (NB `MAX_KEYS_PER_WRITE`). */
export const ATTRIBUTE_MAX_KEYS = 500;
/** The most rows the Multiple mode offers (a longer list is pasted as JSON). */
export const ATTRIBUTE_MAX_ROWS = 50;

type Texts = Pick<IotMessages, 'attribute'>;

/**
 * The top-level keys of a JSON object text in the order written, a repeated one included (JSON.parse keeps only the last of a key
 * written twice, so a repeat is found here). Only for text that already parsed as an object.
 */
export function topLevelKeys(json: string): string[] {
  const keys: string[] = [];
  let depth = 0;
  for (let i = 0; i < json.length; i++) {
    const c = json[i];
    if (c === '"') {
      let j = i + 1;
      while (j < json.length && json[j] !== '"') j += json[j] === '\\' ? 2 : 1;
      if (depth === 1) {
        let k = j + 1;
        while (k < json.length && /\s/.test(json[k])) k++;
        if (json[k] === ':') keys.push(JSON.parse(json.slice(i, j + 1)) as string);
      }
      i = j;
    } else if (c === '{' || c === '[') depth++;
    else if (c === '}' || c === ']') depth--;
  }
  return keys;
}

/** Why a value cannot be saved, in words, or null: `null` is no value, and the host's nesting limit. */
function valueProblem(value: unknown, m: Texts): string | null {
  if (value === null) return m.attribute.invalidJson;
  if (jsonDepth(value) > MAX_VALUE_DEPTH) return fill(m.attribute.valueTooDeep, { max: MAX_VALUE_DEPTH });
  return null;
}

/**
 * The attributes a pasted JSON object says, or why it cannot be saved: the text must be an object (not a list, a single value or broken
 * JSON) with at least one field, each key once and at most `ATTRIBUTE_MAX_KEYS`, every key allowed in the scope, no `null` and no value
 * nested past the host's limit. Values keep their JSON type.
 */
export function parseAttributeObject(text: string, scope: AttributeWriteScope, m: Texts): { ok: true; values: Record<string, unknown> } | { ok: false; error: string } {
  const trimmed = text.trim();
  if (!trimmed) return { ok: false, error: m.attribute.jsonEmpty };
  let parsed: unknown;
  try {
    parsed = JSON.parse(trimmed);
  } catch {
    return { ok: false, error: m.attribute.jsonInvalid };
  }
  if (parsed === null || typeof parsed !== 'object' || Array.isArray(parsed)) return { ok: false, error: m.attribute.jsonNotObject };
  const keys = topLevelKeys(trimmed);
  if (!keys.length) return { ok: false, error: m.attribute.jsonEmpty };
  const seen = new Set<string>();
  for (const key of keys) {
    if (seen.has(key)) return { ok: false, error: fill(m.attribute.jsonKeyTwice, { key }) };
    seen.add(key);
  }
  if (keys.length > ATTRIBUTE_MAX_KEYS) return { ok: false, error: fill(m.attribute.tooMany, { max: ATTRIBUTE_MAX_KEYS }) };
  const entries = Object.entries(parsed as Record<string, unknown>);
  for (const [key, value] of entries) {
    const problem = attributeKeyProblem(key, scope, m) ?? (value === null ? m.attribute.jsonNull : valueProblem(value, m));
    if (problem) return { ok: false, error: fill(m.attribute.jsonKeyProblem, { key, problem }) };
  }
  // fromEntries makes own properties only (a key such as `__proto__` never reaches here: the key rules refuse it)
  return { ok: true, values: Object.fromEntries(entries) };
}

/** The mode tabs' ids (a tab's id is its button's and panel's DOM id, so it is prefixed to stay unique on the page). */
const MODE_TAB = 'attr-add-mode-';

type DraftRow = { id: number; key: string; value: string };
const blankAfter = (rows: readonly DraftRow[]): DraftRow => ({ id: rows.reduce((n, r) => Math.max(n, r.id), 0) + 1, key: '', value: '' });

export type AttributeAddDrawerProps = {
  open: boolean;
  /** The scope preselected (the open scope tab, or the edited key's). */
  scope: AttributeWriteScope;
  /** The pencil: one held key in Single mode, its key read only and its value prefilled (`secret`: a write-only value starts empty). */
  edit?: { key: string; value: unknown; secret?: boolean } | null;
  /** The keys each scope holds: a held key asks before its value is replaced. */
  held?: Partial<Record<AttributeWriteScope, readonly string[]>>;
  /** The ways offered (a host that saves one key at a time offers Single only). Default: all three. */
  modes?: readonly AttributeAddMode[];
  /** Saves ALL keys of the drawer in one request; a refusal is shown in the drawer. */
  onSave: (scope: AttributeWriteScope, values: Record<string, unknown>) => Promise<void>;
  onClose: () => void;
  messages?: IotMessagesInput;
  locale?: string;
};

export function AttributeAddDrawer({ open, scope: initialScope, edit = null, held = {}, modes = ATTRIBUTE_ADD_MODES, onSave, onClose, messages, locale }: AttributeAddDrawerProps) {
  const { m } = useIotText(messages, locale);
  const a = m.attribute;
  const [scope, setScope] = useState<AttributeWriteScope>(initialScope);
  const [mode, setMode] = useState<AttributeAddMode>('single');
  const [singleKey, setSingleKey] = useState('');
  const [singleValue, setSingleValue] = useState('');
  const [rows, setRows] = useState<DraftRow[]>(() => [blankAfter([])]);
  const [json, setJson] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const submitting = useRef(false);

  // every opening starts afresh from the props (state adjusted while rendering, not in an effect)
  const [wasOpen, setWasOpen] = useState(open);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) {
      setScope(initialScope); setMode('single'); setSingleKey(edit?.key ?? '');
      setSingleValue(edit && !edit.secret ? valueToText(edit.value) : '');
      setRows([blankAfter([])]); setJson(''); setError(null); setFieldErrors({});
    }
  }

  const offered = edit ? (['single'] as const) : modes;
  const current: AttributeAddMode = offered.includes(mode) ? mode : 'single';

  function close() {
    if (!busy) onClose();
  }
  const changeRow = (id: number, patch: Partial<DraftRow>) => {
    setRows((prev) => prev.map((r) => (r.id === id ? { ...r, ...patch } : r)));
    setFieldErrors({});
  };

  /** One typed key and value, checked; the field errors go under `<prefix>.key` / `<prefix>.value`. */
  function checkPair(prefix: string, rawKey: string, rawValue: string, values: Record<string, unknown>, errs: Record<string, string>, checkKey: boolean) {
    const key = checkKey ? rawKey.trim() : rawKey;
    let keyBad: string | null = null;
    if (!key) keyBad = a.keyRequired;
    else if (checkKey) keyBad = attributeKeyProblem(key, scope, m);
    if (!keyBad && Object.prototype.hasOwnProperty.call(values, key)) keyBad = a.keyTwice;
    if (keyBad) errs[`${prefix}.key`] = keyBad;
    const parsed = parseValue(rawValue);
    const valueBad = parsed.ok ? valueProblem(parsed.value, m) : a.invalidJson;
    if (valueBad) errs[`${prefix}.value`] = valueBad;
    if (!keyBad && parsed.ok && !valueBad) values[key] = parsed.value;
    else if (!keyBad && key) values[key] = undefined; // keeps the key taken, so a later row repeating it is still refused
  }

  /** The keys and values the open mode says, or the errors that stop the save. */
  function collect(): { values: Record<string, unknown>; errors: Record<string, string> } {
    const errs: Record<string, string> = {};
    const values: Record<string, unknown> = {};
    if (current === 'json') {
      const parsed = parseAttributeObject(json, scope, m);
      if (!parsed.ok) errs.json = parsed.error;
      return { values: parsed.ok ? parsed.values : {}, errors: errs };
    }
    if (current === 'single') checkPair('single', edit ? edit.key : singleKey, singleValue, values, errs, !edit);
    else rows.forEach((r) => checkPair(String(r.id), r.key, r.value, values, errs, true));
    return { values, errors: errs };
  }

  /** Where the host's word about a key goes: its row or field when the drawer shows it, else the drawer's line. */
  function placeHostErrors(e: unknown, keys: readonly string[]): Record<string, string> {
    const marked = e instanceof IotApiError && e.fieldErrors ? e.fieldErrors : {};
    const out: Record<string, string> = {};
    if (current === 'single') {
      const word = marked[keys[0]] ?? marked.key ?? marked.value;
      if (word) out['single.value'] = word;
    } else {
      for (const r of rows) if (marked[r.key.trim()]) out[`${r.id}.key`] = marked[r.key.trim()];
    }
    return out;
  }

  async function submit() {
    if (busy || submitting.current) return;
    const { values, errors } = collect();
    setFieldErrors(errors);
    setError(null);
    if (Object.keys(errors).length) return;
    const keys = Object.keys(values);
    if (!keys.length) return;
    if (keys.length > ATTRIBUTE_MAX_KEYS) { setError(fill(a.tooMany, { max: ATTRIBUTE_MAX_KEYS })); return; }
    submitting.current = true;
    try {
      // a key the scope already holds would replace its value (a shared one goes to the device): ask once (the pencil edits it on purpose)
      const holds = new Set(held[scope] ?? []);
      const replaced = edit ? [] : keys.filter((k) => holds.has(k));
      if (replaced.length) {
        const shared = scope === 'SHARED';
        const ok = await confirmDialog(replaced.length === 1
          ? { title: fill(a.existsConfirm, { key: replaced[0] }), message: shared ? a.existsHintShared : a.existsHint, tone: 'warning', confirmLabel: a.replace, cancelLabel: m.common.cancel }
          : {
            title: fill(a.existsConfirmMany, { count: replaced.length }),
            message: fill(shared ? a.existsHintManyShared : a.existsHintMany, { keys: replaced.join(', ') }),
            tone: 'warning', confirmLabel: a.replace, cancelLabel: m.common.cancel,
          });
        if (!ok) return;
      }
      setBusy(true);
      await onSave(scope, values);
      setBusy(false);
      onClose();
    } catch (e) {
      if (current === 'json') setFieldErrors({ json: errorMessage(e, a.saveFailed) });
      else {
        const placed = placeHostErrors(e, keys);
        setFieldErrors(placed);
        if (!Object.keys(placed).length) setError(errorMessage(e, a.saveFailed));
      }
      setBusy(false);
    } finally {
      submitting.current = false;
    }
  }

  const scopeOptions: { value: AttributeWriteScope; label: string }[] = [{ value: 'SERVER', label: a.SERVER }, { value: 'SHARED', label: a.SHARED }];

  const single = (
    <div className="space-y-3">
      <Input id="attr-add-single-key" label={a.key} maxLength={128} spellCheck={false} autoComplete="off" readOnly={!!edit}
        value={edit ? edit.key : singleKey} error={fieldErrors['single.key']}
        onChange={(e) => { setSingleKey(e.target.value); setFieldErrors({}); }} />
      <Textarea id="attr-add-single-value" label={a.value} hint={a.valueHint} rows={4} className="font-mono" spellCheck={false}
        value={singleValue} error={fieldErrors['single.value']} onChange={(e) => { setSingleValue(e.target.value); setFieldErrors({}); }} />
    </div>
  );

  const multiple = (
    <div className="space-y-3">
      <p className="text-sm text-text-secondary">{a.multipleHint}</p>
      {rows.map((r, i) => (
        <div key={r.id} className="grid items-start gap-2 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto]">
          <Input id={`attr-add-${r.id}-key`} label={a.key} maxLength={128} spellCheck={false} autoComplete="off" value={r.key}
            error={fieldErrors[`${r.id}.key`]} onChange={(e) => changeRow(r.id, { key: e.target.value })} />
          <Input id={`attr-add-${r.id}-value`} label={a.value} spellCheck={false} autoComplete="off" value={r.value}
            error={fieldErrors[`${r.id}.value`]} onChange={(e) => changeRow(r.id, { value: e.target.value })} />
          <Button variant="ghost" size="sm" iconOnly className="sm:mt-6" aria-label={fill(a.removeRow, { n: i + 1 })} disabled={rows.length === 1 || busy}
            onClick={() => { setRows((prev) => prev.filter((x) => x.id !== r.id)); setFieldErrors({}); }}>
            <FontAwesomeIcon icon={faXmark} className="h-3 w-3" aria-hidden="true" />
          </Button>
        </div>
      ))}
      <Button variant="outline" size="sm" disabled={rows.length >= ATTRIBUTE_MAX_ROWS || busy} onClick={() => setRows((prev) => [...prev, blankAfter(prev)])}
        iconLeft={<FontAwesomeIcon icon={faPlus} className="h-3 w-3" aria-hidden="true" />}>
        {a.addKey}
      </Button>
    </div>
  );

  const fromJson = (
    <Textarea id="attr-add-json" label={a.json} hint={a.jsonHint} rows={10} className="font-mono" spellCheck={false}
      value={json} error={fieldErrors.json} onChange={(e) => { setJson(e.target.value); setFieldErrors({}); }} />
  );

  const bodies: Record<AttributeAddMode, { label: string; body: React.ReactNode }> = {
    single: { label: a.modeSingle, body: single },
    multiple: { label: a.modeMultiple, body: multiple },
    json: { label: a.modeJson, body: fromJson },
  };

  return (
    <Drawer open={open} onClose={close} title={edit ? fill(a.editTitle, { key: edit.key }) : a.addTitle} closeLabel={m.common.close}>
      <form noValidate className="space-y-4" onSubmit={(e) => { e.preventDefault(); void submit(); }}>
        {error && <p role="alert" className="text-sm text-error">{error}</p>}
        <Select id="attr-add-scope" label={a.scope} value={scope} disabled={!!edit || busy} hint={scope === 'SHARED' ? a.sharedHint : a.serverHint}
          onChange={(e) => { setScope(e.target.value as AttributeWriteScope); setFieldErrors({}); }} options={scopeOptions} />
        {offered.length > 1 ? (
          <TabGroup
            label={a.mode}
            lazy
            activeTab={`${MODE_TAB}${current}`}
            onTabChange={(id) => { setMode(id.slice(MODE_TAB.length) as AttributeAddMode); setFieldErrors({}); setError(null); }}
            tabs={offered.map((id) => ({ id: `${MODE_TAB}${id}`, label: bodies[id].label, content: bodies[id].body }))}
          />
        ) : single}
        <div className="flex justify-end gap-2 pt-2">
          <Button variant="ghost" size="sm" onClick={close} disabled={busy}>{m.common.cancel}</Button>
          <Button type="submit" variant="primary" size="sm" loading={busy} disabled={busy}>{m.common.save}</Button>
        </div>
      </form>
    </Drawer>
  );
}
