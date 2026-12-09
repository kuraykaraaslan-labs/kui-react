import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { SchemaForm } from '../SchemaForm';
import { DataKeyChoicesProvider } from '../schema-form.context';
import { dataKeyListOf, dataKeyText } from '../fields/DataKeyControl';
import type { FieldSchema } from '../types';

// next-boilerplate phase 87 (KP-5): a `data-key` field is a picker when the keys of its slot are known, a text box otherwise.
const schema: Record<string, FieldSchema> = { column: { label: 'Column', type: 'data-key', slot: 'rows' } };
const choices = { slots: { rows: [{ key: 'e_usage', label: 'Energy', unit: 'Wh' }, { key: 'e_usage_86', label: 'e_usage_86' }] }, params: [{ key: 'meter', label: 'Meter' }] };

describe('the data-key picker', () => {
  it('names a choice by its name, unit and key; offers the params only to a field that asks for them', () => {
    expect(dataKeyText({ key: 'e_usage', label: 'Energy', unit: 'Wh' })).toBe('Energy (Wh) · e_usage');
    expect(dataKeyText({ key: 'x' })).toBe('x');
    expect(dataKeyListOf(schema.column, choices)).toEqual({ columns: choices.slots.rows, params: [] });
    expect(dataKeyListOf({ ...schema.column, params: true }, choices)?.params).toEqual(choices.params);
    expect(dataKeyListOf({ ...schema.column, slot: 'other' }, choices)).toBeUndefined();
    expect(dataKeyListOf(schema.column, undefined)).toBeUndefined();
  });

  it('is a text box without the keys, a picker with them, and flags a stored key the data does not carry', () => {
    const onChange = vi.fn();
    const { unmount } = render(<SchemaForm schema={schema} values={{ column: 'old' }} onChange={onChange} debounceMs={0} />);
    expect(screen.getByLabelText('Column').tagName).toBe('INPUT');
    unmount();
    render(
      <DataKeyChoicesProvider value={choices}>
        <SchemaForm schema={schema} values={{ column: 'old' }} onChange={onChange} debounceMs={0} />
      </DataKeyChoicesProvider>,
    );
    const select = screen.getByLabelText('Column') as HTMLSelectElement;
    expect(select.tagName).toBe('SELECT');
    expect([...select.options].map((o) => o.textContent)).toEqual(['Choose…', 'old', 'Energy (Wh) · e_usage', 'e_usage_86', 'Another value…']);
    expect(screen.getByRole('note')).toHaveTextContent('"old" is not in the data now');
    fireEvent.change(select, { target: { value: 'e_usage_86' } });
    expect(onChange).toHaveBeenLastCalledWith({ column: 'e_usage_86' });
  });
});
