// Ink's library (2026-12-20), on the lot that used to be called Someday. Made in code like the things in made.js, only bigger.
// A round stone floor on a rise, seven bookcases in a horseshoe with the open side toward home (the first books go left of the desk, where you can see them past Ink), ribs overhead that meet at a hanging pearl, a desk.
// There is no roof on purpose: nothing down here needs keeping dry.
// One book for each entry in reef/library.json, and nothing else on the shelves is a book. The thin pale ones by the door are the notes Ink's
// live mind shelves itself. Everything is drawn in a handful of goes (instanced), so the whole building costs about as much as a dozen corals.
// The group's own space: y = 0 is the floor, +z is the door.
import * as T from 'three';
export const ROOM = 392, NOTES = 336; // 7 cases x 4 shelves x 14 books; 3 cases x 4 shelves x 28 notes
const WOOD = '#A9825A', DARK = '#7F6245', STONE = '#8A9AA3', PALE = '#B4C1C6', BONE = '#DDD3BC', PAPER = '#F4EBD0';
export const KIND = { manual: '#6FD3E8', video: '#FF8A78', idea: '#FFC36B', list: '#B8A4EC', place: '#8FD9B6', study: '#F2A6C4', lesson: '#E7B98A', paper: '#9DB7E8', book: '#FF8A78' };
const R = 5.6, CASES = [216, 180, 144, 252, 108, 288, 72], POSTS = [36, 324], ROWS = [1, 2, 0, 3], SHELF = [2.31, 1.58, .85, .12], rad = d => d * Math.PI / 180, rnd = i => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

export function library({ books = [], rippled = m => m }) {
  const g = new T.Group(), o = new T.Object3D(), c = new T.Color(), M = new T.Matrix4(), I = new T.Matrix4(), glow = [];
  const boxes = (n, mat, shadow = true) => { const m = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1), mat, n); m.count = 0; m.castShadow = m.receiveShadow = shadow; g.add(m); return m; };
  const add = (m, base, x, y, z, w, h, d, col, rx = 0, ry = 0, rz = 0) => { o.position.set(x, y, z); o.rotation.set(rx, ry, rz); o.scale.set(w, h, d); o.updateMatrix(); M.multiplyMatrices(base, o.matrix); m.setMatrixAt(m.count, M); m.setColorAt(m.count++, c.set(col)); };
  const caseAt = deg => new T.Matrix4().makeRotationY(rad(deg) + Math.PI).setPosition(Math.sin(rad(deg)) * R, 0, Math.cos(rad(deg)) * R); // a case faces the middle
  const solid = () => rippled(new T.MeshStandardMaterial({ color: '#ffffff', roughness: .82 }), .3);

  // the floor, the steps up to it, a ring set into it and a rug under the desk
  const floor = new T.Mesh(new T.CylinderGeometry(6.6, 6.95, 1.6, 56), rippled(new T.MeshStandardMaterial({ color: '#9BA9B0', roughness: .9 }), .5)); floor.position.y = -.8; floor.receiveShadow = true; g.add(floor);
  const ring = new T.Mesh(new T.RingGeometry(3.55, 3.8, 56).rotateX(-Math.PI / 2), new T.MeshStandardMaterial({ color: '#C9D4D8', roughness: .9 })); ring.position.y = .012; ring.receiveShadow = true; g.add(ring);
  const rug = new T.Mesh(new T.CircleGeometry(2.35, 40).rotateX(-Math.PI / 2), new T.MeshStandardMaterial({ color: '#C97F74', roughness: 1 })); rug.position.y = .02; rug.receiveShadow = true; g.add(rug);
  const rim2 = new T.Mesh(new T.RingGeometry(2.0, 2.14, 40).rotateX(-Math.PI / 2), new T.MeshStandardMaterial({ color: '#F4EBD0', roughness: 1 })); rim2.position.y = .026; g.add(rim2);

  const parts = boxes(140, solid());
  for (let i = 1; i <= 4; i++) add(parts, I, 0, -.27 * i - .8, 6.3 + .58 * i, 4.6, 1.6, .62, i % 2 ? PALE : STONE);
  for (const deg of CASES) { const b = caseAt(deg); add(parts, b, 0, 1.55, -.22, 3.1, 3.1, .06, DARK); for (const x of [-1.5, 1.5]) add(parts, b, x, 1.55, 0, .1, 3.1, .5, WOOD); for (const y of [...SHELF, 3.04]) add(parts, b, 0, y, 0, 2.94, .07, .46, WOOD); }
  for (const deg of POSTS) { const b = caseAt(deg); add(parts, b, 0, 1.6, -.25, .22, 3.2, .22, DARK); add(parts, b, 0, .12, -.25, .5, .24, .5, STONE); add(parts, b, 0, 3.22, -.25, .42, .05, .42, '#3c4a52'); add(parts, b, 0, 3.66, -.25, .36, .06, .36, '#3c4a52'); } // the two door posts, a lantern on each
  // the desk, an open book on it, a small lamp, and a stool
  add(parts, I, 0, 1.08, .8, 2.7, .1, 1.15, WOOD); for (const x of [-1.02, 1.02]) add(parts, I, x, .52, .8, .3, 1.04, .86, STONE);
  add(parts, I, -.31, 1.17, .76, .6, .035, .8, PAPER, 0, 0, .1); add(parts, I, .31, 1.17, .76, .6, .035, .8, PAPER, 0, 0, -.1); add(parts, I, 1.08, 1.35, 1.12, .05, .44, .05, DARK);
  add(parts, I, 0, .17, -.7, .62, .34, .62, STONE);
  // a ladder against the third case
  { const b = caseAt(144).multiply(new T.Matrix4().makeRotationX(-.2).setPosition(.85, 0, 1.0)); for (const x of [-.27, .27]) add(parts, b, x, 1.62, 0, .06, 3.3, .06, DARK); for (let i = 0; i < 7; i++) add(parts, b, 0, .4 + i * .42, 0, .54, .05, .05, WOOD); }
  // a bookend after the last book
  const slot = (i, per, pitch, cases) => { const k = Math.floor(i / (per * 4)), row = ROWS[Math.floor(i % (per * 4) / per)], j = i % per; return [caseAt(cases[k]), -1.47 + pitch / 2 + j * pitch + .02, SHELF[row] + .035]; };
  if (books.length && books.length < ROOM) { const [b, x, y] = slot(books.length, 14, .2, CASES); add(parts, b, x - .03, y + .16, .02, .11, .32, .3, STONE); }
  parts.instanceMatrix.needsUpdate = true;

  // the books: one each, in the order they were read, starting on the case you see through the door
  const bk = boxes(Math.max(1, Math.min(ROOM, books.length)), solid());
  books.slice(0, ROOM).forEach((e, i) => { const [b, x, y] = slot(i, 14, .2, CASES), w = .125 + .055 * rnd(i), h = .44 + .15 * rnd(i + 50); add(bk, b, x, y + h / 2, .02 + .03 * rnd(i + 9), w, h, .33, KIND[e.kind] || KIND.book); });
  // the notes Ink shelves itself: thin, pale, by the door. setNotes(n) shows the first n.
  const nt = boxes(NOTES, solid()), TINT = ['#F4EBD0', '#DDEFF5', '#F6D9E2', '#E3F1DA']; nt.frustumCulled = false;
  for (let i = 0; i < NOTES; i++) { const [b, x, y] = slot(i, 28, .1, [72, 288, 108]), h = .32 + .08 * rnd(i + 200); add(nt, b, x, y + h / 2, .04, .055, h, .26, TINT[i % 4], 0, 0, (rnd(i + 7) - .5) * .12); } nt.count = 0;

  // the ribs overhead, one from behind each case and one from each door post, meeting at a ring
  const rib = new T.TubeGeometry(new T.QuadraticBezierCurve3(new T.Vector3(0, 3.05, R + .2), new T.Vector3(0, 6.1, 4.5), new T.Vector3(0, 5.75, .95)), 22, .085, 7), ribs = new T.InstancedMesh(rib, rippled(new T.MeshStandardMaterial({ color: BONE, roughness: .7 }), .3), 9);
  [...CASES, ...POSTS].forEach((deg, i) => { o.position.set(0, 0, 0); o.rotation.set(0, rad(deg), 0); o.scale.setScalar(1); o.updateMatrix(); ribs.setMatrixAt(i, o.matrix); }); ribs.castShadow = true; g.add(ribs);
  const hoop = new T.Mesh(new T.TorusGeometry(.98, .09, 8, 28).rotateX(Math.PI / 2), ribs.material); hoop.position.y = 5.75; g.add(hoop);
  const cord = new T.Mesh(new T.CylinderGeometry(.018, .018, 1.25, 5), new T.MeshStandardMaterial({ color: DARK })); cord.position.y = 5.2; g.add(cord);
  const bar = new T.Mesh(new T.CylinderGeometry(.03, .03, 1.9, 6).rotateZ(Math.PI / 2), cord.material); bar.position.y = 5.78; g.add(bar);
  const pearl = new T.MeshStandardMaterial({ color: '#FFF3DD', emissive: '#FFD9A0', emissiveIntensity: 1.2, roughness: .25 }), lamp = new T.Mesh(new T.SphereGeometry(.44, 24, 16), pearl); lamp.position.y = 4.45; g.add(lamp); glow.push([pearl, 2.6, .9]);
  // small lights that glow without lighting anything: one on each door post, one on the desk
  const aqua = new T.MeshStandardMaterial({ color: '#6FD3E8', emissive: '#6FD3E8', emissiveIntensity: 1.6, roughness: .6 }), warm = new T.MeshStandardMaterial({ color: '#FFE2B0', emissive: '#FFC36B', emissiveIntensity: 1.4, roughness: .5 }); glow.push([aqua, 2.6, 1.1], [warm, 2.4, 1]);
  for (const deg of POSTS) { const b = new T.Mesh(new T.SphereGeometry(.2, 16, 12), aqua); b.position.set(Math.sin(rad(deg)) * (R + .25), 3.44, Math.cos(rad(deg)) * (R + .25)); g.add(b); }
  { const b = new T.Mesh(new T.SphereGeometry(.12, 14, 10), warm); b.position.set(1.08, 1.66, 1.12); g.add(b); }
  // a cushion on the stool, and a few shells on the empty shelves (they are shells, not books)
  const round = new T.InstancedMesh(new T.SphereGeometry(1, 16, 10), solid(), 10); let n = 0; const ball = (base, x, y, z, sx, sy, sz, col) => { o.position.set(x, y, z); o.rotation.set(0, n, 0); o.scale.set(sx, sy, sz); o.updateMatrix(); M.multiplyMatrices(base, o.matrix); round.setMatrixAt(n, M); round.setColorAt(n++, c.set(col)); };
  ball(I, 0, .4, -.7, .4, .14, .4, '#B8A4EC');
  [[216, .9, 0, '#F2C9B8'], [216, -.6, 3, '#EFE3CF'], [144, -.9, 1, '#F2A6C4'], [252, .4, 3, '#EFE3CF'], [252, -1.0, 0, '#F2C9B8'], [108, .7, 2, '#F6D9E2'], [288, -.2, 0, '#EFE3CF'], [72, .9, 3, '#F2C9B8'], [180, 1.1, 2, '#EFE3CF']].forEach(([deg, x, row, col]) => ball(caseAt(deg), x, SHELF[row] + .1, .03, .13, .075, .1, col));
  round.castShadow = round.receiveShadow = true; g.add(round);

  const top = (deg, x) => new T.Vector3(x, 3.07, 0).applyMatrix4(caseAt(deg));
  return {
    g, glow, room: ROOM, lamp: new T.Vector3(0, 4.3, 0), seat: new T.Vector3(0, 1.25, -.78), desk: new T.Vector3(0, 1.15, .8),
    tops: [['branchB', top(72, -.7), .5, '#FF8A78'], ['tubes', top(108, .9), .42, '#B8A4EC'], ['shelf', top(252, -.6), .5, '#FFC36B'], ['branchA', top(288, .6), .45, '#8FD9B6'], ['bush', top(180, 1.0), .4, '#F2A6C4']],
    setNotes(k) { nt.count = Math.max(0, Math.min(NOTES, k | 0)); },
  };
}
