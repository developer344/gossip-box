import { useSyncExternalStore } from 'react';

/** Anything smaller is the browser's own toolbar sliding in or out. */
export const SMALLEST_KEYBOARD = 120;

function subscribe(cb: () => void) {
  window.visualViewport?.addEventListener('resize', cb);
  return () => window.visualViewport?.removeEventListener('resize', cb);
}

function isOpen() {
  const view = window.visualViewport;
  if (!view || view.scale > 1.01) return false; // pinch-zoomed, not a keyboard
  return document.documentElement.clientHeight - view.height > SMALLEST_KEYBOARD;
}

/** The browser version: a phone's keyboard covers the page without resizing it, so compare with the visible part. */
export const useKeyboardOpen = (): boolean => useSyncExternalStore(subscribe, isOpen, () => false);
