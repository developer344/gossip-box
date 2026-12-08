// Everything the server knows, kept in memory and saved to a JSON file.
//
// data = {
//   boxes: { [boxId]: { id, name, code, hostId, round, status, currentSlipId, createdAt,
//                       locked?, guessing?,   // settings; missing means unlocked / guessing on
//                       members: { [userId]: { nickname, joinedAt } },
//                       slips:   { [slipId]: { id, text, round, revealed, createdAt, revealedAt,
//                                              reactions: {userId: emoji}, guesses: {userId: memberId} } } } },
//   codes: { [CODE]: boxId }
// }

import { existsSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { DATA_FILE } from './config.mjs';

/** The one shared copy of all data. Change it in place; never replace it. */
export const data = { boxes: {}, codes: {} };

/** Read the data file, if there is one. Call once at start-up. */
export function load() {
  if (!existsSync(DATA_FILE)) return;
  try {
    const saved = JSON.parse(readFileSync(DATA_FILE, 'utf8'));
    data.boxes = saved.boxes ?? {};
    data.codes = saved.codes ?? {};
  } catch (e) {
    console.error('Could not read', DATA_FILE, '- starting empty.', e.message);
  }
}

let saveTimer = null;

/** Save soon. Many changes close together are written once. */
export function save() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    const tmp = DATA_FILE + '.tmp';
    writeFileSync(tmp, JSON.stringify(data));
    renameSync(tmp, DATA_FILE); // atomic swap so a crash never leaves half a file
  }, 300);
}

/** Save right now, for shutting down. */
export function saveNow() {
  clearTimeout(saveTimer);
  try {
    writeFileSync(DATA_FILE, JSON.stringify(data));
  } catch {}
}
