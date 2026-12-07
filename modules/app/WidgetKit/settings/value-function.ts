// A value function: the BODY of `function (value, prevValue, ts, prevTs) { … }` that turns a loaded value into the one a
// card shows (a table column's `transform` setting). Short and simple on purpose:
//
//   // kWh → MWh, and nothing below zero
//   const mwh = value / 1000;
//   if (mwh < 0) return 0;
//   return Math.round(mwh * 10) / 10;
//
// A bare expression is a body too: `value / 1000` means `return value / 1000`. A body that ends without a `return`
// gives `value` as it stands then. What it reads: `value` (this value), `prevValue` and `prevTs` (the reading before it
// in time, when there is one), `ts` (this reading's time, ms since the epoch), `row` (the other columns of the row),
// `now` (the viewer's clock), `Math`, and a few pure helpers. What it may write: its own `const` / `let` names and the
// four inputs. Statements: `const` / `let` / `var`, assignment, `if` / `else`, `return`, `{ }`. No loops and no functions
// of its own, so every run ends after at most one pass over its text.
//
// It is READ and RUN here, never handed to the JavaScript engine: a tokenizer and a recursive-descent parser build a
// small tree, and an interpreter walks it. Nothing a function names reaches a real object's machinery: the globals are
// tokens, a call runs only a function from the closed tables below, and a member is read only as an own data property
// of a row (or a text's / list's length). So a function an editor saves cannot run code for the people who view the
// board, whatever it says; one that does not parse, or names anything else, is refused with a plain message. Pure: no
// DOM and no node import (kui-ejs and KUInative vendor it, and a server validates with it).

/** The longest function body. A few lines; a longer need is a card script's job. */
export const MAX_VALUE_FUNCTION_CHARS = 2000

/** What a value function reads. */
export interface ValueFunctionInput {
  /** This value, as loaded. */
  value: unknown;
  /** The reading before this one in time, as loaded; null when there is none. */
  prevValue?: unknown;
  /** This reading's time, ms since the epoch; null when the data has no time. */
  ts?: number | null;
  /** The previous reading's time, ms since the epoch; null when there is none. */
  prevTs?: number | null;
  /** The whole row, as loaded: `row.other_column` or `row["other column"]`. */
  row?: Record<string, unknown>;
  /** The viewer's clock, ms since the epoch. */
  now?: number;
}

export type CompiledValueFunction =
  | { ok: true; run: (input: ValueFunctionInput) => unknown }
  | { ok: false; problem: string };

// ── Tokens ────────────────────────────────────────────────────────────────────

type Tok =
  | { t: 'num'; v: number; at: number }
  | { t: 'str'; v: string; at: number }
  | { t: 'name'; v: string; at: number }
  | { t: 'op'; v: string; at: number };

const OPS = [
  '===', '!==', '**=', '??=', '&&=', '||=', '**', '==', '!=', '<=', '>=', '&&', '||', '??', '?.', '+=', '-=', '*=', '/=', '%=',
  '+', '-', '*', '/', '%', '<', '>', '!', '?', ':', '(', ')', '[', ']', '{', '}', ',', '.', ';', '=',
];
const ASSIGN_OPS = new Set(['=', '+=', '-=', '*=', '/=', '%=', '**=', '??=', '&&=', '||=']);

class FormulaError extends Error {}
const fail = (message: string): never => { throw new FormulaError(message); };
/** An OWN key of a table: `in` would also find `constructor`, `__proto__` and the rest of Object's prototype. */
const own = (o: object, k: string) => Object.prototype.hasOwnProperty.call(o, k);

/** "line 3" for a position in a body of several lines, "position 7" in a one-liner. */
function where(src: string, at: number): string {
  const before = src.slice(0, at);
  const line = before.split('\n').length;
  return src.includes('\n') ? `line ${line}` : `position ${at + 1}`;
}

function tokenize(src: string): Tok[] {
  const out: Tok[] = [];
  let i = 0;
  while (i < src.length) {
    const c = src[i];
    if (c === ' ' || c === '\t' || c === '\n' || c === '\r') { i++; continue; }
    if (src.startsWith('//', i)) { const e = src.indexOf('\n', i); i = e < 0 ? src.length : e; continue; }
    if (src.startsWith('/*', i)) { const e = src.indexOf('*/', i + 2); if (e < 0) fail('A /* comment */ is not closed'); i = e + 2; continue; }
    if (/[0-9]/.test(c) || (c === '.' && /[0-9]/.test(src[i + 1] ?? ''))) {
      const m = /^(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?/.exec(src.slice(i))!;
      out.push({ t: 'num', v: Number(m[0]), at: i });
      i += m[0].length;
      if (/[A-Za-z_$0-9]/.test(src[i] ?? '')) fail(`Unexpected "${src[i]}" after a number (${where(src, i)})`);
      continue;
    }
    if (c === '"' || c === "'") {
      let s = '';
      let j = i + 1;
      for (;;) {
        if (j >= src.length || src[j] === '\n') fail(`A text is not closed (${where(src, i)})`);
        const d = src[j];
        if (d === c) break;
        if (d === '\\') {
          const e = src[j + 1];
          const map: Record<string, string> = { n: '\n', t: '\t', '\\': '\\', "'": "'", '"': '"' };
          if (e === undefined || !own(map, e)) fail('Only \\n, \\t, \\\\, \\\' and \\" may follow a backslash');
          s += map[e];
          j += 2;
          continue;
        }
        s += d;
        j++;
      }
      out.push({ t: 'str', v: s, at: i });
      i = j + 1;
      continue;
    }
    if (/[A-Za-z_$]/.test(c)) {
      const m = /^[A-Za-z_$][A-Za-z0-9_$]*/.exec(src.slice(i))!;
      out.push({ t: 'name', v: m[0], at: i });
      i += m[0].length;
      continue;
    }
    if (c === '`') fail('Use "quotes" for text, not backticks');
    const op = OPS.find((o) => src.startsWith(o, i));
    if (!op) return fail(`Unexpected "${c}" (${where(src, i)})`);
    // `a ?.5 : b` is a conditional, not optional chaining (as in JavaScript)
    if (op === '?.' && /[0-9]/.test(src[i + 2] ?? '')) { out.push({ t: 'op', v: '?', at: i }); i += 1; continue; }
    if (op === '=' && src[i + 1] === '>') fail('A value function defines no functions of its own (=>)');
    out.push({ t: 'op', v: op, at: i });
    i += op.length;
  }
  return out;
}

// ── Tree ──────────────────────────────────────────────────────────────────────

type Node =
  | { k: 'lit'; v: unknown }
  | { k: 'name'; v: string }
  | { k: 'member'; obj: Node; prop: Node; optional: boolean }
  | { k: 'call'; fn: Node; args: Node[]; optional: boolean }
  | { k: 'unary'; op: string; arg: Node }
  | { k: 'binary'; op: string; a: Node; b: Node }
  | { k: 'cond'; test: Node; yes: Node; no: Node };

type Stmt =
  | { k: 'let'; name: string; init: Node | null }
  | { k: 'assign'; name: string; op: string; v: Node }
  | { k: 'if'; test: Node; yes: Stmt[]; no: Stmt[] }
  | { k: 'return'; v: Node | null }
  | { k: 'expr'; v: Node };

/** The inputs: readable, and writable as a body's own names. */
const INPUTS = new Set(['value', 'prevValue', 'ts', 'prevTs']);
/** The other names a body may read and never write. */
const GLOBALS = new Set(['row', 'now', 'Math', 'Number', 'String', 'Boolean', 'parseFloat', 'parseInt', 'isNaN', 'isFinite', 'NaN', 'Infinity', 'undefined']);
const LITERALS: Record<string, unknown> = { true: true, false: false, null: null };
/** Words that are never a name of a body's own (JavaScript's reserved words and the names that reach the machinery). */
const RESERVED = new Set([
  'const', 'let', 'var', 'if', 'else', 'return', 'typeof', 'true', 'false', 'null', 'function', 'class', 'new', 'delete', 'this', 'super',
  'import', 'export', 'for', 'while', 'do', 'switch', 'case', 'default', 'break', 'continue', 'throw', 'try', 'catch', 'finally', 'with',
  'yield', 'await', 'async', 'in', 'of', 'instanceof', 'void', 'debugger', 'eval', 'arguments', 'constructor', 'prototype', '__proto__',
]);
const LOOPS = new Set(['for', 'while', 'do']);

const BINARY: Record<string, number> = {
  '??': 1, '||': 2, '&&': 3, '==': 4, '!=': 4, '===': 4, '!==': 4, '<': 5, '<=': 5, '>': 5, '>=': 5, '+': 6, '-': 6, '*': 7, '/': 7, '%': 7, '**': 8,
};

const NAME_HINT = 'use value, prevValue, ts, prevTs, row, now, Math, Number, String, parseFloat, parseInt, isNaN, isFinite or a name you declared with const or let';

function parse(src: string): Stmt[] {
  const toks = tokenize(src);
  let p = 0;
  const peek = () => toks[p];
  const isOp = (v: string, at = p) => toks[at]?.t === 'op' && toks[at]!.v === v;
  const isWord = (v: string) => peek()?.t === 'name' && peek()!.v === v;
  const at = (t: Tok | undefined) => (t ? where(src, t.at) : 'the end');
  const expect = (v: string) => { if (!isOp(v)) fail(`Expected "${v}" at ${at(peek())}`); p++; };
  /** Names a body declared so far, and which of them are const. */
  const declared = new Map<string, boolean>();

  const primary = (): Node => {
    const t = peek();
    if (!t) return fail('The function ends too early');
    p++;
    if (t.t === 'num' || t.t === 'str') return { k: 'lit', v: t.v };
    if (t.t === 'name') {
      if (own(LITERALS, t.v)) return { k: 'lit', v: LITERALS[t.v] };
      if (t.v === 'typeof') return { k: 'unary', op: 'typeof', arg: unary() };
      if (LOOPS.has(t.v)) fail('A value function has no loops');
      if (t.v === 'function' || t.v === 'class') fail('A value function defines no functions of its own');
      if (!INPUTS.has(t.v) && !GLOBALS.has(t.v) && !declared.has(t.v)) fail(`Unknown name "${t.v}" (${at(t)}): ${NAME_HINT}`);
      return { k: 'name', v: t.v };
    }
    if (t.v === '(') { const e = expr(); expect(')'); return e; }
    return fail(`Unexpected "${t.v}" at ${at(t)}`);
  };

  const postfix = (): Node => {
    let n = primary();
    for (;;) {
      if (isOp('.') || isOp('?.')) {
        const optional = peek()!.v === '?.';
        p++;
        if (optional && isOp('(')) { p++; n = { k: 'call', fn: n, args: args(), optional: true }; continue; }
        if (optional && isOp('[')) { p++; const prop = expr(); expect(']'); n = { k: 'member', obj: n, prop, optional: true }; continue; }
        const t = peek();
        if (t?.t !== 'name') fail(`Expected a name after "." at ${at(t)}`);
        p++;
        n = { k: 'member', obj: n, prop: { k: 'lit', v: t!.v }, optional };
      } else if (isOp('[')) {
        p++;
        const prop = expr();
        expect(']');
        n = { k: 'member', obj: n, prop, optional: false };
      } else if (isOp('(')) {
        p++;
        n = { k: 'call', fn: n, args: args(), optional: false };
      } else return n;
    }
  };

  const args = (): Node[] => {
    const out: Node[] = [];
    if (isOp(')')) { p++; return out; }
    for (;;) {
      out.push(expr());
      if (isOp(',')) { p++; continue; }
      expect(')');
      return out;
    }
  };

  const unary = (): Node => {
    if (isOp('!') || isOp('-') || isOp('+')) { const op = String(peek()!.v); p++; return { k: 'unary', op, arg: unary() }; }
    return postfix();
  };

  const binary = (min: number): Node => {
    let a = unary();
    for (;;) {
      const t = peek();
      const prec = t?.t === 'op' && own(BINARY, t.v) ? BINARY[t.v] : undefined;
      if (prec === undefined || prec < min) return a;
      p++;
      // `**` binds to the right, the rest to the left
      const b = binary(t!.v === '**' ? prec : prec + 1);
      a = { k: 'binary', op: String(t!.v), a, b };
    }
  };

  const expr = (): Node => {
    const test = binary(1);
    if (!isOp('?')) return test;
    p++;
    const yes = expr();
    expect(':');
    return { k: 'cond', test, yes, no: expr() };
  };

  const endStatement = () => { if (isOp(';')) p++; };

  const block = (): Stmt[] => {
    if (!isOp('{')) return [statement()];
    p++;
    const out: Stmt[] = [];
    while (!isOp('}')) {
      if (!peek()) fail('A { block } is not closed');
      out.push(statement());
    }
    p++;
    return out;
  };

  const statement = (): Stmt => {
    const t = peek()!;
    if (isOp(';')) { p++; return { k: 'expr', v: { k: 'lit', v: undefined } }; }
    if (isOp('{')) { const body = block(); return { k: 'if', test: { k: 'lit', v: true }, yes: body, no: [] }; }
    if (t.t === 'name' && (t.v === 'const' || t.v === 'let' || t.v === 'var')) {
      p++;
      const name = peek();
      if (name?.t !== 'name') return fail(`Expected a name after ${t.v} at ${at(name)}`);
      if (RESERVED.has(name.v) || INPUTS.has(name.v) || GLOBALS.has(name.v)) fail(`"${name.v}" cannot be a name of your own (${at(name)})`);
      if (declared.has(name.v)) fail(`"${name.v}" is declared twice (${at(name)})`);
      p++;
      let init: Node | null = null;
      if (isOp('=')) { p++; init = expr(); } else if (t.v === 'const') fail(`const ${name.v} needs a value (${at(name)})`);
      declared.set(name.v, t.v === 'const');
      endStatement();
      return { k: 'let', name: name.v, init };
    }
    if (t.t === 'name' && t.v === 'if') {
      p++;
      expect('(');
      const test = expr();
      expect(')');
      const yes = block();
      let no: Stmt[] = [];
      if (isWord('else')) { p++; no = block(); }
      return { k: 'if', test, yes, no };
    }
    if (t.t === 'name' && t.v === 'return') {
      p++;
      const v = isOp(';') || isOp('}') || !peek() ? null : expr();
      endStatement();
      return { k: 'return', v };
    }
    if (t.t === 'name' && toks[p + 1]?.t === 'op' && ASSIGN_OPS.has(String(toks[p + 1]!.v))) {
      if (!INPUTS.has(t.v) && !declared.has(t.v)) {
        fail(GLOBALS.has(t.v) ? `"${t.v}" cannot be changed (${at(t)})` : `Declare "${t.v}" with let before you set it (${at(t)})`);
      }
      if (declared.get(t.v)) fail(`"${t.v}" is a const and cannot be changed (${at(t)})`);
      const op = String(toks[p + 1]!.v);
      p += 2;
      const v = expr();
      endStatement();
      return { k: 'assign', name: String(t.v), op, v };
    }
    const v = expr();
    if (peek()?.t === 'op' && ASSIGN_OPS.has(String(peek()!.v))) fail(`Only a name can be set, not a member (${at(peek())})`);
    endStatement();
    return { k: 'expr', v };
  };

  const body: Stmt[] = [];
  while (peek()) body.push(statement());
  // A body that is one expression is that expression's value: `value / 1000`.
  const only = body.length === 1 && body[0].k === 'expr' ? body[0] : undefined;
  if (only && only.k === 'expr') return [{ k: 'return', v: only.v }];
  return body;
}

// ── Running ───────────────────────────────────────────────────────────────────

/** A global or a function a value function may call: a token, never the real object, so nothing can reach past it. */
interface Fn { fn: string; self?: unknown }
const isFn = (v: unknown): v is Fn => typeof v === 'object' && v !== null && FN_MARK in v;
const FN_MARK = Symbol('value-function-fn');
const fnRef = (fn: string, self?: unknown): Fn => ({ [FN_MARK]: true, fn, self } as Fn);

const MATH_FNS = new Set(['abs', 'ceil', 'floor', 'round', 'trunc', 'sign', 'sqrt', 'cbrt', 'pow', 'min', 'max', 'log', 'log10', 'log2', 'exp', 'hypot', 'sin', 'cos', 'tan', 'atan2']);
const MATH_CONSTS: Record<string, number> = { PI: Math.PI, E: Math.E };
const STRING_METHODS = new Set(['toUpperCase', 'toLowerCase', 'trim', 'slice', 'substring', 'includes', 'startsWith', 'endsWith', 'indexOf', 'split', 'charAt', 'replace', 'replaceAll']);
const NUMBER_METHODS = new Set(['toFixed']);
const LIST_METHODS = new Set(['includes', 'join', 'indexOf']);

const n = (v: unknown) => Number(v);
const s = (v: unknown) => (v === null || v === undefined ? '' : typeof v === 'object' ? JSON.stringify(v) : String(v));
const int = (v: unknown, lo: number, hi: number) => Math.min(hi, Math.max(lo, Math.trunc(n(v)) || 0));
/** A string-only pattern for replace (a regular expression would be a second language, and a slow one). */
const pattern = (v: unknown) => s(v);

function callFn(f: Fn, args: unknown[]): unknown {
  const [a, b] = args;
  if (f.fn.startsWith('Math.')) {
    const name = f.fn.slice(5);
    const xs = args.map(n);
    switch (name) {
      case 'min': return Math.min(...xs.slice(0, 50));
      case 'max': return Math.max(...xs.slice(0, 50));
      case 'hypot': return Math.hypot(...xs.slice(0, 50));
      case 'pow': return Math.pow(xs[0], xs[1]);
      case 'atan2': return Math.atan2(xs[0], xs[1]);
      default: return (Math[name as 'abs'] as (x: number) => number)(xs[0]);
    }
  }
  switch (f.fn) {
    case 'Number': return n(a);
    case 'String': return s(a);
    case 'Boolean': return Boolean(a);
    case 'parseFloat': return parseFloat(s(a));
    case 'parseInt': return parseInt(s(a), b === undefined ? 10 : int(b, 2, 36));
    case 'isNaN': return Number.isNaN(n(a));
    case 'isFinite': return Number.isFinite(n(a));
    case 'Number.isFinite': return Number.isFinite(a);
    case 'Number.isInteger': return Number.isInteger(a);
    case 'Number.isNaN': return Number.isNaN(a);
  }
  const self = f.self;
  if (typeof self === 'string') {
    switch (f.fn) {
      case 'toUpperCase': return self.toUpperCase();
      case 'toLowerCase': return self.toLowerCase();
      case 'trim': return self.trim();
      case 'slice': return self.slice(a === undefined ? 0 : n(a), b === undefined ? undefined : n(b));
      case 'substring': return self.substring(n(a) || 0, b === undefined ? undefined : n(b));
      case 'includes': return self.includes(s(a));
      case 'startsWith': return self.startsWith(s(a));
      case 'endsWith': return self.endsWith(s(a));
      case 'indexOf': return self.indexOf(s(a));
      case 'split': return self.split(s(a)).slice(0, 1000);
      case 'charAt': return self.charAt(n(a) || 0);
      case 'replace': return self.replace(pattern(a), () => s(b));
      case 'replaceAll': return self.split(pattern(a)).join(s(b));
    }
  }
  if (typeof self === 'number' && f.fn === 'toFixed') return self.toFixed(int(a, 0, 20));
  if (Array.isArray(self)) {
    switch (f.fn) {
      case 'includes': return self.includes(a);
      case 'indexOf': return self.indexOf(a);
      case 'join': return self.map(s).join(a === undefined ? ',' : s(a));
    }
  }
  return fail(`${f.fn} cannot be called here`);
}

/** Reads `obj[key]`: a global's allowed member, a string's or list's length, a list item, a row's own data property. */
function member(obj: unknown, key: unknown): unknown {
  if (isFn(obj)) {
    const k = s(key);
    if (obj.fn === 'Math') {
      if (own(MATH_CONSTS, k)) return MATH_CONSTS[k];
      if (MATH_FNS.has(k)) return fnRef(`Math.${k}`);
    }
    if (obj.fn === 'Number' && ['isFinite', 'isInteger', 'isNaN'].includes(k)) return fnRef(`Number.${k}`);
    return fail(`${obj.fn}.${k} is not available`);
  }
  if (obj === null || obj === undefined) return fail(`Cannot read "${s(key)}" of ${obj === null ? 'null' : 'nothing'}; use ?. to allow it`);
  if (typeof obj === 'string') {
    if (key === 'length') return obj.length;
    if (typeof key === 'number') return obj.charAt(key);
    if (STRING_METHODS.has(s(key))) return fnRef(s(key), obj);
    return fail(`Text has no "${s(key)}"`);
  }
  if (typeof obj === 'number') {
    if (NUMBER_METHODS.has(s(key))) return fnRef(s(key), obj);
    return fail(`A number has no "${s(key)}"`);
  }
  if (Array.isArray(obj)) {
    if (key === 'length') return obj.length;
    if (typeof key === 'number') return Number.isInteger(key) && key >= 0 && key < obj.length ? obj[key] : undefined;
    if (LIST_METHODS.has(s(key))) return fnRef(s(key), obj);
    return fail(`A list has no "${s(key)}"`);
  }
  if (typeof obj === 'object') {
    const k = s(key);
    if (!Object.prototype.hasOwnProperty.call(obj, k)) return undefined;
    const v = (obj as Record<string, unknown>)[k];
    return typeof v === 'function' ? undefined : v;
  }
  return fail(`Cannot read "${s(key)}" here`);
}

const OPTIONAL_STOP = Symbol('value-function-optional');

/** One run's state: the inputs and the body's own names live in `locals`, never on an object a name could reach past. */
interface Env { locals: Map<string, unknown>; row: Record<string, unknown>; now: number }

function evaluate(node: Node, env: Env): unknown {
  switch (node.k) {
    case 'lit': return node.v;
    case 'name':
      if (env.locals.has(node.v)) return env.locals.get(node.v);
      switch (node.v) {
        case 'row': return env.row;
        case 'now': return env.now;
        case 'NaN': return NaN;
        case 'Infinity': return Infinity;
        case 'undefined': return undefined;
        default: return fnRef(node.v);
      }
    case 'member': {
      const obj = evaluate(node.obj, env);
      if (obj === OPTIONAL_STOP) return OPTIONAL_STOP;
      if (node.optional && (obj === null || obj === undefined)) return OPTIONAL_STOP;
      return member(obj, evaluate(node.prop, env));
    }
    case 'call': {
      const f = evaluate(node.fn, env);
      if (f === OPTIONAL_STOP) return OPTIONAL_STOP;
      if (node.optional && (f === null || f === undefined)) return OPTIONAL_STOP;
      if (!isFn(f) || f.fn === 'Math') return fail('Only Math functions, Number, String, parseFloat, parseInt, isNaN, isFinite and text methods can be called');
      return callFn(f, node.args.slice(0, 50).map((a) => plain(evaluate(a, env))));
    }
    case 'unary': {
      const v = plain(evaluate(node.arg, env));
      switch (node.op) {
        case '!': return !v;
        case '-': return -n(v);
        case '+': return n(v);
        default: return isFn(v) ? 'function' : typeof v;
      }
    }
    case 'cond': return plain(evaluate(node.test, env)) ? evaluate(node.yes, env) : evaluate(node.no, env);
    case 'binary': {
      const a = plain(evaluate(node.a, env));
      if (node.op === '&&') return a ? plain(evaluate(node.b, env)) : a;
      if (node.op === '||') return a ? a : plain(evaluate(node.b, env));
      if (node.op === '??') return a ?? plain(evaluate(node.b, env));
      const b = plain(evaluate(node.b, env));
      if (isFn(a) || isFn(b)) return fail('A function is not a value; call it with ( )');
      // Objects and lists from the row join as their JSON, never through their own conversion methods.
      const pa = typeof a === 'object' && a !== null ? JSON.stringify(a) : a;
      const pb = typeof b === 'object' && b !== null ? JSON.stringify(b) : b;
      switch (node.op) {
        case '+': {
          const out = typeof pa === 'string' || typeof pb === 'string' ? s(pa) + s(pb) : n(pa) + n(pb);
          return typeof out === 'string' && out.length > 10_000 ? fail('The text is too long') : out;
        }
        case '-': return n(pa) - n(pb);
        case '*': return n(pa) * n(pb);
        case '/': return n(pa) / n(pb);
        case '%': return n(pa) % n(pb);
        case '**': return n(pa) ** n(pb);
        case '==': return pa == pb;
        case '!=': return pa != pb;
        case '===': return pa === pb;
        case '!==': return pa !== pb;
        case '<': return (pa as number) < (pb as number);
        case '<=': return (pa as number) <= (pb as number);
        case '>': return (pa as number) > (pb as number);
        case '>=': return (pa as number) >= (pb as number);
      }
      return fail(`Unknown operator ${node.op}`);
    }
  }
}

/** The end of an optional chain (`row.a?.b` on a missing `a`) reads as `undefined`. */
const plain = (v: unknown) => (v === OPTIONAL_STOP ? undefined : v);

const RETURN = Symbol('value-function-return');

/** Applies `a op= b` with the operators' own rules. */
function assignValue(op: string, a: unknown, b: () => unknown, env: Env): unknown {
  switch (op) {
    case '=': return b();
    case '??=': return a ?? b();
    case '&&=': return a ? b() : a;
    case '||=': return a ? a : b();
    default: return evaluate({ k: 'binary', op: op.slice(0, -1), a: { k: 'lit', v: a }, b: { k: 'lit', v: b() } }, env);
  }
}

/** Runs statements; a `return` gives back `{ [RETURN]: value }`, else undefined. */
function exec(body: Stmt[], env: Env): { [RETURN]: unknown } | undefined {
  for (const st of body) {
    switch (st.k) {
      case 'let': env.locals.set(st.name, st.init ? plain(evaluate(st.init, env)) : undefined); break;
      case 'assign': {
        const v = assignValue(st.op, env.locals.get(st.name), () => plain(evaluate(st.v, env)), env);
        if (isFn(v)) fail('A function is not a value; call it with ( )');
        env.locals.set(st.name, v);
        break;
      }
      case 'if': {
        const r = exec(plain(evaluate(st.test, env)) ? st.yes : st.no, env);
        if (r) return r;
        break;
      }
      case 'return': return { [RETURN]: st.v ? plain(evaluate(st.v, env)) : undefined };
      case 'expr': evaluate(st.v, env); break;
    }
  }
  return undefined;
}

const cache = new Map<string, CompiledValueFunction>();

/** Reads a value function once (cached by its text): a runner, or the plain reason it cannot run. */
export function compileValueFunction(src: string): CompiledValueFunction {
  const hit = cache.get(src);
  if (hit) return hit;
  let out: CompiledValueFunction;
  if (src.length > MAX_VALUE_FUNCTION_CHARS) out = { ok: false, problem: `A value function is at most ${MAX_VALUE_FUNCTION_CHARS} characters` };
  else {
    try {
      const body = parse(src);
      out = {
        ok: true,
        run: (input) => {
          const env: Env = {
            locals: new Map<string, unknown>([
              ['value', input.value], ['prevValue', input.prevValue ?? null], ['ts', input.ts ?? null], ['prevTs', input.prevTs ?? null],
            ]),
            row: input.row ?? {},
            now: input.now ?? Date.now(),
          };
          const r = exec(body, env);
          const v = r ? r[RETURN] : env.locals.get('value');
          if (isFn(v)) fail('A function is not a value; call it with ( )');
          return v;
        },
      };
    } catch (e) {
      if (!(e instanceof FormulaError)) throw e;
      out = { ok: false, problem: e.message };
    }
  }
  if (cache.size > 500) cache.clear();
  cache.set(src, out);
  return out;
}

/** Why a value function cannot run, or undefined when it can (a blank one is none). */
export function valueFunctionProblem(src: unknown): string | undefined {
  if (typeof src !== 'string' || !src.trim()) return undefined;
  const c = compileValueFunction(src.trim());
  return c.ok ? undefined : c.problem;
}

/**
 * Runs a value function over one reading: its result, or `null` when it cannot run or fails on this reading (a missing
 * column, text where a number was meant). A number that is not finite is `null`, and so is `undefined`.
 */
export function runValueFunction(src: string, input: ValueFunctionInput): unknown {
  const c = compileValueFunction(src.trim());
  if (!c.ok) return null;
  try {
    const v = c.run(input);
    if (typeof v === 'number') return Number.isFinite(v) ? v : null;
    return v === undefined ? null : v;
  } catch (e) {
    if (e instanceof FormulaError || e instanceof TypeError || e instanceof RangeError) return null;
    throw e;
  }
}
