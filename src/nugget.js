// Nugget (2026-12-20). A Siamese cat, a boy, who keeps Ink company in the reef. He cannot breathe water, so out on the sand he wears a
// bubble helmet, and he has a den of his own behind Ink's house: a small glass dome full of air, with a cushion, a seat by a round window
// for watching the fish, a post to scratch, two bowls and a toy fish on a string. He takes the helmet off at his own door.
// Everything here is made in code. Nothing he does comes from Ink's mind or from a model: he goes by the clock, like the fish do.
// Only the builds made with NUG=true have him. Since 2026-12-20 that is all of them. On the website his card never says whose cat he is.
import * as T from 'three';

const CREAM = '#F1E6D0', FAWN = '#D8C19C', SEAL = '#4A352C', NOSE = '#2E201B', BLUE = '#4DB4F5', BRASS = '#E2A23B';
const WOODC = '#B98A58', PLANK = '#D9A66E', LINE = '#9C7245', ROPE = '#DCC591', ROPE2 = '#C4A56C', ROSE = '#E58F86', DUSK = '#6E9CD6', SNOW = '#F6EFE2', STONE = '#8A9AA3';
const R = 2.7, SEAT = .36, WIN = 1.22; // the dome: how wide it is inside, how high the window seat is, and where the window is (radians round from the door)
const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const rnd = i => { const x = Math.sin(i * 127.1 + 31.7) * 43758.5453; return x - Math.floor(x); };
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));

// shapes that carry their own colours, so a whole cat is a handful of things to draw and not fifty
function tools() {
  const M = new T.Matrix4(), E = new T.Euler(), Q = new T.Quaternion(), P = new T.Vector3(), S = new T.Vector3(), c = new T.Color(), c2 = new T.Color(), v = new T.Vector3();
  const piece = (geo, col, x = 0, y = 0, z = 0, sx = 1, sy = sx, sz = sx, rx = 0, ry = 0, rz = 0, order = 'XYZ') => {
    const g = geo.index ? geo.toNonIndexed() : geo.clone(); g.applyMatrix4(M.compose(P.set(x, y, z), Q.setFromEuler(E.set(rx, ry, rz, order)), S.set(sx, sy, sz)));
    const p = g.attributes.position, a = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i++) { if (typeof col === 'function') col(v.fromBufferAttribute(p, i), c); else c.set(col); a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; }
    g.setAttribute('color', new T.BufferAttribute(a, 3)); g.deleteAttribute('uv'); return g;
  };
  const fuse = list => {
    if (!Array.isArray(list)) return list; let n = 0; for (const g of list) n += g.attributes.position.count; const out = new T.BufferGeometry();
    for (const k of ['position', 'normal', 'color']) { const a = new Float32Array(n * 3); let o = 0; for (const g of list) { a.set(g.attributes[k].array, o); o += g.attributes[k].array.length; } out.setAttribute(k, new T.BufferAttribute(a, 3)); }
    out.computeBoundingSphere(); return out;
  };
  const blend = (a, b, f) => (p, col) => col.set(a).lerp(c2.set(b), f(p));
  return { piece, fuse, blend };
}

// ---- the cat. He faces +z. Standing, his feet are at y = 0 and the tips of his ears at about 1.2.
function makeCat(rippled) {
  const { piece, fuse, blend } = tools(), root = new T.Group(), body = new T.Group(); root.add(body);
  const fur = rippled(new T.MeshStandardMaterial({ vertexColors: true, roughness: .92 }), .16);
  const mesh = (list, parent, mat = fur) => { const m = new T.Mesh(fuse(list), mat); m.castShadow = m.receiveShadow = true; parent.add(m); return m; };
  const ball = new T.SphereGeometry(1, 20, 14), cone = new T.ConeGeometry(.115, .27, 14), box = new T.BoxGeometry(1, 1, 1);
  // the trunk turns about the hips, so that sitting down lifts his chest
  const tr = new T.Group(); tr.position.set(0, .5, -.3); body.add(tr);
  mesh([
    piece(new T.CapsuleGeometry(.2, .44, 8, 18), blend(CREAM, FAWN, p => .6 * sm(.35, -.25, p.z) * sm(0, .22, p.y)), 0, .07, .29, 1, 1, 1, Math.PI / 2),
    piece(ball, CREAM, 0, .09, .55, .185, .2, .18),
    piece(ball, blend(CREAM, FAWN, () => .35), -.125, -.02, .03, .12, .17, .19), piece(ball, blend(CREAM, FAWN, () => .35), .125, -.02, .03, .12, .17, .19)], tr);
  // four legs: cream at the top, seal brown from the knee down, which is the Siamese part
  const sock = blend(CREAM, SEAL, p => sm(-.1, -.3, p.y)), leg = fuse([piece(new T.CylinderGeometry(.066, .05, .4, 12), sock, 0, -.21, 0), piece(ball, SEAL, 0, -.445, .028, .062, .045, .082)]);
  const legs = [[-.12, 0, .54, tr], [.12, 0, .54, tr], [-.125, .5, -.3, body], [.125, .5, -.3, body]].map(([x, y, z, to]) => { const g = new T.Group(); g.position.set(x, y, z); to.add(g); mesh(leg, g); return g; });
  // head: a dark mask that fades into cream, dark ears, blue eyes
  const head = new T.Group(); head.position.set(0, .26, .64); tr.add(head);
  const mask = (p, c) => { c.set(SEAL).lerp(new T.Color(CREAM), sm(.12, .27, Math.hypot(p.x * .85, (p.y - .1) * 1.2, p.z - .37))); };
  mesh([
    piece(ball, CREAM, 0, -.05, -.03, .145, .17, .15),
    piece(ball, mask, 0, .13, .12, .25, .23, .235),
    piece(ball, SEAL, 0, .072, .3, .1, .072, .085), piece(ball, NOSE, 0, .1, .382, .024, .017, .014),
    piece(cone, SEAL, -.15, .365, .06, 1, 1, .55, -.1, 0, .36), piece(cone, SEAL, .15, .365, .06, 1, 1, .55, -.1, 0, -.36),
    ...[-1, 1].flatMap(s => [-.22, 0, .22].map(a => piece(box, '#F6F1E6', s * .2, .07 + a * .12, .31, .2, .006, .006, 0, -s * .35, s * a)))], head); // and whiskers
  const eyeM = new T.MeshBasicMaterial({ vertexColors: true }); // not lit by anything: a cat's eyes catch what light there is
  const eyes = new T.Mesh(fuse([-1, 1].flatMap(s => [piece(ball, BLUE, s * .096, 0, .312, .054, .05, .04), piece(ball, '#0b0e13', s * .098, 0, .345, .022, .036, .012), piece(ball, '#ffffff', s * .098 - .016, .02, .354, .009)])), eyeM); eyes.position.y = .17; head.add(eyes);
  // the helmet: a bowl of air, open at the bottom, on a brass ring
  const helm = new T.Group(); head.add(helm);
  const bowl = new T.Mesh(new T.SphereGeometry(.43, 28, 18, 0, Math.PI * 2, 0, 2.45), new T.MeshPhysicalMaterial({ color: '#eafcff', transparent: true, opacity: .2, roughness: .04, depthWrite: false, emissive: '#8fdcff', emissiveIntensity: .12, side: T.DoubleSide })); bowl.position.set(0, .15, .1); bowl.renderOrder = 4; helm.add(bowl);
  const glint = new T.Mesh(new T.SphereGeometry(1, 10, 8), new T.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: .5, depthWrite: false })); glint.scale.set(.03, .085, .012); glint.position.set(-.2, .37, .36); glint.material.opacity = .38; glint.rotation.set(-.5, -.45, .5); glint.renderOrder = 5; helm.add(glint);
  const ring = new T.Mesh(new T.TorusGeometry(.28, .03, 10, 30), new T.MeshStandardMaterial({ color: BRASS, roughness: .35, metalness: .55 })); ring.rotation.x = Math.PI / 2; ring.position.set(0, -.18, .1); ring.castShadow = true; helm.add(ring);
  // tail: six short pieces, dark all the way
  const tb = new T.Group(); tb.position.set(0, .6, -.44); body.add(tb); const tail = [];
  for (let i = 0; i < 6; i++) { const s = new T.Group(); s.position.y = i ? .12 : 0; (i ? tail[i - 1] : tb).add(s); mesh(piece(new T.CapsuleGeometry(.046 - i * .0045, .09, 4, 8), i ? SEAL : blend(FAWN, SEAL, p => sm(0, .1, p.y)), 0, .06, 0), s); tail.push(s); }

  const st = { sit: 0, lie: 0, nap: 0, walk: 0, ph: 0, blink: 2, yaw: 0, pitch: 0 };
  // o: speed, sit, lie, nap (each 0 or 1), yaw and pitch for where he is looking, flick for a tail that has seen a fish, helmet on or off
  function pose(dt, t, o) {
    const k = Math.min(1, dt * 3.6); st.sit += (o.sit - st.sit) * k; st.lie += (o.lie - st.lie) * k; st.nap += (o.nap - st.nap) * Math.min(1, dt * 1.6);
    st.walk += ((o.speed > .08 ? 1 : 0) - st.walk) * Math.min(1, dt * 7); st.ph += dt * (3 + o.speed * 3.3);
    const w = st.walk * (1 - st.sit) * (1 - st.lie), a = (.2 + .2 * Math.min(1, o.speed / 3)) * w, sw = Math.sin(st.ph);
    body.position.y = -.28 * st.sit - .34 * st.lie + w * .02 * Math.abs(Math.cos(st.ph)); tr.rotation.x = -.55 * st.sit + w * .025 * Math.sin(st.ph * 2); tr.scale.setScalar(1 + .014 * st.nap * Math.sin(t * 1.3));
    legs[0].rotation.x = .55 * st.sit - 1.42 * st.lie + a * sw; legs[1].rotation.x = .55 * st.sit - 1.42 * st.lie - a * sw; legs[2].rotation.x = -1.3 * st.sit - 1.38 * st.lie - a * sw; legs[3].rotation.x = -1.3 * st.sit - 1.38 * st.lie + a * sw;
    legs[0].rotation.z = legs[2].rotation.z = -.12 * st.lie; legs[1].rotation.z = legs[3].rotation.z = .12 * st.lie; for (let i = 0; i < 4; i++) legs[i].scale.y = 1 - (i < 2 ? .42 : .6) * st.lie - (i < 2 ? 0 : .25) * st.sit; // lying down he tucks his legs under, so only the paws show
    st.yaw += (o.yaw - st.yaw) * Math.min(1, dt * 3); st.pitch += (o.pitch - st.pitch) * Math.min(1, dt * 3);
    head.rotation.x = .5 * st.sit + .5 * st.nap - st.pitch * (1 - st.nap) + w * .03 * Math.sin(st.ph * 2 + 1); head.rotation.y = st.yaw * (1 - st.nap) + .85 * st.nap; head.rotation.z = .22 * st.nap;
    const low = Math.max(st.sit, st.lie); tb.rotation.x = -Math.PI / 2 + 1.05 * w + .28 * (1 - w) * (1 - low) - .14 * low;
    for (let i = 0; i < 6; i++) { tail[i].rotation.x = i ? (.19 * w + .07) * (1 - low) + .02 * low : 0; tail[i].rotation.z = (.22 * st.sit + .46 * st.lie) * (i ? 1 : .6) + (.05 + .035 * i) * Math.sin(t * 1.7 + i * .7) * (1 - .8 * st.nap) + (i > 3 ? .45 * (o.flick || 0) * Math.sin(t * 8) : 0); }
    st.blink -= dt; if (st.blink < 0) st.blink = 2.2 + 3.5 * rnd(t); const shut = st.nap > .45 || st.blink < .13; eyes.scale.y += ((shut ? .06 : 1) - eyes.scale.y) * Math.min(1, dt * 22); eyes.visible = eyes.scale.y > .12;
    helm.visible = !!o.helmet; eyeM.color.setScalar(.5 + .5 * (o.day ?? 1));
  }
  return { root, pose, st };
}

// ---- his den. y = 0 is the deck, +z is the door.
function makeDen(rippled, sign, ground) {
  const { piece, fuse } = tools(), g = new T.Group(), glow = [], Y = Math.PI / 2;
  const solid = rippled(new T.MeshStandardMaterial({ vertexColors: true, roughness: .85 }), .22), brass = rippled(new T.MeshStandardMaterial({ color: BRASS, roughness: .34, metalness: .55 }), .2);
  const add = (geo, mat, shadow = true) => { const m = new T.Mesh(fuse(geo), mat); m.castShadow = m.receiveShadow = shadow; g.add(m); return m; };
  const ball = new T.SphereGeometry(1, 18, 12), box = new T.BoxGeometry(1, 1, 1), tube = new T.CylinderGeometry(1, 1, 1, 16), wx = Math.sin(WIN), wz = Math.cos(WIN), p = [];
  // deck and the wall under it, with a tongue of deck out under the porch
  p.push(piece(new T.CylinderGeometry(R + .1, R + .2, 1.2, 48), (v, c) => c.set(v.y > -.05 ? PLANK : WOODC), 0, -.6, 0), piece(box, (v, c) => c.set(v.y > -.05 ? PLANK : WOODC), 0, -.6, R + .1, 1.7, 1.2, .8));
  for (let x = -2.52; x < 2.6; x += .42) p.push(piece(box, LINE, x, .004, 0, .026, .012, 2 * Math.sqrt(R * R - x * x) - .12));
  // the porch: a short arched way in, tall enough for a cat in a helmet
  const arch = (w, h, r) => { const s = new T.Shape(); s.moveTo(-w, 0); s.lineTo(-w, h); s.absarc(0, h, r, Math.PI, 0, true); s.lineTo(w, 0); return s; }, PW = .6, PH = 1.02, frame = arch(PW + .16, PH, PW + .16); { const hole = new T.Path(); hole.moveTo(-PW, 0); hole.lineTo(-PW, PH); hole.absarc(0, PH, PW, Math.PI, 0, true); hole.lineTo(PW, 0); hole.lineTo(-PW, 0); frame.holes.push(hole); }
  p.push(piece(new T.ExtrudeGeometry(frame, { depth: 1.05, bevelEnabled: false, curveSegments: 20 }), WOODC, 0, 0, R - .62));
  // the big cushion: a soft ring and a blue pad, at the back where it is quiet
  const CU = [-.8, -.75]; p.push(piece(new T.TorusGeometry(.56, .18, 12, 28), SNOW, CU[0], .14, CU[1], 1, 1, .8, Y), piece(ball, DUSK, CU[0], .1, CU[1], .56, .11, .56));
  // the window seat, under the round window
  const SR = 1.9; p.push(piece(box, WOODC, wx * SR, SEAT / 2, wz * SR, 1.1, SEAT, .56, 0, WIN), piece(box, LINE, wx * SR, SEAT - .02, wz * SR, 1.16, .04, .62, 0, WIN), piece(box, ROSE, wx * SR, SEAT + .035, wz * SR, .98, .07, .48, 0, WIN));
  // a post to scratch, wound with kelp rope
  const SP = [-1.95, .25]; p.push(piece(tube, WOODC, SP[0], .03, SP[1], .32, .06, .32), piece(new T.CylinderGeometry(.08, .08, 1.05, 14, 14), (v, c) => c.set(Math.floor(v.y * 14) % 2 ? ROPE : ROPE2), SP[0], .58, SP[1]), piece(tube, DUSK, SP[0], 1.13, SP[1], .26, .06, .26), piece(ball, ROSE, SP[0] + .24, .9, SP[1] + .05, .065), piece(box, LINE, SP[0] + .24, 1.0, SP[1] + .05, .008, .2, .008));
  // two bowls, a ball of wool, a mat inside the door
  for (const [x, z, a, b] of [[-1.05, 1.85, ROSE, '#8A5A3C'], [-1.5, 1.55, '#6FD3E8', '#D6F6FF']]) p.push(piece(new T.CylinderGeometry(.15, .11, .085, 16), a, x, .043, z), piece(tube, b, x, .087, z, .125, .01, .125));
  p.push(piece(ball, '#F2A6C4', .35, .12, -1.85, .12), piece(box, '#F2A6C4', .55, .012, -1.7, .34, .012, .022, 0, .7), piece(box, DUSK, 0, .012, R - 1.05, .9, .02, .5), piece(box, SNOW, 0, .014, R - 1.05, .7, .02, .09));
  // the peg his helmet hangs on while he is home
  const PG = [1.0, 2.05]; p.push(piece(tube, WOODC, PG[0], .3, PG[1], .03, .6, .03), piece(tube, WOODC, PG[0], .02, PG[1], .13, .04, .13));
  // outside: two flat stones up to the porch
  const gy = (x, z) => ground ? ground(x, z) : -.3, s1 = gy(0, R + .85), s2 = gy(0, R + 1.5);
  p.push(piece(ball, STONE, 0, Math.max((s1 - .05) / 2, s1 + .04), R + .86, .5, .1, .34), piece(ball, '#A7B4BA', .06, s2 + .03, R + 1.5, .42, .09, .3));
  add(p, solid);
  // brass: the ring round the deck, two ribs over the top, both ends of the porch, the round window, the cap where the air comes out
  const b = [piece(new T.TorusGeometry(R + .07, .1, 10, 60), '#fff', 0, .05, 0, 1, 1, 1, Y)];
  for (const a of [.63 - Y, 2.2 - Y]) b.push(piece(new T.TorusGeometry(R, .03, 6, 48, Math.PI), '#fff', 0, 0, 0, 1, 1, 1, 0, a));
  for (const z of [R - .64, R + .45]) b.push(piece(new T.TorusGeometry(PW + .08, .05, 8, 28, Math.PI), '#fff', 0, PH, z));
  b.push(piece(tube, '#fff', 0, R + .03, 0, .22, .1, .22), piece(tube, '#fff', PG[0], .61, PG[1], .055, .02, .055));
  const WY = 1.25, wr = Math.sqrt(R * R - WY * WY), tiltW = Math.atan2(WY, wr); // where the window sits on the dome, and how far it leans back
  b.push(piece(new T.TorusGeometry(.56, .06, 8, 32), '#fff', wx * wr, WY, wz * wr, 1, 1, 1, -tiltW, WIN, 0, 'YXZ'));
  add(b, brass);
  // glass
  const glass = new T.MeshPhysicalMaterial({ color: '#dff6ff', transparent: true, opacity: .17, roughness: .05, depthWrite: false, emissive: '#8fdcff', emissiveIntensity: .1 });
  const dome = add(new T.SphereGeometry(R, 44, 20, 0, Math.PI * 2, 0, Y), glass, false); dome.renderOrder = 3;
  // the way in is a sheet of fine bubbles: air stays in, cat goes through
  const veil = add(new T.ShapeGeometry(arch(PW, PH, PW), 16), new T.MeshStandardMaterial({ color: '#bfefff', transparent: true, opacity: .2, emissive: '#6FD3E8', emissiveIntensity: .5, depthWrite: false, side: T.DoubleSide }), false); veil.position.z = R + .4; veil.renderOrder = 2; glow.push([veil.material, .9, .3]);
  // a lamp under the cap, and the toy fish on its string
  const lampM = new T.MeshStandardMaterial({ color: '#FFE2B0', emissive: '#FFC36B', emissiveIntensity: 2.4, roughness: .5 }); glow.push([lampM, 2.8, 1]); const lamp = add(new T.SphereGeometry(.12, 14, 10), lampM, false); lamp.position.set(0, R - .17, 0);
  const toy = new T.Group(); toy.position.set(.55, R * .97, -.35); g.add(toy); { const m = new T.Mesh(fuse([piece(tube, '#F6EFE2', 0, -.5, 0, .006, 1, .006), piece(ball, '#FFA24A', 0, -1.04, 0, .13, .075, .05), piece(new T.ConeGeometry(.075, .11, 8), '#FF8A78', .165, -1.04, 0, 1, 1, .5, 0, 0, Y), piece(ball, '#10222e', -.075, -1.02, .044, .013)]), solid); m.castShadow = true; toy.add(m); }
  // the spare helmet on the peg
  const spare = new T.Group(); spare.position.set(PG[0], .7, PG[1]); g.add(spare); { const m = new T.Mesh(new T.SphereGeometry(.34, 20, 14, 0, Math.PI * 2, 0, 2.3), glass); m.position.y = .22; m.renderOrder = 4; const r = new T.Mesh(new T.TorusGeometry(.255, .032, 8, 24), brass); r.rotation.x = Y; spare.add(m, r); }
  // his name by the door
  if (sign) { const sg = new T.Group(); sign(sg, '#E9D9B4', 'Nugget'); sg.scale.setScalar(.72); sg.position.set(1.75, gy(1.75, R + 1.05), R + 1.05); sg.rotation.y = .45; g.add(sg); }
  // air that gets out at the top
  const fizz = new T.InstancedMesh(new T.SphereGeometry(1, 10, 8), new T.MeshPhysicalMaterial({ color: '#eafcff', transparent: true, opacity: .34, roughness: .05, depthWrite: false, emissive: '#8fdcff', emissiveIntensity: .12 }), 9); fizz.frustumCulled = false; g.add(fizz);
  const o = new T.Object3D(), tick = t => { toy.rotation.z = .1 * Math.sin(t * 1.2); toy.rotation.x = .07 * Math.sin(t * .9 + 1); for (let i = 0; i < 9; i++) { const h = (t * .8 + i * .77) % 5; o.position.set(.14 * Math.sin(h * 2 + i), R + .1 + h, .14 * Math.cos(h * 1.7 + i)); o.scale.setScalar((.035 + .012 * (i % 3)) * Math.min(1, h * 3) * Math.min(1, (5 - h) * 1.5)); o.updateMatrix(); fizz.setMatrixAt(i, o.matrix); } fizz.instanceMatrix.needsUpdate = true; };
  return { g, glow, spare, tick, at: { cushion: new T.Vector3(CU[0], .14, CU[1]), seat: new T.Vector3(wx * SR, SEAT + .07, wz * SR), look: new T.Vector3(wx * 9, 2.2, wz * 9), inside: new T.Vector3(0, 0, R - 1.15), outside: new T.Vector3(0, 0, R + 1.7), by: new T.Vector3(3.4, 0, R + 2.4) } };
}

// ---- Nugget and his den together, and what he does with his day
export function nugget({ rippled = m => m, sign, ground = () => 0 }) {
  const cat = makeCat(rippled), SIZE = 1.08; cat.root.scale.setScalar(SIZE);
  let den = null; const C = new T.Vector3(), W = {}, v = new T.Vector3(), d = new T.Vector3(), spot = new T.Vector3(), wp = new T.Vector3(), look = new T.Vector3();
  const S = { at: 'out', mode: '', ready: false, speed: 0, idle: 0, still: 0, best: 1e9, since: 0, ghost: 0, says: 'out' }, p = cat.root.position, flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
  function place(c, turn) { den = makeDen(rippled, sign, (x, z) => { const s = Math.sin(turn), k = Math.cos(turn); return ground(c.x + x * k + z * s, c.z - x * s + z * k) - c.y; }); den.g.position.copy(c); den.g.rotation.y = turn; den.g.updateMatrixWorld(true); C.copy(c); for (const k in den.at) W[k] = den.g.localToWorld(den.at[k].clone()); W.outside.y = ground(W.outside.x, W.outside.z); W.by.y = ground(W.by.x, W.by.z); return api; }
  const out = () => flat(p, C) > R + .3; // past the sheet of bubbles in his doorway
  // c: ink (where Ink is), asleep, now, day, ground(x, z), way(from, to), blocks [[x, z, r]] he never enters, rocks [[x, z, r]] he walks round, built (things Ink made), lib {x, z, a} or null, fish(p), cam
  function update(dt, t, c) {
    if (!den) return; den.tick(t);
    const slot = Math.floor(c.now / 150e3), r = rnd(slot), mode = S.force || (c.asleep ? 'nap' : r < .62 ? 'with' : r < .84 ? 'window' : 'nap'), home = mode !== 'with';
    if (mode === 'with') { // a place near Ink, and a new one every so often: that is the padding about
      const sub = Math.floor(c.now / 24e3), a = rnd(sub) * 6.283, far = 2.9 + 1.5 * rnd(sub + .5); spot.set(c.ink.x + Math.sin(a) * far, 0, c.ink.z + Math.cos(a) * far); S.idle = rnd(sub + .25);
      if (c.lib && Math.hypot(spot.x - c.lib.x, spot.z - c.lib.z) < 8 || c.lib && Math.hypot(c.ink.x - c.lib.x, c.ink.z - c.lib.z) < 7) spot.set(c.lib.x + Math.sin(c.lib.a + .16) * 9.8, 0, c.lib.z + Math.cos(c.lib.a + .16) * 9.8); // he waits at the library door: books and claws don't mix
      for (let n = 0; n < 2; n++) for (const [bx, bz, br] of c.blocks) { const q = Math.hypot(spot.x - bx, spot.z - bz); if (q < br + .3) { const u = q > .01 ? (br + .3) / q : 1; spot.x = bx + (spot.x - bx) * u + (q > .01 ? 0 : br + .3); spot.z = bz + (spot.z - bz) * u; } }
      spot.y = c.ground(spot.x, spot.z);
    } else spot.copy(mode === 'window' ? W.seat : W.cushion);
    if (!S.ready || dt > 1.5 || (S.at === 'out' && !home && flat(p, spot) > 90)) { S.ready = true; S.at = home ? 'in' : 'out'; p.copy(spot); cat.root.rotation.y = mode === 'window' ? Math.atan2(W.look.x - p.x, W.look.z - p.z) : rnd(slot + 3) * 6; }
    if (mode !== S.mode) { S.mode = mode; S.best = 1e9; S.since = 0; }
    // which way now: straight there, or by his own door
    let near = (q, e) => flat(p, q) < e, goal = spot;
    if (S.at === 'out' && home) { goal = W.outside; if (near(goal, .4)) S.at = 'entering'; }
    if (S.at === 'entering') { goal = W.inside; if (near(goal, .35)) S.at = 'in'; else if (!home) S.at = 'leaving'; }
    if (S.at === 'in' && !home) { goal = W.inside; if (near(goal, .4)) S.at = 'leaving'; }
    if (S.at === 'leaving') { goal = W.outside; if (near(goal, .4)) S.at = 'out'; else if (home) S.at = 'entering'; }
    if (S.at === 'out' && !home) goal = c.way ? c.way(p, spot) : spot;
    wp.copy(goal); d.set(wp.x - p.x, 0, wp.z - p.z); const left = d.length(), all = goal === spot ? left : left + flat(goal, spot), go = left > (S.speed > .05 ? .12 : .5) || goal !== spot;
    const want = go ? Math.min(S.at === 'out' ? 3.7 : 1.3, Math.max(.85, .5 + all * .34)) : 0; S.speed += (want - S.speed) * Math.min(1, dt * 3);
    if (go && left > .001) { p.addScaledVector(d.multiplyScalar(1 / left), Math.min(left, S.speed * dt));
      if (S.at === 'out') { // keep off the things in the way
        for (const [bx, bz, br] of c.blocks) { const q = Math.hypot(p.x - bx, p.z - bz); if (q < br && q > .001) { p.x = bx + (p.x - bx) / q * br; p.z = bz + (p.z - bz) / q * br; } }
        if (S.ghost <= 0) { const push = (bx, bz, br) => { const q = Math.hypot(p.x - bx, p.z - bz); if (q < br && q > .001) { const u = Math.min(1, dt * 9) * (br - q) / q, ax = p.x - bx, az = p.z - bz; p.x += (ax - az * .35) * u; p.z += (az + ax * .35) * u; } }; for (const [bx, bz, br] of c.rocks) if (Math.abs(p.x - bx) < br) push(bx, bz, br); if (c.built) for (const b of c.built) push(b.position.x, b.position.z, .7); }
        S.since += dt; if (left < S.best - .25) { S.best = left; S.since = 0; } if (S.since > 3.5) { S.ghost = 2.5; S.since = 0; S.best = left; } // boxed in: he is a cat, he finds a way
      } }
    else S.best = 1e9; S.ghost -= dt;
    // the ground under him: sand outside, the deck inside, the stones in between, and a hop up onto the seat or the cushion
    let gy = c.ground(p.x, p.z); if (S.at !== 'out') gy += (C.y - gy) * sm(R + 1.6, R + .7, flat(p, C)); if (S.at === 'in') { gy = C.y; if (mode === 'window' && flat(p, W.seat) < .55) gy = W.seat.y; if (mode === 'nap' && flat(p, W.cushion) < .5) gy = W.cushion.y; }
    p.y += (gy - p.y) * Math.min(1, dt * (gy > p.y ? 9 : 6));
    // which way he faces, what he looks at, and what he settles into once he has arrived
    const moving = S.speed > .12 && go; S.still = moving ? 0 : S.still + dt; let face = null, sit = 0, lie = 0, nap = 0, flick = 0; look.copy(c.ink).setY(c.ink.y + 1.5);
    if (moving) face = Math.atan2(d.x, d.z);
    else if (mode === 'window' && S.at === 'in') { face = Math.atan2(W.look.x - p.x, W.look.z - p.z); sit = 1; const f = c.fish?.(p); if (f) { look.copy(f); flick = flat(f, p) < 9 ? 1 : .3; } else look.copy(W.look); }
    else if (mode === 'nap' && S.at === 'in') { face = den.g.rotation.y + 2.2; lie = 1; nap = S.still > 1.5 ? 1 : 0; }
    else { face = Math.atan2(c.ink.x - p.x, c.ink.z - p.z) + (S.idle > .75 ? .9 : 0); if (S.still > 1.2) { if (S.idle < .5) sit = 1; else if (S.idle > .75) lie = 1; } if (S.idle > .5 && S.idle < .75 && c.fish) { const f = c.fish(p); if (f && flat(f, p) < 7) look.copy(f); } }
    cat.root.rotation.y += wrap(face - cat.root.rotation.y) * Math.min(1, dt * (moving ? 6 : 2.6));
    v.set(look.x - p.x, look.y - (p.y + .95 * SIZE), look.z - p.z); const yaw = moving ? 0 : Math.max(-1.15, Math.min(1.15, wrap(Math.atan2(v.x, v.z) - cat.root.rotation.y))), pitch = moving ? 0 : Math.max(-.25, Math.min(.75, Math.atan2(v.y, Math.hypot(v.x, v.z))));
    const helmet = out(); den.spare.visible = !helmet; cat.pose(dt, t, { speed: moving ? S.speed : 0, sit, lie, nap, yaw, pitch, flick, helmet, day: c.day });
    S.says = moving ? (home ? (S.at === 'in' ? 'in' : 'home') : S.at === 'out' ? 'walk' : 'leave') : mode === 'window' && S.at === 'in' ? 'window' : mode === 'nap' && S.at === 'in' ? (nap ? 'nap' : 'settle') : lie ? 'loaf' : sit ? 'sit' : 'stand';
  }
  // the card asks where to look: at the den when he is home, at him when he is out
  function view(s, cam) { if (out()) { v.set(cam.x - p.x, 0, cam.z - p.z); if (v.lengthSq() < .01) v.set(0, 0, 1); v.normalize(); s.at.copy(p).setY(p.y + .8); s.cam.copy(p).addScaledVector(v, 6.2).setY(p.y + 2.5); } else { s.at.copy(s.home.at); s.cam.copy(s.home.cam); } }
  const api = { cat: cat.root, get den() { return den.g; }, get glow() { return den.glow; }, get points() { return W; }, place, update, out, view, R, pose: cat.pose, state: () => S.says, test: m => { S.force = m; } }; // test('with' | 'window' | 'nap') holds him to one thing, for looking at him; test() lets him go
  return api;
}
