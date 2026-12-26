// Making, joining, leaving and watching boxes.

import { getBox, mentions, removeMember } from '../boxes.ts';
import { touch } from '../retention.ts';
import { send } from '../clients.ts';
import { CODE_LENGTH, MAX_NAME, MAX_NICK } from '../config.ts';
import { makeCode, newId } from '../ids.ts';
import { data, save } from '../store.ts';
import type { ActionResult, Box, KnownClient, Message } from '../types.ts';
import { boxView } from '../views.ts';
import { cleanCheck, cleanText, fail } from '../validate.ts';

export function create(c: KnownClient, { name, nickname, check }: Message): ActionResult {
  const nick = cleanText(nickname, MAX_NICK, 'Nickname');
  const id = newId();
  const code = makeCode();
  const box: Box = {
    id,
    name: cleanText(name || 'The Gossip Box', MAX_NAME, 'Box name'),
    code,
    check: cleanCheck(check),
    hostId: c.uid,
    round: 1,
    status: 'collecting',
    currentSlipId: null,
    createdAt: Date.now(),
    lastUsedAt: Date.now(),
    members: { [c.uid]: { nickname: nick, joinedAt: Date.now() } },
    slips: {},
  };
  data.boxes[id] = box;
  data.codes[code] = id;
  save(); // nobody is watching a brand-new box yet, so there's nothing to broadcast
  return { boxId: id, name: box.name, code };
}

export function join(c: KnownClient, { code, nickname, check }: Message): ActionResult {
  const nick = cleanText(nickname, MAX_NICK, 'Nickname');
  const clean = String(code ?? '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (clean.length !== CODE_LENGTH) fail("That code isn't complete.");
  const boxId = data.codes[clean] || fail('No box with that code. Check it with whoever made the box.');
  const box = getBox(boxId);
  if (box.check !== cleanCheck(check)) fail("That code isn't right. Check the part after the first dash.");
  if (box.banned?.[c.uid]) fail("You can't join this box.");
  if (box.locked && !box.members[c.uid]) fail('This box is locked. Ask the host to unlock it.');
  box.members[c.uid] = { nickname: nick, joinedAt: box.members[c.uid]?.joinedAt ?? Date.now() };
  return { boxId, name: box.name, code: box.code, changed: boxId };
}

export function leave(c: KnownClient, { boxId }: Message): ActionResult {
  const box = getBox(boxId);
  if (box.hostId === c.uid) fail("The host can't leave their own box.");
  removeMember(box, c.uid);
  return { changed: box.id };
}

/** Erase everything about someone. Boxes they host pass to whoever has been in them longest, or go if they're alone. */
export function deleteMe(c: KnownClient): ActionResult {
  const changed: string[] = [];
  for (const box of Object.values(data.boxes)) {
    // Not only boxes they're in now: ones they left long ago may still hold their reactions or guesses.
    if (!mentions(box, c.uid)) continue;
    removeMember(box, c.uid);
    delete box.banned?.[c.uid];
    changed.push(box.id);
    if (box.hostId !== c.uid) continue;
    const next = Object.entries(box.members).sort(([, a], [, b]) => a.joinedAt - b.joinedAt)[0];
    if (next) box.hostId = next[0];
    else {
      delete data.codes[box.code];
      delete data.boxes[box.id];
    }
  }
  return { changed };
}

/** Start getting live updates for a box. The current state is sent straight away. */
export function subscribe(c: KnownClient, { boxId }: Message): ActionResult {
  const box = getBox(boxId);
  if (box.members[c.uid]) touch(box);
  c.boxes.add(box.id);
  send(c, { type: 'box', boxId: box.id, box: boxView(box, c.uid) });
  return {};
}

export function unsubscribe(c: KnownClient, { boxId }: Message): ActionResult {
  c.boxes.delete(String(boxId));
  return {};
}
