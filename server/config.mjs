// Settings and limits for the server. PORT and DATA_FILE can be set as environment variables.

import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

export const PORT = Number(process.env.PORT || 3001);
export const DATA_FILE = process.env.DATA_FILE || join(dirname(fileURLToPath(import.meta.url)), 'data.json');

export const MAX_SLIP = 280;
export const MAX_NAME = 40;
export const MAX_NICK = 24;
export const MAX_SLIPS_PER_ROUND = 500;
export const REACTIONS = ['😂', '😱', '🔥', '🙈', '👀', '💀'];

/** Join codes skip look-alike characters (no I, O, 0 or 1). */
export const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export const CODE_LENGTH = 6;

/** Flood protection: at most this many messages per phone in each window. */
export const RATE_LIMIT = { messages: 40, windowMs: 10_000 };

/** How often dead connections are dropped. */
export const HEARTBEAT_MS = 30_000;
