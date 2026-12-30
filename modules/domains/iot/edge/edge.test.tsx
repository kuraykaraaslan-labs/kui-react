import { describe, expect, it, vi } from 'vitest';
import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AttachToEdgeDialog } from './AttachToEdgeDialog';
import { createDemoEdgeAdapter, demoEdgeUnitRows, DEMO_EDGES } from './demo-edge';
import { DetachFromEdgeDialog } from './DetachFromEdgeDialog';
import { EdgeApiError } from './edge-adapter';
import { EdgeAttachAction } from './EdgeAttachAction';
import { EdgeConnectionBadge } from './EdgeConnectionBadge';
import { EdgeMoveProgress } from './EdgeMoveProgress';
import { EdgeUnitsTable } from './EdgeUnitsTable';
import { EDGE_MESSAGES, edgeMessagesFrom, flattenEdgeMessages } from './messages';
import { edgeErrorText } from './EdgeText';
import { isValidHost, minutesSeconds, parsePort, sortEdges, type EdgeMove } from './types';

const M = EDGE_MESSAGES;
const NOW = Date.UTC(2026, 11, 11, 9, 0, 0);
const MOVE: EdgeMove = {
  direction: 'attach', state: 'moving', edgeId: 'edge-1', edgeName: 'North tank Edge', host: 'edge-north.local', port: 8883,
  startedAt: NOW - 60_000, deadline: NOW + 240_000, edgeAccepted: true, endpointSent: true,
};

describe('Edge helpers', () => {
  it('accepts host names and IP addresses, refuses the rest', () => {
    for (const ok of ['edge-north.local', 'edge', '192.168.1.20', '10.0.0.1', 'fe80::1', '[2001:db8::2]', 'a.b-c.example.com']) expect(isValidHost(ok)).toBe(true);
    for (const bad of ['', ' ', '999.1.1.1', '1.2.3', '-edge.local', 'edge_1.local', 'edge..local', 'http://edge', 'edge:8883', 'a'.repeat(64)]) expect(isValidHost(bad)).toBe(false);
  });

  it('reads a port 1–65535 only', () => {
    expect(parsePort('8883')).toBe(8883);
    expect(parsePort(' 1 ')).toBe(1);
    expect(parsePort('65535')).toBe(65535);
    for (const bad of ['0', '65536', '-1', '88.3', 'abc', '']) expect(parsePort(bad)).toBeNull();
  });

  it('lists same-site Edges first, then by name; words time as m:ss', () => {
    expect(sortEdges(DEMO_EDGES).map((e) => e.id)).toEqual(['edge-1', 'edge-3', 'edge-2']);
    expect(minutesSeconds(187)).toBe('3:07');
    expect(minutesSeconds(-5)).toBe('0:00');
  });

  it('words a known refusal and builds every text from a host dictionary', () => {
    expect(edgeErrorText(M, new EdgeApiError('x', 409, 'device_offline'))).toBe(M.errors.device_offline);
    expect(edgeErrorText(M, new Error('boom'))).toContain('boom');
    expect(edgeMessagesFrom((k) => `T:${k}`).attach.submit).toBe('T:attach.submit');
    expect(Object.keys(flattenEdgeMessages()).length).toBeGreaterThan(60);
  });
});

describe('EdgeConnectionBadge', () => {
  it('says direct, via an Edge, and why the unit is offline when its Edge is', () => {
    const { rerender, container } = render(<EdgeConnectionBadge link={{ via: 'direct' }} />);
    expect(screen.getByText(M.badge.direct)).toBeTruthy();
    rerender(<EdgeConnectionBadge link={{ via: 'edge', edgeId: 'e', edgeName: 'North tank Edge', edgeOnline: true }} />);
    expect(screen.getByText('Via North tank Edge')).toBeTruthy();
    expect(screen.queryByText(M.badge.edgeOffline)).toBeNull();
    rerender(<EdgeConnectionBadge link={{ via: 'edge', edgeId: 'e', edgeName: 'North tank Edge', edgeOnline: false }} unitOnline={false} />);
    expect(screen.getByText(M.badge.edgeOffline)).toBeTruthy();
    expect(container.querySelector('[data-edge-offline]')).not.toBeNull();
  });
});

describe('AttachToEdgeDialog', () => {
  it('lists same-site first, prefills the address from the chosen Edge, follows the choice and submits the payload', async () => {
    const onSubmit = vi.fn().mockResolvedValue(undefined);
    render(<AttachToEdgeDialog open unitName="Tank level 4" edges={DEMO_EDGES} onSubmit={onSubmit} onCancel={() => {}} />);
    expect(screen.getByRole('dialog', { name: M.attach.title })).toBeTruthy();
    expect(screen.getByText('Unit Tank level 4 will reach the cloud through this device.')).toBeTruthy();
    const radios = screen.getAllByRole('radio') as HTMLInputElement[];
    expect(radios.map((r) => r.value)).toEqual(['edge-1', 'edge-3', 'edge-2']);
    expect(radios[0].checked).toBe(true);
    expect(screen.getByText('Same site as the unit · edge-north.local:8883 · 3 units attached')).toBeTruthy();
    expect(screen.getAllByText(M.attach.offline)).toHaveLength(1);
    expect(screen.getByText('Another site · Riverside pumping station · edge-pumps.local:8883 · 1 unit attached · Offline (you can still choose it)')).toBeTruthy();
    const host = screen.getByLabelText(new RegExp(M.attach.host)) as HTMLInputElement;
    const port = screen.getByLabelText(new RegExp(`^${M.attach.port}`)) as HTMLInputElement;
    expect(host.value).toBe('edge-north.local');
    expect(port.value).toBe('8883');
    expect(screen.getByText(/goes back to its previous connection by itself/).textContent).toContain('5 minutes');
    expect(screen.getByText("North tank Edge adds this unit's serial to its accept list.")).toBeTruthy();

    // an offline Edge can be chosen; the address and its own port follow
    await userEvent.click(radios[1]);
    expect(host.value).toBe('192.168.10.2');
    expect(port.value).toBe('18883');
    await userEvent.click(radios[2]);
    expect(host.value).toBe('edge-pumps.local');
    await userEvent.click(screen.getByRole('button', { name: 'Attach to Pump hall Edge' }));
    expect(onSubmit).toHaveBeenCalledWith({ edgeId: 'edge-2', host: 'edge-pumps.local', port: 8883 });
  });

  it('refuses a bad address or port and keeps an address the user typed', async () => {
    const onSubmit = vi.fn();
    render(<AttachToEdgeDialog open unitName="U" edges={DEMO_EDGES} confirmWindowSeconds={90} onSubmit={onSubmit} onCancel={() => {}} />);
    expect(screen.getByText(/90 seconds/)).toBeTruthy();
    const host = screen.getByLabelText(new RegExp(M.attach.host)) as HTMLInputElement;
    const port = screen.getByLabelText(new RegExp(`^${M.attach.port}`)) as HTMLInputElement;
    await userEvent.clear(host);
    await userEvent.type(host, 'edge_1.local');
    await userEvent.clear(port);
    await userEvent.type(port, '70000');
    await userEvent.click(screen.getByRole('button', { name: 'Attach to North tank Edge' }));
    expect(onSubmit).not.toHaveBeenCalled();
    expect(screen.getByText(M.attach.hostInvalid)).toBeTruthy();
    expect(screen.getByText(M.attach.portInvalid)).toBeTruthy();
    await userEvent.clear(host);
    expect(screen.getByText(M.attach.hostRequired)).toBeTruthy();
    await userEvent.type(host, '10.1.2.3');
    await userEvent.clear(port);
    await userEvent.type(port, '1883');
    await userEvent.click(screen.getAllByRole('radio')[1]);
    expect(host.value).toBe('10.1.2.3');
    await userEvent.click(screen.getByRole('button', { name: 'Attach to Office Edge' }));
    expect(onSubmit).toHaveBeenCalledWith({ edgeId: 'edge-3', host: '10.1.2.3', port: 1883 });
  });

  it('shows a refusal in words and stays open', async () => {
    const onSubmit = vi.fn().mockRejectedValue(new EdgeApiError('x', 409, 'device_offline'));
    render(<AttachToEdgeDialog open unitName="U" edges={DEMO_EDGES} onSubmit={onSubmit} onCancel={() => {}} />);
    await userEvent.click(screen.getByRole('button', { name: 'Attach to North tank Edge' }));
    expect(await screen.findByText(M.errors.device_offline)).toBeTruthy();
  });

  it('says when there is no site endpoint', () => {
    render(<AttachToEdgeDialog open unitName="U" edges={[]} onSubmit={() => {}} onCancel={() => {}} />);
    expect(screen.getByText(M.attach.noEdges)).toBeTruthy();
  });
});

describe('EdgeMoveProgress', () => {
  it('moving: steps, countdown and a labelled bar', () => {
    // the countdown runs on the real clock
    const now = Date.now();
    const move = { ...MOVE, startedAt: now - 60_000, deadline: now + 240_000 };
    const { container } = render(<EdgeMoveProgress move={move} unitName="Tank level 4" now={now} />);
    expect(screen.getByText('Moving Tank level 4 to North tank Edge')).toBeTruthy();
    for (const s of [M.progress.stepAccept, M.progress.stepEndpoint, M.progress.stepWaitEdge, M.progress.stepConfirmed]) expect(screen.getByText(s)).toBeTruthy();
    expect(screen.getByText(M.progress.stepCurrent)).toBeTruthy();
    const bar = screen.getByRole('progressbar');
    expect(bar.getAttribute('aria-valuenow')).toBe('20');
    expect(bar.getAttribute('aria-label')).toContain('5 minutes');
    expect(screen.getByRole('timer')).toBeTruthy();
    expect(container.querySelector('[data-edge-move="moving"]')).not.toBeNull();
  });

  it('attached: done, the new badge, and More offers Detach', async () => {
    const onClose = vi.fn();
    render(<EdgeMoveProgress move={{ ...MOVE, state: 'attached' }} unitName="Tank level 4" now={NOW} onClose={onClose} />);
    expect(screen.getByText('Tank level 4 is attached to North tank Edge')).toBeTruthy();
    expect(screen.getByText(/More now offers Detach/)).toBeTruthy();
    expect(screen.getByText('Via North tank Edge')).toBeTruthy();
    expect(screen.queryByRole('progressbar')).toBeNull();
    await userEvent.click(screen.getByRole('button', { name: M.common.close }));
    expect(onClose).toHaveBeenCalled();
  });

  it('reverted: back to direct, the checklist, Try again… and Close', async () => {
    const onTryAgain = vi.fn();
    render(<EdgeMoveProgress move={{ ...MOVE, state: 'reverted' }} unitName="Tank level 4" now={NOW} onTryAgain={onTryAgain} onClose={() => {}} />);
    expect(screen.getByText('Could not reach Tank level 4 through North tank Edge')).toBeTruthy();
    expect(screen.getByText(/the address edge-north.local resolves/)).toBeTruthy();
    expect(screen.getByText(/North tank Edge is online and on the same network/)).toBeTruthy();
    expect(screen.getByText(/port 8883 is open/)).toBeTruthy();
    expect(screen.getByText(M.badge.direct)).toBeTruthy();
    await userEvent.click(screen.getByRole('button', { name: M.progress.tryAgain }));
    expect(onTryAgain).toHaveBeenCalled();
    expect(screen.getByRole('button', { name: M.common.close })).toBeTruthy();
  });

  it('detach: moving back to direct, and a revert stays on the Edge', () => {
    const detach: EdgeMove = { direction: 'detach', state: 'moving', edgeId: 'edge-1', edgeName: 'North tank Edge', startedAt: NOW, deadline: NOW + 300_000, endpointSent: true };
    const { rerender } = render(<EdgeMoveProgress move={detach} unitName="U" now={NOW} />);
    expect(screen.getByText('Moving U back to direct')).toBeTruthy();
    expect(screen.getByText(M.progress.stepWaitDirect)).toBeTruthy();
    expect(screen.queryByText(M.progress.stepAccept)).toBeNull();
    rerender(<EdgeMoveProgress move={{ ...detach, state: 'reverted' }} unitName="U" now={NOW} />);
    expect(screen.getByText(/so it stays on North tank Edge/)).toBeTruthy();
    expect(screen.getByText('Via North tank Edge')).toBeTruthy();
    rerender(<EdgeMoveProgress move={{ ...detach, state: 'detached' }} unitName="U" now={NOW} />);
    expect(screen.getByText('U connects directly again')).toBeTruthy();
    expect(screen.getByText(M.badge.direct)).toBeTruthy();
  });
});

describe('EdgeUnitsTable', () => {
  it('shows each state, links the unit, and offers Detach… on a row that is not moving', async () => {
    const onDetach = vi.fn();
    render(<EdgeUnitsTable rows={demoEdgeUnitRows(NOW)} now={NOW} unitHref={(r) => `/units/${r.unitId}`} onDetach={onDetach} />);
    expect(screen.getByRole('link', { name: 'Tank level 1' }).getAttribute('href')).toBe('/units/u-1');
    expect(screen.getByText('RLTK-541-000183').className).toContain('font-mono');
    expect(screen.getByText(M.table.connected)).toBeTruthy();
    expect(screen.getByText('Moving · 3:07')).toBeTruthy();
    expect(screen.getByText(M.table.accepted)).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Detach Tank level 2' })).toBeNull();
    await userEvent.click(screen.getByRole('button', { name: 'Detach Inlet valve' }));
    expect(onDetach).toHaveBeenCalledWith(expect.objectContaining({ unitId: 'u-3' }));
  });

  it('has an empty state and no Detach… without the right', () => {
    render(<EdgeUnitsTable rows={[]} />);
    expect(screen.getByText(M.table.empty)).toBeTruthy();
    render(<EdgeUnitsTable rows={demoEdgeUnitRows(NOW)} now={NOW} />);
    expect(screen.queryByRole('button', { name: /Detach/ })).toBeNull();
  });
});

describe('DetachFromEdgeDialog', () => {
  it('explains the move and the trial, and confirms', async () => {
    const onConfirm = vi.fn().mockResolvedValue(undefined);
    render(<DetachFromEdgeDialog open unitName="Tank level 1" onConfirm={onConfirm} onCancel={() => {}} />);
    expect(screen.getByText('Detach Tank level 1?')).toBeTruthy();
    expect(screen.getByText(/needs its own internet access/)).toBeTruthy();
    expect(screen.getByText(/within 5 minutes, it stays on its site endpoint/)).toBeTruthy();
    await userEvent.click(screen.getByRole('button', { name: M.detach.confirm }));
    expect(onConfirm).toHaveBeenCalled();
  });
});

describe('EdgeAttachAction', () => {
  it('draws nothing without canAttach (hidden, not disabled)', async () => {
    const adapter = createDemoEdgeAdapter();
    const spy = vi.spyOn(adapter, 'getMove');
    const { container } = render(<EdgeAttachAction adapter={adapter} unitId="u" unitName="U" canAttach={false} />);
    await act(async () => { await new Promise((r) => setTimeout(r, 5)); });
    expect(container.innerHTML).toBe('');
    expect(spy).not.toHaveBeenCalled();
    // with other More entries, the menu stays without the Edge item
    render(<EdgeAttachAction adapter={adapter} unitId="u" unitName="U" canAttach={false} items={[{ id: 'rename', label: 'Rename…' }]} />);
    await userEvent.click(screen.getByRole('button', { name: M.action.more }));
    expect(screen.getByText('Rename…')).toBeTruthy();
    expect(screen.queryByText(M.action.attach)).toBeNull();
  });

  it('attaches through the demo adapter: dialog, progress, confirmed; then offers Detach', async () => {
    let t = NOW;
    const adapter = createDemoEdgeAdapter({ clock: () => t, comeBackMs: 4000 });
    const onChange = vi.fn();
    render(<EdgeAttachAction adapter={adapter} unitId="u" unitName="Tank level 4" canAttach pollMs={10} onChange={onChange} />);
    const more = await screen.findByRole('button', { name: M.action.more });
    await waitFor(() => expect(onChange).toHaveBeenCalled());
    await userEvent.click(more);
    await userEvent.click(await screen.findByText(M.action.attach));
    const submit = await screen.findByRole('button', { name: 'Attach to North tank Edge' });
    await userEvent.click(submit);
    // the move runs in the same drawer, as its Trial step
    const dialog = await screen.findByRole('dialog', { name: M.attach.title });
    expect(await within(dialog).findByText('Moving Tank level 4 to North tank Edge')).toBeTruthy();
    t = NOW + 5000;
    expect(await within(dialog).findByText('Tank level 4 is attached to North tank Edge')).toBeTruthy();
    expect(onChange).toHaveBeenLastCalledWith(expect.objectContaining({ link: expect.objectContaining({ via: 'edge', edgeId: 'edge-1' }) }));
    // the dialog's own X is called Close too: the card's button is the last one
    await userEvent.click(within(dialog).getAllByRole('button', { name: M.common.close }).at(-1)!);
    await userEvent.click(screen.getByRole('button', { name: M.action.more }));
    expect(await screen.findByText(M.action.detach)).toBeTruthy();
  });

  it('a revert offers Try again… with the last choice', async () => {
    let t = NOW;
    const adapter = createDemoEdgeAdapter({ clock: () => t, outcome: 'revert', windowSeconds: 60 });
    render(<EdgeAttachAction adapter={adapter} unitId="u" unitName="U" canAttach pollMs={10} />);
    await userEvent.click(await screen.findByRole('button', { name: M.action.more }));
    await userEvent.click(await screen.findByText(M.action.attach));
    await userEvent.click(await screen.findByRole('radio', { name: /Office Edge/ }));
    await userEvent.click(screen.getByRole('button', { name: 'Attach to Office Edge' }));
    await screen.findByText('Moving U to Office Edge');
    t = NOW + 61_000;
    await userEvent.click(await screen.findByRole('button', { name: M.progress.tryAgain }));
    const radio = (await screen.findByRole('radio', { name: /Office Edge/ })) as HTMLInputElement;
    expect(radio.checked).toBe(true);
    expect((screen.getByLabelText(new RegExp(M.attach.host)) as HTMLInputElement).value).toBe('192.168.10.2');
  });
});

describe('demo adapter', () => {
  it('runs attach, confirm, detach, and refuses a second move or a detach of a direct unit', async () => {
    let t = NOW;
    const a = createDemoEdgeAdapter({ clock: () => t, comeBackMs: 1000 });
    await expect(a.detach('u')).rejects.toMatchObject({ reason: 'not_attached' });
    await expect(a.attach('u', { edgeId: 'nope', host: 'h', port: 1 })).rejects.toMatchObject({ reason: 'edge_not_found' });
    const move = await a.attach('u', { edgeId: 'edge-1', host: 'edge-north.local', port: 8883 });
    expect(move).toMatchObject({ state: 'moving', deadline: NOW + 300_000, edgeAccepted: true, endpointSent: true });
    await expect(a.attach('u', { edgeId: 'edge-1', host: 'h', port: 1 })).rejects.toMatchObject({ reason: 'move_running' });
    t += 1000;
    expect(await a.getMove('u')).toMatchObject({ link: { via: 'edge', edgeId: 'edge-1' }, move: { state: 'attached' } });
    await a.detach('u');
    t += 1000;
    expect(await a.getMove('u')).toMatchObject({ link: { via: 'direct' }, move: { direction: 'detach', state: 'detached' } });
  });

  it('reverts when the window ends, and refuses an offline unit', async () => {
    let t = NOW;
    const a = createDemoEdgeAdapter({ clock: () => t, outcome: 'revert', windowSeconds: 10 });
    await a.attach('u', { edgeId: 'edge-1', host: 'h', port: 8883 });
    t += 9_999;
    expect((await a.getMove('u')).move?.state).toBe('moving');
    t += 1;
    expect(await a.getMove('u')).toMatchObject({ link: { via: 'direct' }, move: { state: 'reverted' } });
    await expect(createDemoEdgeAdapter({ offline: true }).attach('u', { edgeId: 'edge-1', host: 'h', port: 1 })).rejects.toMatchObject({ reason: 'device_offline' });
  });
});
