import { AESEncryptionKey, AESSealedData, CryptoDigestAlgorithm, aesDecryptAsync, aesEncryptAsync, digestStringAsync, getRandomBytes } from 'expo-crypto';

/*
 End-to-end encryption for slips. The server only ever stores scrambled text, so nobody running it can read them.
 - Every box has a random secret, made on the host's phone. It travels only inside the invite (QR code, link or
   long code), never to the server.
 - An invite is the 6-character join code the server knows, followed by the 16-character secret it doesn't.
 - Slips are sealed with AES-256-GCM, tied to their box, and padded so their size says nothing about their length.
*/

const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // 32 characters; the same ones the server uses for join codes
const SECRET_LENGTH = 16; // 16 characters of 5 bits each = 80 random bits, far too many to guess
const PREFIX = 'v1.'; // so the format can change one day
const BLOCK = 256;

export type Invite = { code: string; secret: string };

export function newSecret(): string {
  return Array.from(getRandomBytes(SECRET_LENGTH), (b) => ALPHABET[b % ALPHABET.length]).join('');
}

/** "ABC234-XXXX-XXXX-XXXX-XXXX" */
export function formatInvite({ code, secret }: Invite): string {
  return [code, ...(secret.match(/.{4}/g) ?? [])].join('-');
}

const INVITE = /(?<![A-Z0-9])([A-HJ-NP-Z2-9]{6})((?:-?[A-HJ-NP-Z2-9]{4}){4})(?![A-Z0-9])/;

/** Finds the invite in whatever was typed, pasted or scanned: the code itself, a link, or a whole message. */
export function parseInvite(input: string): Invite | null {
  const text = input.toUpperCase();
  const match = INVITE.exec(text) ?? INVITE.exec(text.replace(/[^A-Z0-9]/g, ''));
  return match ? { code: match[1], secret: match[2].replace(/-/g, '') } : null;
}

const sha256 = (text: string) => digestStringAsync(CryptoDigestAlgorithm.SHA256, text);

/** Shows the server that someone has the right secret, without telling it the secret or the key. */
export const checkFor = (secret: string) => sha256(`gossipbox:check:v1:${secret}`);

const keys = new Map<string, Promise<AESEncryptionKey>>();
function keyFor(secret: string): Promise<AESEncryptionKey> {
  let key = keys.get(secret);
  if (!key) {
    key = sha256(`gossipbox:key:v1:${secret}`).then((hex) => AESEncryptionKey.import(hex, 'hex'));
    key.catch(() => keys.delete(secret));
    keys.set(secret, key);
  }
  return key;
}

const boxTag = (boxId: string) => new TextEncoder().encode(`gossipbox:slip:v1:${boxId}`);

export async function sealSlip(text: string, secret: string, boxId: string): Promise<string> {
  const bytes = new TextEncoder().encode(text);
  const padded = new Uint8Array(Math.ceil((bytes.length + 2) / BLOCK) * BLOCK);
  new DataView(padded.buffer).setUint16(0, bytes.length);
  padded.set(bytes, 2);
  const sealed = await aesEncryptAsync(padded, await keyFor(secret), { additionalData: boxTag(boxId) });
  return PREFIX + (await sealed.combined('base64'));
}

const opened = new Map<string, string>(); // slips never change, so each one is only unlocked once

/** The text of a slip, or null if this secret doesn't unlock it. */
export async function openSlip(sealed: string, secret: string, boxId: string): Promise<string | null> {
  const id = `${boxId} ${secret} ${sealed}`;
  const known = opened.get(id);
  if (known !== undefined) return known;
  if (!sealed.startsWith(PREFIX)) return null;
  try {
    const padded = await aesDecryptAsync(AESSealedData.fromCombined(sealed.slice(PREFIX.length)), await keyFor(secret), {
      additionalData: boxTag(boxId),
    });
    const length = new DataView(padded.buffer, padded.byteOffset).getUint16(0);
    const text = new TextDecoder().decode(padded.subarray(2, 2 + length));
    if (opened.size > 2000) opened.clear();
    opened.set(id, text);
    return text;
  } catch {
    return null;
  }
}
