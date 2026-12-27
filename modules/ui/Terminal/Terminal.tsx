'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import { cn } from '@/libs/utils/cn';
import { buildTree } from './terminalFiles';
import {
  basicCommands, completeCommand, DEFAULT_TERMINAL_MESSAGES, fileCommands, findCommand, helpLines,
  type TerminalCommand, type TerminalMessages, type TerminalOutput, type TerminalPlace, type TerminalTone,
} from './terminalCommands';

// A small shell for a page: the app's own commands, a made-up file tree in memory, history (arrow keys) and completion
// (Tab). It runs nothing on a machine. Always dark: the `dark` class gives it the theme's dark tokens in light mode too.

export type TerminalSeed = { command: string; output?: TerminalOutput };

export type TerminalProps = {
  /** the app's commands; one with a built-in's name replaces it */
  commands?: TerminalCommand[];
  /** what is already on the screen, and so in the page's HTML */
  seed?: TerminalSeed[];
  /** the file tree, `{ 'projects/iot.md': 'text' }`; without it there is no ls, cd, cat … Read once, on mount */
  files?: Record<string, string | string[]>;
  /** in the title bar, e.g. a file name */
  title?: string;
  /** what stands before a typed line */
  prompt?: string;
  messages?: Partial<TerminalMessages>;
  /** class of the scrolling part, e.g. its height (default h-96) */
  bodyClassName?: string;
} & Omit<React.HTMLAttributes<HTMLDivElement>, 'children' | 'title'>;

type Line = { id: number; kind: 'command' | 'output'; tone: TerminalTone; text: string };

const MAX_LINES = 200;

const toneClasses: Record<TerminalTone, string> = {
  default: 'text-text-primary/85',
  success: 'text-success',
  error:   'text-error',
};

const outputLines = (out: TerminalOutput | void): Omit<Line, 'id'>[] => {
  if (out === undefined) return [];
  const { text, tone = 'default' } = typeof out === 'string' || Array.isArray(out) ? { text: out } : out;
  return [text].flat().map((t) => ({ kind: 'output', tone, text: t }));
};
const commandLine = (text: string): Omit<Line, 'id'> => ({ kind: 'command', tone: 'default', text });

export function Terminal({
  commands, seed = [], files, title, prompt = '$', messages, bodyClassName, className, ...rest
}: TerminalProps) {
  const m = useMemo(() => ({ ...DEFAULT_TERMINAL_MESSAGES, ...messages }), [messages]);
  const [lines, setLines] = useState<Line[]>(() =>
    seed.flatMap((s) => [commandLine(s.command), ...outputLines(s.output)]).map((l, id) => ({ ...l, id })));
  const [value, setValue] = useState('');
  const [place] = useState<TerminalPlace>(() => ({ root: buildTree(files), cwd: [] }));
  const nextId = useRef(lines.length);
  const history = useRef<string[]>([]);
  const recall = useRef<{ at: number; draft: string } | null>(null);
  const used = useRef(false);
  const body = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const hasFiles = files !== undefined;

  const all = useMemo(() => {
    const own = commands ?? [];
    const builtIn = [...(hasFiles ? fileCommands(place, m) : []), ...basicCommands(m)].filter((b) => !own.some((c) => c.name === b.name));
    // these two need the screen itself; `submit` answers them
    const screen: TerminalCommand[] = [
      { name: 'clear', description: m.clear, run: () => {} },
      { name: 'help', description: m.help, aliases: ['?', 'man'], run: () => {} },
    ];
    return [...own, ...builtIn, ...screen.filter((b) => !own.some((c) => c.name === b.name))];
  }, [commands, hasFiles, place, m]);

  // follow the newest line, but leave the first answers where they are until something is typed
  useEffect(() => {
    if (used.current && body.current) body.current.scrollTop = body.current.scrollHeight;
  }, [lines]);

  function print(added: Omit<Line, 'id'>[]) {
    if (!added.length) return;
    const numbered = added.map((l) => ({ ...l, id: nextId.current++ }));
    setLines((was) => [...was, ...numbered].slice(-MAX_LINES));
  }

  function submit(raw: string) {
    used.current = true;
    recall.current = null;
    setValue('');
    print([commandLine(raw)]);
    const [name, ...args] = raw.trim().split(/\s+/);
    if (!name) return;
    history.current.push(raw.trim());
    const command = findCommand(all, name);
    if (!command) return print(outputLines({ text: m.notFound(name), tone: 'error' }));
    const own = commands?.includes(command);
    if (!own && command.name === 'clear') return setLines([]);
    if (!own && command.name === 'help') return print(outputLines(helpLines(all)));
    const fail = () => print(outputLines({ text: `${command.name}: ${m.failed}`, tone: 'error' }));
    try {
      const out = command.run(args, { raw, history: [...history.current] });
      if (out instanceof Promise) out.then((o) => print(outputLines(o)), fail);
      else print(outputLines(out));
    } catch {
      fail();
    }
  }

  function onKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.nativeEvent.isComposing) return;
    const past = history.current;
    if (e.ctrlKey && e.key === 'l') {
      e.preventDefault();
      setLines([]);
    } else if (e.key === 'Tab' && !e.shiftKey && /^\S+$/.test(value)) { // an empty prompt lets Tab move on
      const hits = completeCommand(all, value);
      if (!hits.length || (hits.length === 1 && hits[0] === value)) return;
      e.preventDefault();
      used.current = true;
      if (hits.length === 1) setValue(hits[0]);
      else print(outputLines(hits.join('  ')));
    } else if ((e.key === 'ArrowUp' || e.key === 'ArrowDown') && past.length) {
      e.preventDefault();
      const up = e.key === 'ArrowUp';
      if (!recall.current && !up) return;
      const { at, draft } = recall.current ?? { at: past.length, draft: value };
      const to = Math.max(0, at + (up ? -1 : 1));
      recall.current = to >= past.length ? null : { at: to, draft };
      setValue(to >= past.length ? draft : past[to]);
    }
  }

  return (
    <div
      role="group"
      aria-label={title || 'Terminal'}
      dir="ltr"
      className={cn(
        'dark overflow-hidden rounded-lg border border-border bg-surface-base text-start font-mono text-sm text-text-primary shadow-2xl focus-within:border-border-focus',
        className
      )}
      {...rest}
    >
      <div className="flex items-center gap-2 border-b border-border bg-surface-raised px-4 py-3 text-xs">
        <span aria-hidden="true" className="h-3 w-3 rounded-full bg-error" />
        <span aria-hidden="true" className="h-3 w-3 rounded-full bg-warning" />
        <span aria-hidden="true" className="h-3 w-3 rounded-full bg-success" />
        {title && <span className="ms-2 truncate text-text-secondary">{title}</span>}
      </div>
      {/* a click anywhere types, unless it was made to select text; the keyboard reaches the prompt by itself */}
      <div
        ref={body}
        onClick={() => { if (!String(getSelection() ?? '')) input.current?.focus({ preventScroll: true }); }}
        className={cn('h-96 cursor-text overflow-y-auto p-6 leading-relaxed', bodyClassName)}
      >
        <div role="log">
          {lines.map((line, i) => (
            <p
              key={line.id}
              data-kind={line.kind}
              className={cn(
                'm-0 whitespace-pre-wrap wrap-anywhere',
                line.kind === 'command' ? i > 0 && 'mt-4' : cn('ps-4', toneClasses[line.tone], lines[i - 1]?.kind === 'command' && 'mt-1.5')
              )}
            >
              {line.kind === 'command' && <span className="text-primary">{prompt} </span>}
              {line.text}
            </p>
          ))}
        </div>
        <form className={cn('flex', lines.length > 0 && 'mt-4')} onSubmit={(e) => { e.preventDefault(); submit(value); }}>
          <span aria-hidden="true" className="whitespace-pre text-primary">{prompt} </span>
          <input
            ref={input}
            type="text"
            value={value}
            onChange={(e) => setValue(e.target.value)}
            onKeyDown={onKeyDown}
            aria-label={m.input}
            autoComplete="off"
            autoCorrect="off"
            autoCapitalize="off"
            spellCheck={false}
            // the whole frame shows the focus (focus-within above), as a terminal window does
            className="min-w-0 flex-1 border-0 bg-transparent p-0 caret-current outline-none"
          />
        </form>
      </div>
    </div>
  );
}
