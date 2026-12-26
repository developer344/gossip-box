// The page an invite link opens in a browser. It hands the invite over to the app.
//
// The invite sits after the # in the link. Browsers never send that part to a server, so the secret inside it stays
// on the phone. The page may not load or contact anything else either (see the content security policy).

import { createHash } from 'node:crypto';
import type { ServerResponse } from 'node:http';

const script = `
const invite = location.hash.slice(1).toUpperCase();
if (/^[A-Z2-9]{6}(-[A-Z2-9]{4}){4}$/.test(invite)) {
  document.getElementById('code').textContent = invite;
  document.getElementById('open').href = 'gossipbox://join?c=' + invite;
} else {
  document.getElementById('ok').hidden = true;
  document.getElementById('bad').hidden = false;
}`;

const page = `<!doctype html>
<html lang="en">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width">
<title>The Gossip Box</title>
<style>
body { background: #1B1020; color: #fff; font: 17px/1.5 system-ui, sans-serif; text-align: center; max-width: 26em; margin: 15vh auto; padding: 0 24px }
a { display: block; background: #F4C15D; color: #2B1B12; font-weight: 700; padding: 14px; border-radius: 16px; text-decoration: none; margin: 28px 0 }
code { font-size: 18px; font-weight: 700; color: #F4C15D; user-select: all }
</style>
<h1>You’re invited to a Gossip Box</h1>
<div id="ok">
<a id="open">Open the app</a>
<p>If nothing happens, open The Gossip Box yourself and paste this code under “Join a box”:</p>
<p><code id="code"></code></p>
</div>
<p id="bad" hidden>This link is incomplete. Ask your friend to send it again.</p>
<script>${script}</script>
</html>`;

const hash = createHash('sha256').update(script).digest('base64');

export function sendInvitePage(res: ServerResponse): void {
  res.writeHead(200, {
    'content-type': 'text/html; charset=utf-8',
    'content-security-policy': `default-src 'none'; style-src 'unsafe-inline'; script-src 'sha256-${hash}'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'`,
    'referrer-policy': 'no-referrer',
    'x-content-type-options': 'nosniff',
  });
  res.end(page);
}
