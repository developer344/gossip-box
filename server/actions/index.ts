// Every request a phone can make, by its `type`.
//
// An action gets (client, message) and returns the data to reply with.
// If it returns `changed: boxId`, that box is saved and sent to everyone watching it.
// To refuse, it calls fail('message for the person').

import type { Action } from '../types.ts';
import * as legal from './legal.ts';
import * as membership from './membership.ts';
import * as safety from './safety.ts';
import * as settings from './settings.ts';
import * as slips from './slips.ts';

export const actions: Record<string, Action> = { ...membership, ...slips, ...settings, ...safety, ...legal };
