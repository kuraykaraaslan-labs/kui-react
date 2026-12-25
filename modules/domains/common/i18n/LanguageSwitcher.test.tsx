import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent, within } from '@testing-library/react';
import { LanguageSwitcher } from './LanguageSwitcher';
import type { AppLanguage } from '../I18nTypes';

const LANGS = ['en', 'tr', 'de', 'fr', 'ar'] as AppLanguage[];

describe('LanguageSwitcher', () => {
  it('is the flag dropdown by default: no dialog trigger', () => {
    render(<LanguageSwitcher value={'en' as AppLanguage} languages={LANGS} />);
    expect(document.querySelector('[aria-haspopup="dialog"]')).toBeNull();
  });

  it('presentation="modal" hands the languages and their flags to the LocaleSwitcher dialog; Continue reports the choice', () => {
    const onChange = vi.fn();
    render(<LanguageSwitcher presentation="modal" value={'tr' as AppLanguage} languages={LANGS} onChange={onChange} />);
    const trigger = document.querySelector('[aria-haspopup="dialog"]') as HTMLButtonElement;
    expect(trigger).toHaveAttribute('aria-expanded', 'false');
    // the current language's flag stands on the trigger
    expect(trigger.querySelector('[data-part="flag"] svg')).not.toBeNull();
    expect(screen.queryByRole('dialog')).toBeNull();

    fireEvent.click(trigger);
    const dialog = screen.getByRole('dialog');
    expect(dialog).toHaveAccessibleName('Choose a language');
    const combo = within(dialog).getByRole('combobox', { name: 'Language' });
    expect(combo.querySelector('[data-part="icon"] svg')).not.toBeNull();
    fireEvent.click(combo);
    const options = [...dialog.querySelectorAll<HTMLElement>('[role="option"]')];
    expect(options.map((o) => o.getAttribute('data-value'))).toEqual(LANGS);
    expect(dialog.querySelector('[role="option"][data-value="tr"]')).toHaveAttribute('aria-selected', 'true');
    // every row has this component's flag as its leading visual, at the LocaleSwitcher's flag size
    for (const o of options) expect(o.querySelector('[data-part="icon"] svg')!.getAttribute('class')).toContain('w-6');
    // five languages: no search box
    expect(within(dialog).queryByRole('textbox')).toBeNull();

    fireEvent.click(dialog.querySelector('[role="option"][data-value="de"]')!);
    expect(onChange).not.toHaveBeenCalled();
    fireEvent.click(dialog.querySelector('[data-part="continue"]')!);
    expect(onChange).toHaveBeenCalledWith('de');
    expect(trigger).toHaveAttribute('aria-expanded', 'false');
  });

  it('uncontrolled: the language continued to becomes the trigger\'s', () => {
    render(<LanguageSwitcher presentation="modal" languages={LANGS} />);
    const trigger = document.querySelector('[aria-haspopup="dialog"]') as HTMLButtonElement;
    fireEvent.click(trigger);
    const dialog = screen.getByRole('dialog');
    fireEvent.click(within(dialog).getByRole('combobox'));
    fireEvent.click(dialog.querySelector('[role="option"][data-value="fr"]')!);
    fireEvent.click(dialog.querySelector('[data-part="continue"]')!);
    const name = trigger.querySelector('[lang]')!;
    expect(name).toHaveAttribute('lang', 'fr');
  });
});
