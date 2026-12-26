// The phones connected right now, and sending them updates.

import { data } from './store.ts';
import type { Client } from './types.ts';
import { boxView } from './views.ts';

export const clients = new Set<Client>();

export function send(client: Client, msg: object): void {
  if (client.ws.readyState === 1) client.ws.send(JSON.stringify(msg));
}

/** Send the latest state of a box to everyone watching it. A deleted box goes out as `null`. */
export function broadcast(boxId: string): void {
  const box = data.boxes[boxId];
  for (const c of clients) {
    if (!c.boxes.has(boxId)) continue;
    send(c, { type: 'box', boxId, box: box ? boxView(box, c.uid) : null });
  }
}
