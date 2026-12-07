import type { LevelDecision, PartnerLevel } from '../types';

/** Index of a level key in the ordered list (lowest first), or -1. */
export function levelIndex(levels: readonly Pick<PartnerLevel, 'key'>[], key: string | undefined): number {
  if (!key) return -1;
  return levels.findIndex((l) => l.key === key);
}

/** The level a decision leads to from `currentKey` (levels ordered lowest first). Clamped at both ends. */
export function levelAfterDecision(
  levels: readonly Pick<PartnerLevel, 'key'>[],
  currentKey: string,
  decision: LevelDecision,
): string {
  const i = levelIndex(levels, currentKey);
  if (i < 0) return currentKey;
  const next = decision === 'up' ? i + 1 : decision === 'down' ? i - 1 : i;
  return levels[Math.max(0, Math.min(levels.length - 1, next))]?.key ?? currentKey;
}

/** The decision that leads from `currentKey` to `suggestedKey` (keep when unknown or equal). */
export function decisionForSuggestion(
  levels: readonly Pick<PartnerLevel, 'key'>[],
  currentKey: string,
  suggestedKey: string | undefined,
): LevelDecision {
  const from = levelIndex(levels, currentKey);
  const to = levelIndex(levels, suggestedKey);
  if (from < 0 || to < 0 || from === to) return 'keep';
  return to > from ? 'up' : 'down';
}
