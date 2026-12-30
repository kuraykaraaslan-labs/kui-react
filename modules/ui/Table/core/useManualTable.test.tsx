import { useLayoutEffect } from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render } from '@testing-library/react';
import type { DataTableQuery } from '../types';
import { useManualTable } from './useManualTable';

const same = <T,>(x: T) => x;

/** A controlled table whose Name column is clicked right after a drawing with new filter values, before the effects of that drawing ran. */
function Probe({ filter, click, onQueryChange }: { filter: string; click: boolean; onQueryChange: (q: DataTableQuery) => void }) {
  const { setSort } = useManualTable({
    query: { page: 1, pageSize: 20, sort: [{ key: 'alarms', dir: 'desc' }], search: '' },
    filterValues: { filter }, onQueryChange, total: 1, defaultPageSize: 20, toWire: same, fromWire: same,
  });
  useLayoutEffect(() => { if (click) setSort([{ key: 'name', dir: 'asc' }]); }, [click, setSort]);
  return null;
}

describe('useManualTable', () => {
  it('a sort clicked before the effects of the last drawing ran is not taken back by them', () => {
    const onQueryChange = vi.fn();
    const { rerender } = render(<Probe filter="a" click={false} onQueryChange={onQueryChange} />);
    onQueryChange.mockClear();
    rerender(<Probe filter="b" click onQueryChange={onQueryChange} />);
    expect(onQueryChange.mock.calls.map(([q]) => (q as DataTableQuery).sort[0]!.key)).toEqual(['name']);
  });
});
