// The turtle (2026-12-20). A sea turtle that drifts through the reef now and then, across whatever you are looking at, and out again.
// Made in code, five things to draw, and only drawn while she is passing. She goes by the clock, like the fish:
// nothing she does comes from Ink's mind, and everyone watching sees her at the same moment.
import * as T from 'three';

const SHELL = '#5E7B48', DARK = '#34492F', SCUTE = '#93A56A', RIM = '#CDBB7E', SKIN = '#7C9A70', SKIN2 = '#47654E', BELLY = '#EADFB4', EYE = '#10150F';
const SLOT = 420e3, CHANCE = .8, LONG = 74, DUR = 60e3, SIZE = 1.15; // one visit at most every seven minutes, four out of five times; a visit is 74 across and takes a minute
const rnd = i => { const x = Math.sin(i * 127.1 + 31.7) * 43758.5453; return x - Math.floor(x); };
const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));

export function turtle({ rippled }) {
  const M = new T.Matrix4(), E = new T.Euler(), Q = new T.Quaternion(), P = new T.Vector3(), S3 = new T.Vector3(), c = new T.Color(), c2 = new T.Color(), v = new T.Vector3();
  const piece = (geo, col, x = 0, y = 0, z = 0, sx = 1, sy = sx, sz = sx, rx = 0, ry = 0, rz = 0) => {
    const g = geo.index ? geo.toNonIndexed() : geo.clone(); g.applyMatrix4(M.compose(P.set(x, y, z), Q.setFromEuler(E.set(rx, ry, rz)), S3.set(sx, sy, sz)));
    const p = g.attributes.position, a = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i++) { if (typeof col === 'function') col(v.fromBufferAttribute(p, i), c); else c.set(col); a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; }
    g.setAttribute('color', new T.BufferAttribute(a, 3)); g.deleteAttribute('uv'); return g;
  };
  const fuse = list => { let n = 0; for (const g of list) n += g.attributes.position.count; const out = new T.BufferGeometry(); for (const k of ['position', 'normal', 'color']) { const a = new Float32Array(n * 3); let o = 0; for (const g of list) { a.set(g.attributes[k].array, o); o += g.attributes[k].array.length; } out.setAttribute(k, new T.BufferAttribute(a, 3)); } out.computeBoundingSphere(); return out; };
  const ball = new T.SphereGeometry(1, 16, 10), fine = new T.SphereGeometry(1, 48, 24).rotateX(Math.PI / 2); // the fine one has its poles at nose and tail
  // the shell: a row of plates down the middle, a row each side, and a pale rim. The seams sit on the mesh's own lines (every 7.5 degrees), so they stay sharp
  const D = 180 / Math.PI, shell = (p, col) => {
    const w = Math.max(-1, Math.min(1, p.z / .84)), th = Math.acos(w) * D, el = Math.atan2((p.y - .05) / .3, p.x / .66) * D, a = Math.abs(el - 90);
    if (el < -2) { col.set(BELLY); return; } const mid = a < 30, m = (((th - 30 + (mid ? 0 : 15)) % 30) + 30) % 30, ends = th < 30 || th > 150;
    const seam = Math.min(Math.abs(a - 30), Math.abs(a - 75), ends ? Math.min(Math.abs(th - 30), Math.abs(th - 150)) : Math.min(m, 30 - m));
    if (a > 75) col.set(RIM).lerp(c2.set(SHELL), .25 + .2 * Math.sin(th * .42)); else col.set(SHELL).lerp(c2.set(SCUTE), sm(4, 15, seam) * .75); col.lerp(c2.set(DARK), (1 - sm(.5, 6, seam)) * .9);
  };
  const skin = (p, col) => { col.set(SKIN).lerp(c2.set(SKIN2), .5 + .5 * Math.sin(p.x * 23 + p.z * 17) * Math.sin(p.z * 29 - p.x * 11)); if (p.y < 0) col.lerp(c2.set(BELLY), sm(0, -.09, p.y) * .8); };
  const fin = (p, col) => { col.set(SKIN2).lerp(c2.set(SKIN), .5 + .5 * Math.sin(p.x * 19) * Math.sin(p.z * 31)); const edge = Math.abs(p.z) / .2; col.lerp(c2.set(RIM), sm(.7, 1, edge) * .5); if (p.y < 0) col.lerp(c2.set(BELLY), .42); };
  const mat = rippled(new T.MeshStandardMaterial({ vertexColors: true, roughness: .74 }), .34);
  const root = new T.Group(), body = new T.Mesh(fuse([
    piece(fine, shell, 0, .05, 0, .66, .3, .84), piece(ball, BELLY, 0, -.07, 0, .6, .13, .78),
    piece(ball, skin, 0, 0, .86, .15, .13, .24), piece(ball, skin, 0, .03, 1.06, .17, .15, .22), piece(ball, EYE, .125, .07, 1.13, .034), piece(ball, EYE, -.125, .07, 1.13, .034),
    piece(new T.ConeGeometry(.07, .3, 8), skin, 0, -.03, -.9, 1, 1, 1, -Math.PI / 2, 0, 0)]), mat);
  body.castShadow = true; root.add(body);
  const arm = (x, z, len, wide, sweep) => { const s = Math.sign(x), g = new T.Group(), m = new T.Mesh(piece(ball, fin, s * len * .94, 0, 0, len, .032, wide), mat); g.position.set(x, -.03, z); g.rotation.order = 'YZX'; g.rotation.y = s * sweep; g.add(m); root.add(g); return g; };
  const fl = arm(.5, .5, .5, .17, .5), fr = arm(-.5, .5, .5, .17, .5), bl = arm(.36, -.6, .27, .13, 1.2), br = arm(-.36, -.6, .27, .13, 1.2);
  const hit = new T.Mesh(new T.SphereGeometry(1.5, 10, 8), new T.MeshBasicMaterial()); hit.material.colorWrite = false; hit.material.depthWrite = false; hit.renderOrder = -1; hit.userData.id = 'turtle'; root.add(hit);
  root.scale.setScalar(SIZE); root.rotation.order = 'YXZ'; root.visible = false; root.position.set(0, -999, 0);

  const S = { key: null, on: false, a: new T.Vector3(), d: new T.Vector3(), side: new T.Vector3(), base: 0, ph: 0, y: 0, yaw: 0, pitch: 0, roll: 0, first: true, said: false, force: 0, prev: new T.Vector3() };
  const visit = k => { if (rnd(k * 3.17 + 5) > CHANCE) return null; return { key: k, start: k * SLOT + rnd(k * 7.31 + 2) * (SLOT - 20e3), r: rnd(k * 1.93 + 11) }; };
  const when = now => { // which visit this moment is in, if any
    if (S.force) { if (now - S.force < DUR) return { key: 'f' + S.force, start: S.force, r: rnd(S.force % 9973) }; S.force = 0; }
    const k = Math.floor(now / SLOT); for (const w of [visit(k), visit(k - 1)]) if (w && now >= w.start && now < w.start + DUR) return w; return null;
  };
  const api = {
    root, hit, on: () => S.on,
    // true once a visit, at the moment she comes close to Ink
    update(dt, t, c) {
      const w = when(c.now); if (!w) { if (S.on) { S.on = false; root.visible = false; root.position.set(0, -999, 0); } return false; }
      if (S.key !== w.key) { // a new visit: a line across the view, a little way behind whatever is being looked at, so she is seen and never in the way
        S.key = w.key; S.on = true; S.first = true; S.said = false; let fx = c.look.x - c.cam.x, fz = c.look.z - c.cam.z; const fl2 = Math.hypot(fx, fz) || 1; fx /= fl2; fz /= fl2;
        const th = Math.atan2(fz, -fx) + (rnd(w.r * 53 + 3) < .5 ? 0 : Math.PI) + (rnd(w.r * 91 + 1) - .5) * 1.1, back = 4 + 5 * rnd(w.r * 29 + 5);
        S.d.set(Math.sin(th), 0, Math.cos(th)); S.side.set(Math.cos(th), 0, -Math.sin(th)); S.a.set(c.look.x + fx * back, 0, c.look.z + fz * back).addScaledVector(S.d, -LONG / 2); S.base = 3.3 + 2 * rnd(w.r * 17 + 7); S.ph = w.r * 40; root.visible = true;
      }
      const u = (c.now - w.start) / DUR, p = root.position; P.copy(S.a).addScaledVector(S.d, LONG * u).addScaledVector(S.side, 1.7 * Math.sin(u * 8.2 + S.ph));
      const g = c.ground(P.x, P.z), want = g + S.base + .7 * Math.sin(u * 9 + S.ph); S.y = S.first ? want : Math.max(g + 2.6, S.y + (want - S.y) * Math.min(1, dt * .7)); P.y = S.y;
      if (S.first) { S.prev.copy(P).addScaledVector(S.d, -.1); S.yaw = Math.atan2(S.d.x, S.d.z); S.pitch = S.roll = 0; }
      v.copy(P).sub(S.prev); const flat = Math.hypot(v.x, v.z); if (flat > 1e-4) { const k = Math.min(1, dt * 2.5), turn = wrap(Math.atan2(v.x, v.z) - S.yaw); S.yaw += turn * (S.first ? 1 : k); S.pitch += (-Math.atan2(v.y, flat) * .8 - S.pitch) * k; S.roll += (Math.max(-.3, Math.min(.3, -turn * 2.2)) - S.roll) * k; }
      S.prev.copy(P); p.copy(P); root.rotation.set(S.pitch, S.yaw, S.roll); S.first = false;
      const f = t * 2.3, glide = .5 + .5 * Math.sin(t * .31 + 1), beat = Math.sin(f) * (.2 + .4 * glide); // a few slow strokes, then a glide
      fl.rotation.z = .1 + beat; fr.rotation.z = -.1 - beat; fl.rotation.x = fr.rotation.x = .28 * Math.cos(f) * (.3 + .7 * glide); bl.rotation.z = .1 * Math.sin(f * .5 + 1); br.rotation.z = -.1 * Math.sin(f * .5 + 1);
      if (!S.said && Math.hypot(p.x - c.ink.x, p.z - c.ink.z) < 13) { S.said = true; return true; } return false;
    },
    // minutes until she is next due, for her card
    due(now) { let k = Math.floor(now / SLOT); for (let i = 0; i < 40; i++, k++) { const w = visit(k); if (w && w.start > now) return Math.max(1, Math.round((w.start - now) / 60e3)); } return null; },
    pass(now = Date.now()) { S.force = now; }, // for looking at her without waiting
  };
  return api;
}
