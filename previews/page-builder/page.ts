// The page as data and everything that happens to it (pure): a list of blocks, each with a type, an order and its settings.
import { shouldShow, type FieldSchema } from '@/modules/app/SchemaForm/types';

export const TYPES = ['hero', 'text', 'image', 'features', 'steps', 'stats', 'voices', 'prices', 'questions', 'hours', 'call', 'newsletter'] as const;
export type BlockType = (typeof TYPES)[number];
export const isType = (name: unknown): name is BlockType => TYPES.includes(name as BlockType);
export type Props = Record<string, unknown>;
export type Block = { id: string; type: BlockType; props: Props };
export type Page = Block[];
/** The form of a type: its fields, and what a new block starts with. */
export type Kind = { schema: Record<string, FieldSchema>; start: Props };
export type Registry = Record<BlockType, Kind>;

export const MOST = 24;
const LONGEST = 2000, MOST_ITEMS = 12, KEPT = 100, PAUSE = 1200;

/** What a link on the page around the frame can ask for. */
export const LOOKS = ['build', 'edit', 'phone', 'data', 'preview'] as const;
export type Look = (typeof LOOKS)[number];
export const isLook = (name: unknown): name is Look => LOOKS.includes(name as Look);

export type Editor = {
  page: Page; chosen?: string; past: Page[]; future: Page[];
  /** Goes up when the settings change from outside their form (undo, the data, a new page), so the form starts from them again. */
  rev: number;
  /** The next free number for a block's id. */
  next: number;
  /** The field last typed in and when: typing on in it is one step to undo. */
  typing?: { key: string; at: number };
};

export function open(blocks: { type: BlockType; props: Props }[]): Editor {
  return { page: blocks.map((b, i) => ({ id: `b${i + 1}`, ...b })), past: [], future: [], rev: 0, next: blocks.length + 1 };
}
const step = (e: Editor, page: Page, more: Partial<Editor> = {}): Editor => ({ ...e, page, past: [...e.past, e.page].slice(-KEPT), future: [], typing: undefined, ...more });

export const choose = (e: Editor, id?: string): Editor => (e.chosen === id ? e : { ...e, chosen: id, typing: undefined });

/** A new block at `at`, or after the chosen one, or at the end. */
export function add(e: Editor, type: BlockType, registry: Registry, at?: number): Editor {
  if (e.page.length >= MOST) return e;
  const chosen = e.page.findIndex((b) => b.id === e.chosen);
  const to = Math.max(0, Math.min(at ?? (chosen < 0 ? e.page.length : chosen + 1), e.page.length));
  const id = `b${e.next}`;
  return step(e, e.page.toSpliced(to, 0, { id, type, props: structuredClone(registry[type].start) }), { chosen: id, next: e.next + 1 });
}
/** Puts a block into gap `at` of the page as it stands: 0 is above the first block. */
export function move(e: Editor, id: string, at: number): Editor {
  const from = e.page.findIndex((b) => b.id === id);
  if (from < 0) return e;
  const to = Math.max(0, Math.min(at > from ? at - 1 : at, e.page.length - 1));
  if (to === from) return e;
  return step(e, e.page.toSpliced(from, 1).toSpliced(to, 0, e.page[from]), { chosen: id });
}
export function copy(e: Editor, id: string): Editor {
  const at = e.page.findIndex((b) => b.id === id);
  if (at < 0 || e.page.length >= MOST) return e;
  const twin = { ...structuredClone(e.page[at]), id: `b${e.next}` };
  return step(e, e.page.toSpliced(at + 1, 0, twin), { chosen: twin.id, next: e.next + 1 });
}
/** The block after it is chosen next, so several can be removed one after another. */
export function remove(e: Editor, id: string): Editor {
  const at = e.page.findIndex((b) => b.id === id);
  if (at < 0) return e;
  const page = e.page.toSpliced(at, 1);
  return step(e, page, { chosen: page[Math.min(at, page.length - 1)]?.id });
}
export function edit(e: Editor, id: string, props: Props, now: number): Editor {
  const block = e.page.find((b) => b.id === id);
  if (!block) return e;
  const changed = [...new Set([...Object.keys(block.props), ...Object.keys(props)])].filter((k) => JSON.stringify(block.props[k]) !== JSON.stringify(props[k]));
  if (changed.length === 0) return e;
  const key = `${id}.${changed.join()}`, page = e.page.map((b) => (b === block ? { ...b, props } : b));
  const typing = { key, at: now };
  if (e.typing?.key === key && now - e.typing.at < PAUSE) return { ...e, page, typing };
  return step(e, page, { typing });
}
/** Another page in its place; one step to undo. */
export function replace(e: Editor, blocks: { type: BlockType; props: Props }[], now?: number): Editor {
  // A block that stays in its place keeps its id, so the page does not start over while its data is typed.
  let next = e.next;
  const page = blocks.map((b, i) => ({ id: e.page[i]?.type === b.type ? e.page[i].id : `b${next++}`, ...b }));
  const chosen = page.some((b) => b.id === e.chosen) ? e.chosen : undefined;
  const typing = now === undefined ? undefined : { key: 'data', at: now };
  if (typing && e.typing?.key === 'data' && now! - e.typing.at < PAUSE) return { ...e, page, chosen, next, typing, rev: e.rev + 1 };
  return step(e, page, { chosen, next, typing, rev: e.rev + 1 });
}
const turn = (e: Editor, page: Page, past: Page[], future: Page[]): Editor =>
  ({ ...e, page, past, future, chosen: page.some((b) => b.id === e.chosen) ? e.chosen : undefined, rev: e.rev + 1, typing: undefined });
export const undo = (e: Editor): Editor => (e.past.length ? turn(e, e.past[e.past.length - 1], e.past.slice(0, -1), [e.page, ...e.future]) : e);
export const redo = (e: Editor): Editor => (e.future.length ? turn(e, e.future[0], [...e.past, e.page], e.future.slice(1)) : e);

/** The page as it would be stored. */
export const write = (page: Page): string => JSON.stringify(page.map(({ type, props }, order) => ({ type, order, props })), null, 2);

export type Problem = { what: 'json' | 'list' | 'many' | 'type' | 'field'; /** The block, counted from 1. */ block?: number; name?: string };
/** Reads stored data back. It is only accepted when every block can be drawn from it. */
export function read(text: string, registry: Registry): { blocks: { type: BlockType; props: Props }[] } | { problem: Problem } {
  let raw: unknown;
  try { raw = JSON.parse(text); } catch { return { problem: { what: 'json' } }; }
  if (!Array.isArray(raw)) return { problem: { what: 'list' } };
  if (raw.length > MOST) return { problem: { what: 'many' } };
  const blocks: { type: BlockType; props: Props; order: number }[] = [];
  for (const [i, b] of (raw as unknown[]).entries()) {
    const { type, props = {}, order = i } = (isObject(b) ? b : {}) as { type?: unknown; props?: unknown; order?: unknown };
    if (!isType(type)) return { problem: { what: 'type', block: i + 1, name: typeof type === 'string' ? type.slice(0, 40) : undefined } };
    if (!isObject(props) || typeof order !== 'number') return { problem: { what: 'field', block: i + 1, name: isObject(props) ? 'order' : 'props' } };
    const wrong = wrongField(registry[type].schema, props);
    if (wrong) return { problem: { what: 'field', block: i + 1, name: wrong } };
    blocks.push({ type, props: filled(registry[type].schema, props), order });
  }
  return { blocks: blocks.sort((a, b) => a.order - b.order).map(({ type, props }) => ({ type, props })) };
}
const isObject = (v: unknown): v is Props => typeof v === 'object' && v !== null && !Array.isArray(v);
function wrongField(schema: Record<string, FieldSchema>, values: Props): string | undefined {
  for (const [name, field] of Object.entries(schema)) {
    const v = values[name];
    if (v === undefined) continue;
    const ok = field.type === 'repeater' ? Array.isArray(v) && v.length <= MOST_ITEMS && v.every(isObject)
      : field.type === 'boolean' ? typeof v === 'boolean'
        : field.type === 'number' ? typeof v === 'number' && v >= (field.min ?? 0) && v <= (field.max ?? 1e7)
          : typeof v === 'string' && v.length <= LONGEST && (!field.options || field.options.some((o) => (typeof o === 'string' ? o : o.value) === v));
    if (!ok) return name;
    if (field.type === 'repeater') for (const [i, item] of (v as Props[]).entries()) {
      const inside = wrongField(field.fields ?? {}, item);
      if (inside) return `${name}[${i}].${inside}`;
    }
  }
}
/** Only the fields the type has; a text or a list that is missing is empty, a choice its default. */
function filled(schema: Record<string, FieldSchema>, values: Props): Props {
  return Object.fromEntries(Object.entries(schema).map(([name, f]) => {
    const v = values[name] ?? f.value ?? (f.type === 'repeater' ? [] : f.type === 'boolean' ? false : f.type === 'number' ? 0 : '');
    return [name, f.type === 'repeater' ? (v as Props[]).map((item) => filled(f.fields ?? {}, item)) : v];
  }));
}

/** How many settings a block shows now, for its line in the list. */
export const settingsOf = (kind: Kind, props: Props): number => Object.values(kind.schema).filter((f) => shouldShow(f, props)).length;
