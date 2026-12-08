// Looking up boxes and checking who is allowed to do what in them.

import { data } from './store.mjs';
import { fail } from './validate.mjs';

export function getBox(boxId) {
  const box = data.boxes[String(boxId)];
  if (!box) fail('This box no longer exists.');
  return box;
}

export const requireMember = (box, uid) => box.members[uid] || fail('Join this box first.');
export const requireHost = (box, uid) => box.hostId === uid || fail('Only the host can do that.');

/** Someone else in the box (not the person asking). Returns their id. */
export function requireOtherMember(box, uid, memberId) {
  const id = String(memberId ?? '');
  if (!box.members[id]) fail('That person is not in this box.');
  if (id === uid) fail("That's you!");
  return id;
}

export const guessingOn = (box) => box.guessing !== false;

/** Folded slips still waiting in this round. */
export const unread = (box) => Object.values(box.slips).filter((s) => s.round === box.round && !s.revealed);
