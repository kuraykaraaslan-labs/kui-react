import { describe, expect, it } from 'vitest';
import disk, { DOCS, setFiles } from './disk';
import { added, beside, HANDBOOK, moved } from './handbook';

describe('the handbook', () => {
  it('has the same files in both languages', () => { expect(Object.keys(HANDBOOK.tr)).toEqual(Object.keys(HANDBOOK.en)); });
  it('exchanges the numbers of two neighbours and loses nothing', () => {
    const [files, path] = moved(HANDBOOK.en, '02-use/01-values.md', 1);
    expect(path).toBe('02-use/02-values.md');
    expect(beside(files, path)).toEqual(['02-use/01-care.md', '02-use/02-values.md']);
    expect(files[path]).toBe(HANDBOOK.en['02-use/01-values.md']);
    expect(Object.keys(files)).toHaveLength(Object.keys(HANDBOOK.en).length);
    expect(moved(files, path, 1)[0]).toBe(files); expect(moved(files, 'index.md', 1)[0]).toBe(files);
  });
  it('adds a page with the next number, twice without a clash', () => {
    const [one, a] = added(HANDBOOK.en, 'New', 'x'), [two, b] = added(one, 'New', 'x');
    expect([a, b]).toEqual(['02-use/03-page-3.md', '02-use/04-page-4.md']); expect(two[a]).toContain('# New 3');
  });
});
describe('the folder in memory', () => {
  it('answers like a folder on a disk', () => {
    setFiles(HANDBOOK.en);
    expect(disk.readdirSync(DOCS).map((e) => [e.name, e.isDirectory()])).toEqual([['index.md', false], ['01-start', true], ['02-use', true]]);
    expect(disk.readdirSync(`${DOCS}/01-start`).filter((e) => e.isFile())).toHaveLength(3);
    expect(disk.existsSync(`${DOCS}/01-start`)).toBe(true); expect(disk.existsSync(`${DOCS}/01`)).toBe(false); expect(disk.existsSync('/etc')).toBe(false);
    expect(() => disk.readFileSync(`${DOCS}/none.md`)).toThrow('no such file');
  });
});
