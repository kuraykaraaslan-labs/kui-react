import { describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ImportWizard } from './ImportWizard';
import { createDemoImportAdapter, DEMO_IMPORT_TARGETS } from './demo-import';
import { ImportApiError, type ImportAdapter, type ImportJob } from './types';
import { detectDelimiter, guessMapping, parseCsvPreview, templateCsv } from './csv';
import { IMPORT_WIZARD_MESSAGES as M, flattenImportWizardMessages, importWizardMessagesFrom } from './messages';

const csv = (text: string, name = 'devices.csv') => new File([text], name, { type: 'text/csv' });

async function upload(text: string, target = 'iot_devices') {
  await userEvent.selectOptions(await screen.findByLabelText(M.file.target), target);
  const input = document.getElementById('import-file') as HTMLInputElement;
  await userEvent.upload(input, csv(text));
  await waitFor(() => expect(screen.getByRole('button', { name: M.common.next }).hasAttribute('disabled')).toBe(false));
  await userEvent.click(screen.getByRole('button', { name: M.common.next }));
}

describe('ImportWizard csv helpers', () => {
  it('detects the delimiter outside quotes and reads quoted cells', () => {
    expect(detectDelimiter('a;b;"c,d"\n1;2;3')).toBe(';');
    expect(detectDelimiter('a\tb\n')).toBe('\t');
    expect(parseCsvPreview('name,note\r\n"pump, north","said ""hi""\nthen"\r\nx,y', ',')).toEqual([['name', 'note'], ['pump, north', 'said "hi"\nthen'], ['x', 'y']]);
  });
  it('guesses the mapping from names and labels, takes prefixed columns as they are, and writes a safe template', () => {
    expect(guessMapping(['Device name', 'serial', 'attr:floor', 'other'], [{ name: 'name', label: 'Device name' }, { name: 'serial', label: 'Serial' }], ['attr:']))
      .toEqual({ 'Device name': 'name', serial: 'serial', 'attr:floor': 'attr:floor' });
    expect(templateCsv([{ name: 'name', example: '=SUM(A1)' }, { name: 'note', example: 'a,b' }])).toBe('name,note\r\n\'=SUM(A1),"a,b"\r\n');
  });
  it('builds every text from a host dictionary', () => {
    expect(Object.keys(flattenImportWizardMessages()).length).toBeGreaterThan(80);
    expect(importWizardMessagesFrom((k) => `T:${k}`).check.import).toBe('T:check.import');
  });
});

describe('ImportWizard', () => {
  it('maps, checks every row with the problems in words, imports through the ConfirmDialog, downloads once and undoes', async () => {
    const onDownload = vi.fn();
    const onChanged = vi.fn();
    render(<ImportWizard adapter={createDemoImportAdapter({ delayMs: 0, onDownload })} onChanged={onChanged} />);
    await upload('Device name,serial,attr:floor\npump-1,SN1,2\n,SN2,3\npump-1,SN3,1\npump-4,SN4,0\n');
    expect((screen.getByLabelText(/^Device name/) as HTMLSelectElement).value).toBe('Device name');
    expect(screen.getAllByText('attr:floor').length).toBeGreaterThan(0);
    await userEvent.click(screen.getByRole('button', { name: M.columns.check }));
    expect(await screen.findByText('Device name is empty. Every row needs one.')).toBeTruthy();
    expect(screen.getByText('"pump-1" appears earlier in this file. Each one may appear once.')).toBeTruthy();
    await userEvent.click(screen.getByRole('button', { name: 'Import 2 rows' }));
    const confirm = (await screen.findAllByRole('dialog')).at(-1)!;
    expect(within(confirm).getByText(/You can undo this import afterwards/)).toBeTruthy();
    await userEvent.click(within(confirm).getByRole('button', { name: 'Import 2 rows' }));
    expect(await screen.findByText(M.result.done)).toBeTruthy();
    await userEvent.click(screen.getByRole('button', { name: 'Download the credentials' }));
    expect(await screen.findByText(M.result.followUpDone)).toBeTruthy();
    expect(onDownload).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('button', { name: 'Download the credentials' })).toBeNull();
    await userEvent.click(screen.getByRole('button', { name: M.result.undo }));
    const undo = (await screen.findAllByRole('dialog')).at(-1)!;
    await userEvent.click(within(undo).getByRole('button', { name: M.result.undo }));
    expect(await screen.findByText(M.result.undone)).toBeTruthy();
    expect(onChanged.mock.calls.map((c) => c[0].status)).toEqual(['AWAITING_REVIEW', 'COMPLETED', 'UNDONE']);
  });

  it('does not check before every required field has a column, and offers no undo for a target that cannot', async () => {
    render(<ImportWizard adapter={createDemoImportAdapter({ delayMs: 0 })} />);
    await upload('mail,first\na@example.com,Ayşe\n', 'contact');
    expect(screen.getByText(/Pick a column for every required field: Email/)).toBeTruthy();
    expect(screen.getByRole('button', { name: M.columns.check }).hasAttribute('disabled')).toBe(true);
    await userEvent.selectOptions(screen.getByLabelText(/^Email/), 'mail');
    await userEvent.click(screen.getByRole('button', { name: M.columns.check }));
    await userEvent.click(await screen.findByRole('button', { name: 'Import 1 rows' }));
    const confirm = (await screen.findAllByRole('dialog')).at(-1)!;
    expect(within(confirm).getByText(/This import cannot be undone/)).toBeTruthy();
    await userEvent.click(within(confirm).getByRole('button', { name: 'Import 1 rows' }));
    expect(await screen.findByText(M.result.done)).toBeTruthy();
    expect(screen.queryByRole('button', { name: M.result.undo })).toBeNull();
  });
});

describe('ImportWizard: what the viewer may do', () => {
  const job = (over: Partial<ImportJob>): ImportJob => ({
    importJobId: 'job-9', name: 'devices.csv', targetKey: 'iot_devices', status: 'AWAITING_REVIEW', mode: 'DRY_RUN',
    totalRows: 3, createdRows: 0, updatedRows: 0, skippedRows: 0, failedRows: 1, createdAt: new Date().toISOString(), ...over,
  });
  const adapter = (over: Partial<ImportAdapter> = {}): ImportAdapter => ({
    ...createDemoImportAdapter({ delayMs: 0 }),
    problems: async () => ({ rows: [{ rowNumber: 2, field: 'name', code: 'required', message: 'Device name is empty. Every row needs one.' }], total: 1 }),
    ...over,
  });

  it('a reader opening a checked import sees its problems, but no Import and no new file', async () => {
    render(<ImportWizard adapter={adapter()} job={job({})} canRun={false} canApply={false} />);
    expect(await screen.findByText('Device name is empty. Every row needs one.')).toBeTruthy();
    expect(screen.getByText(M.check.applyNotAllowed)).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Import 2 rows' })).toBeNull();
    expect(screen.queryByRole('button', { name: M.check.another })).toBeNull();
  });

  it('a reader opening a finished import gets no Undo and no "Start another import"; a reader opening the wizard gets no File step', async () => {
    const { unmount } = render(<ImportWizard adapter={adapter()} job={job({ status: 'COMPLETED', mode: 'APPLY', createdRows: 2 })} canRun={false} canApply={false} />);
    expect(await screen.findByText(M.result.done)).toBeTruthy();
    await waitFor(() => expect(screen.queryByRole('button', { name: M.result.undo })).toBeNull());
    expect(screen.queryByRole('button', { name: M.result.start })).toBeNull();
    unmount();
    render(<ImportWizard adapter={adapter()} canRun={false} />);
    expect(screen.getByText(M.file.notAllowed)).toBeTruthy();
    expect(document.getElementById('import-file')).toBeNull();
  });

  it('offers Undo for a finished import and for one that stopped while writing, never for a check that stopped', async () => {
    const { unmount } = render(<ImportWizard adapter={adapter()} job={job({ status: 'FAILED', mode: 'DRY_RUN' })} />);
    expect(await screen.findByText(M.result.checkFailed)).toBeTruthy();
    expect(screen.queryByRole('button', { name: M.result.undo })).toBeNull();
    unmount();
    render(<ImportWizard adapter={adapter()} job={job({ status: 'FAILED', mode: 'APPLY', createdRows: 1 })} />);
    expect(await screen.findByText(M.result.failed)).toBeTruthy();
    expect(await screen.findByRole('button', { name: M.result.undo })).toBeTruthy();
  });

  it('marks a target the viewer may not write and goes no further with it', async () => {
    const targets = DEMO_IMPORT_TARGETS.map((t) => (t.key === 'contact' ? { ...t, writable: false } : t));
    render(<ImportWizard adapter={adapter({ targets: async () => targets })} />);
    const picker = await screen.findByLabelText(M.file.target);
    expect(within(picker).getByRole('option', { name: 'Contacts (not allowed for you)' })).toBeTruthy();
    await userEvent.selectOptions(picker, 'contact');
    expect(screen.getByText(/You may not import into Contacts/)).toBeTruthy();
    await userEvent.upload(document.getElementById('import-file') as HTMLInputElement, csv('email\na@example.com\n'));
    await screen.findByText('1 rows found.');
    expect(screen.getByRole('button', { name: M.common.next }).hasAttribute('disabled')).toBe(true);
  });

  it('says how many rows with a problem the table leaves out', async () => {
    render(<ImportWizard adapter={adapter({ problems: async () => ({ rows: [{ rowNumber: 2, field: 'name', code: 'required', message: 'x' }, { rowNumber: 2, field: 'serial', code: 'required', message: 'y' }], total: 3000 }) })} job={job({ failedRows: 3000, totalRows: 3001 })} />);
    expect(await screen.findByText('Showing the problems of the first 1 of 3000 rows with a problem. Fix them and check the file again to see the rest.')).toBeTruthy();
  });

  it('shows a refusal in the viewer\'s words by its reason, its placeholders filled from the details', async () => {
    const messages = { errors: { mapping_required: 'Zorunlu alanlar: {fields}.' } };
    render(<ImportWizard messages={messages} adapter={adapter({ dryRun: async () => { throw new ImportApiError('Every required field must be mapped to a column: email', 422, { reason: 'mapping_required', fields: 'email' }); } })} />);
    await upload('email\na@example.com\n', 'contact');
    await userEvent.click(screen.getByRole('button', { name: M.columns.check }));
    expect(await screen.findByText('Zorunlu alanlar: email.')).toBeTruthy();
  });
});
