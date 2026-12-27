# Terminal

- **id:** `terminal`
- **layer:** ui
- **category:** Organism
- **filePath:** `modules/ui/Terminal/Terminal.tsx`
- **status:** stable
- **since:** 2026-12

A small shell for a page. The app gives its own commands (text, lines, a tone, or a promise); built in are help, clear, echo, date and history, and with `files` a made-up tree in memory with ls, cd, pwd, cat, mkdir, touch and rm. Arrow keys recall lines, Tab completes, Ctrl+L clears. It runs nothing on a machine. Always dark, from the theme's dark tokens.

## When to use

A playful introduction on a personal or developer page, or a small command surface the app answers itself.

## When NOT to use

Code to copy (CodeBlock), logs (LogViewer), a real remote shell, or the only way to reach something: say it on the page too.

## Accessibility

- WCAG: AA
- ARIA patterns: Log (role="log"), Labelled text field

New output is announced politely by the log. Tab completes only when something is typed, so an empty prompt never traps the keyboard; Shift+Tab always leaves. The frame shows the focus. Hide it on phones where a keyboard would cover it.

## Design tokens consumed

- `--surface-base`
- `--surface-raised`
- `--border`
- `--border-focus`
- `--text-primary`
- `--text-secondary`
- `--primary`
- `--success`
- `--warning`
- `--error`

## Variants

### Own commands and files

```tsx
<Terminal
  title="about.sh"
  commands={[
    { name: 'whoami', description: 'show who you are talking to', run: () => 'ada lovelace, engineer' },
    { name: 'status', description: 'current availability', run: () => ({ text: '✓ Open to new projects', tone: 'success' }) },
  ]}
  seed={[{ command: 'whoami', output: 'ada lovelace, engineer' }]}
  files={{ 'projects/engine.md': 'The analytical engine.', 'about.md': 'Notes and numbers.' }}
/>
```

### Built-in commands only, lower

```tsx
<Terminal bodyClassName="h-40" prompt=">" seed={[{ command: 'echo hello', output: 'hello' }]} />
```

## Full source

```tsx
'use client';
import { Terminal } from '@/modules/ui/Terminal';

<Terminal
  title="about.sh"
  seed={[{ command: 'whoami', output: 'ada lovelace, engineer' }]}
  commands={[{ name: 'whoami', description: 'show who you are talking to', run: () => 'ada lovelace, engineer' }]}
  files={{ 'projects/engine.md': 'The analytical engine.', 'about.md': 'Notes and numbers.' }}
/>
```
