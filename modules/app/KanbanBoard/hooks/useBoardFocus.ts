'use client';
import { useRef } from 'react';
import type { CardId, ColumnId } from '../types';

/**
 * Keeps keyboard focus on what was acted on. A moved card, a folded column and a closed form are drawn anew, which drops
 * focus; each of these puts it back after React has drawn the change.
 */
export function useBoardFocus() {
  const rootRef = useRef<HTMLDivElement>(null);

  /** The first of these parts that is in the column (or on the board, without a column). */
  function focusPart(columnId: ColumnId | null, ...parts: string[]) {
    requestAnimationFrame(() => {
      const scope = columnId === null
        ? rootRef.current
        : rootRef.current?.querySelector(`[data-column-id="${CSS.escape(columnId)}"]`);
      for (const part of parts) {
        const el = scope?.querySelector<HTMLElement>(`[data-part="${part}"]`);
        if (el) {
          el.focus();
          return;
        }
      }
    });
  }

  /** The card, or the strip that holds it when its column is folded. */
  function focusCard(cardId: CardId, columnId: ColumnId) {
    requestAnimationFrame(() => {
      const el = rootRef.current?.querySelector<HTMLElement>(`[data-card-id="${CSS.escape(cardId)}"]`);
      if (el) el.focus();
      else focusPart(columnId, 'column-unfold', 'column-header');
    });
  }

  return { rootRef, focusPart, focusCard };
}
