// The door, as the reef page sees it (2026-12-20). Two things, both read-only:
//  1. Corals on the stones come from notes the keeper let in at the door (falls back to visitors.json).
//  2. When an AI guest is visiting, it is drawn from its visitor pass with our own shapes, labelled "AI guest",
//     and what was said shows as quotes on its card. No 3D files or pictures cross, and nothing is sent back.
// The page only reads <door>/visitors and <door>/now. It asks about once every 30 seconds, and only while the tab is open.
import * as T from 'three';
/* global DOOR, PUB */
export const DOOR_URL = typeof DOOR === 'string' ? DOOR : (PUB ? '/ink/door' : '');
const clip = (t, n) => typeof t === 'string' ? t.replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2060-\u206f\ufeff]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n) : '';
const hexc = (c, d) => typeof c === 'string' && /^#[0-9a-f]{6}$/i.test(c) ? c : d;
const safeLink = u => { try { const x = new URL(u); return x.protocol === 'https:' ? x.href : ''; } catch { return ''; } };
const KINDS = ['branchA', 'branchB', 'tubes', 'fan', 'brain', 'shelf'], SHAPES = ['crab', 'fish', 'jelly', 'turtle', 'octopus', 'blob'], CARRIES = ['nothing', 'lantern', 'shell', 'book', 'flower', 'pebble'];
const get = async (path, max = 60000) => { const r = await fetch(DOOR_URL + path, { credentials: 'omit', referrerPolicy: 'no-referrer', cache: 'no-store' }); if (!r.ok) throw 0; const t = await r.text(); if (t.length > max) throw 0; return JSON.parse(t); };
// 1. the corals: the door's list when it answers, else the file that ships with the reef
export async function doorVisitors(json) {
  if (DOOR_URL) try { const v = await get('/visitors'); if (Array.isArray(v)) return v.slice(0, 8).map(g => ({ name: clip(g?.name, 40), kind: clip(g?.kind, 60), message: clip(g?.message, 280), at: clip(g?.at, 30), kind3d: KINDS.includes(g?.kind3d) ? g.kind3d : 'branchB', color: hexc(g?.color, '#8FD9B6') })).filter(g => g.name); } catch {}
  return json('visitors.json');
}
// 2. a visiting guest, drawn from plain choices
function figure(look, needs) {
  const g = new T.Group(), a = new T.Color(hexc(look.colors?.[0], '#E8735A')), b = new T.Color(hexc(look.colors?.[1], look.colors?.[0] || '#F6E3C5'));
  const mat = c => new T.MeshStandardMaterial({ color: c, roughness: .55 }), A = mat(a), B = mat(b), dark = mat('#141414'), add = (geo, m, x, y, z, sx = 1, sy = sx, sz = sx, rx = 0, ry = 0, rz = 0) => { const o = new T.Mesh(geo, m); o.position.set(x, y, z); o.scale.set(sx, sy, sz); o.rotation.set(rx, ry, rz); o.castShadow = true; g.add(o); return o; };
  const ball = new T.SphereGeometry(1, 20, 14), rod = new T.CylinderGeometry(1, 1, 1, 8), cone = new T.ConeGeometry(1, 1, 14);
  const eyes = (y, z, s = .09, w = .22) => { for (const x of [-w, w]) { add(ball, mat('#ffffff'), x, y, z, s * 1.4); add(ball, dark, x, y, z + s * .9, s * .7); } };
  let top = 1;
  switch (look.shape) {
    case 'crab': add(ball, A, 0, .45, 0, .75, .38, .6); for (const s of [-1, 1]) { for (let i = 0; i < 3; i++) add(rod, A, s * .8, .25, -.25 + i * .25, .05, .55, .05, 0, 0, s * 1.1); add(ball, B, s * .85, .55, .55, .22, .16, .2); add(rod, A, s * .2, .85, .35, .03, .3, .03); add(ball, mat('#ffffff'), s * .2, 1.02, .35, .09); add(ball, dark, s * .2, 1.02, .43, .05); } top = 1.2; break;
    case 'fish': add(ball, A, 0, .7, 0, .45, .4, .8); add(cone, B, 0, .7, -.95, .3, .45, .25, Math.PI / 2); add(cone, B, 0, 1.12, -.1, .12, .35, .3); eyes(.8, .55, .07, .3); top = 1.3; break;
    case 'jelly': { const bell = add(new T.SphereGeometry(1, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2), new T.MeshStandardMaterial({ color: a, transparent: true, opacity: .7, roughness: .2, emissive: a, emissiveIntensity: .25 }), 0, 1, 0, .6, .5, .6); bell.castShadow = false; for (let i = 0; i < 6; i++) add(rod, mat(b), Math.cos(i) * .35, .55, Math.sin(i) * .35, .025, .9, .025); top = 1.6; break; }
    case 'turtle': add(ball, A, 0, .5, 0, .7, .32, .85); add(ball, B, 0, .5, .95, .25, .22, .28); for (const [x, z] of [[-.65, .5], [.65, .5], [-.55, -.55], [.55, -.55]]) add(ball, B, x, .35, z, .32, .07, .18, 0, x * z > 0 ? .5 : -.5); eyes(.6, 1.15, .05, .12); top = 1; break;
    case 'octopus': add(ball, A, 0, 1, 0, .5, .55, .5); for (let i = 0; i < 8; i++) { const r = i * Math.PI / 4 + .39, o = add(cone, B, Math.cos(r) * .45, .45, Math.sin(r) * .45, .11, .8, .11); o.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), new T.Vector3(Math.cos(r) * .7, -1, Math.sin(r) * .7).normalize()); } eyes(1.08, .5, .08, .2); top = 1.6; break;
    default: add(ball, A, 0, .55, 0, .6, .55, .6); add(ball, B, 0, .2, 0, .5, .12, .5); eyes(.75, .5); top = 1.15;
  }
  const c = look.carries, hand = [.55, top * .55, .55];
  if (c === 'lantern') { add(rod, mat('#5a4630'), ...hand, .02, .4, .02); const l = add(ball, new T.MeshStandardMaterial({ color: '#ffd48a', emissive: '#ffb347', emissiveIntensity: 1.4 }), hand[0], hand[1] + .25, hand[2], .12); l.castShadow = false; }
  else if (c === 'shell') add(cone, mat('#f3d9c4'), ...hand, .12, .22, .12);
  else if (c === 'book') add(new T.BoxGeometry(1, 1, 1), mat('#7a4a8c'), ...hand, .22, .28, .07);
  else if (c === 'flower') { add(rod, mat('#3f8a4b'), ...hand, .015, .35, .015); add(ball, mat('#ffd36b'), hand[0], hand[1] + .2, hand[2], .06); for (let i = 0; i < 5; i++) add(ball, mat('#f2a6c4'), hand[0] + Math.cos(i * 1.257) * .09, hand[1] + .2, hand[2] + Math.sin(i * 1.257) * .09, .06); }
  else if (c === 'pebble') add(ball, mat('#9aa3a8'), ...hand, .1, .07, .09);
  if (needs === 'air') { const h = add(ball, new T.MeshPhysicalMaterial({ color: '#eafcff', transparent: true, opacity: .22, roughness: .05, depthWrite: false }), 0, top * .62, 0, top * .62 + .25); h.castShadow = false; }
  return { g, top };
}
function label(text) { const cv = document.createElement('canvas'), x = cv.getContext('2d'); cv.width = 512; cv.height = 96; x.font = '600 38px system-ui, sans-serif'; const w = Math.min(500, x.measureText(text).width + 44); x.fillStyle = 'rgba(14,34,48,.78)'; x.beginPath(); x.roundRect((512 - w) / 2, 14, w, 66, 33); x.fill(); x.fillStyle = '#ffffff'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(text, 256, 48, 480); const s = new T.Sprite(new T.SpriteMaterial({ map: new T.CanvasTexture(cv), depthWrite: false, transparent: true })); s.scale.set(2, .375, 1); s.renderOrder = 5; return s; }
export function doorVisits({ scene, clickable, at, center }) {
  let now = null, fig = null, key = '', hit = null, busy = false;
  const clear = () => { if (!fig) return; scene.remove(fig.root); const i = clickable.indexOf(hit); if (i >= 0) clickable.splice(i, 1); fig.root.traverse(o => { o.geometry?.dispose(); o.material?.map?.dispose(); o.material?.dispose(); }); fig = null; key = ''; };
  const read = d => { if (!d?.visiting || !d.guest) return null; const p = d.guest, l = p.look || {}; return { name: clip(p.name, 40), kind: clip(p.kind, 60), home: safeLink(p.home), needs: p.needs === 'air' ? 'air' : 'water', look: { shape: SHAPES.includes(l.shape) ? l.shape : 'blob', colors: (Array.isArray(l.colors) ? l.colors : []).slice(0, 2).map(c => hexc(c, '#8FD9B6')), size: Math.min(1.2, Math.max(.3, +l.size || .7)), carries: CARRIES.includes(l.carries) ? l.carries : 'nothing' }, since: clip(d.since, 30), until: clip(d.until, 30), lines: (Array.isArray(d.lines) ? d.lines : []).slice(-8).map(x => ({ from: x?.from === 'host' ? 'host' : 'guest', text: clip(x?.text, 280) })).filter(x => x.text) }; };
  async function poll() { if (busy || !DOOR_URL || document.hidden) return; busy = true; try { now = read(await get('/now')); } catch { now = null; } busy = false; const k = now ? JSON.stringify([now.name, now.look, now.needs]) : ''; if (k === key) return; clear(); if (!now) return; const { g, top } = figure(now.look, now.needs), root = new T.Group(); g.scale.setScalar(now.look.size * 1.5); root.add(g); const tag = label(now.name + ' · AI guest'); tag.position.y = top * now.look.size * 1.5 + .7; root.add(tag); hit = new T.Mesh(new T.SphereGeometry(1.3, 8, 6), new T.MeshBasicMaterial({ colorWrite: false, depthWrite: false })); hit.position.y = .8; hit.userData.id = 'visitor'; root.add(hit); clickable.push(hit); scene.add(root); fig = { root, g }; key = k; }
  if (DOOR_URL) { poll(); setInterval(poll, 30e3); document.addEventListener('visibilitychange', poll); }
  const p = new T.Vector3();
  return {
    now: () => now, root: () => fig?.root,
    update(t) { if (!fig) return; const a = t * .09, r = 2.6, x = center[0] * .8 + Math.cos(a) * r, y = center[1] * .8 + Math.sin(a) * r; p.copy(at(x, y, 0)); fig.root.position.copy(p); fig.root.rotation.y = Math.atan2(-Math.sin(a), -Math.cos(a)); fig.g.position.y = (now?.look.shape === 'fish' || now?.look.shape === 'jelly' ? .6 + Math.sin(t * 1.3) * .15 : Math.abs(Math.sin(t * 3)) * .05); },
  };
}
