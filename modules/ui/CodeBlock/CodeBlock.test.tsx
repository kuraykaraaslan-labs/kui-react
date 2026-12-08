import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { CodeBlock } from './CodeBlock';
import { tokenize, languageOf } from './highlight';

const typed = (code: string, lang: string) => tokenize(code, lang).filter((t) => t.type).map((t) => `${t.type}:${t.text}`);

describe('tokenize', () => {
  it('ts: keywords, strings, numbers, comments, calls, members and types', () => {
    expect(typed("const hits = await probe(['a'], 1500); // note\nnew RtClient({}).statusGet()", 'ts')).toEqual([
      'keyword:const', 'keyword:await', 'function:probe', "string:'a'", 'number:1500', 'comment:// note',
      'keyword:new', 'function:RtClient', 'function:statusGet',
    ]);
    expect(typed('let x: RtPairing | undefined = obj.field', 'typescript')).toEqual([
      'keyword:let', 'type:RtPairing', 'literal:undefined', 'property:field',
    ]);
  });

  it('json: keys are properties, values strings, numbers and literals', () => {
    expect(typed('{"ok": true, "n": -1.5, "s": "x"}', 'json')).toEqual([
      'property:"ok"', 'literal:true', 'property:"n"', 'number:-1.5', 'property:"s"', 'string:"x"',
    ]);
  });

  it('bash: comments, variables, flags, quoted strings', () => {
    expect(typed('# go\ncurl -s --fail "$URL" ${HOME}', 'sh')).toEqual([
      'comment:# go', 'attr:-s', 'attr:--fail', 'string:"$URL"', 'variable:${HOME}',
    ]);
  });

  it('php: variables, members, calls', () => {
    expect(typed('<?php $p = get_post( $id )->post_title;', 'php')).toEqual([
      'meta:<?php', 'variable:$p', 'function:get_post', 'variable:$id', 'property:post_title',
    ]);
  });

  it('sql keywords ignore case; unknown languages stay plain', () => {
    expect(typed("SELECT id FROM t WHERE a = 'x'", 'sql')).toEqual(['keyword:SELECT', 'keyword:FROM', 'keyword:WHERE', "string:'x'"]);
    expect(tokenize('a = 1', 'cobol')).toEqual([{ type: null, text: 'a = 1' }]);
    expect(languageOf('YML')).toBe('yaml');
  });

  it('keeps every character, in order', () => {
    const code = 'const s = `a${b}` /* é 😀 */ + 0x1F;\n';
    expect(tokenize(code, 'js').map((t) => t.text).join('')).toBe(code);
  });
});

describe('CodeBlock', () => {
  it('renders coloured tokens and a copy button', () => {
    const { container } = render(<CodeBlock code="const a = 1" language="ts" />);
    expect(container.querySelector('.kui-tok-keyword')).toHaveTextContent('const');
    expect(container.querySelector('.kui-tok-number')).toHaveTextContent('1');
    expect(screen.getByRole('button', { name: 'Copy code' })).toBeInTheDocument();
  });

  it('title bar with the language; copy can be turned off', () => {
    render(<CodeBlock code="x" language="bash" title="install.sh" copyable={false} />);
    expect(screen.getByText('install.sh')).toBeInTheDocument();
    expect(screen.getByText('bash')).toBeInTheDocument();
    expect(screen.queryByRole('button')).toBeNull();
  });
});
