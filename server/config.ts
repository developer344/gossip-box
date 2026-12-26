// Settings and limits for the server. PORT and DATA_FILE can be set as environment variables.

import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

export const PORT = Number(process.env.PORT || 3001);
/** Only listens on the machine itself (admin.ts). */
export const ADMIN_PORT = Number(process.env.ADMIN_PORT || 3002);
export const DATA_FILE = process.env.DATA_FILE || join(dirname(fileURLToPath(import.meta.url)), 'data.json');

/** An encrypted slip. The app keeps the text itself to 280 characters. */
export const MAX_SEALED_SLIP = 1500;
export const MAX_NAME = 40;
export const MAX_NICK = 24;
export const MAX_SLIPS_PER_ROUND = 500;
export const REACTIONS = ['😂', '😱', '🔥', '🙈', '👀', '💀'];

/** Join codes skip look-alike characters (no I, O, 0 or 1). */
export const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export const CODE_LENGTH = 6;

/** Flood protection: at most this many messages per phone in each window. */
export const RATE_LIMIT = { messages: 40, windowMs: 10_000 };

/** Reporting a slip. The app has the same list of reasons. */
export const REPORT_REASONS = ['Bullying or harassment', 'Hate', 'Threat or danger', 'Sexual content', 'Private information', 'Something else'];
export const MAX_SLIP_TEXT = 280;
export const MAX_REPORTS_PER_DAY = 20;
/** Reports still open after this long are deleted. The privacy policy says so too. */
export const KEEP_REPORT_DAYS = 90;

/** Boxes nobody has used for this long are deleted. The privacy policy says so too. */
export const UNUSED_BOX_DAYS = 365;

/** How often dead connections are dropped. */
export const HEARTBEAT_MS = 30_000;
