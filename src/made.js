// Things Ink can build with shells. Simple shapes, one function each. The corals come from reef.glb instead.
import * as T from 'three';
const M = (color, more = {}) => new T.MeshStandardMaterial({ color, roughness: .75, ...more }), put = (g, geo, mat, x, y, z, f) => { const m = new T.Mesh(geo, mat); m.position.set(x, y, z); f?.(m); m.castShadow = m.receiveShadow = true; g.add(m); return m; };
const WOOD = '#A9825A', STONE = '#8A9AA3';
function board(text) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 256; const x = c.getContext('2d'); x.fillStyle = '#E9D9B4'; x.fillRect(0, 0, 512, 256); x.fillStyle = '#10222e'; x.textAlign = 'center'; x.textBaseline = 'middle';
  for (let s = 72; s >= 30; s -= 6) { x.font = `600 ${s}px -apple-system, "Segoe UI", Roboto, sans-serif`; const L = []; let l = ''; for (const w of text.split(' ')) { const n = l ? l + ' ' + w : w; if (x.measureText(n).width > 450 && l) { L.push(l); l = w; } else l = n; } L.push(l); if (s > 30 && (L.length * s * 1.2 > 220 || L.some(q => x.measureText(q).width > 460))) continue; L.forEach((q, i) => x.fillText(q, 256, 128 + (i - (L.length - 1) / 2) * s * 1.2, 470)); break; }
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t;
}
export const MADE = {
  stack(g) { [[.62, .3], [.5, .27], [.38, .24], [.24, .2]].reduce((y, [r, h], i) => { put(g, new T.SphereGeometry(r, 18, 12), M(i % 2 ? '#A7B4BA' : STONE), .05 * Math.sin(i * 2.2), y + h * .8, .05 * Math.cos(i * 3), m => m.scale.y = h / r); return y + h * 1.62; }, 0); },
  lantern(g, c) { put(g, new T.CylinderGeometry(.05, .07, 1.5, 10), M(WOOD), 0, .75, 0); put(g, new T.CylinderGeometry(.24, .2, .06, 12), M('#3c4a52'), 0, 1.5, 0); put(g, new T.SphereGeometry(.2, 18, 14), M(c, { emissive: c, emissiveIntensity: 1.6 }), 0, 1.74, 0).castShadow = false; put(g, new T.ConeGeometry(.3, .22, 12), M('#3c4a52'), 0, 2.02, 0); },
  bench(g, c) { put(g, new T.BoxGeometry(1.7, .12, .55), M(WOOD), 0, .52, 0); for (const x of [-.6, .6]) put(g, new T.BoxGeometry(.16, .52, .46), M(STONE), x, .24, 0); put(g, new T.BoxGeometry(.6, .1, .5), M(c, { roughness: .95 }), .42, .62, 0); },
  arch(g, c) { put(g, new T.TorusGeometry(1.05, .17, 12, 36, Math.PI), M(STONE), 0, .1, 0); for (let i = 1; i < 8; i++) { const a = i * Math.PI / 8; put(g, new T.SphereGeometry(.13 + .05 * (i % 3), 10, 8), M(c), 1.15 * Math.cos(a), .1 + 1.15 * Math.sin(a), .12 * (i % 2 ? 1 : -1)); } },
  chime(g, c) { for (const x of [-.6, .6]) put(g, new T.CylinderGeometry(.05, .06, 1.7, 8), M(WOOD), x, .85, 0); put(g, new T.CylinderGeometry(.045, .045, 1.5, 8), M(WOOD), 0, 1.66, 0, m => m.rotation.z = Math.PI / 2); g.userData.sway = []; for (let i = 0; i < 5; i++) { const h = new T.Group(); h.position.set(-.4 + i * .2, 1.62, 0); put(h, new T.CylinderGeometry(.045, .045, .5 + i * .1, 8), M(c, { metalness: .45, roughness: .35 }), 0, -.38 - i * .05, 0); g.add(h); g.userData.sway.push(h); } },
  sign(g, c, name) { put(g, new T.CylinderGeometry(.06, .07, 1.2, 8), M(WOOD), 0, .6, -.03); put(g, new T.BoxGeometry(1.66, .86, .07), M(c), 0, 1.35, 0); put(g, new T.PlaneGeometry(1.54, .74), new T.MeshStandardMaterial({ map: board(name), roughness: .9 }), 0, 1.35, .04); },
};
