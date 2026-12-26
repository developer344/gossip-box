// What each person is allowed to see. This is where the privacy promises are kept:
//  * a slip's text is only sent once the host has pulled it
//  * reactions and guesses go out as counts, plus the person's own choice

import { guessingOn, unread } from './boxes.ts';
import type { Box, Slip } from './types.ts';

function countBy(map: Record<string, string>): Record<string, number> {
  const out: Record<string, number> = {};
  for (const v of Object.values(map)) out[v] = (out[v] ?? 0) + 1;
  return out;
}

function slipView(s: Slip, uid: string) {
  return {
    id: s.id,
    text: s.text,
    round: s.round,
    revealedAt: s.revealedAt,
    reactionCounts: countBy(s.reactions),
    myReaction: s.reactions[uid] ?? null,
    guessCounts: countBy(s.guesses),
    myGuess: s.guesses[uid] ?? null,
  };
}

/** What one particular person is allowed to see of a box. */
export function boxView(box: Box, uid: string | null) {
  const base = { id: box.id, name: box.name, code: box.code, locked: Boolean(box.locked) };
  if (!uid || !box.members[uid]) return { ...base, isMember: false };
  const revealed = Object.values(box.slips)
    .filter((s) => s.revealed)
    .sort((a, b) => b.round - a.round || (b.revealedAt ?? 0) - (a.revealedAt ?? 0))
    .map((s) => slipView(s, uid));
  const current = box.currentSlipId ? box.slips[box.currentSlipId] : undefined;
  return {
    ...base,
    isMember: true,
    hostId: box.hostId,
    round: box.round,
    status: box.status,
    guessing: guessingOn(box),
    ...(box.hostId === uid && { banned: Object.entries(box.banned ?? {}).map(([id, nickname]) => ({ id, nickname })) }),
    pending: unread(box).length,
    currentSlip: current?.revealed ? slipView(current, uid) : null,
    members: Object.entries(box.members).map(([id, m]) => ({ id, nickname: m.nickname })),
    revealed,
  };
}
