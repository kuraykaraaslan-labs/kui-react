import { describe, it, expect, vi } from 'vitest';
import { useState } from 'react';
import { render, screen, waitFor, fireEvent, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Select, type SelectOption } from './Select';
import { Modal } from './Modal';

// Select is actually two implementations behind one export: a native
// <select> (default) and a custom listbox combobox (when any option has an
// icon, or `searchable` is set). Both paths are tested separately.

const PLAIN_OPTIONS: SelectOption[] = [
  { value: 'us', label: 'United States' },
  { value: 'tr', label: 'Turkey' },
  { value: 'de', label: 'Germany' },
];

describe('Select (native <select> path)', () => {
  it('renders a real <select> with a label and every option', () => {
    render(<Select id="country" label="Country" options={PLAIN_OPTIONS} value="us" onChange={() => {}} />);
    const select = screen.getByLabelText('Country') as HTMLSelectElement;
    expect(select.tagName).toBe('SELECT');
    expect(screen.getByRole('option', { name: 'Turkey' })).toBeInTheDocument();
  });

  it('a placeholder renders as an empty-value option', () => {
    render(<Select id="country" label="Country" options={PLAIN_OPTIONS} placeholder="Pick one" onChange={() => {}} />);
    expect(screen.getByRole('option', { name: 'Pick one' })).toHaveValue('');
  });

  it('error sets aria-invalid and renders role="alert" wired via aria-describedby', () => {
    render(<Select id="country" label="Country" options={PLAIN_OPTIONS} error="Required" onChange={() => {}} />);
    const select = screen.getByLabelText('Country');
    expect(select).toHaveAttribute('aria-invalid', 'true');
    const message = screen.getByRole('alert');
    expect(select).toHaveAttribute('aria-describedby', message.id);
  });

  it('does not reference the unrendered hint once an error replaces it', () => {
    render(<Select id="country" label="Country" options={PLAIN_OPTIONS} hint="Where you live" error="Required" onChange={() => {}} />);
    expect(screen.getByLabelText('Country')).toHaveAttribute('aria-describedby', 'country-error');
  });

  it('fires onChange when a different option is picked', async () => {
    const onChange = vi.fn();
    const user = userEvent.setup();
    render(<Select id="country" label="Country" options={PLAIN_OPTIONS} value="us" onChange={onChange} />);
    await user.selectOptions(screen.getByLabelText('Country'), 'tr');
    expect(onChange).toHaveBeenCalled();
  });

  it('messages.required translates the screen-reader suffix of the native path', () => {
    render(<Select id="country" label="Country" options={PLAIN_OPTIONS} required messages={{ required: '(Pflichtfeld)' }} onChange={() => {}} />);
    expect(screen.getByText('(Pflichtfeld)')).toBeInTheDocument();
    expect(screen.queryByText('(required)')).toBeNull();
  });

  it('disabled prevents interaction', () => {
    render(<Select id="country" label="Country" options={PLAIN_OPTIONS} disabled onChange={() => {}} />);
    expect(screen.getByLabelText('Country')).toBeDisabled();
  });
});

const ICON_OPTIONS: SelectOption[] = [
  { value: 'us', label: 'United States', icon: <span data-testid="flag-us" /> },
  { value: 'tr', label: 'Turkey', icon: <span data-testid="flag-tr" /> },
];

describe('Select (custom combobox path — has icons or searchable)', () => {
  it('renders a closed combobox showing the placeholder when nothing is selected', () => {
    render(<Select id="country2" label="Country" options={ICON_OPTIONS} placeholder="Choose a country" onChange={() => {}} />);
    const combobox = screen.getByRole('combobox', { name: 'Country' });
    expect(combobox).toHaveAttribute('aria-expanded', 'false');
    expect(screen.getByText('Choose a country')).toBeInTheDocument();
  });

  it('opens the listbox on click and shows every option', async () => {
    const user = userEvent.setup();
    render(<Select id="country2" label="Country" options={ICON_OPTIONS} onChange={() => {}} />);
    await user.click(screen.getByRole('combobox'));
    expect(screen.getByRole('combobox')).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByRole('listbox')).toBeInTheDocument();
    expect(screen.getByRole('option', { name: /Turkey/ })).toBeInTheDocument();
  });

  it('selecting an option calls onChange and closes the listbox', async () => {
    const onChange = vi.fn();
    const user = userEvent.setup();
    render(<Select id="country2" label="Country" options={ICON_OPTIONS} onChange={onChange} />);
    await user.click(screen.getByRole('combobox'));
    await user.click(screen.getByRole('option', { name: /Turkey/ }));
    expect(onChange).toHaveBeenCalledWith(expect.objectContaining({ target: { value: 'tr' } }));
    expect(screen.getByRole('combobox')).toHaveAttribute('aria-expanded', 'false');
  });

  it('does not reference the unrendered hint once an error replaces it', () => {
    render(<Select id="country2" label="Country" options={ICON_OPTIONS} hint="Where you live" error="Required" onChange={() => {}} />);
    expect(screen.getByRole('combobox')).toHaveAttribute('aria-describedby', 'country2-error');
  });

  it('Escape closes the open listbox', async () => {
    const user = userEvent.setup();
    render(<Select id="country2" label="Country" options={ICON_OPTIONS} onChange={() => {}} />);
    const combobox = screen.getByRole('combobox');
    combobox.focus();
    await user.keyboard(' '); // Space opens it (component-level Enter/Space handling)
    expect(combobox).toHaveAttribute('aria-expanded', 'true');
    await user.keyboard('{Escape}');
    expect(combobox).toHaveAttribute('aria-expanded', 'false');
  });

  it('Escape in the search box closes the list but not an enclosing Modal', async () => {
    const onClose = vi.fn();
    const user = userEvent.setup();
    render(
      <Modal open onClose={onClose} title="Dialog">
        <Select id="country4" label="Country" options={PLAIN_OPTIONS} searchable onChange={() => {}} />
      </Modal>,
    );
    // Let the Modal's deferred initial focus land before interacting.
    await waitFor(() => expect(document.activeElement).not.toBe(document.body));
    const combobox = screen.getByRole('combobox', { name: 'Country' });
    await user.click(combobox);
    const search = screen.getByRole('textbox', { name: 'Search…' });
    search.focus();
    await user.keyboard('{Escape}');
    expect(combobox).toHaveAttribute('aria-expanded', 'false');
    expect(combobox).toHaveFocus();
    expect(onClose).not.toHaveBeenCalled();
    // A second Escape, with the list closed, reaches the Modal.
    await user.keyboard('{Escape}');
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('messages translate the built-in strings', async () => {
    const user = userEvent.setup();
    render(
      <Select
        id="country5" label="Country" options={PLAIN_OPTIONS} searchable required onChange={() => {}}
        messages={{ noResults: 'Keine Treffer.', search: 'Suchen…', placeholder: 'Auswählen…', required: '(Pflichtfeld)' }}
      />,
    );
    expect(screen.getByText('Auswählen…')).toBeInTheDocument();
    expect(screen.getByText('(Pflichtfeld)')).toBeInTheDocument();
    await user.click(screen.getByRole('combobox'));
    await user.type(screen.getByRole('textbox', { name: 'Suchen…' }), 'zzz');
    expect(screen.getByText('Keine Treffer.')).toBeInTheDocument();
    expect(screen.queryByText('No results found.')).toBeNull();
  });

  it('searchable filters the option list as you type', async () => {
    const user = userEvent.setup();
    render(<Select id="country3" label="Country" options={PLAIN_OPTIONS} searchable onChange={() => {}} />);
    await user.click(screen.getByRole('combobox'));
    await user.type(screen.getByPlaceholderText('Search…'), 'ger');
    expect(screen.getByRole('option', { name: 'Germany' })).toBeInTheDocument();
    expect(screen.queryByRole('option', { name: 'Turkey' })).not.toBeInTheDocument();
  });
});

describe('Select hideLabel (phase 11.16)', () => {
  it('native: the label stays the accessible name, visually hidden', () => {
    render(<Select id="tier" label="Tier" hideLabel options={PLAIN_OPTIONS} value="us" onChange={() => {}} />);
    expect(screen.getByLabelText('Tier').tagName).toBe('SELECT');
    expect(document.querySelector('label[for="tier"]')).toHaveClass('sr-only');
  });

  it('custom: the combobox keeps its name from the hidden label', () => {
    render(<Select id="tier2" label="Tier" hideLabel searchable options={PLAIN_OPTIONS} value="us" onChange={() => {}} />);
    expect(screen.getByRole('combobox', { name: 'Tier' })).toBeInTheDocument();
    expect(document.getElementById('tier2-label')).toHaveClass('sr-only');
  });
});

// ── The custom list: keyboard, rich options, floating (LocaleSwitcher's dialog is its first user) ─────────────

const RICH: SelectOption[] = [
  { value: 'tr', label: 'Türkçe', description: 'Turkish', lang: 'tr', dir: 'ltr' },
  { value: 'en', label: 'English', lang: 'en' },
  { value: 'de', label: 'Deutsch', description: 'German', lang: 'de' },
  { value: 'fr', label: 'Français', description: 'French', lang: 'fr', disabled: true, trailing: <span data-testid="soon">Soon</span> },
  { value: 'es', label: 'Español', description: 'Spanish', lang: 'es' },
  { value: 'ar', label: 'العربية', description: 'Arabic', lang: 'ar', dir: 'rtl' },
];

function Rich(props: Partial<React.ComponentProps<typeof Select>> & { initial?: string; onPick?: (v: string) => void }) {
  const { initial = 'tr', onPick, ...rest } = props;
  const [value, setValue] = useState(initial);
  return <Select id="lang" label="Language" options={RICH} value={value} onChange={(e) => { onPick?.(e.target.value); setValue(e.target.value); }} {...rest} />;
}

const combobox = () => screen.getByRole('combobox');
const opt = (value: string) => document.querySelector(`[role="option"][data-value="${value}"]`) as HTMLElement;
const key = (k: string) => fireEvent.keyDown(document.activeElement!, { key: k });

describe('Select (custom list): rich options', () => {
  it('a description, a trailing node or `floating` selects the custom list, without icons', () => {
    const { rerender } = render(<Rich />);
    expect(combobox()).toBeInTheDocument();
    rerender(<Select id="p" label="Plain" options={PLAIN_OPTIONS} floating value="us" onChange={() => {}} />);
    expect(combobox()).toBeInTheDocument();
    rerender(<Select id="p" label="Plain" options={[{ value: 'a', label: 'A', trailing: <i /> }]} value="a" onChange={() => {}} />);
    expect(combobox()).toBeInTheDocument();
  });

  it('draws the label with lang and dir, the description under it, the trailing node, and the check on the selected row', () => {
    render(<Rich initial="ar" />);
    expect(combobox().querySelector('[lang="ar"]')).toHaveAttribute('dir', 'rtl');
    fireEvent.click(combobox());
    expect(opt('ar').querySelector('[lang="ar"]')).toHaveAttribute('dir', 'rtl');
    expect(opt('ar').querySelector('[lang="ar"]')!.className.split(/\s+/)).toEqual(expect.arrayContaining(['self-start', 'max-w-full', 'truncate']));
    expect(opt('de')).toHaveTextContent('DeutschGerman');
    expect(opt('en').querySelector('[lang="en"]')).toHaveTextContent('English');
    expect(within(opt('fr')).getByTestId('soon')).toBeInTheDocument();
    expect(opt('ar')).toHaveAttribute('aria-selected', 'true');
    expect(opt('ar').querySelector('svg[data-icon="check"]')).not.toBeNull();
    expect(opt('tr').querySelector('svg[data-icon="check"]')).toBeNull();
  });

  it('a disabled option is marked, cannot be chosen by press or key, and is skipped by the arrow keys', () => {
    const onPick = vi.fn();
    render(<Rich initial="de" onPick={onPick} />);
    fireEvent.click(combobox());
    expect(opt('fr')).toHaveAttribute('aria-disabled', 'true');
    fireEvent.click(opt('fr'));
    fireEvent.keyDown(opt('fr'), { key: 'Enter' });
    fireEvent.keyDown(opt('fr'), { key: ' ' });
    expect(onPick).not.toHaveBeenCalled();
    expect(combobox()).toHaveAttribute('aria-expanded', 'true');
    expect(document.activeElement).toBe(opt('de'));
    key('ArrowDown');
    expect(document.activeElement).toBe(opt('es'));
  });

  it('the native path passes `disabled` and `lang` to its options', () => {
    render(<Select id="n" label="Native" options={[{ value: 'a', label: 'A', lang: 'tr' }, { value: 'b', label: 'B', disabled: true }]} value="a" onChange={() => {}} />);
    expect(screen.getByRole('option', { name: 'A' })).toHaveAttribute('lang', 'tr');
    expect(screen.getByRole('option', { name: 'B' })).toBeDisabled();
  });
});

describe('Select (custom list): keyboard', () => {
  it('opening puts the focus on the selected option, or the first one that can be chosen', () => {
    const { unmount } = render(<Rich initial="es" />);
    fireEvent.click(combobox());
    expect(document.activeElement).toBe(opt('es'));
    unmount();
    render(<Rich initial="" />);
    fireEvent.click(combobox());
    expect(document.activeElement).toBe(opt('tr'));
  });

  it('Arrow keys, Home and End open a closed list; Enter and Space toggle it', () => {
    render(<Rich />);
    for (const k of ['ArrowDown', 'ArrowUp', 'Home', 'End', 'Enter', ' ']) {
      combobox().focus();
      key(k);
      expect(combobox()).toHaveAttribute('aria-expanded', 'true');
      expect(document.activeElement).toBe(opt('tr'));
      key('Escape');
      expect(combobox()).toHaveAttribute('aria-expanded', 'false');
      expect(document.activeElement).toBe(combobox());
    }
  });

  it('Arrow keys wrap, Home and End jump, Enter chooses and gives the focus back to the control', () => {
    const onPick = vi.fn();
    render(<Rich onPick={onPick} />);
    combobox().focus();
    key('ArrowDown');
    key('ArrowUp'); expect(document.activeElement).toBe(opt('ar'));
    key('ArrowDown'); expect(document.activeElement).toBe(opt('tr'));
    key('ArrowDown'); expect(document.activeElement).toBe(opt('en'));
    key('End'); expect(document.activeElement).toBe(opt('ar'));
    key('Home'); expect(document.activeElement).toBe(opt('tr'));
    key('ArrowDown');
    key('ArrowDown');
    key('Enter');
    expect(onPick).toHaveBeenCalledWith('de');
    expect(combobox()).toHaveAttribute('aria-expanded', 'false');
    expect(document.activeElement).toBe(combobox());
    expect(combobox()).toHaveTextContent('Deutsch');
  });

  it('a press on an option gives the focus back to the control too', () => {
    render(<Rich />);
    fireEvent.click(combobox());
    fireEvent.click(opt('en'));
    expect(document.activeElement).toBe(combobox());
  });

  it('type-ahead: a letter jumps to the next label that starts with it (accents folded), the same letter again moves on, a word narrows', () => {
    render(<Rich />);
    combobox().focus();
    key('ArrowDown');
    key('e'); expect(document.activeElement).toBe(opt('en'));
    key('e'); expect(document.activeElement).toBe(opt('es'));
    key('e'); expect(document.activeElement).toBe(opt('en'));
  });

  it('type-ahead: a word, the description as a second chance, and a closed control opens on the match', async () => {
    render(<Rich />);
    combobox().focus();
    key('ArrowDown');
    key('e'); key('s'); expect(document.activeElement).toBe(opt('es'));
    await new Promise((r) => setTimeout(r, 550));
    // no label starts with "g": German is Deutsch's description
    key('g'); expect(document.activeElement).toBe(opt('de'));
    key('Escape');
    await new Promise((r) => setTimeout(r, 550));
    key('a');
    expect(combobox()).toHaveAttribute('aria-expanded', 'true');
    expect(document.activeElement).toBe(opt('ar'));
    // a disabled option is never a match
    await new Promise((r) => setTimeout(r, 550));
    key('f'); expect(document.activeElement).toBe(opt('ar'));
  });

  it('Tab closes the list and leaves the value; focus leaving the control closes it', () => {
    const onPick = vi.fn();
    render(<><Rich onPick={onPick} /><button type="button">after</button></>);
    combobox().focus();
    key('ArrowDown');
    key('ArrowDown');
    key('Tab');
    expect(combobox()).toHaveAttribute('aria-expanded', 'false');
    expect(onPick).not.toHaveBeenCalled();
    fireEvent.click(combobox());
    fireEvent.blur(opt('tr'), { relatedTarget: screen.getByRole('button', { name: 'after' }) });
    expect(combobox()).toHaveAttribute('aria-expanded', 'false');
  });

  it('searchable: matches the description and folds accents; Down enters the list, Up returns, Enter takes the first match', async () => {
    const onPick = vi.fn();
    const user = userEvent.setup();
    render(<Rich searchable onPick={onPick} />);
    await user.click(combobox());
    const box = screen.getByRole('textbox', { name: 'Search…' });
    await waitFor(() => expect(box).toHaveFocus());
    await user.type(box, 'turkce');
    expect(screen.getAllByRole('option').map((o) => o.getAttribute('data-value'))).toEqual(['tr']);
    await user.clear(box);
    await user.type(box, 'span');
    expect(screen.getAllByRole('option').map((o) => o.getAttribute('data-value'))).toEqual(['es']);
    await user.keyboard('{ArrowDown}');
    expect(opt('es')).toHaveFocus();
    await user.keyboard('{ArrowUp}');
    expect(box).toHaveFocus();
    await user.keyboard('{Enter}');
    expect(onPick).toHaveBeenCalledWith('es');
    expect(combobox()).toHaveFocus();
  });
});

describe('Select (custom list): floating and autoFocus', () => {
  it('floating hangs the list from the control instead of pushing the content down', () => {
    const { rerender } = render(<Rich floating />);
    fireEvent.click(combobox());
    const list = document.querySelector('[data-part="list"]') as HTMLElement;
    expect(list.className.split(/\s+/)).toEqual(expect.arrayContaining(['absolute', 'inset-x-0', 'top-full']));
    expect(list.parentElement!.className).toContain('relative');
    expect(list.parentElement).toBe(combobox().parentElement);
    rerender(<Rich />);
    const inFlow = document.querySelector('[data-part="list"]') as HTMLElement;
    expect(inFlow.className.split(/\s+/)).not.toContain('absolute');
  });

  it('floating opens upwards when there is little room below and more above, and caps its height to the room', () => {
    const rect = (top: number, height: number) => ({ top, bottom: top + height, left: 0, right: 300, width: 300, height, x: 0, y: top, toJSON: () => ({}) }) as DOMRect;
    const height = vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockReturnValue(288);
    const client = vi.spyOn(document.documentElement, 'clientHeight', 'get').mockReturnValue(600);
    const vv = Object.getOwnPropertyDescriptor(window, 'visualViewport');
    Object.defineProperty(window, 'visualViewport', { configurable: true, value: undefined });
    try {
      render(<Rich floating />);
      const box = vi.spyOn(combobox(), 'getBoundingClientRect');
      const list = () => document.querySelector('[data-part="list"]') as HTMLElement;

      box.mockReturnValue(rect(100, 38)); // 450 px below: fits
      fireEvent.click(combobox());
      expect(list()).toHaveAttribute('data-placement', 'bottom');
      expect(list().style.maxHeight).toBe('');
      key('Escape');

      box.mockReturnValue(rect(350, 38)); // 200 px below: stays below, capped
      fireEvent.click(combobox());
      expect(list()).toHaveAttribute('data-placement', 'bottom');
      expect(list().style.maxHeight).toBe('200px');
      key('Escape');

      box.mockReturnValue(rect(500, 38)); // 50 px below, 488 above: opens upwards, whole
      fireEvent.click(combobox());
      expect(list()).toHaveAttribute('data-placement', 'top');
      expect(list().style.maxHeight).toBe('');
      key('Escape');

      client.mockReturnValue(300);
      box.mockReturnValue(rect(200, 38)); // 50 below, 188 above: upwards, capped
      fireEvent.click(combobox());
      expect(list()).toHaveAttribute('data-placement', 'top');
      expect(list().style.maxHeight).toBe('188px');
    } finally {
      height.mockRestore();
      client.mockRestore();
      if (vv) Object.defineProperty(window, 'visualViewport', vv);
      else delete (window as unknown as { visualViewport?: unknown }).visualViewport;
    }
  });

  it('autoFocus focuses the custom control and marks it for an overlay\'s first focus; closing the Modal gives the focus back to its opener', async () => {
    function Host() {
      const [open, setOpen] = useState(false);
      return (
        <>
          <button type="button" onClick={() => setOpen(true)}>open</button>
          <Modal open={open} onClose={() => setOpen(false)} title="Dialog">
            <Rich floating autoFocus />
          </Modal>
        </>
      );
    }
    const user = userEvent.setup();
    render(<Host />);
    const opener = screen.getByRole('button', { name: 'open' });
    await user.click(opener);
    await waitFor(() => expect(combobox()).toHaveFocus());
    expect(combobox()).toHaveAttribute('data-autofocus');
    // Escape with the list open closes the list only; the next one closes the Modal and returns the focus
    await user.keyboard('{ArrowDown}');
    expect(opt('tr')).toHaveFocus();
    await user.keyboard('{Escape}');
    expect(combobox()).toHaveFocus();
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    await user.keyboard('{Escape}');
    await waitFor(() => expect(opener).toHaveFocus());
  });
});
