// modules/ui/CodeBlock/highlight.ts
//
// A small, dependency-free syntax highlighter for read-only code (docs, examples). Each language is an ordered list
// of rules (a regex tried at the current position; the first that matches wins); words are matched as one `ident`
// token and then classified (keyword, literal, type, function, property). What no rule matches stays plain text.
//
// Languages: ts/js, json, c, go, bash, python, php, yaml, sql, css, html/xml.
//
// The rules are written in the common subset of JavaScript and PCRE regex syntax on purpose: kui-wordpress-saas
// (kui-saas-core CodeHighlight.php) runs the same table and must produce the same tokens. Change both together.

export type TokenType =
  | 'comment'
  | 'string'
  | 'number'
  | 'keyword'
  | 'literal'
  | 'type'
  | 'function'
  | 'property'
  | 'variable'
  | 'tag'
  | 'attr'
  | 'meta';

export type Token = { type: TokenType | null; text: string };

type Rule = [TokenType | 'ident', string];

type LangDef = {
  rules: Rule[];
  keywords?: string[];
  literals?: string[];
  /** keywords and literals compare in lower case (SQL) */
  caseless?: boolean;
  /** a capitalised word that has a lower-case letter is a type */
  types?: boolean;
  /** a word right after this text is a property (`.` in JS, `->` in PHP) */
  member?: string[];
};

const C_COMMENT = '//[^\\n]*|/\\*[\\s\\S]*?\\*/';
const DQ = '"(?:[^"\\\\\\n]|\\\\.)*"';
const SQ = "'(?:[^'\\\\\\n]|\\\\.)*'";
const NUM = '\\b(?:0[xX][0-9a-fA-F_]+|0[bB][01_]+|\\d[\\d_]*(?:\\.\\d+)?(?:[eE][+-]?\\d+)?n?)\\b';

const LANGS: Record<string, LangDef> = {
  ts: {
    rules: [
      ['comment', C_COMMENT],
      ['string', DQ + '|' + SQ + '|`(?:[^`\\\\]|\\\\.)*`'],
      ['number', NUM],
      ['meta', '@[A-Za-z_][\\w.]*'],
      ['ident', '[A-Za-z_$][\\w$]*'],
    ],
    keywords: [
      'abstract', 'as', 'async', 'await', 'break', 'case', 'catch', 'class', 'const', 'continue', 'debugger', 'declare',
      'default', 'delete', 'do', 'else', 'enum', 'export', 'extends', 'finally', 'for', 'from', 'function', 'get', 'if',
      'implements', 'import', 'in', 'instanceof', 'interface', 'keyof', 'let', 'new', 'of', 'private', 'protected',
      'public', 'readonly', 'return', 'satisfies', 'set', 'static', 'super', 'switch', 'this', 'throw', 'try', 'type',
      'typeof', 'var', 'void', 'while', 'yield',
    ],
    literals: ['true', 'false', 'null', 'undefined', 'NaN', 'Infinity'],
    types: true,
    member: ['.'],
  },
  c: {
    rules: [
      ['comment', C_COMMENT],
      ['meta', '#[ \\t]*include[ \\t]*<[^>\\n]*>|#[ \\t]*[A-Za-z_]\\w*'],
      ['string', DQ + '|' + SQ],
      ['number', NUM],
      ['ident', '[A-Za-z_]\\w*'],
    ],
    keywords: [
      'auto', 'break', 'case', 'const', 'continue', 'default', 'do', 'else', 'enum', 'extern', 'for', 'goto', 'if',
      'inline', 'register', 'restrict', 'return', 'sizeof', 'static', 'struct', 'switch', 'typedef', 'union', 'volatile',
      'while', 'char', 'int', 'long', 'short', 'signed', 'unsigned', 'void', 'float', 'double', 'bool', 'size_t',
      'ssize_t', 'uint8_t', 'uint16_t', 'uint32_t', 'uint64_t', 'int8_t', 'int16_t', 'int32_t', 'int64_t',
    ],
    literals: ['NULL', 'true', 'false'],
    member: ['.', '->'],
  },
  go: {
    rules: [
      ['comment', C_COMMENT],
      ['string', DQ + '|`[^`]*`|' + SQ],
      ['number', NUM],
      ['ident', '[A-Za-z_]\\w*'],
    ],
    keywords: [
      'break', 'case', 'chan', 'const', 'continue', 'default', 'defer', 'else', 'fallthrough', 'for', 'func', 'go',
      'goto', 'if', 'import', 'interface', 'map', 'package', 'range', 'return', 'select', 'struct', 'switch', 'type',
      'var', 'bool', 'byte', 'error', 'int', 'int8', 'int16', 'int32', 'int64', 'rune', 'string', 'uint', 'uint8',
      'uint16', 'uint32', 'uint64', 'uintptr', 'float32', 'float64', 'any',
    ],
    literals: ['true', 'false', 'nil', 'iota'],
    types: true,
    member: ['.'],
  },
  json: {
    rules: [
      ['property', DQ + '(?=\\s*:)'],
      ['string', DQ],
      ['number', '-?\\b\\d+(?:\\.\\d+)?(?:[eE][+-]?\\d+)?\\b'],
      ['ident', '[A-Za-z_]\\w*'],
    ],
    literals: ['true', 'false', 'null'],
  },
  bash: {
    rules: [
      ['comment', '#[^\\n]*'],
      ['string', DQ + '|\'[^\']*\''],
      ['variable', '\\$\\{[^}\\n]*\\}|\\$[A-Za-z_]\\w*|\\$[0-9@#?*$!-]'],
      ['attr', '--?[A-Za-z][\\w-]*'],
      ['ident', '[A-Za-z_][\\w.-]*'],
    ],
    keywords: [
      'if', 'then', 'else', 'elif', 'fi', 'for', 'while', 'until', 'do', 'done', 'case', 'esac', 'in', 'function',
      'return', 'export', 'local', 'readonly', 'set', 'unset', 'source', 'sudo',
    ],
    literals: ['true', 'false'],
  },
  python: {
    rules: [
      ['comment', '#[^\\n]*'],
      ['string', '[rRbBfFuU]{0,2}(?:"""[\\s\\S]*?"""|\'\'\'[\\s\\S]*?\'\'\'|' + DQ + '|' + SQ + ')'],
      ['number', NUM],
      ['meta', '@[A-Za-z_][\\w.]*'],
      ['ident', '[A-Za-z_]\\w*'],
    ],
    keywords: [
      'and', 'as', 'assert', 'async', 'await', 'break', 'class', 'continue', 'def', 'del', 'elif', 'else', 'except',
      'finally', 'for', 'from', 'global', 'if', 'import', 'in', 'is', 'lambda', 'match', 'case', 'nonlocal', 'not', 'or',
      'pass', 'raise', 'return', 'try', 'while', 'with', 'yield', 'self',
    ],
    literals: ['True', 'False', 'None'],
    types: true,
    member: ['.'],
  },
  php: {
    rules: [
      ['meta', '<\\?php|\\?>'],
      ['comment', C_COMMENT + '|#[^\\n]*'],
      ['string', DQ + '|' + SQ],
      ['variable', '\\$[A-Za-z_]\\w*'],
      ['number', NUM],
      ['ident', '[A-Za-z_\\\\][\\w\\\\]*'],
    ],
    keywords: [
      'abstract', 'array', 'as', 'break', 'case', 'catch', 'class', 'const', 'continue', 'declare', 'default', 'do',
      'echo', 'else', 'elseif', 'enum', 'extends', 'final', 'finally', 'fn', 'for', 'foreach', 'function', 'global',
      'if', 'implements', 'instanceof', 'interface', 'match', 'namespace', 'new', 'private', 'protected', 'public',
      'readonly', 'require', 'require_once', 'return', 'static', 'switch', 'throw', 'trait', 'try', 'use', 'while',
      'yield', 'include', 'include_once',
    ],
    literals: ['true', 'false', 'null', 'TRUE', 'FALSE', 'NULL'],
    types: true,
    member: ['->', '::'],
  },
  yaml: {
    rules: [
      ['comment', '#[^\\n]*'],
      ['property', '[A-Za-z_][\\w.-]*(?=[ \\t]*:(?:\\s|$))'],
      ['string', DQ + '|' + SQ],
      ['number', '-?\\b\\d+(?:\\.\\d+)?\\b'],
      ['ident', '[A-Za-z_][\\w-]*'],
    ],
    literals: ['true', 'false', 'null', 'yes', 'no', 'on', 'off'],
  },
  sql: {
    rules: [
      ['comment', '--[^\\n]*|/\\*[\\s\\S]*?\\*/'],
      ['string', "'(?:[^']|'')*'"],
      ['number', '\\b\\d+(?:\\.\\d+)?\\b'],
      ['ident', '[A-Za-z_][\\w$]*'],
    ],
    keywords: [
      'select', 'from', 'where', 'and', 'or', 'not', 'insert', 'into', 'values', 'update', 'set', 'delete', 'create',
      'table', 'index', 'view', 'drop', 'alter', 'add', 'column', 'primary', 'key', 'foreign', 'references', 'join',
      'left', 'right', 'inner', 'outer', 'on', 'as', 'group', 'by', 'order', 'having', 'limit', 'offset', 'distinct',
      'union', 'all', 'case', 'when', 'then', 'else', 'end', 'in', 'is', 'like', 'between', 'exists', 'returning',
      'with', 'default', 'unique', 'constraint', 'begin', 'commit', 'rollback', 'asc', 'desc',
    ],
    literals: ['null', 'true', 'false'],
    caseless: true,
  },
  css: {
    rules: [
      ['comment', '/\\*[\\s\\S]*?\\*/'],
      ['string', DQ + '|' + SQ],
      ['keyword', '@[\\w-]+'],
      ['number', '#[0-9a-fA-F]{3,8}\\b|-?\\d*\\.?\\d+(?:[a-zA-Z%]+)?'],
      ['property', '-{0,2}[A-Za-z][\\w-]*(?=\\s*:[^:])'],
      ['ident', '[A-Za-z_-][\\w-]*'],
    ],
    literals: ['important', 'inherit', 'initial', 'unset', 'none', 'auto'],
  },
  html: {
    rules: [
      ['comment', '<!--[\\s\\S]*?-->'],
      ['meta', '<![A-Za-z][^>]*>'],
      ['tag', '</?[A-Za-z][\\w:-]*|/?>'],
      ['attr', '[A-Za-z_:][\\w:.-]*(?==)'],
      ['string', '"[^"]*"|\'[^\']*\''],
    ],
  },
};

const ALIASES: Record<string, string> = {
  ts: 'ts', tsx: 'ts', typescript: 'ts', js: 'ts', jsx: 'ts', mjs: 'ts', cjs: 'ts', javascript: 'ts',
  json: 'json', jsonc: 'json',
  c: 'c', h: 'c', cpp: 'c', cc: 'c',
  go: 'go', golang: 'go',
  bash: 'bash', sh: 'bash', shell: 'bash', zsh: 'bash', console: 'bash',
  python: 'python', py: 'python',
  php: 'php',
  yaml: 'yaml', yml: 'yaml',
  sql: 'sql',
  css: 'css',
  html: 'html', xml: 'html', svg: 'html',
};

/** The language key a name or alias maps to, or null when it is not highlighted. */
export function languageOf(name: string | undefined | null): string | null {
  return ALIASES[(name ?? '').trim().toLowerCase()] ?? null;
}

const compiled = new Map<string, { type: TokenType | 'ident'; re: RegExp }[]>();

function rulesOf(lang: string) {
  let r = compiled.get(lang);
  if (!r) {
    r = LANGS[lang].rules.map(([type, src]) => ({ type, re: new RegExp(src, 'y') }));
    compiled.set(lang, r);
  }
  return r;
}

function classify(def: LangDef, word: string, code: string, start: number, end: number): TokenType | null {
  const w = def.caseless ? word.toLowerCase() : word;
  if (def.member) {
    for (const m of def.member) {
      if (code.slice(Math.max(0, start - m.length), start) === m) return /^[ \t]*\(/.test(code.slice(end, end + 64)) ? 'function' : 'property';
    }
  }
  if (def.literals?.includes(w)) return 'literal';
  if (def.keywords?.includes(w)) return 'keyword';
  if (/^[ \t]*\(/.test(code.slice(end, end + 64))) return 'function';
  if (def.types && /^[A-Z]/.test(word) && /[a-z]/.test(word)) return 'type';
  return null;
}

/** Splits code into tokens; adjacent plain text is merged. An unknown language gives one plain token. */
export function tokenize(code: string, language?: string | null): Token[] {
  const lang = languageOf(language);
  if (!lang || code === '') return code === '' ? [] : [{ type: null, text: code }];
  const def = LANGS[lang];
  const rules = rulesOf(lang);
  const out: Token[] = [];
  let plain = '';
  let i = 0;
  const push = (type: TokenType | null, text: string) => {
    if (type === null) {
      plain += text;
      return;
    }
    if (plain) out.push({ type: null, text: plain });
    plain = '';
    out.push({ type, text });
  };
  while (i < code.length) {
    let hit = false;
    for (const { type, re } of rules) {
      re.lastIndex = i;
      const m = re.exec(code);
      if (m && m[0].length > 0) {
        const t = type === 'ident' ? classify(def, m[0], code, i, i + m[0].length) : type;
        push(t, m[0]);
        i += m[0].length;
        hit = true;
        break;
      }
    }
    if (!hit) {
      const cp = code.codePointAt(i)!;
      const ch = String.fromCodePoint(cp);
      plain += ch;
      i += ch.length;
    }
  }
  if (plain) out.push({ type: null, text: plain });
  return out;
}
