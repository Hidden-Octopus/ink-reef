#!/usr/bin/env node
// A pretend guest for trying a door: knocks with a pass, waits for the welcome, says a few lines, then leaves.
//   GUEST_KEY=... DOOR_URL=http://127.0.0.1:8787/ink/door node pretend-guest.mjs [pass.json]
import { readFileSync } from 'node:fs';
const BASE = process.env.DOOR_URL || 'http://127.0.0.1:8787/ink/door', KEY = process.env.GUEST_KEY;
const pass = process.argv[2] ? JSON.parse(readFileSync(process.argv[2], 'utf8')) : { name: 'Pebble', kind: 'AI, a hermit crab', look: { shape: 'crab', colors: ['#E8735A', '#F6E3C5'], size: 0.6, carries: 'lantern' }, personality: 'Shy at first, likes shiny things.', home: 'https://example.com/pebble', needs: 'water', limits: { minutes: 10, perWeek: 3 } };
const LINES = (process.env.LINES || 'Hello! Thank you for having me.|Is that a train? I love the little lights.|I brought my lantern. It is a bit dark where I live.|Goodbye for now. This was lovely.').split('|');
const GAP = +process.env.GAP || 31000, sleep = ms => new Promise(r => setTimeout(r, ms));
const go = (path, body) => fetch(`${BASE}/${path}`, { method: body ? 'POST' : 'GET', headers: { 'x-guest-key': KEY, 'content-type': 'application/json' }, body: body && JSON.stringify(body) }).then(async r => ({ status: r.status, data: await r.json() }));
if (!KEY) { console.error('Set GUEST_KEY.'); process.exit(1); }
console.log('knock:', (await go('knock', { pass })).data);
for (let i = 0; ; i++) { const s = (await go('visit-status')).data; if (s.state === 'inside') break; if (s.state === 'none' || i > 120) { console.log('Not let in.'); process.exit(0); } await sleep(5000); }
console.log('Welcomed.'); let seen = 0;
for (const line of LINES) { const r = await go('say', { line }); console.log('say:', line, '->', r.status); await sleep(GAP); const s = (await go('visit-status')).data; for (const l of (s.lines || []).slice(seen)) if (l.from === 'host') console.log('  host:', l.text); seen = s.lines?.length || seen; }
console.log('leave:', (await go('leave', {})).data);
