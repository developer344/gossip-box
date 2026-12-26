// Errors that are safe to show to people, and checks for what they send.

/** A refusal with a friendly message. Anything else thrown is a bug and stays on the server. */
export class Fail extends Error {}

export function fail(msg: string): never {
  throw new Fail(msg);
}

/** Trimmed text that must not be empty or longer than `max`. `what` names it in the error. */
export function cleanText(v: unknown, max: number, what: string): string {
  const s = typeof v === 'string' ? v.trim() : '';
  if (!s) fail(`${what} can't be empty.`);
  if (s.length > max) fail(`${what} is too long (max ${max}).`);
  return s;
}

/** An encrypted slip. Readable text is refused, so it can never end up in the data file. */
export function sealedText(v: unknown, max: number): string {
  if (typeof v !== 'string' || !/^v1\.[A-Za-z0-9+/]{300,}={0,2}$/.test(v)) fail('Update the app to drop slips in this box.');
  if (v.length > max) fail('Your slip is too long.');
  return v;
}

/** The proof that a phone has a box's secret: a SHA-256 hash in hex. */
export function cleanCheck(v: unknown): string {
  if (typeof v !== 'string' || !/^[0-9a-f]{64}$/.test(v)) fail('Update the app to use this box.');
  return v;
}
