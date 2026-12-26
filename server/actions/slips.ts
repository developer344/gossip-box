// The game itself: dropping slips, opening the box, pulling slips out, reacting and guessing.

import { getBox, guessingOn, requireHost, requireMember, unread } from '../boxes.ts';
import { MAX_SEALED_SLIP, MAX_SLIPS_PER_ROUND, REACTIONS } from '../config.ts';
import { newId, randomIndex } from '../ids.ts';
import type { ActionResult, KnownClient, Message, Slip } from '../types.ts';
import { fail, sealedText } from '../validate.ts';

export function drop(c: KnownClient, { boxId, text }: Message): ActionResult {
  const box = getBox(boxId);
  requireMember(box, c.uid);
  if (box.status !== 'collecting') fail('The box is being read right now. Wait for the next round.');
  if (unread(box).length >= MAX_SLIPS_PER_ROUND) fail('This box is full!');
  const id = newId();
  // No author and no time are stored. On purpose.
  const slip: Slip = {
    id,
    text: sealedText(text, MAX_SEALED_SLIP),
    round: box.round,
    revealed: false,
    revealedAt: null,
    reactions: {},
    guesses: {},
  };
  // Kept in order of their random ids, so the order they were dropped in isn't recorded either.
  box.slips = Object.fromEntries(Object.entries({ ...box.slips, [id]: slip }).sort(([a], [b]) => (a < b ? -1 : 1)));
  return { changed: box.id };
}

/** Host: start the reveal. */
export function open(c: KnownClient, { boxId }: Message): ActionResult {
  const box = getBox(boxId);
  requireHost(box, c.uid);
  box.status = 'revealing';
  box.currentSlipId = null;
  return { changed: box.id };
}

/** Host: pull a random folded slip and show it to everyone. */
export function pull(c: KnownClient, { boxId }: Message): ActionResult {
  const box = getBox(boxId);
  requireHost(box, c.uid);
  if (box.status !== 'revealing') fail('Open the box first.');
  const left = unread(box);
  if (!left.length) fail('The box is empty.');
  const pick = left[randomIndex(left.length)]!;
  pick.revealed = true;
  pick.revealedAt = Date.now();
  box.currentSlipId = pick.id;
  return { changed: box.id };
}

/** Host: tear up one slip. */
export function remove(c: KnownClient, { boxId, slipId }: Message): ActionResult {
  const box = getBox(boxId);
  requireHost(box, c.uid);
  delete box.slips[String(slipId)];
  if (box.currentSlipId === slipId) box.currentSlipId = null;
  return { changed: box.id };
}

/** Host: end the reveal. Unread slips are tipped into the list and a new round starts. */
export function close(c: KnownClient, { boxId }: Message): ActionResult {
  const box = getBox(boxId);
  requireHost(box, c.uid);
  const now = Date.now();
  for (const s of unread(box)) {
    s.revealed = true;
    s.revealedAt = now;
  }
  box.status = 'collecting';
  box.round += 1;
  box.currentSlipId = null;
  return { changed: box.id };
}

/** Set or clear your reaction to a read slip (`emoji: null` clears it). */
export function react(c: KnownClient, { boxId, slipId, emoji }: Message): ActionResult {
  const box = getBox(boxId);
  requireMember(box, c.uid);
  const slip = box.slips[String(slipId)];
  if (!slip?.revealed) fail('That slip is gone.');
  if (emoji == null) delete slip.reactions[c.uid];
  else if (typeof emoji === 'string' && REACTIONS.includes(emoji)) slip.reactions[c.uid] = emoji;
  else fail('Unknown reaction.');
  return { changed: box.id };
}

/** Set or clear your guess for who wrote a read slip (`memberId: null` clears it). */
export function guess(c: KnownClient, { boxId, slipId, memberId }: Message): ActionResult {
  const box = getBox(boxId);
  requireMember(box, c.uid);
  if (!guessingOn(box)) fail('The host turned guessing off.');
  const slip = box.slips[String(slipId)];
  if (!slip?.revealed) fail('That slip is gone.');
  if (memberId == null) delete slip.guesses[c.uid];
  else if (box.members[String(memberId)]) slip.guesses[c.uid] = String(memberId);
  else fail('That person is not in this box.');
  return { changed: box.id };
}
