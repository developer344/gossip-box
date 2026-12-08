// Errors that are safe to show to people, and checks for what they send.

/** A refusal with a friendly message. Anything else thrown is a bug and stays on the server. */
export class Fail extends Error {}

export const fail = (msg) => {
  throw new Fail(msg);
};

/** Trimmed text that must not be empty or longer than `max`. `what` names it in the error. */
export function cleanText(v, max, what) {
  const s = typeof v === 'string' ? v.trim() : '';
  if (!s) fail(`${what} can't be empty.`);
  if (s.length > max) fail(`${what} is too long (max ${max}).`);
  return s;
}
