// Random ids, join codes, and turning a phone's secret token into a user id.

import { createHash, randomBytes } from 'node:crypto';
import { CODE_CHARS, CODE_LENGTH } from './config.mjs';
import { data } from './store.mjs';

export const newId = () => randomBytes(9).toString('base64url');

/** The phone keeps its token secret; everyone else only ever sees this hash of it. */
export const userIdFromToken = (token) =>
  createHash('sha256').update(String(token)).digest('base64url').slice(0, 16);

/** A join code no other box is using. */
export function makeCode() {
  for (;;) {
    let c = '';
    for (let i = 0; i < CODE_LENGTH; i++) c += CODE_CHARS[randomBytes(1)[0] % CODE_CHARS.length];
    if (!data.codes[c]) return c;
  }
}

export const randomIndex = (length) => randomBytes(4).readUInt32BE() % length;
