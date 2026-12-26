// The WebSocket side: says hello to each phone, limits floods, runs requests and replies.
//
// Messages from a phone look like { id, type, ...payload }.
// The server answers each one with { type: 'reply', id, ok, data | error },
// and pushes { type: 'box', boxId, box } whenever a watched box changes.

import type { Server } from 'node:http';
import { WebSocketServer } from 'ws';
import { actions } from './actions/index.ts';
import { broadcast, clients, send } from './clients.ts';
import { HEARTBEAT_MS, RATE_LIMIT } from './config.ts';
import { userIdFromToken } from './ids.ts';
import { legalDates } from './legalPages.ts';
import { save } from './store.ts';
import type { Client, KnownClient, Message } from './types.ts';
import { Fail } from './validate.ts';

/** Too many messages in the last window? Records this one either way. */
function flooding(c: Client): boolean {
  const now = Date.now();
  c.hits = c.hits.filter((t) => now - t < RATE_LIMIT.windowMs);
  c.hits.push(now);
  return c.hits.length > RATE_LIMIT.messages;
}

const isKnown = (c: Client): c is KnownClient => c.uid !== null;

/** The message as an object, or null if it isn't one. */
function parse(raw: string): Message | null {
  try {
    const msg: unknown = JSON.parse(raw);
    return typeof msg === 'object' && msg !== null ? (msg as Message) : null;
  } catch {
    return null;
  }
}

function handle(c: Client, msg: Message): void {
  const reply = (body: { ok: true; data: object } | { ok: false; error: string }) => send(c, { type: 'reply', id: msg.id, ...body });

  if (flooding(c)) return reply({ ok: false, error: 'Slow down a little!' });

  // A phone must say hello with its secret token before anything else.
  if (msg.type === 'hello') {
    const token = String(msg.token ?? '');
    if (token.length < 16) return reply({ ok: false, error: 'Bad device token.' });
    c.uid = userIdFromToken(token);
    return reply({ ok: true, data: { userId: c.uid, ...legalDates } });
  }
  if (!isKnown(c)) return reply({ ok: false, error: 'Say hello first.' });

  // Own properties only, so a type like "toString" can't reach Object's built-ins.
  const action = typeof msg.type === 'string' && Object.hasOwn(actions, msg.type) ? actions[msg.type] : undefined;
  if (!action) return reply({ ok: false, error: 'Unknown request.' });
  try {
    const { changed, ...data } = action(c, msg);
    reply({ ok: true, data });
    if (changed) {
      save();
      for (const id of [changed].flat()) broadcast(id);
    }
  } catch (e) {
    if (!(e instanceof Fail)) console.error(e);
    reply({ ok: false, error: e instanceof Fail ? e.message : 'Something went wrong on the server.' });
  }
}

/** Attach the WebSocket server to an HTTP server. */
export function attach(httpServer: Server): WebSocketServer {
  const wss = new WebSocketServer({ server: httpServer, maxPayload: 16 * 1024 });

  wss.on('connection', (ws) => {
    const c: Client = { ws, uid: null, boxes: new Set(), hits: [], alive: true };
    clients.add(c);

    ws.on('pong', () => (c.alive = true));
    ws.on('message', (raw) => {
      const msg = parse(String(raw));
      if (msg) handle(c, msg);
    });
    ws.on('close', () => clients.delete(c));
    ws.on('error', () => clients.delete(c));
  });

  // Drop connections that stopped answering pings (phone locked, Wi-Fi gone…).
  setInterval(() => {
    for (const c of clients) {
      if (!c.alive) {
        c.ws.terminate();
        clients.delete(c);
        continue;
      }
      c.alive = false;
      c.ws.ping();
    }
  }, HEARTBEAT_MS).unref();

  return wss;
}
