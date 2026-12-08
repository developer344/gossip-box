// Every request a phone can make, by its `type`.
//
// An action gets (client, message) and returns the data to reply with.
// If it returns `changed: boxId`, that box is saved and sent to everyone watching it.
// To refuse, it calls fail('message for the person').

import * as membership from './membership.mjs';
import * as settings from './settings.mjs';
import * as slips from './slips.mjs';

export const actions = { ...membership, ...slips, ...settings };
