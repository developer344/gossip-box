// Making, joining, leaving and watching boxes.

import { getBox } from '../boxes.mjs';
import { send } from '../clients.mjs';
import { CODE_LENGTH, MAX_NAME, MAX_NICK } from '../config.mjs';
import { makeCode, newId } from '../ids.mjs';
import { data, save } from '../store.mjs';
import { boxView } from '../views.mjs';
import { cleanText, fail } from '../validate.mjs';

export function create(c, { name, nickname }) {
  const nick = cleanText(nickname, MAX_NICK, 'Nickname');
  const id = newId();
  const code = makeCode();
  data.boxes[id] = {
    id,
    name: cleanText(name || 'The Gossip Box', MAX_NAME, 'Box name'),
    code,
    hostId: c.uid,
    round: 1,
    status: 'collecting',
    currentSlipId: null,
    createdAt: Date.now(),
    members: { [c.uid]: { nickname: nick, joinedAt: Date.now() } },
    slips: {},
  };
  data.codes[code] = id;
  save(); // nobody is watching a brand-new box yet, so there's nothing to broadcast
  return { boxId: id, name: data.boxes[id].name, code };
}

export function join(c, { code, nickname }) {
  const nick = cleanText(nickname, MAX_NICK, 'Nickname');
  const clean = String(code ?? '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (clean.length !== CODE_LENGTH) fail('Codes are 6 letters and numbers.');
  const boxId = data.codes[clean] || fail('No box with that code. Check it with whoever made the box.');
  const box = getBox(boxId);
  if (box.locked && !box.members[c.uid]) fail('This box is locked. Ask the host to unlock it.');
  box.members[c.uid] = { nickname: nick, joinedAt: box.members[c.uid]?.joinedAt ?? Date.now() };
  return { boxId, name: box.name, code: box.code, changed: boxId };
}

export function leave(c, { boxId }) {
  const box = getBox(boxId);
  if (box.hostId === c.uid) fail("The host can't leave their own box.");
  delete box.members[c.uid];
  return { changed: box.id };
}

/** Start getting live updates for a box. The current state is sent straight away. */
export function subscribe(c, { boxId }) {
  const box = getBox(boxId);
  c.boxes.add(box.id);
  send(c, { type: 'box', boxId: box.id, box: boxView(box, c.uid) });
  return {};
}

export function unsubscribe(c, { boxId }) {
  c.boxes.delete(String(boxId));
  return {};
}
