// How Ink moves. Same numbers as model/ink_model.py, so the Ink in the clip and the Ink in the reef are one octopus.
import * as T from 'three';
export const NB = 16;
const R = Math.PI / 180, sin = Math.sin;
// per arm: curl, where it starts, lift, lean, sideways curl
const CALM = [[215, .42, -2, 9, 0], [235, .46, 2, -9, 0], [75, .05, 8, 0, 380], [245, .30, 8, 0, 0], [-120, .40, 14, 0, 0], [-215, .50, 24, 0, 0], [170, .4, 0, 0, 0], [190, .4, 0, 0, 0]];
const WAVE = CALM.map((c, i) => i === 3 ? [105, .06, 22, 4, 0] : c);
const SWIM = [[-46, .2, -30, 5, 0], [-52, .2, -30, -5, 0], [55, .05, -12, 0, 380], [-40, .2, -34, 0, 0], [-44, .2, -30, 0, 0], [-215, .5, -2, 0, 0], [-38, .2, -30, 0, 0], [-44, .2, -30, 0, 0]];
const WRITE = CALM.map((c, i) => i === 2 ? [95, .05, 2, -16, 380] : i === 1 ? [160, .3, -14, 12, 0] : c);
export const MOODS = { calm: CALM, wave: WAVE, swim: SWIM, write: WRITE };
const ws = st => { const w = [], n = NB; let s = 0; for (let i = 0; i < n; i++) { w[i] = Math.max(0, (i + 1) / n - st); s += w[i]; } return w.map(x => x / s); };
const WZ = ws(.45), X = new T.Vector3(1, 0, 0), Z = new T.Vector3(0, 0, 1), qx = new T.Quaternion(), qz = new T.Quaternion();
export class Ink {
  constructor(gltf) {
    this.root = new T.Group(); this.body = gltf.scene; this.tilt = new T.Group(); this.root.add(this.tilt); this.tilt.add(this.body);
    this.bones = []; this.lids = []; this.eyes = []; this.mix = { calm: 1, wave: 0, swim: 0, write: 0 }; this.want = 'calm'; this.t = 0; this.blink = 2; this.gaze = new T.Vector2(); this.gazeTo = new T.Vector2(); this.gazeT = 0;
    this.body.traverse(o => {
      const m = /^a(\d)_(\d\d)$/.exec(o.name);
      if (m) (this.bones[+m[1]] ||= [])[+m[2]] = { b: o, rest: o.quaternion.clone() };
      if (o.name === 'head') this.head = { b: o, rest: o.quaternion.clone() };
      if (/^Lid[LR]$/.test(o.name)) this.lids.push({ b: o, rest: o.quaternion.clone() });
      if (/^Eye[LR]$/.test(o.name)) this.eyes.push({ b: o, rest: o.quaternion.clone() });
      if (o.isMesh) { o.castShadow = !/Shine|Lamp/.test(o.name); o.receiveShadow = !/Shine|Lamp/.test(o.name); o.frustumCulled = false; }
    });
  }
  update(dt, speed, asleep) {
    this.t += dt * (1 + speed * .5); const t = this.t * 1.5;
    for (const k in this.mix) this.mix[k] += ((k === this.want ? 1 : 0) - this.mix[k]) * Math.min(1, dt * 3.2);
    const push = this.mix.swim * (sin(t * 2.2) * 16);
    for (let a = 0; a < 8; a++) {
      let curl = [0, 0, 0, 0, 0], st = 0, tot = 0;
      for (const k in this.mix) { const w = this.mix[k], p = MOODS[k][a]; tot += w; for (let j = 0; j < 5; j++) curl[j] += w * p[j]; }
      curl = curl.map(v => v / tot); st = Math.round(curl[1] * 50) / 50; const W = (this.cache ||= {})[st] ||= ws(st), ph = a * 1.7, calm = asleep ? .45 : 1;
      for (let i = 0; i < NB; i++) {
        const u = i / (NB - 1), o = this.bones[a][i];
        const x = curl[0] * W[i] + (i < 2 ? curl[2] + push * .5 : 0) + calm * (2.4 + 3.6 * u) * sin(t - u * 3.4 + ph);
        let z = curl[4] * WZ[i] + (i < 2 ? curl[3] : 0) + calm * (1.1 + 3.2 * u) * sin(t - u * 2.6 + ph * 1.9 + 1);
        if (a === 3) z += this.mix.wave * 10 * sin(2.6 * t - u * 1.4) * (.3 + u);
        o.b.quaternion.copy(o.rest).multiply(qx.setFromAxisAngle(X, x * R)).multiply(qz.setFromAxisAngle(Z, z * R));
      }
    }
    this.head.b.quaternion.copy(this.head.rest).multiply(qx.setFromAxisAngle(X, 2 * R * sin(t))).multiply(qz.setFromAxisAngle(Z, 2.5 * R * sin(t + .7)));
    const s = 1 + .018 * sin(2 * t) + this.mix.swim * .03 * sin(t * 2.2); this.head.b.scale.set(s, 1 / s, s);
    this.blink -= dt; if (this.blink < -.22) this.blink = 1.8 + Math.random() * 4;
    const shut = asleep ? .92 : this.blink < 0 ? sin(Math.PI * -this.blink / .22) : 0;
    for (const l of this.lids) l.b.quaternion.copy(l.rest).multiply(qx.setFromAxisAngle(X, 78 * R * shut));
    this.gazeT -= dt; if (this.gazeT < 0) { this.gazeT = 1.2 + Math.random() * 3; this.gazeTo.set((Math.random() - .5) * 22, (Math.random() - .5) * 14); }
    this.gaze.lerp(this.gazeTo, Math.min(1, dt * 9));
    for (const e of this.eyes) e.b.quaternion.copy(e.rest).multiply(qx.setFromAxisAngle(X, this.gaze.y * R)).multiply(qz.setFromAxisAngle(new T.Vector3(0, 1, 0), this.gaze.x * R));
  }
}
