// The WebSocket side: says hello to each phone, limits floods, runs requests and replies.
//
// Messages from a phone look like { id, type, ...payload }.
// The server answers each one with { type: 'reply', id, ok, data | error },
// and pushes { type: 'box', boxId, box } whenever a watched box changes.

import { WebSocketServer } from 'ws';
import { actions } from './actions/index.mjs';
import { broadcast, clients, send } from './clients.mjs';
import { HEARTBEAT_MS, RATE_LIMIT } from './config.mjs';
import { userIdFromToken } from './ids.mjs';
import { save } from './store.mjs';
import { Fail } from './validate.mjs';

/** Too many messages in the last window? Records this one either way. */
function flooding(c) {
  const now = Date.now();
  c.hits = c.hits.filter((t) => now - t < RATE_LIMIT.windowMs);
  c.hits.push(now);
  return c.hits.length > RATE_LIMIT.messages;
}

function handle(c, msg) {
  const reply = (body) => send(c, { type: 'reply', id: msg.id, ...body });

  if (flooding(c)) return reply({ ok: false, error: 'Slow down a little!' });

  // A phone must say hello with its secret token before anything else.
  if (msg.type === 'hello') {
    const token = String(msg.token ?? '');
    if (token.length < 16) return reply({ ok: false, error: 'Bad device token.' });
    c.uid = userIdFromToken(token);
    return reply({ ok: true, data: { userId: c.uid } });
  }
  if (!c.uid) return reply({ ok: false, error: 'Say hello first.' });

  // Own properties only, so a type like "toString" can't reach Object's built-ins.
  if (!Object.hasOwn(actions, msg.type)) return reply({ ok: false, error: 'Unknown request.' });
  try {
    const { changed, ...data } = actions[msg.type](c, msg) ?? {};
    reply({ ok: true, data });
    if (changed) {
      save();
      broadcast(changed);
    }
  } catch (e) {
    if (!(e instanceof Fail)) console.error(e);
    reply({ ok: false, error: e instanceof Fail ? e.message : 'Something went wrong on the server.' });
  }
}

/** Attach the WebSocket server to an HTTP server. */
export function attach(httpServer) {
  const wss = new WebSocketServer({ server: httpServer, maxPayload: 16 * 1024 });

  wss.on('connection', (ws) => {
    const c = { ws, uid: null, boxes: new Set(), hits: [] };
    clients.add(c);
    ws.isAlive = true;

    ws.on('pong', () => (ws.isAlive = true));
    ws.on('message', (raw) => {
      let msg;
      try {
        msg = JSON.parse(String(raw));
      } catch {
        return;
      }
      handle(c, msg);
    });
    ws.on('close', () => clients.delete(c));
    ws.on('error', () => clients.delete(c));
  });

  // Drop connections that stopped answering pings (phone locked, Wi-Fi gone…).
  setInterval(() => {
    for (const c of clients) {
      if (c.ws.isAlive === false) {
        c.ws.terminate();
        clients.delete(c);
        continue;
      }
      c.ws.isAlive = false;
      c.ws.ping();
    }
  }, HEARTBEAT_MS).unref();

  return wss;
}
