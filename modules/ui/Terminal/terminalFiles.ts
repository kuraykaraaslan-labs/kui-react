// The made-up file tree behind ls, cd, cat, mkdir, touch and rm. It lives in memory: nothing here touches a real disk.

export type TerminalDir = { dir: Map<string, TerminalNode> };
export type TerminalFile = { lines: string[] };
export type TerminalNode = TerminalDir | TerminalFile;

export const isDir = (n: TerminalNode | undefined): n is TerminalDir => n !== undefined && 'dir' in n;

const emptyDir = (): TerminalDir => ({ dir: new Map() });

/** A tree from `{ 'projects/iot.md': 'text' }`; a path that ends in "/" is an empty directory. */
export function buildTree(files: Record<string, string | string[]> = {}): TerminalDir {
  const root = emptyDir();
  for (const [path, content] of Object.entries(files)) {
    const parts = path.split('/').filter(Boolean);
    const leaf = path.endsWith('/') ? undefined : parts.pop();
    let at = root;
    for (const part of parts) {
      let next = at.dir.get(part);
      if (!isDir(next)) at.dir.set(part, (next = emptyDir()));
      at = next;
    }
    if (leaf) at.dir.set(leaf, { lines: Array.isArray(content) ? content : content.split('\n') });
  }
  return root;
}

/** The parts of a path typed in `cwd`: "~" and "/" start at the top, ".." goes up and never above it. */
export function resolvePath(cwd: string[], input = ''): string[] {
  const out = /^[~/]/.test(input) ? [] : [...cwd];
  for (const part of input.replace(/^~/, '').split('/')) {
    if (part === '..') out.pop();
    else if (part && part !== '.') out.push(part);
  }
  return out;
}

export function nodeAt(root: TerminalDir, parts: string[]): TerminalNode | undefined {
  return parts.reduce<TerminalNode | undefined>((n, p) => (isDir(n) ? n.dir.get(p) : undefined), root);
}

export const showPath = (parts: string[]) => (parts.length ? `~/${parts.join('/')}` : '~');

/** Directories first, then by name; a directory ends in "/". */
export function listDir(node: TerminalDir): string[] {
  return [...node.dir]
    .sort(([a, x], [b, y]) => Number(isDir(y)) - Number(isDir(x)) || a.localeCompare(b))
    .map(([name, n]) => (isDir(n) ? `${name}/` : name));
}
