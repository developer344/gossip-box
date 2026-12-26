import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSyncExternalStore } from 'react';

// What this phone hides: people you blocked, and slips you reported. It stays on the phone.

type Safety = { blocked: Record<string, string>; hidden: string[] }; // blocked: user id -> their nickname at the time

const KEY = 'gossipbox:safety';
const EMPTY: Safety = { blocked: {}, hidden: [] };
let state = EMPTY;
const listeners = new Set<() => void>();

function show(next: Safety) {
  state = next;
  listeners.forEach((l) => l());
}

AsyncStorage.getItem(KEY)
  .then((raw) => raw && show({ ...EMPTY, ...JSON.parse(raw) }))
  .catch(() => {});

async function change(next: Safety) {
  show(next);
  await AsyncStorage.setItem(KEY, JSON.stringify(next));
}

const subscribe = (cb: () => void) => {
  listeners.add(cb);
  return () => {
    listeners.delete(cb);
  };
};

export const useSafety = () => useSyncExternalStore(subscribe, () => state, () => EMPTY);

export const blockPerson = (id: string, nickname: string) => change({ ...state, blocked: { ...state.blocked, [id]: nickname } });
export const unblockPerson = (id: string) =>
  change({ ...state, blocked: Object.fromEntries(Object.entries(state.blocked).filter(([b]) => b !== id)) });
export const hideSlip = (id: string) => change({ ...state, hidden: [...state.hidden, id].slice(-500) });

export async function forgetSafety() {
  show(EMPTY);
  await AsyncStorage.removeItem(KEY);
}
