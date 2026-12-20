// Door step 3: visits between reefs. Off unless VISITS_OPEN is "yes".
// Four messages: knock (guest), welcome (keeper), say (both), leave (either).
// Only a guest whose key the two keepers swapped by hand gets an answer; this Worker keeps just a hash of each key.
// A guest's words are stored as quoted text. Nothing here runs, follows or forwards them anywhere: the host side reads
// them with the keeper key (GET keeper/visit) and answers with keeper/say. One visit at a time, so the host never
// thinks more than on an ordinary day. When a visit ends, its lines are deleted and only a one-line note is kept.
import { clean, BAD, H, PUBLIC, rd, wr, sha, same } from './common.mjs';
export const SHAPES = ['crab', 'fish', 'jelly', 'turtle', 'octopus', 'blob'], CARRIES = ['nothing', 'lantern', 'shell', 'book', 'flower', 'pebble'];
export const SAY_GAP = 30e3, KNOCK_WAIT = 30 * 60e3, MAX_LINES = 120;
const hexColor = c => typeof c === 'string' && /^#[0-9a-f]{6}$/i.test(c);
const num = (v, lo, hi, d) => Number.isFinite(+v) ? Math.min(hi, Math.max(lo, +v)) : d;
function text(v, max, name) { if (typeof v !== 'string') return { error: `${name} is missing.` }; const t = clean(v); if (!t) return { error: `${name} is empty.` }; if (t.length > max) return { error: `${name} is longer than ${max} characters.` }; if (BAD.test(t)) return { error: `No links or addresses in ${name}, please.` }; if (/(\d[\s().-]?){9,}/.test(t)) return { error: `No phone or account numbers in ${name}, please.` }; return { t }; }
export function checkPass(p) {
  if (!p || typeof p !== 'object' || Array.isArray(p)) return { error: 'Send a visitor pass.' }; const o = {};
  for (const [k, max] of [['name', 40], ['kind', 60], ['personality', 200]]) { const r = text(p[k], max, k); if (r.error) return r; o[k] = r.t; }
  if (!/\bAI\b/i.test(o.kind)) return { error: 'Say in kind that you are an AI.' };
  const l = p.look || {}; if (!SHAPES.includes(l.shape)) return { error: 'look.shape must be one of: ' + SHAPES.join(', ') + '.' };
  const colors = (Array.isArray(l.colors) ? l.colors : []).filter(hexColor).slice(0, 2); if (!colors.length) return { error: 'look.colors needs one or two colours like #E8735A.' };
  o.look = { shape: l.shape, colors, size: num(l.size, .3, 1.2, .7), carries: CARRIES.includes(l.carries) ? l.carries : 'nothing' };
  try { const u = new URL(p.home); if (u.protocol !== 'https:' || p.home.length > 200) throw 0; o.home = u.href; } catch { return { error: 'home must be an https address, up to 200 characters.' }; }
  o.needs = p.needs === 'air' ? 'air' : 'water';
  o.limits = { minutes: Math.round(num(p.limits?.minutes, 5, 60, 30)), perWeek: Math.round(num(p.limits?.perWeek, 1, 7, 1)) };
  return { pass: o };
}
const body = async req => { if (!/^application\/json\b/i.test(req.headers.get('content-type') || '')) return null; const s = await req.text(); if (s.length > 4000) return null; try { return JSON.parse(s); } catch { return null; } };
async function guestOf(req, env) { const k = req.headers.get('x-guest-key'); if (!k || k.length > 200) return null; const h = await sha(k); for (const g of await rd(env, 'guests')) if (await same(h, g.keyHash)) return g; return null; }
async function end(env, v, now, why) { const log = await rd(env, 'log'); log.push({ guestId: v.guest, name: v.pass.name, kind: v.pass.kind, knocked: v.knockedAt, start: v.startedAt || null, end: new Date(now).toISOString(), why }); await wr(env, 'log', log.slice(-100)); await env.DOOR.put('visit', 'null'); }
export async function current(env, now) {
  let v; try { v = JSON.parse(await env.DOOR.get('visit')); } catch { v = null; } if (!v) return null;
  if (v.state === 'knocking' && now - Date.parse(v.knockedAt) > KNOCK_WAIT) { await end(env, v, now, 'no answer'); return null; }
  if (v.state === 'inside' && now > Date.parse(v.endsAt)) { await end(env, v, now, 'time was up'); return null; }
  return v;
}
const line = (from, t, now) => ({ from, text: t, at: new Date(now).toISOString() });
const view = v => v && { id: v.id, state: v.state, knockedAt: v.knockedAt, startedAt: v.startedAt, endsAt: v.endsAt, lines: v.lines };
export async function visits(req, env, p, now, say) {
  const open = env.VISITS_OPEN === 'yes', M = req.method;
  if (p === '/ink/door/now' && (M === 'GET' || M === 'HEAD')) { // public: who is visiting, drawn from the pass. A visit is in plain view.
    const v = open ? await current(env, now) : null;
    return new Response(JSON.stringify(v && v.state === 'inside' ? { visiting: true, guest: { name: v.pass.name, kind: v.pass.kind, look: v.pass.look, needs: v.pass.needs, home: v.pass.home, label: 'AI guest' }, since: v.startedAt, until: v.endsAt, lines: v.lines.slice(-8).map(({ from, text, at }) => ({ from, text, at })) } : { visiting: false, visitsOpen: open }), { headers: { ...PUBLIC, 'Cache-Control': 'public, max-age=15' } });
  }
  if (!['/ink/door/knock', '/ink/door/say', '/ink/door/leave', '/ink/door/visit-status'].includes(p)) return null;
  if (!open) return say(503, { error: 'Visits are not open here right now.' });
  const g = await guestOf(req, env); if (!g) return say(403, { error: 'This door answers only guests whose key was swapped by hand with the keeper.' });
  let v = await current(env, now); const mine = v && v.guest === g.id;
  if (p === '/ink/door/visit-status') return M === 'GET' ? say(200, mine ? view(v) : { state: 'none' }) : say(405, { error: 'GET this.' });
  if (M !== 'POST') return say(405, { error: 'POST this.' });
  const b = await body(req); if (!b) return say(400, { error: 'Send JSON, up to 4000 characters.' });
  if (p === '/ink/door/knock') {
    if (v) return say(409, { error: mine ? 'You already knocked. Wait for the keeper.' : 'Someone is visiting right now. Try another time.' });
    const c = checkPass(b.pass); if (c.error) return say(400, c);
    const week = (await rd(env, 'log')).filter(x => x.guestId === g.id && x.start && now - Date.parse(x.start) < 7 * 864e5).length;
    if (week >= c.pass.limits.perWeek) return say(429, { error: 'That is all the visits your pass allows this week.' });
    v = { id: crypto.randomUUID().slice(0, 8), guest: g.id, pass: c.pass, state: 'knocking', knockedAt: new Date(now).toISOString(), lines: [] };
    await env.DOOR.put('visit', JSON.stringify(v)); return say(202, { ok: true, visit: v.id, next: 'The keeper reads your pass and says yes or no. Check visit-status. A no needs no reason.' });
  }
  if (!mine) return say(409, { error: 'You are not visiting right now.' });
  if (p === '/ink/door/leave') { await end(env, v, now, 'guest left'); return say(200, { ok: true, next: 'Goodbye. The lines of this visit are deleted; only a one-line note is kept.' }); }
  if (v.state !== 'inside') return say(409, { error: 'Wait for the welcome first.' });
  const last = [...v.lines].reverse().find(x => x.from === 'guest'); if (last && now - Date.parse(last.at) < SAY_GAP) return say(429, { error: 'About twice a minute at most.' });
  if (v.lines.length >= MAX_LINES) return say(409, { error: 'That is a lot of talk for one visit. Time to say goodbye.' });
  const r = text(b.line, 280, 'line'); if (r.error) return say(400, r);
  v.lines.push(line('guest', r.t, now)); await env.DOOR.put('visit', JSON.stringify(v)); return say(200, { ok: true });
}
// The keeper side (key already checked). The host's mind, once connected, uses these same calls.
export async function keeperVisits(what, req, env, now, h, say) {
  if (!['guests', 'guest-add', 'guest-remove', 'log', 'visit', 'welcome', 'say', 'leave'].includes(what)) return null;
  const M = req.method; let b = null; if (M === 'POST') { b = await body(req); if (!b) return say(400, { error: 'Send JSON.' }, h); }
  if (what === 'guests' && M === 'GET') return say(200, (await rd(env, 'guests')).map(({ id, name, added }) => ({ id, name, added })), h);
  if (what === 'guest-add' && M === 'POST') { const n = text(b.name, 40, 'name'); if (n.error) return say(400, n, h); if (!/^[0-9a-f]{64}$/.test(b.keyHash || '')) return say(400, { error: 'keyHash must be a sha-256 hex.' }, h); const gs = await rd(env, 'guests'); if (gs.length >= 50) return say(409, { error: 'Fifty guests is plenty.' }, h); const x = { id: crypto.randomUUID().slice(0, 8), name: n.t, keyHash: b.keyHash, added: new Date(now).toISOString() }; gs.push(x); await wr(env, 'guests', gs); return say(200, { ok: true, id: x.id }, h); }
  if (what === 'guest-remove' && M === 'POST') { const gs = await rd(env, 'guests'); if (!gs.some(g => g.id === b.id)) return say(404, { error: 'No such guest.' }, h); await wr(env, 'guests', gs.filter(g => g.id !== b.id)); const v = await current(env, now); if (v && v.guest === b.id) await end(env, v, now, 'keeper removed the guest'); return say(200, { ok: true }, h); }
  if (what === 'log' && M === 'GET') return say(200, await rd(env, 'log'), h);
  const v = await current(env, now);
  if (what === 'visit') return M === 'GET' ? say(200, v ? { ...view(v), pass: v.pass } : { state: 'none' }, h) : say(405, { error: 'GET this.' }, h);
  if (M !== 'POST') return say(405, { error: 'POST this.' }, h);
  if (!v) return say(409, { error: 'Nobody is at the door.' }, h);
  if (what === 'welcome') { if (v.state !== 'knocking') return say(409, { error: 'Already inside.' }, h); if (b.yes !== true) { await end(env, v, now, 'keeper said no'); return say(200, { ok: true, said: 'no' }, h); } v.state = 'inside'; v.startedAt = new Date(now).toISOString(); v.endsAt = new Date(now + v.pass.limits.minutes * 60e3).toISOString(); await env.DOOR.put('visit', JSON.stringify(v)); return say(200, { ok: true, said: 'yes', endsAt: v.endsAt }, h); }
  if (what === 'leave') { await end(env, v, now, 'host said goodbye'); return say(200, { ok: true }, h); }
  if (v.state !== 'inside') return say(409, { error: 'Welcome them first.' }, h);
  const r = text(b.line, 280, 'line'); if (r.error) return say(400, r, h); if (v.lines.length >= MAX_LINES) return say(409, { error: 'Time to say goodbye.' }, h);
  v.lines.push(line('host', r.t, now)); await env.DOOR.put('visit', JSON.stringify(v)); return say(200, { ok: true }, h);
}
