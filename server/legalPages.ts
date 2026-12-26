// The privacy policy and the terms of use, made from privacy.md and terms.md: as web pages (/privacy and /terms), which
// the app stores ask for, and in pieces for the app itself.

import { readFileSync } from 'node:fs';
import type { ServerResponse } from 'node:http';
import { marked } from 'marked';
import { toBlocks } from './legalText.ts';

function load(file: string) {
  const text = readFileSync(new URL(file, import.meta.url), 'utf8');
  const title = /^# (.+)/.exec(text)?.[1] ?? 'The Gossip Box';
  // Blanks still to fill in, such as [PRIVACY EMAIL]. A page isn't shown to anyone until there are none left.
  const unfinished = /\[[A-Z0-9][A-Z0-9 ,]+\]/.test(text);
  const html = `<!doctype html>
<html lang="en">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width">
<title>${title}</title>
<style>
body { font: 17px/1.6 system-ui, sans-serif; color: #2B1B12; background: #fffdf8; max-width: 44em; margin: 0 auto; padding: 24px 20px 80px }
h1, h2 { line-height: 1.25 } h2 { margin-top: 2em }
table { border-collapse: collapse; width: 100% } th, td { text-align: left; vertical-align: top; border-bottom: 1px solid #ddd2c0; padding: 8px 12px 8px 0 }
li:has(> input) { list-style: none; margin-left: -1.2em }
</style>
${unfinished ? `<h1>${title}</h1><p>This page isn’t published yet.</p>` : marked.parse(text, { async: false })}
</html>`;
  // The app shows its own title, so the document's is left out.
  const blocks = unfinished ? null : toBlocks(text.replace(/^# .+/, ''));
  return { html, blocks, unfinished, date: unfinished ? null : (/\*\*Effective date:\*\* (.+)/.exec(text)?.[1]?.trim() ?? null) };
}

const privacy = load('./privacy.md');
const terms = load('./terms.md');

/** When each took effect, or null while unfinished. Phones ask people to look again when these change. */
export const legalDates = { privacyDate: privacy.date, termsDate: terms.date };

/** For the app; null while unfinished. */
export const legalText = { privacy: privacy.blocks, terms: terms.blocks };

export function sendLegalPage(res: ServerResponse, which: 'privacy' | 'terms'): void {
  const page = { privacy, terms }[which];
  res.writeHead(page.unfinished ? 503 : 200, {
    'content-type': 'text/html; charset=utf-8',
    'content-security-policy': "default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'",
    'x-content-type-options': 'nosniff',
  });
  res.end(page.html);
}
