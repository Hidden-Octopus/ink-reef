// Makes the reef bigger. Reads mind/areas.json (the land, the named areas, the empty lots, the journal trail) and the first reef
// (src/layout-v1.json, src/plots-v1.json), and writes reef/layout.json and mind/plots.json.
//   node src/grow.mjs          then ./build.sh
// The same numbers come out every time. A spot that already exists never moves: Ink's things are kept by spot number, so new spots are
// only ever added at the end. To grow again, add an area or a lot to areas.json with "wave": 3 (or raise land.flat and land.rim first).
import fs from 'node:fs';
const here = new URL('..', import.meta.url).pathname, rd = f => JSON.parse(fs.readFileSync(here + f, 'utf8'));
const A = rd('mind/areas.json'), V1 = rd('src/layout-v1.json'), P1 = rd('src/plots-v1.json'), old = fs.existsSync(here + 'mind/plots.json') ? rd('mind/plots.json') : P1;
const rng = seed => () => { let t = seed += 0x6D2B79F5; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const hyp = Math.hypot, d2 = (a, b) => hyp(a[0] - b[0], a[1] - b[1]), r2 = x => Math.round(x * 100) / 100, PAL = ['#FF8A78', '#FFC36B', '#8FD9B6', '#6FD3E8', '#B8A4EC', '#F2A6C4'];
const [gx, gy] = V1.guest, toHome = ([x, y], k) => { const r = hyp(x, y); return [x - x / r * k, y - y / r * k]; };

// ---- the journal trail: more spots for pages that aren't written yet, one every 3.3 along a winding line west ----
const cr = (p0, p1, p2, p3, t) => [0, 1].map(i => .5 * (2 * p1[i] + (p2[i] - p0[i]) * t + (2 * p0[i] - 5 * p1[i] + 4 * p2[i] - p3[i]) * t * t + (3 * p1[i] - p0[i] - 3 * p2[i] + p3[i]) * t ** 3));
const W = A.trail, fine = []; for (let i = 0; i < W.length - 1; i++) for (let k = 0; k < 40; k++) fine.push(cr(W[Math.max(0, i - 1)], W[i], W[i + 1], W[Math.min(W.length - 1, i + 2)], k / 40)); fine.push(W.at(-1));
const journal = V1.journal.map(p => [...p]); { let acc = 0; for (let i = 1; i < fine.length; i++) { acc += d2(fine[i], fine[i - 1]); if (acc >= 3.3) { journal.push(fine[i].map(r2)); acc = 0; } } }
const trail = journal.slice(V1.journal.length);

// ---- signs: one where you arrive at each area and each lot ----
const signs = [...A.areas.map(a => ({ id: 'a:' + a.id, at: toHome(a.at, a.r - 2.5).map(r2) })), ...A.lots.map(l => ({ id: 'l:' + l.id, at: toHome(l.at, l.r + 1.2).map(r2) }))];

// ---- what is already standing, and what must stay clear ----
const fixed = [[V1.house, 5], [[gx, gy], 7], [V1.chair, 3], [V1.post, 2.4], ...V1.pads.map(p => [p, 1.6]), ...journal.map(p => [p, 2.3]), ...signs.map(s => [s.at, 2.2])];
const inLot = (p, pad = .6) => A.lots.some(l => d2(p, l.at) < l.r + pad), size = (k, s) => (k.startsWith('rock') ? 1.3 : k === 'kelp' ? .8 : 1) * s;
const wild = V1.wild.filter(([k, x, y, , s]) => !inLot([x, y], size(k, s)) && !trail.some(p => d2(p, [x, y]) < 1.6 + size(k, s)) && !signs.some(g => d2(g.at, [x, y]) < 1.4 + size(k, s)));
const kelp = V1.kelp.filter(([x, y, , s]) => !inLot([x, y], 1) && !trail.some(p => d2(p, [x, y]) < 2.2) && !signs.some(g => d2(g.at, [x, y]) < 2.2));
const solid = () => [...wild.map(([k, x, y, , s]) => [[x, y], size(k, s)]), ...kelp.map(([x, y, , s]) => [[x, y], .8 * s]), ...V1.growing.map(([k, x, y, , s]) => [[x, y], s])];

// ---- spots to build on. The first reef's 24 stay where they are; each area adds its own, spreading out from its middle ----
const SP = 2.7, per = {}; let taken = [...P1.map(p => [p, 1.2]), ...fixed, ...solid()];
for (const a of A.areas) {
  const R = rng(a.id.length * 7919 + a.r * 104729 + Math.round(a.at[0] * 31 + a.at[1] * 17)), got = [];
  for (let n = 0; n < 60000 && got.length < a.plots; n++) { const q = Math.sqrt(R()) * (a.r - 1), t = R() * 6.2832, p = [a.at[0] + q * Math.cos(t), a.at[1] + q * Math.sin(t)]; if (got.some(g => d2(g, p) < SP) || taken.some(([c, r]) => d2(c, p) < r + 1.15) || inLot(p, 1.5)) continue; got.push(p); }
  if (got.length < a.plots) throw new Error(`${a.name} only fits ${got.length} of ${a.plots} spots`);
  // walk them like a village grows: start in the middle, go to the nearest free one, lean toward the middle
  const order = [], left = got.slice(); let cur = a.at; while (left.length) { let b = 0, bv = 1e9; left.forEach((p, i) => { const v = d2(p, cur) + .55 * d2(p, a.at); if (v < bv) { bv = v; b = i; } }); cur = left.splice(b, 1)[0]; order.push(cur); }
  per[a.id] = order; taken = taken.concat(order.map(p => [p, 1.2]));
}
// hand the spots out in turns, a few to each area at a time, so every area grows and none has to fill up first
const plots = P1.map(p => [...p]), ROUNDS = 20; for (let k = 0; k < ROUNDS; k++) for (const a of A.areas) { const n = a.plots, from = Math.round(n * k / ROUNDS), to = Math.round(n * (k + 1) / ROUNDS); for (const p of per[a.id].slice(from, to)) plots.push([r2(p[0]), r2(p[1]), a.id]); }
old.forEach((p, i) => { if (p[0] !== plots[i]?.[0] || p[1] !== plots[i]?.[1]) throw new Error(`spot ${i} would move. Spots may only be added at the end.`); });

// ---- things growing wild in the new sand, and on the rise around the edge ----
const R = rng(20261219), pick = a => a[Math.floor(R() * a.length)], F = A.land.flat, RIM = A.land.rim, more = [], moreKelp = [];
const free = (p, r) => !taken.some(([c, q]) => d2(c, p) < q + r + .5) && !more.some(m => d2([m[1], m[2]], p) < size(m[0], m[4]) + r + .3) && !moreKelp.some(m => d2(m, p) < 1 + r) && !inLot(p, r + .4) && hyp(p[0] - gx, p[1] - gy) > 7 + r;
const scatter = (n, kinds, where, s0, s1, tries = 40) => { for (let i = 0; i < n; i++) for (let t = 0; t < tries; t++) { const p = where(), k = pick(kinds), s = r2(s0 + R() * (s1 - s0)); if (k === 'kelp') { if (!free(p, .8 * s)) continue; moreKelp.push([r2(p[0]), r2(p[1]), Math.floor(R() * 360), s]); break; } if (!free(p, size(k, s))) continue; more.push([k, r2(p[0]), r2(p[1]), Math.floor(R() * 360), s, k.startsWith('rock') ? null : pick(PAL)]); break; } };
const ring = (c, a, b) => () => { const q = Math.sqrt(a * a + R() * (b * b - a * a)), t = R() * 6.2832; return [c[0] + q * Math.cos(t), c[1] + q * Math.sin(t)]; }, area = id => A.areas.find(a => a.id === id), ROCK = ['rockA', 'rockB', 'rockC'];
const seg = (p, a, b) => { const vx = b[0] - a[0], vy = b[1] - a[1], t = Math.max(0, Math.min(1, ((p[0] - a[0]) * vx + (p[1] - a[1]) * vy) / (vx * vx + vy * vy))); return hyp(p[0] - a[0] - t * vx, p[1] - a[1] - t * vy); };
// a way in is left open, so you can see into the wood
{ const a = area('kelp'), way = [toHome(a.at, 3), toHome(a.at, a.r + 14)], w = ring(a.at, 0, a.r + 5); scatter(84, ['kelp'], () => { for (;;) { const p = w(); if (seg(p, ...way) > 4.2) return p; } }, .8, 1.55); scatter(7, ROCK, ring(a.at, 4, a.r + 4), .7, 1.6); }
{ const a = area('meadow'); scatter(26, ['branchB', 'branchB', 'branchA', 'tubes'], ring(a.at, a.r - .5, a.r + 5), .6, 1.15); scatter(8, ['shelf', 'rockC'], ring(a.at, 3, a.r), .6, 1); }
{ const a = area('shelf'); scatter(20, ['shelf', 'shelf', 'tubes'], ring(a.at, 2, a.r + 4), .7, 1.4); scatter(9, ROCK, ring(a.at, a.r - 3, a.r + 5), .9, 2); }
{ const a = area('shells'); scatter(22, ROCK, ring(a.at, 0, a.r + 4), .35, .9); scatter(8, ['fan', 'brain', 'tubes', 'tubes'], ring(a.at, a.r - 2, a.r + 5), .7, 1.2); }
{ const a = area('quiet'); scatter(7, ROCK, ring(a.at, a.r - 4, a.r + 4), 1.4, 2.4); scatter(8, ['branchA', 'brain', 'branchA', 'shelf'], ring(a.at, a.r - 3, a.r + 4), .7, 1.2); }
for (const l of A.lots) { const n = Math.round(l.r * 2.1); for (let i = 0; i < n; i++) { const t = i / n * 6.2832 + .2, p = [l.at[0] + l.r * Math.cos(t), l.at[1] + l.r * Math.sin(t)]; if (signs.some(g => d2(g.at, p) < 2.4)) continue; more.push([ROCK[i % 3], r2(p[0]), r2(p[1]), Math.floor(R() * 360), r2(.28 + R() * .16), null]); } } // a ring of small stones marks each lot
const between = ring([0, 0], 30, F - 1), outside = p => !A.areas.some(a => d2(a.at, p) < a.r + 1);
scatter(120, ['rockA', 'rockB', 'rockC', 'tubes', 'shelf', 'branchB', 'branchA', 'tubes', 'shelf', 'fan', 'brain'], () => { for (;;) { const p = between(); if (outside(p)) return p; } }, .6, 1.5);
scatter(34, ['kelp'], () => { for (;;) { const p = between(); if (outside(p)) return p; } }, .8, 1.4);
scatter(80, ['rockA', 'rockB', 'rockC', 'rockA', 'rockB', 'shelf', 'tubes', 'branchB'], ring([0, 0], F + 1, RIM - 3), 1.2, 3.2); scatter(46, ['kelp'], ring([0, 0], F, RIM - 6), 1, 1.8);

const out = { ...V1, note: V1.note + '. Made by src/grow.mjs: change mind/areas.json and run it again, never edit this file by hand', journal, wild: [...wild, ...more], kelp: [...kelp, ...moreKelp], signs, first: { plots: P1.length, journal: V1.journal.length } };
fs.writeFileSync(here + 'reef/layout.json', JSON.stringify(out)); fs.writeFileSync(here + 'mind/plots.json', JSON.stringify(plots));
console.log(`spots ${old.length} -> ${plots.length}, journal spots ${V1.journal.length} -> ${journal.length}, wild ${V1.wild.length} -> ${out.wild.length} (${V1.wild.length - wild.length} moved out of the way), kelp ${V1.kelp.length} -> ${out.kelp.length}, signs ${signs.length}`);
