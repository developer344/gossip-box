import AsyncStorage from '@react-native-async-storage/async-storage';

// The secret of each box this phone is in. It stays on the phone and is never sent to the server (see crypto.ts).

const storageKey = (boxId: string) => `gossipbox:secret:${boxId}`;
const cache = new Map<string, string>();
const listeners = new Map<string, Set<() => void>>();

export async function getSecret(boxId: string): Promise<string | null> {
  const known = cache.get(boxId);
  if (known) return known;
  try {
    const saved = await AsyncStorage.getItem(storageKey(boxId));
    if (saved) cache.set(boxId, saved);
    return saved;
  } catch {
    return null;
  }
}

export async function saveSecret(boxId: string, secret: string) {
  cache.set(boxId, secret);
  listeners.get(boxId)?.forEach((l) => l());
  await AsyncStorage.setItem(storageKey(boxId), secret);
}

export async function forgetSecret(boxId: string) {
  cache.delete(boxId);
  try {
    await AsyncStorage.removeItem(storageKey(boxId));
  } catch {}
}

/** Calls back when this phone learns the secret of a box. */
export function onSecret(boxId: string, cb: () => void): () => void {
  const set = listeners.get(boxId) ?? new Set();
  listeners.set(boxId, set.add(cb));
  return () => {
    set.delete(cb);
  };
}
