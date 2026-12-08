import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { CodeTabs } from './CodeTabs';
import { tokenize } from './highlight';

const TABS = [
  { language: 'c', label: 'C', code: 'int x = 1;' },
  { language: 'python', label: 'Python', code: 'x = None' },
  { language: 'go', label: 'Go', code: 'var x = nil' },
];

describe('CodeTabs', () => {
  beforeEach(() => window.localStorage.clear());

  it('shows the first language, coloured, with a tablist', () => {
    const { container } = render(<CodeTabs tabs={TABS} />);
    expect(screen.getByRole('tab', { name: 'C' })).toHaveAttribute('aria-selected', 'true');
    expect(container.querySelector('.kui-tok-keyword')).toHaveTextContent('int');
    expect(screen.getByRole('tabpanel')).toHaveAttribute('data-language', 'c');
  });

  it('a click switches the panel, remembers the language and moves every CodeTabs on the page', () => {
    render(
      <>
        <CodeTabs tabs={TABS} />
        <CodeTabs tabs={TABS} />
      </>
    );
    fireEvent.click(screen.getAllByRole('tab', { name: 'Go' })[0]);
    expect(window.localStorage.getItem('kui-code-lang')).toBe('go');
    for (const t of screen.getAllByRole('tab', { name: 'Go' })) expect(t).toHaveAttribute('aria-selected', 'true');
    expect(screen.getAllByRole('tabpanel')[1]).toHaveAttribute('data-language', 'go');
  });

  it('starts on the remembered language', () => {
    window.localStorage.setItem('kui-code-lang', 'python');
    render(<CodeTabs tabs={TABS} />);
    expect(screen.getByRole('tab', { name: 'Python' })).toHaveAttribute('aria-selected', 'true');
  });

  it('arrow keys, Home and End move between tabs (roving tabindex)', () => {
    render(<CodeTabs tabs={TABS} syncKey="" />);
    const c = screen.getByRole('tab', { name: 'C' });
    fireEvent.keyDown(c, { key: 'ArrowLeft' });
    expect(screen.getByRole('tab', { name: 'Go' })).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByRole('tab', { name: 'Go' })).toHaveAttribute('tabindex', '0');
    expect(c).toHaveAttribute('tabindex', '-1');
    fireEvent.keyDown(screen.getByRole('tab', { name: 'Go' }), { key: 'Home' });
    expect(c).toHaveAttribute('aria-selected', 'true');
    expect(window.localStorage.getItem('kui-code-lang')).toBeNull();
  });
});

describe('tokenize: C and Go', () => {
  const typed = (code: string, lang: string) => tokenize(code, lang).filter((t) => t.type).map((t) => `${t.type}:${t.text}`);
  it('c: include line, types as keywords, calls, members', () => {
    expect(typed('#include <mbedtls/md.h>\nstatic int f(const uint8_t *p) { return p->len ? 0x1F : NULL; }', 'c')).toEqual([
      'meta:#include <mbedtls/md.h>', 'keyword:static', 'keyword:int', 'function:f', 'keyword:const', 'keyword:uint8_t',
      'keyword:return', 'property:len', 'number:0x1F', 'literal:NULL',
    ]);
  });
  it('go: raw strings, nil, package calls, exported types', () => {
    expect(typed('func H(w http.ResponseWriter) error { s := `a`; return hmac.Equal(x, nil) }', 'golang')).toEqual([
      'keyword:func', 'function:H', 'property:ResponseWriter', 'keyword:error', 'string:`a`', 'keyword:return', 'function:Equal', 'literal:nil',
    ]);
  });
});
