// Box settings. Everything here is for the host, except changing your own nickname.

import { getBox, requireHost, requireMember, requireOtherMember } from '../boxes.mjs';
import { MAX_NAME, MAX_NICK } from '../config.mjs';
import { makeCode } from '../ids.mjs';
import { data } from '../store.mjs';
import { cleanText } from '../validate.mjs';

/** Change your own nickname in this box. */
export function nickname(c, { boxId, nickname }) {
  const box = getBox(boxId);
  requireMember(box, c.uid).nickname = cleanText(nickname, MAX_NICK, 'Nickname');
  return { changed: box.id };
}

/** Change any of name, locked, guessing. Fields left out stay as they are. */
export function update(c, { boxId, name, locked, guessing }) {
  const box = getBox(boxId);
  requireHost(box, c.uid);
  if (name !== undefined) box.name = cleanText(name, MAX_NAME, 'Box name');
  if (locked !== undefined) box.locked = Boolean(locked);
  if (guessing !== undefined) box.guessing = Boolean(guessing);
  return { changed: box.id };
}

/** Retire the old join code and make a fresh one. */
export function newCode(c, { boxId }) {
  const box = getBox(boxId);
  requireHost(box, c.uid);
  delete data.codes[box.code];
  box.code = makeCode();
  data.codes[box.code] = box.id;
  return { code: box.code, changed: box.id };
}

/** Take someone out of the box. Slips have no author, so nothing else of theirs is removed. */
export function kick(c, { boxId, memberId }) {
  const box = getBox(boxId);
  requireHost(box, c.uid);
  delete box.members[requireOtherMember(box, c.uid, memberId)];
  return { changed: box.id };
}

/** Make another member the host. */
export function makeHost(c, { boxId, memberId }) {
  const box = getBox(boxId);
  requireHost(box, c.uid);
  box.hostId = requireOtherMember(box, c.uid, memberId);
  return { changed: box.id };
}

/** Wipe every slip that has been read out. Folded slips stay in the box. */
export function clearRead(c, { boxId }) {
  const box = getBox(boxId);
  requireHost(box, c.uid);
  for (const s of Object.values(box.slips)) if (s.revealed) delete box.slips[s.id];
  box.currentSlipId = null;
  return { changed: box.id };
}

/** Delete the box and all its slips for everyone. */
export function deleteBox(c, { boxId }) {
  const box = getBox(boxId);
  requireHost(box, c.uid);
  delete data.codes[box.code];
  delete data.boxes[box.id];
  return { changed: box.id }; // the broadcast sends `null`, so every open phone sees it's gone
}
