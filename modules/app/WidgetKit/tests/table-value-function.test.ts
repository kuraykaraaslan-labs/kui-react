import { describe, it, expect } from 'vitest';
import { compileValueFunction, runValueFunction, valueFunctionProblem, type ValueFunctionInput } from '../settings/value-function';
import { applyColumnTransforms, tableModel } from '../views/table-logic';
import { DATA_TABLE } from '../templates/data-table';
import { validate } from '../settings/engine';

const run = (src: string, value: unknown, more: Partial<ValueFunctionInput> = {}) => runValueFunction(src, { value, now: 1_000, ...more });

describe('value functions: what they compute', () => {
  it('a body with const, let, if/else, assignment and return', () => {
    const body = `
      // kWh → MWh, nothing below zero
      const mwh = value / 1000;
      if (mwh < 0) return 0;
      let out = Math.round(mwh * 10) / 10;
      if (out > 1000) { out = 1000; } else out += 0;
      return out;`;
    expect(run(body, 1_257_980)).toBe(1000);
    expect(run(body, 12_345)).toBe(12.3);
    expect(run(body, -5)).toBe(0);
  });

  it('the previous reading and the times', () => {
    const delta = 'if (prevValue === null) return null;\nreturn (value - prevValue) / ((ts - prevTs) / 3600000);';
    expect(run(delta, 150, { prevValue: 100, ts: 7_200_000, prevTs: 3_600_000 })).toBe(50);
    expect(run(delta, 150)).toBeNull();
    expect(run('return now - ts', 0, { ts: 400 })).toBe(600);
  });

  it('the inputs can be changed; a body without return gives value as it stands', () => {
    expect(run('value = value * 2', 4)).toBe(8);
    expect(run('value *= 3;', 2)).toBe(6);
    expect(run('value ??= 7;', null)).toBe(7);
    expect(run('// nothing to do', 5)).toBe(5);
    expect(run('/* block */ if (value > 1) { return "big" }', 5)).toBe('big');
    expect(run('if (value > 1) { return "big" }', 0)).toBe(0);
  });

  it('a single expression is returned as it is', () => {
    expect(run('value / 1000', 1_257_980)).toBe(1257.98);
    expect(run('2 ** 3 ** 2', 0)).toBe(512);
    expect(run('value > 80 ? "High" : value > 50 ? "Mid" : "Low"', 60)).toBe('Mid');
    expect(run('row.max - value', 30, { row: { max: 100 } })).toBe(70);
    expect(run('row["with space"] * 2', 0, { row: { 'with space': 4 } })).toBe(8);
    expect(run('value.toFixed(2) + " kWh"', 1.5)).toBe('1.50 kWh');
    expect(run('value.toUpperCase().slice(0, 3)', 'online')).toBe('ONL');
    expect(run('value.split("-")[1]', 'a-b-c')).toBe('b');
    expect(run('value.replaceAll(".", ",")', '1.2.3')).toBe('1,2,3');
    expect(run('parseFloat(value) + 1', '2.5x')).toBe(3.5);
    expect(run('Math.max(value, row.a, 3)', 1, { row: { a: 2 } })).toBe(3);
    expect(run('row.meta?.unit ?? "-"', 0, { row: {} })).toBe('-');
    expect(run('typeof value', 'x')).toBe('string');
  });

  it('a value it cannot compute is null, never NaN, Infinity or an error', () => {
    expect(run('value / 0', 1)).toBeNull();
    expect(run('row.missing.deep', 0, { row: {} })).toBeNull();
    expect(run('value.toUpperCase()', 5)).toBeNull();
    expect(run('return;', 5)).toBeNull();
  });
});

describe('value functions: what they refuse', () => {
  const refused = [
    'constructor', 'toString', 'valueOf', 'hasOwnProperty', '__proto__', 'Math.__proto__', 'Math.valueOf', 'Number.constructor',
    'value.constructor', 'value.constructor.constructor("return 1")()', 'row.__proto__.x', 'Math.constructor', 'eval("1")', 'Function("x")',
    'globalThis', 'window', 'fetch("/")', 'this', 'new Date()', 'x => 1', '`a${value}`', 'Math', 'Math.round', 'value.repeat(1e9)',
    'value.padStart(1e9)', 'value.call', 'String.fromCharCode(65)', '[1, 2]', 'value ? 1', '(value', 'value)', 'a'.repeat(2001),
    'for (;;) {}', 'while (true) {}', 'do {} while (true)', 'function f() {}', 'let x = 1; x = () => 1', 'x = 1', 'row = 1', 'Math = 1',
    'row.a = 1', 'const x = 1; x = 2', 'let value = 1', 'let constructor = 1', 'let a = 1; let a = 2', 'const a;', 'return y',
    'if (value) {', '/* open',
  ];
  for (const src of refused) {
    it(`refuses ${JSON.stringify(src.slice(0, 40))}`, () => {
      const c = compileValueFunction(src);
      if (c.ok) expect(run(src, 'x', { row: { a: 1 } })).toBeNull();
      else expect(c.problem).toBeTruthy();
    });
  }

  it('reads a row only through its own data', () => {
    const row = JSON.parse('{"__proto__": 5, "a": 1}');
    expect(run('row.__proto__', 0, { row })).toBe(5);
    expect(run('row.toString', 0, { row: { a: 1 } })).toBeNull();
    expect(run('row.hasOwnProperty', 0, { row: { a: 1 } })).toBeNull();
  });

  it('a blank one is none; a broken one says why, with its line', () => {
    expect(valueFunctionProblem('')).toBeUndefined();
    expect(valueFunctionProblem('   ')).toBeUndefined();
    expect(valueFunctionProblem(undefined)).toBeUndefined();
    expect(valueFunctionProblem('return value / 1000;')).toBeUndefined();
    expect(valueFunctionProblem('const a = 1;\nreturn foo + a;')).toMatch(/Unknown name "foo" \(line 2\)/);
    expect(valueFunctionProblem('for (;;) {}')).toMatch(/no loops/);
    expect(valueFunctionProblem('y = 2')).toMatch(/Declare "y" with let/);
  });
});

describe('the table with column value functions', () => {
  const rows = [
    { name: 'Meter 1', e_usage: 1_257_980, max: 2_000_000 },
    { name: 'Meter 2', e_usage: 500_000, max: 2_000_000 },
  ];
  const slot = {
    shape: 'table' as const,
    columns: [{ key: 'name', label: 'Name', type: 'text' as const }, { key: 'e_usage', label: 'Usage', type: 'number' as const }],
    rows,
  };

  it('applies each function to its column, reading the row as loaded, and leaves rows alone without one', () => {
    const settings = { columns: [{ key: 'e_usage', transform: 'return value / 1000;' }, { key: 'name', transform: 'value + " (" + row.e_usage + ")"' }] };
    const out = applyColumnTransforms(slot, settings, 0);
    expect(out[0]).toEqual({ name: 'Meter 1 (1257980)', e_usage: 1257.98, max: 2_000_000 });
    expect(rows[0].e_usage).toBe(1_257_980);
    expect(applyColumnTransforms(slot, { columns: [{ key: 'e_usage' }] }, 0)).toBe(rows);
    expect(applyColumnTransforms(slot, { columns: [{ key: 'e_usage', transform: '  ' }] }, 0)).toBe(rows);
  });

  it('prevValue is the reading before in time, whatever order the rows came in; none without a time column', () => {
    const history = {
      shape: 'table' as const,
      columns: [{ key: 'at', label: 'At', type: 'date' as const }, { key: 'kwh', label: 'kWh', type: 'number' as const }],
      rows: [
        { at: '2026-12-07T12:00:00Z', kwh: 130 },
        { at: '2026-12-07T10:00:00Z', kwh: 100 },
        { at: '2026-12-07T11:00:00Z', kwh: 110 },
      ],
    };
    const settings = { columns: [{ key: 'at' }, { key: 'kwh', transform: 'if (prevValue === null) return null;\nreturn (value - prevValue) / ((ts - prevTs) / 3600000);' }] };
    expect(applyColumnTransforms(history, settings, 0).map((r) => r.kwh)).toEqual([20, null, 10]);
    expect(applyColumnTransforms(slot, { columns: [{ key: 'e_usage', transform: 'prevValue ?? "none"' }] }, 0).map((r) => r.e_usage)).toEqual(['none', 'none']);
  });

  it('the model shows, searches and sorts the computed value', () => {
    const settings = { columns: [{ key: 'name' }, { key: 'e_usage', transform: 'value / 1000', decimals: 0 }] };
    const model = (query = '', sort: { key: string; dir: 'asc' | 'desc' } | null = null) => tableModel({
      settings, format: {}, rows: slot, locale: 'en', now: 0, paged: false,
      viewer: { query, sort, page: 1, hiddenColumns: [] },
      messages: {
        table: { noMatches: 'none', rowsShown: () => '', range: () => '', rowCount: () => '', pageOf: () => '', rowNumber: () => '', actions: 'Actions' },
        common: { yes: 'Yes', no: 'No' },
      } as never,
    });
    const texts = (m: ReturnType<typeof model>) => m.rows.map((r) => r.cells.map((c) => ('text' in c.content ? c.content.text : '')));
    expect(texts(model())[0][1]).toBe('1,258');
    expect(model('1,258').rows).toHaveLength(1);
    expect(texts(model('', { key: 'e_usage', dir: 'asc' })).map((r) => r[0])).toEqual(['Meter 2', 'Meter 1']);
  });

  it('a function that cannot run is refused on save, with the column it belongs to', () => {
    const { issues } = validate(DATA_TABLE, { columns: [{ key: 'e_usage', transform: 'value +* 2' }] });
    expect(issues.some((i) => i.path === 'columns.0.transform')).toBe(true);
    expect(validate(DATA_TABLE, { columns: [{ key: 'e_usage', transform: 'const k = 1000;\nreturn value / k;' }] }).issues).toEqual([]);
  });
});
