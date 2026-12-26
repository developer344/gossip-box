// Boxes nobody uses any more, and old reports, are deleted as the privacy policy promises.

import { broadcast } from './clients.ts';
import { KEEP_REPORT_DAYS, UNUSED_BOX_DAYS } from './config.ts';
import { data, save } from './store.ts';
import type { Box } from './types.ts';

const DAY = 24 * 60 * 60 * 1000;

/** Someone in the box used it. Noted at most once a day, so just looking at a box doesn't keep writing to disk. */
export function touch(box: Box): void {
  if (box.lastUsedAt && Date.now() - box.lastUsedAt < DAY) return;
  box.lastUsedAt = Date.now();
  save();
}

function deleteOld(): void {
  for (const report of Object.values(data.reports)) {
    if (Date.now() - report.at < KEEP_REPORT_DAYS * DAY) continue;
    delete data.reports[report.id];
    save();
  }
  for (const box of Object.values(data.boxes)) {
    if (!box.lastUsedAt) touch(box); // from before this was recorded: start counting now
    else if (Date.now() - box.lastUsedAt > UNUSED_BOX_DAYS * DAY) {
      delete data.codes[box.code];
      delete data.boxes[box.id];
      save();
      broadcast(box.id);
    }
  }
}

/** Check now and then once a day. */
export function startRetention(): void {
  deleteOld();
  setInterval(deleteOld, DAY).unref();
}
