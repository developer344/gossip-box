// Random ids, join codes, and turning a phone's secret token into a user id.

import { createHash, randomBytes } from 'node:crypto';
import { CODE_CHARS, CODE_LENGTH } from './config.ts';
import { data } from './store.ts';

export const newId = (): string => randomBytes(9).toString('base64url');

/** The phone keeps its token secret; everyone else only ever sees this hash of it. */
export const userIdFromToken = (token: string): string =>
  createHash('sha256').update(token).digest('base64url').slice(0, 16);

/** A join code no other box is using. */
export function makeCode(): string {
  for (;;) {
    let c = '';
    for (const byte of randomBytes(CODE_LENGTH)) c += CODE_CHARS.charAt(byte % CODE_CHARS.length);
    if (!data.codes[c]) return c;
  }
}

export const randomIndex = (length: number): number => randomBytes(4).readUInt32BE() % length;
