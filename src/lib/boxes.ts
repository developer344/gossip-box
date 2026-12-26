import { useEffect, useMemo, useState } from 'react';
import { Invite, checkFor, formatInvite, newSecret, openSlip, parseInvite, sealSlip } from './crypto';
import { useSafety } from './safety';
import { getSecret, onSecret, saveSecret } from './secrets';
import { translateError } from './errors';
import { useI18n } from './i18n';
import { forgetEverything } from './local';
import { currentUserId, onBox, onStatus, request, resetIdentity, serverUrl, start } from './server';

/*
 Everything the screens need from the Gossip Box server.
 The server sends each phone only what that person may see: folded slips
 stay on the server until the host pulls them, and nobody (not even the
 server's data file) knows who wrote a slip. The text is encrypted here, so
 the server can't read it either (see crypto.ts).
*/

export type BoxStatus = 'collecting' | 'revealing';

export type Slip = {
  id: string;
  text: string | null; // null if this phone can't unlock it
  round: number;
  revealedAt: number | null;
  reactionCounts: Record<string, number>; // emoji -> how many people
  myReaction: string | null;
  guessCounts: Record<string, number>; // member id -> how many people guessed them
  myGuess: string | null;
};

export type Member = { id: string; nickname: string };

export type Box = {
  id: string;
  name: string;
  code: string;
  secret: string | null; // unlocks the slips; only ever on phones
  isMember: boolean;
  locked: boolean; // nobody new can join with the code
  guessing: boolean; // "Who wrote it?" is shown during reveals
  hostId: string;
  round: number;
  status: BoxStatus;
  pending: number; // folded slips still inside this round
  currentSlip: Slip | null; // the slip everyone is looking at right now
  members: Member[];
  banned: Member[]; // people the host blocked; only the host gets to see them
  revealed: Slip[]; // every slip read out so far, newest first
};

export const MAX_SLIP = 280;
export const REACTIONS = ['😂', '😱', '🔥', '🙈', '👀', '💀'];

export const uid = currentUserId;

async function toBox(raw: any): Promise<Box> {
  const secret = await getSecret(String(raw.id));
  const unlock = async (s: any): Promise<Slip> => ({ ...s, text: secret ? await openSlip(String(s.text), secret, String(raw.id)) : null });
  return {
    secret,
    id: String(raw.id),
    name: String(raw.name ?? 'The Gossip Box'),
    code: String(raw.code ?? ''),
    isMember: Boolean(raw.isMember),
    locked: Boolean(raw.locked),
    guessing: raw.guessing !== false,
    hostId: String(raw.hostId ?? ''),
    round: Number(raw.round ?? 1),
    status: raw.status === 'revealing' ? 'revealing' : 'collecting',
    pending: Number(raw.pending ?? 0),
    currentSlip: raw.currentSlip ? await unlock(raw.currentSlip) : null,
    members: raw.members ?? [],
    banned: raw.banned ?? [],
    revealed: await Promise.all((raw.revealed ?? []).map(unlock)),
  };
}

/* ---------- connection ---------- */

export function useConnection() {
  const [state, setState] = useState({ connected: false, userId: null as string | null, everConnected: false, privacyDate: null as string | null, termsDate: null as string | null });
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    start();
    const off = onStatus(setState);
    const t = setTimeout(() => setSlow(true), 6000);
    return () => {
      off();
      clearTimeout(t);
    };
  }, []);
  return { ...state, slow, url: serverUrl() };
}

/* ---------- actions ---------- */

type Joined = { boxId: string; name: string; code: string };

export async function createBox(name: string, nickname: string): Promise<Joined> {
  const secret = newSecret();
  const box = await request<Joined>('create', { name, nickname, check: await checkFor(secret) });
  await saveSecret(box.boxId, secret);
  return box;
}

/** Join with whatever was typed, pasted or scanned. Only the 6-character code in it is sent to the server. */
export async function joinBox(input: string, nickname: string): Promise<Joined> {
  const invite = parseInvite(input);
  if (!invite) throw new Error("That code isn't complete.");
  const box = await request<Joined>('join', { code: invite.code, nickname, check: await checkFor(invite.secret) });
  await saveSecret(box.boxId, invite.secret);
  return box;
}

/**
 * A link friends can tap. It opens the web app if there is one (EXPO_PUBLIC_WEB_URL), or else the server's own page.
 * The part after the # never leaves their phone.
 */
export const inviteLink = (invite: Invite) =>
  `${process.env.EXPO_PUBLIC_WEB_URL ?? serverUrl().replace(/^ws/, 'http')}/join#${formatInvite(invite)}`;

export const leaveBox = (boxId: string) => request('leave', { boxId });
export async function dropSlip(boxId: string, text: string) {
  const secret = await getSecret(boxId);
  if (!secret) throw new Error('This phone doesn’t have the key for this box. Join it again with an invite.');
  return request('drop', { boxId, text: await sealSlip(text, secret, boxId) });
}
export const openBox = (boxId: string) => request('open', { boxId });
export const pullSlip = (boxId: string) => request('pull', { boxId });
export const removeSlip = (boxId: string, slipId: string) => request('remove', { boxId, slipId });
export const closeBox = (boxId: string) => request('close', { boxId });

/* ---------- privacy ---------- */

export type LegalDocument = 'privacy' | 'terms';
/** A stretch of text. `href` is a web address, a mailto: link, or /privacy or /terms for the other document. */
export type LegalSpan = { text: string; bold?: boolean; href?: string };
/** A piece of a document, as server/legalText.ts makes them. */
export type LegalBlock =
  | { kind: 'heading'; level: number; text: LegalSpan[] }
  | { kind: 'text'; text: LegalSpan[] }
  | { kind: 'item'; text: LegalSpan[]; box: boolean }
  | { kind: 'row'; cells: LegalSpan[][]; head: boolean }
  | { kind: 'line' };

/** The current privacy policy or terms of use, or null if it isn't published yet. */
export const getLegal = async (which: LegalDocument) => (await request<{ blocks: LegalBlock[] | null }>('legal', { which })).blocks;

/** Erase everything about this person from the server, then from this phone. */
export async function deleteMyData() {
  await request('deleteMe');
  await forgetEverything();
  await resetIdentity();
}

/* ---------- reporting and blocking ---------- */

export const REPORT_REASONS = ['Bullying or harassment', 'Hate', 'Threat or danger', 'Sexual content', 'Private information', 'Something else'] as const;

/** Sends the readable text of this one slip to the developer. Only call it after telling the person so. */
export const reportSlip = (boxId: string, slipId: string, reason: string, text: string) =>
  request('report', { boxId, slipId, reason, text });
export const banMember = (boxId: string, memberId: string) => request('ban', { boxId, memberId });
export const unbanMember = (boxId: string, memberId: string) => request('unban', { boxId, memberId });

/* ---------- box settings ---------- */

export type BoxSettings = { name?: string; locked?: boolean; guessing?: boolean };

export const updateBox = (boxId: string, settings: BoxSettings) => request('update', { boxId, ...settings });
export const changeNickname = (boxId: string, nickname: string) => request('nickname', { boxId, nickname });
export const newJoinCode = (boxId: string) => request<{ code: string }>('newCode', { boxId });
export const removeMember = (boxId: string, memberId: string) => request('kick', { boxId, memberId });
export const makeHost = (boxId: string, memberId: string) => request('makeHost', { boxId, memberId });
export const clearReadSlips = (boxId: string) => request('clearRead', { boxId });
export const deleteBox = (boxId: string) => request('deleteBox', { boxId });

export const react = (boxId: string, slipId: string, emoji: string | null) =>
  request('react', { boxId, slipId, emoji });
export const guess = (boxId: string, slipId: string, memberId: string | null) =>
  request('guess', { boxId, slipId, memberId });

/* ---------- live box ---------- */

type BoxState = { boxId: string; box: Box | null; error: string | null };

export function useBox(boxId: string) {
  // Tagged with the box id, so switching boxes never shows the previous box while the new one loads.
  const [state, setState] = useState<BoxState | null>(null);
  useEffect(() => {
    let raw: any;
    let turn = 0; // unlocking takes a moment, so only the latest update may be shown
    const show = async () => {
      const mine = ++turn;
      const box = raw ? await toBox(raw) : null;
      if (mine === turn) setState({ boxId, box, error: box ? null : 'This box no longer exists.' });
    };
    const offBox = onBox(
      boxId,
      (latest) => {
        raw = latest;
        show();
      },
      (message) => setState((s) => ({ boxId, box: s?.boxId === boxId ? s.box : null, error: message })),
    );
    const offSecret = onSecret(boxId, () => {
      if (raw) show();
    });
    return () => {
      turn = -1;
      offBox();
      offSecret();
    };
  }, [boxId]);
  const current = state?.boxId === boxId ? state : null;
  const { blocked } = useSafety();
  const { t } = useI18n();
  const raw = current?.box ?? null;
  const box = useMemo(
    () => raw && { ...raw, members: raw.members.map((m) => (blocked[m.id] ? { ...m, nickname: t('box.blockedPerson') } : m)) },
    [raw, blocked, t],
  );
  return { box, loading: !current, error: current?.error ? translateError(current.error) : null };
}

export { friendlyError } from './errors';
