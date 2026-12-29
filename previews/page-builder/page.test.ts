import { describe, expect, it } from 'vitest';
import { add, choose, copy, edit, MOST, move, open, read, redo, remove, replace, TYPES, undo, write, type Editor } from './page';
import { STARTS, W } from './words';

const kinds = W.en.kinds;
const start = () => open([{ type: 'hero', props: { title: 'a' } }, { type: 'text', props: { title: 'b' } }, { type: 'call', props: { title: 'c' } }]);
const types = (e: Editor) => e.page.map((b) => b.type).join();

describe('the page', () => {
  it('takes a block after the chosen one, at a gap, or at the end, and chooses it', () => {
    expect(types(add(start(), 'stats', kinds))).toBe('hero,text,call,stats');
    const after = add(choose(start(), 'b1'), 'stats', kinds);
    expect(types(after)).toBe('hero,stats,text,call');
    expect(after.chosen).toBe('b4');
    expect(types(add(start(), 'stats', kinds, 0))).toBe('stats,hero,text,call');
    let full = start();
    for (let i = 0; i < 40; i++) full = add(full, 'text', kinds);
    expect(full.page).toHaveLength(MOST);
    expect(new Set(full.page.map((b) => b.id)).size).toBe(MOST);
  });
  it('moves a block to a gap, and does nothing when the gap is its own', () => {
    expect(types(move(start(), 'b1', 3))).toBe('text,call,hero');
    expect(types(move(start(), 'b1', 2))).toBe('text,hero,call');
    expect(types(move(start(), 'b3', 0))).toBe('call,hero,text');
    const e = start();
    expect(move(e, 'b2', 1)).toBe(e);
    expect(move(e, 'b2', 2)).toBe(e);
  });
  it('copies a block with settings of its own, and removes one', () => {
    const e = copy(start(), 'b2');
    expect(types(e)).toBe('hero,text,text,call');
    expect(edit(e, 'b4', { title: 'x' }, 0).page[1].props).toEqual({ title: 'b' });
    const gone = remove(start(), 'b2');
    expect([types(gone), gone.chosen]).toEqual(['hero,call', 'b3']);
  });
  it('takes typing in one field as one step to undo, and goes back and forth', () => {
    let e = edit(start(), 'b1', { title: 'ab' }, 0);
    e = edit(e, 'b1', { title: 'abc' }, 500);
    expect(e.past).toHaveLength(1);
    e = edit(e, 'b1', { title: 'abcd' }, 5000);
    expect(e.past).toHaveLength(2);
    e = undo(undo(e));
    expect(e.page[0].props).toEqual({ title: 'a' });
    expect(undo(e)).toBe(e);
    expect(redo(redo(e)).page[0].props).toEqual({ title: 'abcd' });
    expect(edit(e, 'b1', { title: 'n' }, 9000).future).toEqual([]);
  });
});

describe('the stored data', () => {
  it('reads back what it wrote, in both languages and for every page', () => {
    for (const lang of ['en', 'tr'] as const) for (const name of ['bakery', 'workshop', 'solidarity', 'empty'] as const) {
      const e = open(STARTS[lang][name]);
      const back = read(write(e.page), W[lang].kinds);
      expect(back).toEqual({ blocks: e.page.map(({ type, props }) => ({ type, props })) });
    }
  });
  it('reads what every new block starts with', () => {
    for (const lang of ['en', 'tr'] as const) for (const type of TYPES) {
      const e = add(open([]), type, W[lang].kinds);
      expect(read(write(e.page), W[lang].kinds), `${lang} ${type}`).toEqual({ blocks: [{ type, props: e.page[0].props }] });
    }
  });
  it('follows the order and fills what is missing', () => {
    const back = read('[{"type":"call","order":2},{"type":"features","order":1,"props":{"items":[{"title":"One"}]}}]', kinds);
    if (!('blocks' in back)) throw new Error('refused');
    expect(back.blocks.map((b) => b.type)).toEqual(['features', 'call']);
    expect(back.blocks[0].props).toMatchObject({ title: '', columns: '3' });
    expect((back.blocks[0].props.items as { icon: string }[])[0].icon).not.toBe('');
  });
  it('refuses what cannot be drawn and says where', () => {
    const why = (text: string) => { const r = read(text, kinds); return 'problem' in r ? r.problem : undefined; };
    expect(why('[{')).toEqual({ what: 'json' });
    expect(why('{}')).toEqual({ what: 'list' });
    expect(why(JSON.stringify(Array(MOST + 1).fill({ type: 'text' })))).toEqual({ what: 'many' });
    expect(why('[{"type":"text"},{"type":"carousel"}]')).toEqual({ what: 'type', block: 2, name: 'carousel' });
    expect(why('[{"type":"__proto__"}]')).toMatchObject({ what: 'type' });
    expect(why('[null]')).toMatchObject({ what: 'type', block: 1 });
    expect(why('[{"type":"features","props":{"items":"no"}}]')).toEqual({ what: 'field', block: 1, name: 'items' });
    expect(why('[{"type":"features","props":{"items":[{"icon":"skull"}]}}]')).toEqual({ what: 'field', block: 1, name: 'items[0].icon' });
    expect(why('[{"type":"prices","props":{"items":[{"price":-1}]}}]')).toEqual({ what: 'field', block: 1, name: 'items[0].price' });
  });
  it('keeps the ids of blocks that stay, so typing data does not start the page over', () => {
    const e = start();
    const next = replace(e, [{ type: 'hero', props: { title: 'z' } }, { type: 'stats', props: {} }], 0);
    expect(next.page.map((b) => b.id)).toEqual(['b1', 'b4']);
    expect(replace(next, [{ type: 'hero', props: {} }], 100).past).toHaveLength(1);
    expect(undo(next).page).toEqual(e.page);
  });
});
