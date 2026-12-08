// What each person is allowed to see. This is where the privacy promises are kept:
//  * a slip's text is only sent once the host has pulled it
//  * reactions and guesses go out as counts, plus the person's own choice

import { guessingOn, unread } from './boxes.mjs';

function countBy(map) {
  const out = {};
  for (const v of Object.values(map)) out[v] = (out[v] ?? 0) + 1;
  return out;
}

function slipView(s, uid) {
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
export function boxView(box, uid) {
  const isMember = Boolean(box.members[uid]);
  const base = { id: box.id, name: box.name, code: box.code, isMember, locked: Boolean(box.locked) };
  if (!isMember) return base;
  const revealed = Object.values(box.slips)
    .filter((s) => s.revealed)
    .sort((a, b) => b.round - a.round || b.revealedAt - a.revealedAt)
    .map((s) => slipView(s, uid));
  const current = box.currentSlipId && box.slips[box.currentSlipId];
  return {
    ...base,
    hostId: box.hostId,
    round: box.round,
    status: box.status,
    guessing: guessingOn(box),
    pending: unread(box).length,
    currentSlip: current && current.revealed ? slipView(current, uid) : null,
    members: Object.entries(box.members).map(([id, m]) => ({ id, nickname: m.nickname })),
    revealed,
  };
}
