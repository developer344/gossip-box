import { TextKey, t } from './i18n';

// The server (and the code that talks to it) explains problems in English. This finds the same message in the app's
// language, so phones don't need a new server, and an old app still shows something readable for a new message.

const MESSAGES: Record<string, TextKey> = {
  'This box no longer exists.': 'error.boxGone',
  'Join this box first.': 'error.joinFirst',
  'Only the host can do that.': 'error.hostOnly',
  'That person is not in this box.': 'error.notInBox',
  "That's you!": 'error.itsYou',
  'Slow down a little!': 'error.slowDown',
  'Something went wrong on the server.': 'error.server',
  'Something went wrong.': 'error.generic',
  "Nickname can't be empty.": 'error.nicknameEmpty',
  "Box name can't be empty.": 'error.boxNameEmpty',
  "The slip can't be empty.": 'error.slipEmpty',
  'Your slip is too long.': 'error.slipLong',
  'Update the app to drop slips in this box.': 'error.update',
  'Update the app to use this box.': 'error.update',
  'Unknown request.': 'error.update',
  "That code isn't complete.": 'error.codeIncomplete',
  'No box with that code. Check it with whoever made the box.': 'error.codeUnknown',
  "That code isn't right. Check the part after the first dash.": 'error.codeWrong',
  "You can't join this box.": 'error.cantJoin',
  'This box is locked. Ask the host to unlock it.': 'error.locked',
  "The host can't leave their own box.": 'error.hostLeave',
  'That slip is gone.': 'error.slipGone',
  'Pick a reason.': 'error.pickReason',
  'You have sent a lot of reports today. Email us instead (see the terms).': 'error.manyReports',
  'The box is being read right now. Wait for the next round.': 'error.beingRead',
  'This box is full!': 'error.full',
  'Open the box first.': 'error.openFirst',
  'The box is empty.': 'error.empty',
  'The host turned guessing off.': 'error.guessingOff',
  'This phone doesn’t have the key for this box. Join it again with an invite.': 'error.noKey',
  'Lost connection to the server. Trying again…': 'error.lost',
  "Can't reach the Gossip Box server.": 'error.unreachable',
  'The server took too long to answer.': 'error.timeout',
};

const TOO_LONG: Record<string, TextKey> = { Nickname: 'error.nicknameLong', 'Box name': 'error.boxNameLong', 'The slip': 'error.slipLong' };

export function translateError(message: string): string {
  const key = MESSAGES[message];
  if (key) return t(key);
  const long = /^(.+) is too long \(max (\d+)\)\.$/.exec(message);
  return long && TOO_LONG[long[1]] ? t(TOO_LONG[long[1]], { max: long[2] }) : message;
}

export const friendlyError = (e: unknown): string => translateError((e as Error)?.message || 'Something went wrong.');
