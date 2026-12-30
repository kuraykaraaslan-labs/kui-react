import { toCrmDate } from '../format';
import type { CrmConsentChannel, CrmConsentPurpose, CrmConsentRow } from '../types';

export const CRM_CONSENT_CHANNELS: CrmConsentChannel[] = ['email', 'sms', 'call', 'whatsapp'];
export const CRM_CONSENT_PURPOSES: CrmConsentPurpose[] = ['marketing', 'service'];

export type CrmConsentState = {
  channel: CrmConsentChannel;
  purpose: CrmConsentPurpose;
  /** The latest row, or null when nothing was ever recorded. */
  latest: CrmConsentRow | null;
};

/**
 * The state of every channel and purpose: the latest row of each (the ledger is append-only; a later row wins, and of
 * two rows at the same time the one given later in the list).
 */
export function consentState(
  rows: CrmConsentRow[],
  channels: CrmConsentChannel[] = CRM_CONSENT_CHANNELS,
  purposes: CrmConsentPurpose[] = CRM_CONSENT_PURPOSES,
): CrmConsentState[] {
  const out: CrmConsentState[] = [];
  for (const channel of channels) {
    for (const purpose of purposes) {
      let latest: CrmConsentRow | null = null;
      let latestAt = -Infinity;
      for (const row of rows) {
        if (row.channel !== channel || row.purpose !== purpose) continue;
        const at = toCrmDate(row.at)?.getTime() ?? -Infinity;
        if (at >= latestAt) { latest = row; latestAt = at; }
      }
      out.push({ channel, purpose, latest });
    }
  }
  return out;
}

/** Whether a channel may be used for a purpose now (no row = no). */
export function hasConsent(rows: CrmConsentRow[], channel: CrmConsentChannel, purpose: CrmConsentPurpose): boolean {
  return consentState(rows, [channel], [purpose])[0].latest?.granted === true;
}
