import { describe, expect, it } from 'vitest';
import { dueState, formatMoneyList, hoursUntil, sumByCurrency } from './format';
import { isRotting, pipelineTotals, weightedForecast } from './pipeline/pipeline';
import { defaultMergeChoice, mergeConflicts, mergePreview } from './merge/merge';
import { describeSegment, matchesSegment, validateSegment } from './segment/segment';
import { consentState, hasConsent } from './consent/consent';
import { leadSla } from './lead/LeadCard';
import { smsParts } from './activity/ActivityComposer';
import type { CrmConsentRow, CrmDeal, CrmLead, CrmMergeField, CrmSegment, CrmSegmentField, CrmStage } from './types';

const stages: CrmStage[] = [
  { id: 'new', name: 'New', probability: 10, rottingDays: 7 },
  { id: 'proposal', name: 'Proposal', probability: 50 },
  { id: 'won', name: 'Won', probability: 100, kind: 'won' },
];
const deals: CrmDeal[] = [
  { id: 'd1', title: 'A', stageId: 'new', value: { amount: 1000, currency: 'EUR' }, idleDays: 9 },
  { id: 'd2', title: 'B', stageId: 'new', value: { amount: 500, currency: 'USD' } },
  { id: 'd3', title: 'C', stageId: 'proposal', value: { amount: 2000, currency: 'EUR' } },
  { id: 'd4', title: 'D', stageId: 'won', value: { amount: 4000, currency: 'EUR' } },
];

describe('money and dates', () => {
  it('sums per currency and never across currencies', () => {
    expect(sumByCurrency([{ amount: 1, currency: 'EUR' }, { amount: 2, currency: 'USD' }, { amount: 3, currency: 'EUR' }])).toEqual([
      { currency: 'EUR', amount: 4 },
      { currency: 'USD', amount: 2 },
    ]);
    expect(formatMoneyList([], 'en-US', '—')).toBe('—');
    expect(formatMoneyList([{ amount: 1500, currency: 'EUR' }, { amount: 20, currency: 'USD' }])).toBe('€1,500 · $20');
  });

  it('places a due time as overdue, today, upcoming or done against the server now', () => {
    const now = '2026-12-20T10:00:00Z';
    expect(dueState('2026-12-20T09:00:00Z', now, null, 'UTC')).toBe('overdue');
    expect(dueState('2026-12-20T18:00:00Z', now, null, 'UTC')).toBe('today');
    expect(dueState('2026-12-21T09:00:00Z', now, null, 'UTC')).toBe('upcoming');
    expect(dueState('2026-12-19T09:00:00Z', now, '2026-12-19T10:00:00Z', 'UTC')).toBe('done');
    expect(hoursUntil('2026-12-20T13:00:00Z', now)).toBe(3);
  });
});

describe('pipeline', () => {
  it('totals and weights each stage per currency', () => {
    const t = pipelineTotals(stages, deals);
    expect(t[0]).toEqual({
      stageId: 'new',
      count: 2,
      total: [{ currency: 'EUR', amount: 1000 }, { currency: 'USD', amount: 500 }],
      weighted: [{ currency: 'EUR', amount: 100 }, { currency: 'USD', amount: 50 }],
    });
    expect(t[1].weighted).toEqual([{ currency: 'EUR', amount: 1000 }]);
  });

  it('forecasts open stages only and marks idle deals', () => {
    expect(weightedForecast(stages, deals)).toEqual([{ currency: 'EUR', amount: 1100 }, { currency: 'USD', amount: 50 }]);
    expect(isRotting(deals[0], stages[0])).toBe(true);
    expect(isRotting(deals[1], stages[0])).toBe(false);
    expect(isRotting({ ...deals[3], idleDays: 99 }, { ...stages[2], rottingDays: 1 })).toBe(false);
  });
});

describe('merge', () => {
  const fields: CrmMergeField[] = [
    { key: 'name', label: 'Name', left: 'Ayla Demir', right: 'Ayla Demir' },
    { key: 'email', label: 'E-mail', left: 'ayla@example.com', right: 'a.demir@example.org' },
    { key: 'phone', label: 'Mobile', left: null, right: '+90 555 000 0000' },
  ];

  it('keeps the survivor’s values and fills its gaps from the other record', () => {
    const choice = defaultMergeChoice(fields, 'left');
    expect(choice).toEqual({ name: 'left', email: 'left', phone: 'right' });
    expect(mergePreview(fields, { ...choice, email: 'right' })).toEqual({
      name: 'Ayla Demir', email: 'a.demir@example.org', phone: '+90 555 000 0000',
    });
    expect(mergeConflicts(fields).map((f) => f.key)).toEqual(['email']);
  });
});

describe('segments', () => {
  const fields: CrmSegmentField[] = [
    { key: 'country', label: 'Country', type: 'choice', options: [{ value: 'NL', label: 'Netherlands' }, { value: 'TR', label: 'Türkiye' }] },
    { key: 'orders', label: 'Orders', type: 'number' },
    { key: 'lastOrder', label: 'Last order', type: 'date' },
    { key: 'tags', label: 'Tag', type: 'text' },
    { key: 'marketing', label: 'E-mail marketing', type: 'boolean' },
  ];
  const segment: CrmSegment = {
    join: 'or',
    groups: [
      { id: 'g1', join: 'and', conditions: [
        { id: 'c1', field: 'country', operator: 'is', value: 'NL' },
        { id: 'c2', field: 'orders', operator: 'gt', value: '2' },
      ] },
      { id: 'g2', join: 'and', conditions: [{ id: 'c3', field: 'tags', operator: 'is', value: 'VIP' }] },
    ],
  };

  it('describes the segment in words', () => {
    expect(describeSegment(segment, fields)).toBe('(Country is Netherlands and Orders is more than 2) or Tag is VIP');
  });

  it('matches and / or rows and groups', () => {
    expect(matchesSegment(segment, fields, { country: 'NL', orders: 3 })).toBe(true);
    expect(matchesSegment(segment, fields, { country: 'NL', orders: 1 })).toBe(false);
    expect(matchesSegment(segment, fields, { country: 'TR', tags: ['VIP', 'Gateway'] })).toBe(true);
    const anyRow: CrmSegment = { ...segment, groups: [{ ...segment.groups[0], join: 'or' }] };
    expect(matchesSegment(anyRow, fields, { country: 'TR', orders: 5 })).toBe(true);
    const recent: CrmSegment = { join: 'and', groups: [{ id: 'g', join: 'and', conditions: [{ id: 'c', field: 'lastOrder', operator: 'in_last_days', value: '30' }] }] };
    const now = Date.parse('2026-12-20T00:00:00Z');
    expect(matchesSegment(recent, fields, { lastOrder: '2026-12-01' }, now)).toBe(true);
    expect(matchesSegment(recent, fields, { lastOrder: '2026-10-01' }, now)).toBe(false);
  });

  it('reports missing and malformed values, and operators a field does not take', () => {
    const bad: CrmSegment = {
      join: 'and',
      groups: [{ id: 'g', join: 'and', conditions: [
        { id: 'a', field: 'country', operator: 'is', value: '' },
        { id: 'b', field: 'orders', operator: 'gt', value: 'many' },
        { id: 'c', field: 'lastOrder', operator: 'before', value: '20.12.2026' },
        { id: 'd', field: 'orders', operator: 'contains', value: '1' },
        { id: 'e', field: 'nope', operator: 'is', value: 'x' },
        { id: 'f', field: 'marketing', operator: 'is_true', value: '' },
      ] }],
    };
    expect(validateSegment(bad, fields)).toEqual({ a: 'value', b: 'number', c: 'date', d: 'operator', e: 'field' });
  });
});

describe('consent ledger', () => {
  const rows: CrmConsentRow[] = [
    { id: '1', channel: 'email', purpose: 'marketing', granted: true, source: 'newsletter', at: '2026-01-02T10:00:00Z' },
    { id: '2', channel: 'email', purpose: 'marketing', granted: false, source: 'unsubscribe', at: '2026-06-01T10:00:00Z' },
    { id: '3', channel: 'sms', purpose: 'service', granted: true, source: 'checkout', at: '2026-03-01T10:00:00Z' },
  ];

  it('takes the latest row per channel and purpose as the state', () => {
    const state = consentState(rows);
    expect(state.find((s) => s.channel === 'email' && s.purpose === 'marketing')?.latest?.id).toBe('2');
    expect(state.find((s) => s.channel === 'call' && s.purpose === 'marketing')?.latest).toBeNull();
    expect(hasConsent(rows, 'email', 'marketing')).toBe(false);
    expect(hasConsent(rows, 'sms', 'service')).toBe(true);
  });

  it('keeps WhatsApp apart from SMS: a yes to one is not a yes to the other', () => {
    expect(consentState(rows).filter((s) => s.channel === 'whatsapp').map((s) => s.purpose)).toEqual(['marketing', 'service']);
    expect(hasConsent(rows, 'whatsapp', 'service')).toBe(false);
    const withWhatsapp: CrmConsentRow[] = [...rows, { id: '4', channel: 'whatsapp', purpose: 'marketing', granted: true, source: 'staff', at: '2026-04-01T10:00:00Z' }];
    expect(hasConsent(withWhatsapp, 'whatsapp', 'marketing')).toBe(true);
    expect(hasConsent(withWhatsapp, 'sms', 'marketing')).toBe(false);
  });
});

describe('lead SLA and SMS parts', () => {
  const lead: CrmLead = { id: 'l', name: 'X', source: 'Contact form', status: 'new', createdAt: '2026-12-20T08:00:00Z', slaDueAt: '2026-12-20T12:00:00Z' };

  it('reads the first-response SLA', () => {
    expect(leadSla(lead, '2026-12-20T10:00:00Z')).toEqual({ state: 'due', hours: 2 });
    expect(leadSla(lead, '2026-12-20T15:00:00Z')).toEqual({ state: 'missed', hours: 3 });
    expect(leadSla({ ...lead, firstResponseAt: '2026-12-20T09:00:00Z' }, '2026-12-20T15:00:00Z').state).toBe('met');
    expect(leadSla({ ...lead, status: 'spam' }, '2026-12-20T15:00:00Z').state).toBe('none');
  });

  it('counts SMS parts (GSM-7 and Unicode)', () => {
    expect(smsParts('')).toBe(0);
    expect(smsParts('a'.repeat(160))).toBe(1);
    expect(smsParts('a'.repeat(161))).toBe(2);
    expect(smsParts('ş'.repeat(70))).toBe(1);
    expect(smsParts('ş'.repeat(71))).toBe(2);
  });
});
