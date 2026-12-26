// The privacy policy and the terms of use, for showing inside the app.

import { legalText } from '../legalPages.ts';
import type { ActionResult, KnownClient, Message } from '../types.ts';

/** The pieces of a document, or null while it isn't finished. */
export function legal(_c: KnownClient, { which }: Message): ActionResult {
  return { blocks: legalText[which === 'terms' ? 'terms' : 'privacy'] };
}
