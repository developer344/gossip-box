// Handling reports. Only reachable from the machine itself, on its own port, never through the public address.
// Used by infra/reports.sh.

import { createServer } from 'node:http';
import { broadcast } from './clients.ts';
import { ADMIN_PORT } from './config.ts';
import { data, save } from './store.ts';

const steps: Record<string, (boxId: string, slipId: string) => void> = {
  dismiss: () => {},
  'remove-slip': (boxId, slipId) => {
    const box = data.boxes[boxId];
    if (!box) return;
    delete box.slips[slipId];
    if (box.currentSlipId === slipId) box.currentSlipId = null;
    broadcast(boxId);
  },
  'delete-box': (boxId) => {
    const box = data.boxes[boxId];
    if (!box) return;
    delete data.codes[box.code];
    delete data.boxes[boxId];
    broadcast(boxId);
  },
};

export function startAdmin(): void {
  const http = createServer((req, res) => {
    const answer = (status: number, body: unknown) => {
      res.writeHead(status, { 'content-type': 'application/json' });
      res.end(JSON.stringify(body, null, 2) + '\n');
    };
    // A web page can't send this header, so a site open on the same machine can't get in.
    if (req.headers['x-gossip-admin'] !== '1') return answer(403, 'Forbidden');
    if (req.method === 'GET') return answer(200, Object.values(data.reports).sort((a, b) => a.at - b.at));
    const [, id = '', step = ''] = (req.url ?? '').split('/');
    const report = Object.hasOwn(data.reports, id) ? data.reports[id] : undefined;
    const run = Object.hasOwn(steps, step) ? steps[step] : undefined;
    if (req.method !== 'POST' || !report || !run) return answer(404, 'No such report or step.');
    run(report.boxId, report.slipId);
    delete data.reports[id];
    save();
    answer(200, `${step}: done`);
  });
  http.on('error', (e) => console.error('Reports are not available:', e.message));
  http.listen(ADMIN_PORT, '127.0.0.1');
}
