import { useEffect, useState } from 'react';
import { currentUserId, onBox, onStatus, request, serverUrl, start } from './server';

/*
 Everything the screens need from the Gossip Box server.
 The server sends each phone only what that person may see: folded slips
 stay on the server until the host pulls them, and nobody (not even the
 server's data file) knows who wrote a slip.
*/

export type BoxStatus = 'collecting' | 'revealing';

export type Slip = {
  id: string;
  text: string;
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
  isMember: boolean;
  locked: boolean; // nobody new can join with the code
  guessing: boolean; // "Who wrote it?" is shown during reveals
  hostId: string;
  round: number;
  status: BoxStatus;
  pending: number; // folded slips still inside this round
  currentSlip: Slip | null; // the slip everyone is looking at right now
  members: Member[];
  revealed: Slip[]; // every slip read out so far, newest first
};

export const MAX_SLIP = 280;
export const REACTIONS = ['😂', '😱', '🔥', '🙈', '👀', '💀'];

export const uid = currentUserId;

function toBox(raw: any): Box {
  return {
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
    currentSlip: raw.currentSlip ?? null,
    members: raw.members ?? [],
    revealed: raw.revealed ?? [],
  };
}

/* ---------- connection ---------- */

export function useConnection() {
  const [state, setState] = useState({ connected: false, userId: null as string | null, everConnected: false });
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

export const createBox = (name: string, nickname: string) => request<Joined>('create', { name, nickname });
export const joinBox = (code: string, nickname: string) => request<Joined>('join', { code, nickname });
export const leaveBox = (boxId: string) => request('leave', { boxId });
export const dropSlip = (boxId: string, text: string) => request('drop', { boxId, text });
export const openBox = (boxId: string) => request('open', { boxId });
export const pullSlip = (boxId: string) => request('pull', { boxId });
export const removeSlip = (boxId: string, slipId: string) => request('remove', { boxId, slipId });
export const closeBox = (boxId: string) => request('close', { boxId });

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
  useEffect(
    () =>
      onBox(
        boxId,
        (raw) => setState({ boxId, box: raw ? toBox(raw) : null, error: raw ? null : 'This box no longer exists.' }),
        (message) => setState((s) => ({ boxId, box: s?.boxId === boxId ? s.box : null, error: message })),
      ),
    [boxId],
  );
  const current = state?.boxId === boxId ? state : null;
  return { box: current?.box ?? null, loading: !current, error: current?.error ?? null };
}

export function friendlyError(e: unknown): string {
  return (e as Error)?.message || 'Something went wrong.';
}
