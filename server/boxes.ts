// Looking up boxes and checking who is allowed to do what in them.

import { data } from './store.ts';
import type { Box, Member, Slip } from './types.ts';
import { fail } from './validate.ts';

export function getBox(boxId: unknown): Box {
  const box = data.boxes[String(boxId)];
  if (!box) fail('This box no longer exists.');
  return box;
}

export const requireMember = (box: Box, uid: string): Member => box.members[uid] || fail('Join this box first.');
export function requireHost(box: Box, uid: string): void {
  if (box.hostId !== uid) fail('Only the host can do that.');
}

/** Someone else in the box (not the person asking). Returns their id. */
export function requireOtherMember(box: Box, uid: string, memberId: unknown): string {
  const id = String(memberId ?? '');
  if (!box.members[id]) fail('That person is not in this box.');
  if (id === uid) fail("That's you!");
  return id;
}

/** Does a box hold anything about this person? */
export const mentions = (box: Box, uid: string): boolean =>
  Boolean(box.members[uid] || box.banned?.[uid]) ||
  Object.values(box.slips).some((s) => s.reactions[uid] || s.guesses[uid] || Object.values(s.guesses).includes(uid));

/** Take someone out of a box, along with their reactions and guesses and any guesses about them. */
export function removeMember(box: Box, uid: string): void {
  delete box.members[uid];
  for (const slip of Object.values(box.slips)) {
    delete slip.reactions[uid];
    delete slip.guesses[uid];
    for (const [guesser, guessed] of Object.entries(slip.guesses)) if (guessed === uid) delete slip.guesses[guesser];
  }
}

export const guessingOn = (box: Box): boolean => box.guessing !== false;

/** Folded slips still waiting in this round. */
export const unread = (box: Box): Slip[] =>
  Object.values(box.slips).filter((s) => s.round === box.round && !s.revealed);
