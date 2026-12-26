// The Gossip Box server.
// One small program that every phone connects to over a WebSocket.
// Run it with:  npm run server      (listens on port 3001 by default)
//
// Privacy promises this server keeps:
//  * slips arrive encrypted and the server never has the key, so whoever runs it can't read them (src/lib/crypto.ts)
//  * a slip never stores who wrote it, or when                       (actions/slips.ts)
//  * the text of a slip is never sent to anyone (the host included)
//    until the host pulls it out of the box; the server picks the slip at random
//  * people only see counts of reactions and guesses, plus their own choice   (views.ts)
//
// Where things are:
//   config.ts     ports, file paths and limits
//   store.ts      the data in memory and saving it to data.json
//   socket.ts     WebSocket connections: hello, flood limit, running requests
//   actions/       one function per request a phone can make
//   views.ts      what each person is allowed to see of a box
//   boxes.ts      box lookups and permission checks
//   clients.ts    connected phones and live updates
//   invitePage.ts the page an invite link opens
//   legalPages.ts the privacy policy and terms (privacy.md, terms.md), as web pages and for the app
//   legalText.ts  splits those documents into pieces the app can show
//   retention.ts  deleting boxes nobody uses, and old reports
//   admin.ts      handling reports, only from the machine itself
//   ids.ts        ids, join codes, user ids
//   validate.ts   friendly errors and text checks
//   types.ts      the shapes of boxes, slips, phones and messages

import { createServer } from 'node:http';
import { networkInterfaces } from 'node:os';
import { startAdmin } from './admin.ts';
import { DATA_FILE, PORT } from './config.ts';
import { sendInvitePage } from './invitePage.ts';
import { sendLegalPage } from './legalPages.ts';
import { startRetention } from './retention.ts';
import { attach } from './socket.ts';
import { load, saveNow } from './store.ts';

load();
startRetention();
startAdmin();

const http = createServer((req, res) => {
  const path = req.url?.split('?')[0];
  if (path === '/join') return sendInvitePage(res);
  if (path === '/privacy') return sendLegalPage(res, 'privacy');
  if (path === '/terms') return sendLegalPage(res, 'terms');
  res.writeHead(200, { 'content-type': 'text/plain; charset=utf-8' });
  res.end('The Gossip Box server is running.\n');
});
attach(http);

http.listen(PORT, () => {
  const ips = Object.values(networkInterfaces())
    .flat()
    .filter((n) => n !== undefined)
    .filter((n) => n.family === 'IPv4' && !n.internal)
    .map((n) => n.address);
  console.log(`\n  The Gossip Box server is running on port ${PORT}`);
  for (const ip of ips) console.log(`  Phones on this Wi-Fi can reach it at  ws://${ip}:${PORT}`);
  console.log(`  Data is saved in ${DATA_FILE}\n`);
});

function shutdown(): void {
  saveNow();
  process.exit(0);
}
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
