import { act, fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from './App';

const list = () => { fireEvent.click(screen.getByRole('tab', { name: /Layers|Katmanlar/ })); return within(screen.getByRole('list')).getAllByRole('button', { pressed: false }).concat(within(screen.getByRole('list')).queryAllByRole('button', { pressed: true })); };
const order = () => { list(); return screen.getAllByRole('listitem').map((li) => li.querySelector('span span')?.textContent); };

describe('the page builder preview', () => {
  beforeEach(() => {
    vi.stubGlobal('matchMedia', (query: string) => ({ matches: query.includes('min-width'), media: query, addEventListener() {}, removeEventListener() {} }));
    vi.stubGlobal('ResizeObserver', class { observe() {} disconnect() {} unobserve() {} });
  });
  it('adds a block with a press, opens its form, and undoes it', async () => {
    render(<App lang="en" start="bakery" />);
    expect(screen.getByText('Nothing chosen')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Newsletter' }));
    expect(screen.getByRole('status')).toHaveTextContent('Newsletter added, block 7');
    expect(screen.getByLabelText('Title')).toHaveValue('What is in the oven');
    expect(order()).toEqual(['Opening', 'Figures', 'Features', 'Prices', 'Questions', 'Call to action', 'Newsletter']);
    await userEvent.click(screen.getByRole('button', { name: 'Undo' }));
    expect(order()).toHaveLength(6);
    await userEvent.click(screen.getByRole('button', { name: 'Redo' }));
    expect(order()).toHaveLength(7);
  });
  it('moves a block from the list, by keyboard as by mouse', async () => {
    render(<App lang="tr" start="bakery" />);
    list();
    await userEvent.click(screen.getByRole('button', { name: 'Aşağı taşı: Açılış' }));
    expect(order().slice(0, 2)).toEqual(['Rakamlar', 'Açılış']);
    expect(screen.getByRole('button', { name: 'Yukarı taşı: Rakamlar' })).toBeDisabled();
    fireEvent.keyDown(window, { key: 'Delete' });
    expect(order()).not.toContain('Açılış');
    fireEvent.keyDown(window, { key: 'z', ctrlKey: true });
    expect(order()[1]).toBe('Açılış');
  });
  it('writes what the form changes into the data, and the data back into the form', async () => {
    render(<App lang="en" start="bakery" look="edit" />);
    fireEvent.change(screen.getByLabelText('Title'), { target: { value: 'Rolls' } });
    await userEvent.click(screen.getByRole('tab', { name: 'Data' }));
    const data = screen.getByLabelText<HTMLTextAreaElement>('The page as JSON');
    expect(JSON.parse(data.value)[0].props.title).toBe('Rolls');
    fireEvent.change(data, { target: { value: data.value.replace('Rolls', 'Buns') } });
    expect(screen.getByLabelText('Title')).toHaveValue('Buns');
    fireEvent.change(data, { target: { value: data.value.replace('"stats"', '"carousel"') } });
    expect(screen.getByRole('alert')).toHaveTextContent('Block 2: there is no type “carousel”. The page stays as it was.');
    expect(screen.getByLabelText('Title')).toHaveValue('Buns');
  });
  it('opens with the page for the Uyghur Turks, and another sample page takes its place', async () => {
    render(<App lang="tr" look="edit" />);
    expect(screen.getByLabelText('Başlık')).toHaveValue('Uygur Türkleri yalnız değildir');
    await userEvent.click(screen.getByRole('button', { name: 'Fırın' }));
    expect(order()).toHaveLength(6);
  });
  it('opens the view the page asks for', () => {
    render(<App lang="en" />);
    act(() => { window.dispatchEvent(new CustomEvent('kui:look', { detail: 'phone' })); });
    expect(screen.getByRole('button', { name: 'Phone' })).toHaveAttribute('aria-pressed', 'true');
    act(() => { window.dispatchEvent(new CustomEvent('kui:look', { detail: 'preview' })); });
    expect(screen.queryByRole('tablist')).toBeNull();
    expect(screen.getByRole('button', { name: 'Back to editing' })).toBeInTheDocument();
    act(() => { window.dispatchEvent(new CustomEvent('kui:look', { detail: 'nonsense' })); });
    expect(screen.queryByRole('tablist')).toBeNull();
  });
  it('says what is not saved yet, saves it, and keeps each page of the site', async () => {
    render(<App lang="en" start="bakery" look="edit" />);
    expect(screen.queryByText('Unsaved')).toBeNull();
    fireEvent.change(screen.getByLabelText('Title'), { target: { value: 'Rolls' } });
    expect(screen.getByText('Unsaved')).toBeInTheDocument();
    fireEvent.keyDown(window, { key: 's', ctrlKey: true });
    expect(screen.queryByText('Unsaved')).toBeNull();
    fireEvent.change(screen.getByLabelText('Address of the page'), { target: { value: 'Our Bread' } });
    expect(screen.getByLabelText('Address of the page')).toHaveValue('our-bread');
    await userEvent.click(screen.getByRole('button', { name: 'Pages' })); await userEvent.click(screen.getByRole('menuitem', { name: /^Empty/ }));
    expect(screen.getByText('Draft')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Publish' }));
    expect(screen.getByText('Published')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Pages' })); await userEvent.click(screen.getByRole('menuitem', { name: /^Bakery/ }));
    expect(screen.getByText('Unsaved')).toBeInTheDocument();
    expect(order()[0]).toBe('Opening');
  });
});
