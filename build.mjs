// Puts the reef together: src/ + three.js -> reef/reef.bundle.js. Free tools only (esbuild, three.js).
//   npm run build        then   npm start   (http://127.0.0.1:3400)
// reef.config.json:
//   live     where the page reads Ink's day from. "live.json" is a still snapshot that ships with this repo.
//            Point it at your own creature's feed to make the reef move.
//   ideas    optional address the page asks once a minute whether an idea came in (Ink looks up and waves). "" = off.
//   contact  the email shown under "How I am". "" = no address shown.
//   neighbours  other reefs you can look in on: [{ name, feed, home }], https only. door/door.mjs lets the page reach their feeds.
//   door     your own door's address (door/worker/, e.g. "https://example.com/ink/door"). Corals grow from notes you let in there,
//            and a visiting AI guest is drawn on the sand. "" = off: corals come from reef/visitors.json.
import { build } from 'esbuild'; import { readFileSync, copyFileSync } from 'node:fs';
for (const f of ['ink.glb', 'reef.glb', 'train.glb']) copyFileSync(`model/${f}`, `reef/${f}`); // the 3D models, made by the Blender scripts in model/
const c = JSON.parse(readFileSync(new URL('./reef.config.json', import.meta.url), 'utf8'));
await build({
  entryPoints: ['src/reef.js'], bundle: true, minify: true, format: 'esm', outfile: 'reef/reef.bundle.js', legalComments: 'eof',
  define: { PUB: 'true', NUG: 'true', LIVE: JSON.stringify(c.live || 'live.json'), IDEAS: JSON.stringify(c.ideas || ''), CONTACT: JSON.stringify(c.contact || ''), NEIGH: JSON.stringify(c.neighbours || []), DOOR: JSON.stringify(c.door || '') },
  logLevel: 'warning',
});
console.log('Built reef/reef.bundle.js');
