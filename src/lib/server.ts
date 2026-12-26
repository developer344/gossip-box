import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';
import * as Crypto from 'expo-crypto';
import { Platform } from 'react-native';

/*
 One WebSocket to the Gossip Box server, shared by the whole app.
 - Reconnects by itself (with back-off) and re-subscribes to open boxes.
 - request(type, payload) sends a request and resolves with the server's answer.
 - onBox(boxId, cb) delivers the latest state of a box whenever it changes.
*/

const PORT = 3001;

/** Where the server is. Set EXPO_PUBLIC_SERVER_URL to override; otherwise we
 *  use the computer that is running `npx expo start` (same Wi-Fi). */
export function serverUrl(): string {
  const fromEnv = process.env.EXPO_PUBLIC_SERVER_URL;
  if (fromEnv) return fromEnv.replace(/\/$/, '');
  if (Platform.OS === 'web' && typeof window !== 'undefined') return `ws://${window.location.hostname}:${PORT}`;
  const hostUri = Constants.expoConfig?.hostUri ?? ''; // e.g. "192.168.1.20:8081"
  const host = hostUri.split(':')[0] || 'localhost';
  return `ws://${host}:${PORT}`;
}

type Pending = { resolve: (v: any) => void; reject: (e: Error) => void; timer: ReturnType<typeof setTimeout> };
type Status = { connected: boolean; userId: string | null; everConnected: boolean; privacyDate: string | null; termsDate: string | null };

let ws: WebSocket | null = null;
let nextId = 1;
let retry = 0;
let started = false;
let status: Status = { connected: false, userId: null, everConnected: false, privacyDate: null, termsDate: null };
let readyWaiters: (() => void)[] = [];

const pending = new Map<number, Pending>();
const boxListeners = new Map<string, Set<(box: any) => void>>();
const boxCache = new Map<string, any>();
const statusListeners = new Set<(s: Status) => void>();

function setStatus(patch: Partial<Status>) {
  status = { ...status, ...patch };
  statusListeners.forEach((l) => l(status));
}

const KEY = 'gossipbox:token';

async function deviceToken(): Promise<string> {
  try {
    const saved = await AsyncStorage.getItem(KEY);
    if (saved) return saved;
  } catch {}
  const bytes = Crypto.getRandomBytes(24);
  const token = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
  try {
    await AsyncStorage.setItem(KEY, token);
  } catch {}
  return token;
}

/** Forget who this phone is, and reconnect as somebody new. */
export async function resetIdentity() {
  await AsyncStorage.removeItem(KEY);
  boxCache.clear();
  ws?.close();
}

function rawSend(msg: object) {
  if (ws && ws.readyState === WebSocket.OPEN) ws.send(JSON.stringify(msg));
}

function connect() {
  const socket = new WebSocket(serverUrl());
  ws = socket;

  socket.onopen = async () => {
    retry = 0;
    const token = await deviceToken();
    const id = nextId++;
    pending.set(id, {
      resolve: (data) => {
        setStatus({ connected: true, userId: data.userId, everConnected: true, privacyDate: data.privacyDate ?? null, termsDate: data.termsDate ?? null });
        readyWaiters.splice(0).forEach((w) => w());
        // pick up live updates again after a reconnect
        boxListeners.forEach((set, boxId) => {
          if (set.size) rawSend({ id: nextId++, type: 'subscribe', boxId });
        });
      },
      reject: () => socket.close(),
      timer: setTimeout(() => {}, 0),
    });
    rawSend({ id, type: 'hello', token });
  };

  socket.onmessage = (ev) => {
    let msg: any;
    try {
      msg = JSON.parse(String(ev.data));
    } catch {
      return;
    }
    if (msg.type === 'reply') {
      const p = pending.get(msg.id);
      if (!p) return;
      pending.delete(msg.id);
      clearTimeout(p.timer);
      if (msg.ok) p.resolve(msg.data);
      else p.reject(new Error(msg.error || 'Something went wrong.'));
    } else if (msg.type === 'box') {
      boxCache.set(msg.boxId, msg.box);
      boxListeners.get(msg.boxId)?.forEach((l) => l(msg.box));
    }
  };

  socket.onclose = () => {
    if (ws !== socket) return;
    ws = null;
    setStatus({ connected: false });
    pending.forEach((p) => {
      clearTimeout(p.timer);
      p.reject(new Error("Lost connection to the server. Trying again…"));
    });
    pending.clear();
    const delay = Math.min(10_000, 500 * 2 ** retry++);
    setTimeout(connect, delay);
  };

  socket.onerror = () => {
    // onclose follows and handles the retry
  };
}

export function start() {
  if (started) return;
  started = true;
  connect();
}

function whenReady(): Promise<void> {
  if (status.connected) return Promise.resolve();
  return new Promise((resolve, reject) => {
    const t = setTimeout(() => reject(new Error("Can't reach the Gossip Box server.")), 10_000);
    readyWaiters.push(() => {
      clearTimeout(t);
      resolve();
    });
  });
}

export async function request<T = any>(type: string, payload: Record<string, unknown> = {}): Promise<T> {
  await whenReady();
  return new Promise<T>((resolve, reject) => {
    const id = nextId++;
    const timer = setTimeout(() => {
      pending.delete(id);
      reject(new Error('The server took too long to answer.'));
    }, 10_000);
    pending.set(id, { resolve, reject, timer });
    rawSend({ id, type, ...payload });
  });
}

export function onBox(boxId: string, cb: (box: any) => void, onError?: (message: string) => void): () => void {
  let set = boxListeners.get(boxId);
  if (!set) boxListeners.set(boxId, (set = new Set()));
  set.add(cb);
  if (boxCache.has(boxId)) cb(boxCache.get(boxId));
  if (set.size === 1) request('subscribe', { boxId }).catch((e: Error) => onError?.(e.message));
  return () => {
    set!.delete(cb);
    if (set!.size === 0) {
      boxListeners.delete(boxId);
      request('unsubscribe', { boxId }).catch(() => {});
    }
  };
}

export function onStatus(cb: (s: Status) => void): () => void {
  statusListeners.add(cb);
  cb(status);
  return () => statusListeners.delete(cb);
}

export const currentUserId = () => status.userId ?? '';
