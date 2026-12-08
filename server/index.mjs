// The Gossip Box server.
// One small program that every phone connects to over a WebSocket.
// Run it with:  npm run server      (listens on port 3001 by default)
//
// Privacy promises this server keeps:
//  * a slip never stores who wrote it                       (actions/slips.mjs)
//  * the text of a slip is never sent to anyone (the host included)
//    until the host pulls it out of the box; the server picks the slip at random
//  * people only see counts of reactions and guesses, plus their own choice   (views.mjs)
//
// Where things are:
//   config.mjs     ports, file paths and limits
//   store.mjs      the data in memory and saving it to data.json
//   socket.mjs     WebSocket connections: hello, flood limit, running requests
//   actions/       one function per request a phone can make
//   views.mjs      what each person is allowed to see of a box
//   boxes.mjs      box lookups and permission checks
//   clients.mjs    connected phones and live updates
//   ids.mjs        ids, join codes, user ids
//   validate.mjs   friendly errors and text checks

import { createServer } from 'node:http';
import { networkInterfaces } from 'node:os';
import { DATA_FILE, PORT } from './config.mjs';
import { attach } from './socket.mjs';
import { load, saveNow } from './store.mjs';

load();

const http = createServer((req, res) => {
  res.writeHead(200, { 'content-type': 'text/plain; charset=utf-8' });
  res.end('The Gossip Box server is running.\n');
});
attach(http);

http.listen(PORT, () => {
  const ips = Object.values(networkInterfaces())
    .flat()
    .filter((n) => n && n.family === 'IPv4' && !n.internal)
    .map((n) => n.address);
  console.log(`\n  The Gossip Box server is running on port ${PORT}`);
  for (const ip of ips) console.log(`  Phones on this Wi-Fi can reach it at  ws://${ip}:${PORT}`);
  console.log(`  Data is saved in ${DATA_FILE}\n`);
});

function shutdown() {
  saveNow();
  process.exit(0);
}
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
