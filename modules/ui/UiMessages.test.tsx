import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { UiMessagesProvider } from './UiMessages';
import { Input } from './Input';
import { Label } from './Label';
import { Select } from './Select';
import { Textarea } from './Textarea';

afterEach(cleanup);

describe('UiMessagesProvider (automation e2e E20, IoT I2)', () => {
  it('stays English without a provider', () => {
    render(<Input id="a" label="Name" required />);
    expect(screen.getByText('(required)')).toBeInTheDocument();
  });

  it('translates the words every form primitive writes itself', () => {
    render(
      <UiMessagesProvider messages={{ required: '(zorunlu)', showPassword: 'Parolayı göster', increment: 'Artır', decrement: 'Azalt' }}>
        <Label htmlFor="x" required>Ad</Label>
        <Input id="p" label="Parola" type="password" />
        <Input id="n" label="Sayı" type="number" />
        <Textarea id="t" label="Not" required />
        <Select id="s" label="Seçim" required options={[{ value: 'a', label: 'A' }]} />
      </UiMessagesProvider>,
    );
    expect(screen.queryByText('(required)')).toBeNull();
    expect(screen.getAllByText('(zorunlu)')).toHaveLength(3);
    expect(screen.getByRole('button', { name: 'Parolayı göster' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Artır' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Azalt' })).toBeInTheDocument();
  });

  it('a component\'s own messages still win', () => {
    render(
      <UiMessagesProvider messages={{ required: '(zorunlu)' }}>
        <Select id="s" label="Seçim" required options={[{ value: 'a', label: 'A' }]} messages={{ required: '(gerekli)' }} />
      </UiMessagesProvider>,
    );
    expect(screen.getByText('(gerekli)')).toBeInTheDocument();
  });
});

describe('UiMessagesProvider across copies of the kit', () => {
  it('shares one context through a global key, so one provider covers every copy', async () => {
    const { vi } = await import('vitest');
    vi.resetModules();
    // a second, separate instance of the module, as a second bundled copy of the kit would be
    const copy = await import('./UiMessages');
    const Probe = () => <span>{copy.useUiMessages().required}</span>;
    render(<UiMessagesProvider messages={{ required: '(zorunlu)' }}><Probe /></UiMessagesProvider>);
    expect(screen.getByText('(zorunlu)')).toBeInTheDocument();
  });
});
