import type { AttributeScope } from '../types/device';

// What a device attribute's key and value may be, and how a value is written and read as text: shared by the table and its add drawer.

/** The key syntax every scope shares (NB `ATTRIBUTE_KEY`). */
export const ATTRIBUTE_KEY = /^[A-Za-z0-9_.-]{1,128}$/;
/** A shared key other than `cfg.*` can take a desired value, so `<key>.reason` must fit the device's 64-character key limit. */
export const SHARED_KEY_MAX = 57;
const RESERVED_PREFIXES = ['_', 'fw_', 'current_fw_'];
const RESERVED_SUFFIXES = ['.state', '.reason'];
/** Keys the device reports about itself, and the shared key the platform computes (NB `CLIENT_BOOKKEEPING_KEYS`, `COMPUTED_SHARED_KEYS`). */
const RESERVED_KEYS = new Set(['deleted', 'cfg_rejected', 'cfg_applied_ts', 'cfg_hash', 'attr_error', 'rpc_result', 'cert_not_after', 'time_quality']);
const COMPUTED_SHARED = new Set(['session_limits']);

/**
 * Why a key cannot be written by a person in this scope, in words, or null (the host's cloud-write rules, NB iot_device
 * `attributeKeyIssue`): the syntax, the keys the platform or the device own, `cfg.*` in Shared only, a shared key of at most 57.
 */
export function attributeKeyProblem(key: string, scope: Exclude<AttributeScope, 'CLIENT'>, m: { attribute: Record<string, string> }): string | null {
  if (!ATTRIBUTE_KEY.test(key)) return m.attribute.keyInvalid;
  if (RESERVED_KEYS.has(key) || RESERVED_PREFIXES.some((p) => key.startsWith(p)) || RESERVED_SUFFIXES.some((x) => key.endsWith(x))) return m.attribute.keyReserved;
  if (key.startsWith('cfg.')) return scope === 'SHARED' ? null : m.attribute.keyConfigShared;
  if (scope === 'SHARED') {
    if (COMPUTED_SHARED.has(key)) return m.attribute.keyReserved;
    if (key.length > SHARED_KEY_MAX) return m.attribute.keySharedTooLong;
  }
  return null;
}

/** The deepest a value may nest (NB `MAX_VALUE_DEPTH`, protocol 09 §1): a scalar is 0, `{"a":{"b":1}}` is 2. */
export const MAX_VALUE_DEPTH = 8;

/** JSON nesting depth of a value (a scalar is 0), as the host counts it; stops counting past `limit`. */
export function jsonDepth(value: unknown, limit = MAX_VALUE_DEPTH + 1): number {
  if (value === null || typeof value !== 'object') return 0;
  if (limit <= 0) return 1;
  let max = 0;
  for (const v of Array.isArray(value) ? value : Object.values(value as Record<string, unknown>)) {
    max = Math.max(max, jsonDepth(v, limit - 1));
    if (max >= limit) break;
  }
  return max + 1;
}

/** The JSON a value is edited as. */
export function valueToText(v: unknown): string {
  return JSON.stringify(v, null, typeof v === 'object' && v !== null ? 2 : 0) ?? '';
}

/**
 * Parses an edited value: JSON first (a number, true or false, "text" in quotes, an array or an object); any other text that is not
 * empty is taken as it is, as a string (`roof` = `"roof"`). Text that starts like JSON (`{`, `[` or `"`) but does not parse is refused,
 * so a broken object is never saved as a string; so are an empty value and `null`.
 */
export function parseValue(text: string): { ok: true; value: unknown } | { ok: false } {
  const trimmed = text.trim();
  if (!trimmed) return { ok: false };
  try {
    const value = JSON.parse(trimmed);
    return value === null ? { ok: false } : { ok: true, value };
  } catch {
    return /^[[{"]/.test(trimmed) ? { ok: false } : { ok: true, value: trimmed };
  }
}
