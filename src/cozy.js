// What makes Ink's house a home (2026-12-20). The house itself is the old laptop from the model; everything here is made in code and stands in and around it.
// Inside: a plank wall across the back with a round window that looks out over the reef, a shelf under it for favourite finds from the library
// (the entries marked "fav" in reef/library.json), a rug, a round nest where Ink sleeps, a chest, a bedside stone with a mug, a hanging lantern
// and two strings of small lights. Outside: a path of flat stones, two beds of glowing sea plants by the door, and the post Ink is measured against.
// The group's own space: y = 0 is the sand under the house, the ridge of the roof runs along z, and +z is the open front.
// ground(x, z) says how much higher or lower the sand is out in front, so the garden sits on it.
import * as T from 'three';
import { KIND } from './library.js';
const WOOD = '#A9825A', DARK = '#7F6245', PLANK = '#B8916A', STONE = '#8A9AA3', PALE = '#B4C1C6', PAPER = '#F4EBD0', CREAM = '#EADBC6', ROSE = '#C97F74', LILAC = '#B8A4EC', MINT = '#8FD9B6', MOSS = '#5F8F86';
const HALF = 2.66, TOP = 4.02, BACK = -3.5, FRONT = 3.42, FLOOR = .22; // the inside of the tent: half its width at the sand, its height, where it ends, and how high the plank floor is (the sand under the house slopes)
const rnd = i => { const x = Math.sin(i * 91.7 + 17.3) * 43758.5453; return x - Math.floor(x); };

export function cozy({ favs = [], rippled = m => m, ground = () => 0, grew = [] }) {
  const g = new T.Group(), o = new T.Object3D(), c = new T.Color(), glow = []; let up = 0; // up: what stands on the plank floor is lifted by it
  const solid = () => rippled(new T.MeshStandardMaterial({ color: '#ffffff', roughness: .85 }), .3);
  const lit = (color, emissive, night, day) => { const m = new T.MeshStandardMaterial({ color, emissive, emissiveIntensity: night, roughness: .5 }); glow.push([m, night, day]); return m; };
  const many = (geo, mat, n, shadow = true) => { const m = new T.InstancedMesh(geo, mat, n); m.count = 0; m.castShadow = m.receiveShadow = shadow; m.frustumCulled = false; g.add(m); return m; };
  const put = (m, x, y, z, sx, sy, sz, col, rx = 0, ry = 0, rz = 0) => { if (m.count >= m.instanceMatrix.count) return; o.position.set(x, y + up, z); o.rotation.set(rx, ry, rz); o.scale.set(sx, sy, sz); o.updateMatrix(); m.setMatrixAt(m.count, o.matrix); if (col) m.setColorAt(m.count, c.set(col)); m.count++; };
  const box = many(new T.BoxGeometry(1, 1, 1), solid(), 90), ball = many(new T.SphereGeometry(1, 14, 10), solid(), 70), tube = many(new T.CylinderGeometry(1, 1, 1, 12), solid(), 80);
  const bulb = new T.SphereGeometry(1, 10, 8), LIGHTS = { warm: many(bulb, lit('#FFE2B0', '#FFC36B', 2.6, 1.1), 70, false), pink: many(bulb, lit('#FFD0DC', '#F2A6C4', 2.4, .9), 50, false), aqua: many(bulb, lit('#C8F4FF', '#6FD3E8', 2.6, 1), 60, false) }, HUES = ['warm', 'pink', 'aqua'];
  const light = (hue, x, y, z, r, sy = 1) => put(LIGHTS[hue], x, y, z, r, r * sy, r);
  const mesh = (geo, mat, x = 0, y = 0, z = 0, shadow = true) => { const m = new T.Mesh(geo, mat); m.position.set(x, y + up, z); m.castShadow = m.receiveShadow = shadow; g.add(m); return m; };

  // the back wall: planks, with a round hole for the window
  const R = .74, WY = 2.25, tri = new T.Shape([new T.Vector2(-HALF, 0), new T.Vector2(-HALF, -.7), new T.Vector2(HALF, -.7), new T.Vector2(HALF, 0), new T.Vector2(0, TOP)]); tri.holes.push(new T.Path().absarc(0, WY, R, 0, Math.PI * 2, true));
  mesh(new T.ExtrudeGeometry(tri, { depth: .12, bevelEnabled: false, curveSegments: 28 }), rippled(new T.MeshStandardMaterial({ color: PLANK, roughness: .9 }), .3), 0, 0, BACK);
  for (const y of [.62, 1.24, 1.86, 2.48, 3.1]) { const w = HALF * (1 - y / TOP) - .04, cut = Math.abs(y - WY) < R ? Math.sqrt(R * R - (y - WY) ** 2) + .08 : 0; if (!cut) put(box, 0, y, BACK + .125, w * 2, .025, .02, DARK); else for (const s of [-1, 1]) if (w > cut) put(box, s * (w + cut) / 2, y, BACK + .125, w - cut, .025, .02, DARK); }
  mesh(new T.TorusGeometry(R + .04, .075, 10, 36), rippled(new T.MeshStandardMaterial({ color: DARK, roughness: .8 }), .3), 0, WY, BACK + .08);
  put(box, 0, WY, BACK + .06, .05, R * 2, .05, DARK); put(box, 0, WY, BACK + .06, R * 2, .05, .05, DARK);
  mesh(new T.CircleGeometry(R, 28), new T.MeshStandardMaterial({ color: '#BFE9FF', transparent: true, opacity: .16, roughness: .1, depthWrite: false, side: T.DoubleSide }), 0, WY, BACK + .05, false);

  // the shelf under the window: favourite finds from the library, a shell, a pearl in a jar, a very small train, something growing in a pot
  const SY = 1.05, SZ = BACK + .34, ON = SY + .035; put(box, 0, SY, SZ, 3.5, .07, .44, WOOD); for (const x of [-1.3, 1.3]) put(box, x, SY - .16, SZ - .08, .07, .26, .26, DARK);
  favs.slice(0, 4).forEach((b, i) => { const h = .44 + .12 * rnd(i + 3), w = .13 + .05 * rnd(i + 8), last = i === Math.min(favs.length, 4) - 1; put(box, -1.58 + i * .2 + (last ? .05 : 0), ON + h / 2 - (last ? .01 : 0), SZ + .02, w, h, .3, KIND[b.kind] || KIND.book, 0, 0, last ? -.22 : 0); });
  put(ball, -1.58 + Math.min(favs.length, 4) * .2 + .2, ON + .07, SZ + .04, .1, .08, .1, STONE);
  put(ball, -.25, ON + .06, SZ + .05, .15, .07, .11, '#F2C9B8'); put(tube, .2, ON + .11, SZ + .04, .09, .22, .09, '#DDEFF5'); put(tube, .2, ON + .235, SZ + .04, .075, .03, .075, DARK); light('warm', .2, ON + .1, SZ + .04, .055);
  [['#FF8A78', .26], ['#6FD3E8', .2], ['#FFC36B', .2]].forEach(([col, w], i) => { const x = .72 + i * .27; put(box, x, ON + .09, SZ + .06, w, .12, .13, col); if (!i) { put(box, x + .06, ON + .19, SZ + .06, .12, .09, .12, col); put(tube, x - .07, ON + .2, SZ + .06, .028, .1, .028, DARK); } for (const dx of [-.07, .07]) put(tube, x + dx, ON + .035, SZ + .13, .035, .02, .035, '#3c4a52', Math.PI / 2); });
  put(tube, 1.58, ON + .08, SZ + .03, .1, .16, .1, ROSE); put(tube, 1.58, ON + .3, SZ + .03, .015, .3, .015, MOSS, 0, 0, .12); light('aqua', 1.56, ON + .47, SZ + .03, .06);

  // the floor: planks, level, because the sand under the house is not. Then a rug, the nest, a pillow and a blanket over its edge
  { const w = HALF * (1 - FLOOR / TOP) - .03, z0 = BACK + .1, z1 = FRONT + .3, len = z1 - z0, mid = (z0 + z1) / 2; put(box, 0, FLOOR / 2 - .4, mid, w * 2, FLOOR + .8, len, PLANK); put(box, 0, FLOOR - .03, z1 + .01, w * 2 + .06, .1, .08, DARK);
    for (let i = -4; i <= 4; i++) put(box, i * .56 + .28 * (i % 2 ? 1 : -1) * .2, FLOOR + .003, mid, .022, .01, len - .02, DARK); }
  up = FLOOR;
  const flat = (r0, r1, col, y) => { const m = mesh(r0 ? new T.RingGeometry(r0, r1, 44).rotateX(-Math.PI / 2) : new T.CircleGeometry(r1, 44).rotateX(-Math.PI / 2), new T.MeshStandardMaterial({ color: col, roughness: 1 }), 0, y, .15, false); m.receiveShadow = true; m.scale.set(1.98, 1, 2.95); return m; };
  flat(0, 1, ROSE, .05); flat(.8, .87, PAPER, .056); flat(.5, .54, '#FFC36B', .056);
  put(ball, 0, .2, .6, 1.42, .3, 1.42, CREAM); mesh(new T.TorusGeometry(1.4, .24, 10, 36).rotateX(Math.PI / 2), solid(), 0, .3, .6).material.color.set(LILAC);
  put(ball, -.15, .52, -.55, .52, .17, .34, '#F6D9E2', 0, .25, 0); put(box, 1.42, .47, .75, .5, .05, 1.0, MINT, 0, 0, -.55); put(box, 1.42, .475, .5, .52, .055, .12, PAPER, 0, 0, -.55); put(box, 1.42, .475, 1.0, .52, .055, .12, PAPER, 0, 0, -.55);
  // a chest with a folded blanket on it, and something tall in a pot in the other corner
  put(box, -1.4, .28, -2.8, 1.1, .56, .62, WOOD); put(box, -1.4, .5, -2.8, 1.14, .05, .66, DARK); put(box, -1.4, .3, -2.485, .12, .14, .02, '#3c4a52'); put(box, -1.4, .6, -2.8, .86, .1, .5, '#FFC36B'); put(box, -1.4, .69, -2.8, .8, .08, .46, LILAC);
  put(tube, 1.5, .2, -2.55, .26, .4, .26, ROSE); put(tube, 1.5, .41, -2.55, .29, .05, .29, '#B06A60');
  [[0, 1.05, 'warm', .14], [.5, .8, 'pink', .11], [-.55, .68, 'aqua', .1]].forEach(([lean, h, hue, r]) => { put(tube, 1.5 + Math.sin(lean) * h / 2, .42 + Math.cos(lean) * h / 2, -2.55, .022, h, .022, MOSS, 0, 0, -lean); light(hue, 1.5 + Math.sin(lean) * (h + r * .6), .42 + Math.cos(lean) * (h + r * .6), -2.55, r); });
  // a flat stone by the nest with a mug and tonight's book
  put(tube, 1.78, .2, 2.25, .36, .4, .36, STONE); put(tube, 1.78, .41, 2.25, .4, .04, .4, PALE); put(tube, 1.66, .52, 2.3, .085, .17, .085, PAPER); put(box, 1.76, .52, 2.3, .03, .09, .07, PAPER); put(box, 1.9, .46, 2.12, .26, .05, .34, KIND.idea, 0, .5, 0);

  up = 0;
  // a lantern hanging from the ridge
  put(tube, 0, 3.52, -1.5, .012, .62, .012, DARK); put(tube, 0, 3.22, -1.5, .14, .04, .14, DARK); put(tube, 0, 2.64, -1.5, .11, .04, .11, DARK); light('warm', 0, 2.93, -1.5, .27, 1.12);
  // two strings of small lights: one round the front, one along the ridge
  const string = (pts, sag, n, k0) => { const line = new T.CatmullRomCurve3(pts), wire = [], per = (pts.length - 1); for (let i = 0; i <= n; i++) { const t = i / n, p = line.getPoint(t); p.y -= sag * Math.abs(Math.sin(t * per * Math.PI)); wire.push(p.clone()); if (i % 2 === 1 || n < 20) light(HUES[(k0 + i) % 3], p.x, p.y - .075, p.z, .058, 1.25); }
    mesh(new T.TubeGeometry(new T.CatmullRomCurve3(wire), wire.length * 3, .012, 4), new T.MeshStandardMaterial({ color: '#3c4a52', roughness: .9 }), 0, 0, 0, false); };
  const edge = (s, y) => s * (HALF - .2) * (1 - y / (TOP - .1));
  string([.3, 1.25, 2.2, 3.1, 3.8].map(y => new T.Vector3(edge(-1, y), y, FRONT)).concat([3.1, 2.2, 1.25, .3].map(y => new T.Vector3(edge(1, y), y, FRONT))), .09, 36, 0);
  string([3.2, 1.6, 0, -1.7, -3.3].map(z => new T.Vector3(0, 3.78, z)), .2, 16, 1);

  // outside: flat stones up to the door, and a bed of glowing plants on each side of them
  [[.14, 3.95, .34], [-.16, 4.62, .31], [.12, 5.26, .33]].forEach(([x, z, r], i) => put(tube, x, ground(x, z) + .03, z, r, .07, r * .86, i % 2 ? STONE : PALE, 0, i, 0));
  for (const s of [-1, 1]) {
    const bx = s * 1.62, bz = 4.72, gy = ground(bx, bz); put(ball, bx, gy + .01, bz, .98, .07, .7, '#587C7E');
    for (let i = 0; i < 11; i++) { const a = i / 11 * Math.PI * 2 + .2 * s, k = rnd(i + (s > 0 ? 40 : 0)); put(ball, bx + Math.cos(a) * 1.0, gy + .05, bz + Math.sin(a) * .72, .11 + .05 * k, .08 + .03 * k, .1 + .04 * k, i % 3 ? PALE : STONE, 0, k * 6, 0); }
    // tall ones away from the door, short ones by the path
    [[.62, -.2, .92, 'aqua'], [.3, .28, .7, 'pink'], [.5, .34, .5, 'warm'], [0, -.3, .62, 'warm'], [-.2, .2, .4, 'aqua'], [-.5, -.12, .3, 'pink'], [.75, .12, .36, 'pink']].forEach(([dx, dz, h, hue], i) => {
      const x = bx + s * dx, z = bz + dz, lean = (rnd(i * 3 + (s > 0 ? 7 : 1)) - .5) * .5, r = .06 + h * .055; put(tube, x + Math.sin(lean) * h / 2, gy + .04 + Math.cos(lean) * h / 2, z, .02, h, .02, MOSS, 0, 0, -lean); light(hue, x + Math.sin(lean) * (h + r * .5), gy + .04 + Math.cos(lean) * (h + r * .5), z, r, 1.15);
      put(ball, x + .07, gy + .1, z + .03, .09, .03, .05, MOSS, 0, i, .5);
    });
    for (let i = 0; i < 7; i++) { const a = i * 2.4 + s, d = .25 + .6 * rnd(i + 20 + s); light(HUES[(i + (s > 0 ? 1 : 0)) % 3], bx + Math.cos(a) * d * .9, gy + .075, bz + Math.sin(a) * d * .62, .032); }
  }
  // the measuring post: a notch for the day Ink was made and one for each time Ink has grown since (grew: how tall Ink stood each time, oldest first)
  if (grew.length) { const px = -2.9, pz = 5.1, gy = ground(px, pz), FEET = .95, top = Math.max(4.6, FEET + grew[grew.length - 1] + .45);
    put(tube, px, gy + top / 2 - .15, pz, .06, top + .3, .06, WOOD); put(ball, px, gy + top + .02, pz, .085, .06, .085, DARK); [[.16, .05, .1], [-.13, .1, .12], [.02, -.15, .09]].forEach(([dx, dz, r], i) => put(ball, px + dx, gy + .04, pz + dz, r, r * .7, r, i % 2 ? PALE : STONE, 0, i, 0));
    grew.forEach((h, i) => { const y = gy + FEET + h, last = i === grew.length - 1, col = ['#FFC36B', '#F2A6C4', '#6FD3E8', MINT, LILAC, PAPER][i % 6]; put(tube, px, y, pz, .082, .035, .082, col); put(box, px + .15, y, pz, .22, .03, .05, last ? DARK : WOOD); if (last) light('aqua', px + .29, y, pz, .05); }); }
  for (const m of [box, ball, tube, ...Object.values(LIGHTS)]) { m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; }
  return { g, glow, favs: favs.slice(0, 4) };
}
