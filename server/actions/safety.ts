// Reporting slips and blocking people.

import { getBox, removeMember, requireHost, requireMember, requireOtherMember } from '../boxes.ts';
import { MAX_REPORTS_PER_DAY, MAX_SLIP_TEXT, REPORT_REASONS } from '../config.ts';
import { newId } from '../ids.ts';
import { data, save } from '../store.ts';
import type { ActionResult, KnownClient, Message } from '../types.ts';
import { cleanText, fail } from '../validate.ts';

const DAY = 24 * 60 * 60 * 1000;
const recent = new Map<string, number[]>(); // who reported when; in memory only, to stop floods

/**
 * Report a slip that has been read out. The server can't read slips, so the phone sends the text along, after telling
 * the person that it will. Who reported it is not kept.
 */
export function report(c: KnownClient, { boxId, slipId, reason, text }: Message): ActionResult {
  const box = getBox(boxId);
  requireMember(box, c.uid);
  const slip = box.slips[String(slipId)];
  if (!slip?.revealed) fail('That slip is gone.');
  if (typeof reason !== 'string' || !REPORT_REASONS.includes(reason)) fail('Pick a reason.');
  const clean = cleanText(text, MAX_SLIP_TEXT, 'The slip');
  const times = (recent.get(c.uid) ?? []).filter((t) => Date.now() - t < DAY);
  if (times.length >= MAX_REPORTS_PER_DAY) fail('You have sent a lot of reports today. Email us instead (see the terms).');
  recent.set(c.uid, [...times, Date.now()]);
  const id = newId();
  data.reports[id] = { id, at: Date.now(), reason, text: clean, boxId: box.id, slipId: slip.id };
  save();
  return {};
}

/** Host: take someone out of the box and keep them out, even with a new invite. */
export function ban(c: KnownClient, { boxId, memberId }: Message): ActionResult {
  const box = getBox(boxId);
  requireHost(box, c.uid);
  const id = requireOtherMember(box, c.uid, memberId);
  box.banned = { ...box.banned, [id]: box.members[id]!.nickname };
  removeMember(box, id);
  return { changed: box.id };
}

/** Host: let someone join again. */
export function unban(c: KnownClient, { boxId, memberId }: Message): ActionResult {
  const box = getBox(boxId);
  requireHost(box, c.uid);
  delete box.banned?.[String(memberId)];
  return { changed: box.id };
}
