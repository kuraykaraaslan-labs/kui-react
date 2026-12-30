// docs-engine reads a folder of .md files. In the browser there is none, so its `node:fs` and `node:path` are this: a folder in memory.
type Files = Readonly<Record<string, string>>;
let files: Files = {};
export const ROOT = '/site', DOCS = `${ROOT}/docs`;
/** What the folder holds from now on: path below docs/ -> text. */
export const setFiles = (next: Files) => { files = next; };

const inside = (at: string) => (at === DOCS ? '' : at.startsWith(`${DOCS}/`) ? at.slice(DOCS.length + 1) : undefined);
const under = (dir: string) => Object.keys(files).filter((f) => !dir || f.startsWith(`${dir}/`));
const existsSync = (at: string) => { const f = inside(at); return f !== undefined && (f === '' || f in files || under(f).length > 0); };
const readFileSync = (at: string) => { const text = files[inside(at) ?? '']; if (text === undefined) throw new Error(`no such file: ${at}`); return text; };
const readdirSync = (at: string) => {
  const dir = inside(at) ?? '', cut = dir ? dir.length + 1 : 0, found = new Map<string, boolean>();
  for (const f of under(dir)) { const [name, ...rest] = f.slice(cut).split('/'); found.set(name, rest.length > 0); }
  return [...found].map(([name, folder]) => ({ name, isDirectory: () => folder, isFile: () => !folder }));
};
export const join = (...parts: string[]) => parts.join('/').replace(/\/+/g, '/');
export const resolve = join;
const disk = { existsSync, readFileSync, readdirSync, join, resolve };
export default disk;
