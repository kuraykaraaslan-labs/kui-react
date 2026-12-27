import { isDir, listDir, nodeAt, resolvePath, showPath, type TerminalDir } from './terminalFiles';

export type TerminalTone = 'default' | 'success' | 'error';
export type TerminalOutput = string | string[] | { text: string | string[]; tone?: TerminalTone };
export type TerminalContext = {
  /** the whole line as typed */
  raw: string;
  /** what was entered before, oldest first */
  history: readonly string[];
};
export type TerminalCommand = {
  name: string;
  /** its line in `help`; without one the command works but is not listed */
  description?: string;
  aliases?: string[];
  /** what it prints; a promise prints when it is done */
  run: (args: string[], context: TerminalContext) => TerminalOutput | void | Promise<TerminalOutput | void>;
};

/** What the built-in commands say about themselves in `help`. Their errors stay in the shell's own English. */
export type TerminalMessages = {
  /** name of the prompt for screen readers */
  input: string;
  notFound: (command: string) => string;
  failed: string;
  ls: string; cd: string; pwd: string; cat: string; mkdir: string; touch: string; rm: string;
  echo: string; date: string; history: string; clear: string; help: string;
};

export const DEFAULT_TERMINAL_MESSAGES: TerminalMessages = {
  input: 'Terminal command, for example help',
  notFound: (command) => `sh: ${command}: command not found, try help`,
  failed: 'the command failed',
  ls: 'list a directory',
  cd: 'change the directory',
  pwd: 'print the directory',
  cat: 'print a file',
  mkdir: 'create a directory',
  touch: 'create an empty file',
  rm: 'remove a file',
  echo: 'say it back',
  date: 'the date and time',
  history: 'commands so far',
  clear: 'clear the screen',
  help: 'this list',
};

/** Where the built-in commands work: the tree and the directory one is in. */
export type TerminalPlace = { root: TerminalDir; cwd: string[] };

const error = (text: string): TerminalOutput => ({ text, tone: 'error' });
const MISSING = 'No such file or directory';

export function fileCommands(place: TerminalPlace, m: TerminalMessages): TerminalCommand[] {
  // the directory a new or removed name sits in, or what is wrong with it
  const change = (cmd: string, input: string | undefined, act: (dir: TerminalDir, leaf: string, input: string) => TerminalOutput | void) => {
    const parts = resolvePath(place.cwd, input);
    const leaf = parts.pop();
    if (!input || !leaf) return error(`${cmd}: missing operand`);
    const dir = nodeAt(place.root, parts);
    return isDir(dir) ? act(dir, leaf, input) : error(`${cmd}: cannot access '${input}': ${MISSING}`);
  };
  return [
    { name: 'ls', description: m.ls, run: ([to]) => {
      const node = nodeAt(place.root, to ? resolvePath(place.cwd, to) : place.cwd);
      if (!node) return error(`ls: cannot access '${to ?? '.'}': ${MISSING}`);
      return isDir(node) ? listDir(node) : to;
    } },
    { name: 'cd', description: m.cd, run: ([to]) => {
      const parts = to ? resolvePath(place.cwd, to) : [];
      const node = nodeAt(place.root, parts);
      if (!isDir(node)) return error(`sh: cd: ${to}: ${node ? 'Not a directory' : MISSING}`);
      place.cwd = parts;
    } },
    { name: 'pwd', description: m.pwd, run: () => showPath(place.cwd) },
    { name: 'cat', description: m.cat, run: ([path]) => {
      if (!path) return error('cat: missing file operand');
      const node = nodeAt(place.root, resolvePath(place.cwd, path));
      if (!node) return error(`cat: ${path}: ${MISSING}`);
      return isDir(node) ? error(`cat: ${path}: Is a directory`) : node.lines;
    } },
    { name: 'mkdir', description: m.mkdir, run: ([path]) => change('mkdir', path, ({ dir }, leaf, input) => {
      if (dir.has(leaf)) return error(`mkdir: '${input}': File exists`);
      dir.set(leaf, { dir: new Map() });
    }) },
    { name: 'touch', description: m.touch, run: ([path]) => change('touch', path, ({ dir }, leaf) => {
      if (!dir.has(leaf)) dir.set(leaf, { lines: [] });
    }) },
    { name: 'rm', description: m.rm, run: ([path]) => change('rm', path, ({ dir }, leaf, input) => {
      const node = dir.get(leaf);
      if (!node) return error(`rm: '${input}': ${MISSING}`);
      if (isDir(node)) return error(`rm: '${input}': Is a directory`);
      dir.delete(leaf);
    }) },
  ];
}

export function basicCommands(m: TerminalMessages): TerminalCommand[] {
  return [
    { name: 'echo', description: m.echo, run: (args) => args.join(' ') },
    { name: 'date', description: m.date, run: () => new Date().toString() },
    { name: 'history', description: m.history, run: (_, { history }) => history.map((line, i) => `${i + 1}  ${line}`) },
  ];
}

/** The lines of `help`, names in one column. */
export function helpLines(commands: TerminalCommand[]): string[] {
  const listed = commands.filter((c) => c.description);
  const width = Math.max(0, ...listed.map((c) => c.name.length)) + 2;
  return listed.map((c) => c.name.padEnd(width) + c.description);
}

/** By name first, then by alias; of two with one name the first wins, so an app's own command replaces a built-in one. */
export function findCommand(commands: TerminalCommand[], name: string): TerminalCommand | undefined {
  return commands.find((c) => c.name === name) ?? commands.find((c) => c.aliases?.includes(name));
}

/** Names that start with what is typed. */
export function completeCommand(commands: TerminalCommand[], typed: string): string[] {
  return commands.map((c) => c.name).filter((name) => name.startsWith(typed));
}
