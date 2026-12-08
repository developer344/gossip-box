// The phones connected right now, and sending them updates.

import { data } from './store.mjs';
import { boxView } from './views.mjs';

/** Each client is { ws, uid, boxes: Set<boxId>, hits: number[] }. */
export const clients = new Set();

export function send(client, msg) {
  if (client.ws.readyState === 1) client.ws.send(JSON.stringify(msg));
}

/** Send the latest state of a box to everyone watching it. A deleted box goes out as `null`. */
export function broadcast(boxId) {
  const box = data.boxes[boxId];
  for (const c of clients) {
    if (!c.boxes.has(boxId)) continue;
    send(c, { type: 'box', boxId, box: box ? boxView(box, c.uid) : null });
  }
}
