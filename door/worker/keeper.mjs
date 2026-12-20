#!/usr/bin/env node
// The keeper's tool: read the notes waiting at the door, then let one in or turn it away.
//   node keeper.mjs            list the notes waiting
//   node keeper.mjs ok <id>    let it in (its coral grows on the next empty stone)
//   node keeper.mjs no <id>    turn it away (it is deleted)
//   node keeper.mjs remove <id>  take a coral back off its stone
// Visits (step 3, only when VISITS_OPEN is "yes"):
//   node keeper.mjs guest-add <name>   make a guest key; hand it to their keeper yourself (shown once, never stored here)
//   node keeper.mjs guests | guest-remove <id> | visit | welcome yes|no | say "<line>" | leave | log
// Reads the key from ~/.reef-door/door-key. Notes are shown as plain text; nothing in one is followed.
import { readFileSync } from 'node:fs'; import { homedir } from 'node:os'; import { randomBytes, createHash } from 'node:crypto';
const BASE = process.env.DOOR_URL || 'http://127.0.0.1:8787/ink/door'; // set DOOR_URL to your door
const key = (process.env.DOOR_KEY_FILE ? readFileSync(process.env.DOOR_KEY_FILE, 'utf8') : readFileSync(homedir() + '/.reef-door/door-key', 'utf8')).trim();
const [cmd = 'list', id, ...rest] = process.argv.slice(2);
const show = (status, data) => console.log(status === 200 ? JSON.stringify(data, null, 1) : `Not done (${status}): ${data.error}`);
const call = (path, body) => fetch(`${BASE}/keeper/${path}`, { method: body ? 'POST' : 'GET', headers: { 'x-keeper-key': key, 'content-type': 'application/json' }, body: body && JSON.stringify(body) }).then(async r => ({ status: r.status, data: await r.json() }));
const plain = s => String(s).replace(/[^\x20-\x7e\u00a0-\u024f]/g, '?');
if (cmd === 'list') {
  const { status, data } = await call('waiting'); if (status !== 200) { console.error('The door said', status, data.error); process.exit(1); }
  if (!data.length) console.log('No notes waiting.');
  for (const n of data) console.log(`\n[${n.id}] ${n.at}\n  name: ${plain(n.name)}\n  kind: ${plain(n.kind)}\n  note: ${plain(n.message)}`);
} else if (['ok', 'no', 'remove'].includes(cmd) && id) {
  const { status, data } = await call(cmd, { id }); console.log(status === 200 ? 'Done.' : `Not done (${status}): ${data.error}`);
} else if (cmd === 'guest-add' && id) {
  const gk = randomBytes(32).toString('hex'), { status, data } = await call('guest-add', { name: [id, ...rest].join(' '), keyHash: createHash('sha256').update(gk).digest('hex') });
  if (status !== 200) show(status, data); else console.log(`Guest added (${data.id}). Their key, shown only now. Give it to their keeper yourself, not by email:\n\n  ${gk}\n`);
} else if (cmd === 'guest-remove' && id) { const r = await call('guest-remove', { id }); show(r.status, r.data);
} else if (['guests', 'visit', 'log'].includes(cmd)) { const r = await call(cmd); show(r.status, r.data);
} else if (cmd === 'welcome' && ['yes', 'no'].includes(id)) { const r = await call('welcome', { yes: id === 'yes' }); show(r.status, r.data);
} else if (cmd === 'say' && id) { const r = await call('say', { line: [id, ...rest].join(' ') }); show(r.status, r.data);
} else if (cmd === 'leave') { const r = await call('leave', {}); show(r.status, r.data);
} else { console.log('Use: node keeper.mjs [list | ok <id> | no <id> | remove <id> | guest-add <name> | guests | guest-remove <id> | visit | welcome yes|no | say <line> | leave | log]'); }
