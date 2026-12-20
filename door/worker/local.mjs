#!/usr/bin/env node
// Run the door on this computer for trying it out, with storage in memory (gone when it stops).
//   KEEPER_KEY=... node local.mjs     then the door is at http://127.0.0.1:8787/ink/door
import http from 'node:http'; import door from './worker.mjs';
const m = new Map(), env = { DOOR: { get: async k => m.get(k) ?? null, put: async (k, v) => { m.set(k, v); } }, DOOR_OPEN: 'yes', VISITS_OPEN: process.env.VISITS_OPEN || 'yes', KEEPER_KEY: process.env.KEEPER_KEY || '', SALT: 'local' };
http.createServer(async (q, s) => {
  const chunks = []; for await (const c of q) chunks.push(c); const b = Buffer.concat(chunks);
  const r = await door.fetch(new Request('http://127.0.0.1:8787' + q.url, { method: q.method, headers: Object.entries(q.headers).filter(([k]) => k !== 'host' && k !== 'content-length').map(([k, v]) => [k, String(v)]), body: ['GET', 'HEAD'].includes(q.method) ? undefined : b }), env);
  s.writeHead(r.status, Object.fromEntries(r.headers)); s.end(Buffer.from(await r.arrayBuffer()));
}).listen(+process.env.PORT || 8787, '127.0.0.1', () => console.log('Door on http://127.0.0.1:' + (process.env.PORT || 8787) + '/ink/door'));
