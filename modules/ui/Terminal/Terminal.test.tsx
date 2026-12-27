import { describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { Terminal } from './Terminal';
import { buildTree, listDir, nodeAt, resolvePath } from './terminalFiles';
import type { TerminalCommand } from './terminalCommands';

const FILES = { 'projects/iot.md': 'Device fleets', 'about.md': ['one', 'two'] };
const prompt = () => screen.getByRole('textbox') as HTMLInputElement;
const enter = (line: string) => { fireEvent.change(prompt(), { target: { value: line } }); fireEvent.submit(prompt().form!); };
const printed = () => [...screen.getByRole('log').children].map((p) => p.textContent);
const last = () => printed().at(-1);

describe('terminal files', () => {
  it('builds the tree and lists directories first', () => {
    const root = buildTree({ ...FILES, 'empty/': '' });
    expect(listDir(root)).toEqual(['empty/', 'projects/', 'about.md']);
    expect(nodeAt(root, ['projects', 'iot.md'])).toEqual({ lines: ['Device fleets'] });
    expect(nodeAt(root, ['about.md', 'x'])).toBeUndefined();
  });
  it('resolves paths and never leaves the top', () => {
    expect(resolvePath(['a'], '../b/./c')).toEqual(['b', 'c']);
    expect(resolvePath(['a'], '../../..')).toEqual([]);
    expect(resolvePath(['a'], '~/x')).toEqual(['x']);
  });
});

describe('Terminal', () => {
  it('shows the seed and runs the app\'s commands with their tone', () => {
    const run = vi.fn((args: string[]) => ({ text: `hi ${args[0]}`, tone: 'success' as const }));
    render(<Terminal seed={[{ command: 'whoami', output: 'kui' }]} commands={[{ name: 'greet', run }]} />);
    expect(printed()).toEqual(['$ whoami', 'kui']);
    enter('greet  you');
    expect(run).toHaveBeenCalledWith(['you'], expect.objectContaining({ raw: 'greet  you' }));
    expect(last()).toBe('hi you');
    expect(screen.getByText('hi you').className).toContain('text-success');
    expect(prompt().value).toBe('');
  });

  it('walks the file tree', () => {
    render(<Terminal files={FILES} />);
    enter('ls'); expect(printed().slice(-2)).toEqual(['projects/', 'about.md']);
    enter('cd projects'); enter('pwd'); expect(last()).toBe('~/projects');
    enter('cat iot.md'); expect(last()).toBe('Device fleets');
    enter('touch new.md'); enter('ls'); expect(last()).toBe('new.md');
    enter('rm new.md'); enter('ls'); expect(last()).toBe('iot.md');
    enter('cd nowhere'); expect(last()).toBe('sh: cd: nowhere: No such file or directory');
    enter('cd'); enter('rm projects'); expect(last()).toBe("rm: 'projects': Is a directory");
  });

  it('has no file commands without files, and names like constructor are not commands', () => {
    render(<Terminal />);
    enter('ls'); expect(last()).toBe('sh: ls: command not found, try help');
    enter('constructor'); expect(last()).toBe('sh: constructor: command not found, try help');
  });

  it('lists described commands in help, aliases work, and an app command replaces a built-in', () => {
    const commands: TerminalCommand[] = [
      { name: 'date', description: 'today', run: () => 'a fine day' },
      { name: 'secret', run: () => 'shh' },
      { name: 'exit', aliases: ['logout'], run: () => 'no door' },
    ];
    render(<Terminal commands={commands} messages={{ help: 'bu liste' }} />);
    enter('?');
    const help = printed().join('\n');
    expect(help).toMatch(/date +today/);
    expect(help).toMatch(/help +bu liste/);
    expect(help).not.toContain('secret');
    enter('date'); expect(last()).toBe('a fine day');
    enter('logout'); expect(last()).toBe('no door');
  });

  it('clears with clear and with Ctrl+L', () => {
    render(<Terminal seed={[{ command: 'x', output: 'y' }]} />);
    enter('clear'); expect(printed()).toEqual([]);
    enter('echo a'); fireEvent.keyDown(prompt(), { key: 'l', ctrlKey: true }); expect(printed()).toEqual([]);
  });

  it('recalls lines with the arrows and gives the draft back', () => {
    render(<Terminal />);
    enter('echo 1'); enter('echo 2');
    fireEvent.change(prompt(), { target: { value: 'dra' } });
    fireEvent.keyDown(prompt(), { key: 'ArrowUp' }); expect(prompt().value).toBe('echo 2');
    fireEvent.keyDown(prompt(), { key: 'ArrowUp' }); fireEvent.keyDown(prompt(), { key: 'ArrowUp' }); expect(prompt().value).toBe('echo 1');
    fireEvent.keyDown(prompt(), { key: 'ArrowDown' }); fireEvent.keyDown(prompt(), { key: 'ArrowDown' }); expect(prompt().value).toBe('dra');
  });

  it('completes with Tab, lists several, and lets an empty prompt move on', () => {
    render(<Terminal />);
    fireEvent.change(prompt(), { target: { value: 'hi' } });
    fireEvent.keyDown(prompt(), { key: 'Tab' }); expect(prompt().value).toBe('history');
    fireEvent.change(prompt(), { target: { value: 'h' } });
    fireEvent.keyDown(prompt(), { key: 'Tab' }); expect(last()).toBe('history  help');
    fireEvent.change(prompt(), { target: { value: '' } });
    expect(fireEvent.keyDown(prompt(), { key: 'Tab' })).toBe(true); // not prevented
  });

  it('prints a promise when it is done and says so when a command fails', async () => {
    render(<Terminal commands={[
      { name: 'later', run: async () => 'done' },
      { name: 'reject', run: async () => { throw new Error('x'); } },
      { name: 'boom', run: () => { throw new Error('x'); } },
    ]} />);
    await act(async () => enter('later')); expect(last()).toBe('done');
    await act(async () => enter('reject')); expect(last()).toBe('reject: the command failed');
    enter('boom'); expect(last()).toBe('boom: the command failed');
  });
});
