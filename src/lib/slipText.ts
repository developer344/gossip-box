import type { Slip } from './boxes';
import type { Translate } from './i18n';

/** What to show on a slip: one this box's key doesn't unlock, or one you reported, has no text to read. */
export function slipText(slip: Slip, hidden: string[], t: Translate): string {
  if (hidden.includes(slip.id)) return t('slip.hidden');
  return slip.text ?? `🔒 ${t('slip.locked')}`;
}

/** The most common first. */
export const sortCounts = (counts: Record<string, number>): [string, number][] =>
  Object.entries(counts).sort((a, b) => b[1] - a[1]);
