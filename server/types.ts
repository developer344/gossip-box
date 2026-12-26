// The shapes the server works with.

import type { WebSocket } from 'ws';

/* ---------- saved data ---------- */

export type Slip = {
  id: string;
  text: string; // encrypted on the phone; the server can't read it
  round: number;
  revealed: boolean;
  revealedAt: number | null;
  reactions: Record<string, string>; // user id -> emoji
  guesses: Record<string, string>; // user id -> the member they guessed
};

export type Member = { nickname: string; joinedAt: number };

export type Box = {
  id: string;
  name: string;
  code: string;
  check?: string; // proves a phone has the box's secret; boxes from before encryption have none
  hostId: string;
  round: number;
  status: 'collecting' | 'revealing';
  currentSlipId: string | null;
  createdAt: number;
  lastUsedAt?: number; // to the nearest day or so; missing on boxes from before it was recorded
  locked?: boolean; // missing means unlocked
  guessing?: boolean; // missing means guessing is on
  members: Record<string, Member>; // by user id
  banned?: Record<string, string>; // user id -> nickname; people the host blocked
  slips: Record<string, Slip>; // by slip id
};

/** A reported slip, with the text the reporter's phone sent. Who reported it isn't kept. */
export type Report = { id: string; at: number; reason: string; text: string; boxId: string; slipId: string };

export type Data = {
  boxes: Record<string, Box>; // by box id
  codes: Record<string, string>; // join code -> box id
  reports: Record<string, Report>; // by report id
};

/* ---------- connections ---------- */

/** A connected phone. `uid` is null until it says hello. */
export type Client = {
  ws: WebSocket;
  uid: string | null;
  boxes: Set<string>; // ids of the boxes it is watching
  hits: number[]; // when its recent messages arrived
  alive: boolean; // answered the last ping
};

/** A phone that has said hello, so we know who it is. */
export type KnownClient = Client & { uid: string };

/** A message from a phone. Anyone can send anything, so every field must be checked before use. */
export type Message = Record<string, unknown>;

/** What an action replies with. `changed` is the box (or boxes) to save and send to everyone watching. */
export type ActionResult = { changed?: string | string[]; [field: string]: unknown };

export type Action = (c: KnownClient, msg: Message) => ActionResult;
