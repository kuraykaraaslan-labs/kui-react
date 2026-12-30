// IPv4 arithmetic: blocks, what lies in what, what is free. Pure.
export type Block = { from: number; to: number; prefix: number };
export function ip(text: string): number | null {
  const m = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(text.trim());
  if (!m || m.slice(1).some((p) => Number(p) > 255 || (p.length > 1 && p[0] === '0'))) return null;
  return m.slice(1).reduce((n, p) => n * 256 + Number(p), 0);
}
export const show = (n: number) => [24, 16, 8, 0].map((s) => Math.floor(n / 2 ** s) % 256).join('.');
export const size = (prefix: number) => 2 ** (32 - prefix);
/** A block as written; null when it is none, or when its address is not the first of it. */
export function block(text: string): Block | null {
  const [a, p, more] = text.trim().split('/'), from = ip(a ?? ''), prefix = /^\d{1,2}$/.test(p ?? '') ? Number(p) : 99;
  return from === null || more !== undefined || prefix > 32 || from % size(prefix) ? null : { from, to: from + size(prefix) - 1, prefix };
}
/** For blocks this program wrote itself. */
export function sure(text: string): Block { const b = block(text); if (!b) throw new Error(`not a block: ${text}`); return b; }
export const write = (b: { from: number; prefix: number }) => `${show(b.from)}/${b.prefix}`;
export const mask = (prefix: number) => show(2 ** 32 - size(prefix));
export const overlaps = (a: Block, b: Block) => a.from <= b.to && b.from <= a.to;
export const inside = (outer: Block, inner: { from: number; to: number }) => outer.from <= inner.from && inner.to <= outer.to;
export const has = (b: Block, address: number) => address >= b.from && address <= b.to;
/** Addresses a subnet can give away: not its own name, not its broadcast. */
export const usable = (b: Block) => (b.prefix > 30 ? 0 : size(b.prefix) - 2);
/** The first free block of that size, or null when none is left. */
export function nextFree(within: Block, prefix: number, taken: readonly Block[]): Block | null {
  if (prefix < within.prefix) return null;
  const step = size(prefix);
  for (let from = within.from; from + step - 1 <= within.to;) {
    const b = { from, to: from + step - 1, prefix }, hit = taken.find((t) => overlaps(t, b));
    if (!hit) return b;
    from = Math.max(from + step, Math.ceil((hit.to + 1) / step) * step);
  }
  return null;
}
export type Stretch<T> = { from: number; to: number; of: T | null };
/** What lies where from one end of a stretch to the other, the gaps included. */
export function layout<T>(range: { from: number; to: number }, taken: readonly { block: Block; of: T }[]): Stretch<T>[] {
  const out: Stretch<T>[] = [];
  let at = range.from;
  for (const t of [...taken].sort((a, b) => a.block.from - b.block.from)) {
    const from = Math.max(t.block.from, range.from), to = Math.min(t.block.to, range.to);
    if (from > to) continue;
    if (from > at) out.push({ from: at, to: from - 1, of: null });
    out.push({ from, to, of: t.of }); at = to + 1;
  }
  if (at <= range.to) out.push({ from: at, to: range.to, of: null });
  return out;
}
export const mac = (text: string) => { const hex = text.trim().toLowerCase().replace(/[^0-9a-f]/g, ''); return /^[0-9a-f:.\-\s]+$/i.test(text.trim()) && hex.length === 12 ? hex.match(/../g)!.join(':') : null; };
