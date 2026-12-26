import { useSyncExternalStore } from 'react';

// An invite that was scanned or opened as a link, on its way to the Join tab.
// It holds the box's secret, so it is kept in memory and never put in a route: on the web a route is the page's
// address, which would end up in the browser history and be sent to the web host on a refresh.

type Waiting = { text: string }; // an object, so scanning the same code twice still counts as new

let waiting: Waiting | null = null;
const listeners = new Set<() => void>();

export function holdInvite(text: string) {
  waiting = { text };
  listeners.forEach((l) => l());
}

const subscribe = (cb: () => void) => {
  listeners.add(cb);
  return () => {
    listeners.delete(cb);
  };
};

export const useWaitingInvite = () => useSyncExternalStore(subscribe, () => waiting, () => null);
