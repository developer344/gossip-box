// Everything the server knows, kept in memory and saved to a JSON file.
// types.ts describes what is in it.

import { existsSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { DATA_FILE } from './config.ts';
import type { Data } from './types.ts';

/** The one shared copy of all data. Change it in place; never replace it. */
export const data: Data = { boxes: {}, codes: {}, reports: {} };

/** Read the data file, if there is one. Call once at start-up. */
export function load(): void {
  if (!existsSync(DATA_FILE)) return;
  try {
    const saved: Partial<Data> = JSON.parse(readFileSync(DATA_FILE, 'utf8'));
    data.boxes = saved.boxes ?? {};
    data.codes = saved.codes ?? {};
    data.reports = saved.reports ?? {};
  } catch (e) {
    console.error('Could not read', DATA_FILE, '- starting empty.', e instanceof Error ? e.message : e);
  }
}

let saveTimer: NodeJS.Timeout | undefined;

/** Save soon. Many changes close together are written once. */
export function save(): void {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    const tmp = DATA_FILE + '.tmp';
    writeFileSync(tmp, JSON.stringify(data));
    renameSync(tmp, DATA_FILE); // atomic swap so a crash never leaves half a file
  }, 300);
}

/** Save right now, for shutting down. */
export function saveNow(): void {
  clearTimeout(saveTimer);
  try {
    writeFileSync(DATA_FILE, JSON.stringify(data));
  } catch {}
}
