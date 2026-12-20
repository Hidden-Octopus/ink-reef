// How far Ink has grown (2026-12-20). The looks are in model/looks.json, one per stage; this works out which look Ink has earned.
// Ink grows by real time and by what has happened: things built in the reef, books on the library shelves, guests who came to stay.
// Small steps, slower than people grow, and only one way: the number never goes down, and no stage makes Ink smaller or fades it.
// Used by the reef page (Ink's card and the measuring post by the house) and, from the command line, by model/grow.sh:
//   node src/growth-cli.mjs [built] [books] [guests] [days old]   -> one line of JSON; "ready" says the body can be rebuilt one step further
//   (counts left out are read from live/out.json, reef/library.json and reef/visitors.json; days old is only for trying things out)
export const DAY = 864e5; const clamp01 = x => Math.min(1, Math.max(0, x));
const part = (have, from, to) => to <= from ? 1 : clamp01((have - from) / (to - from));
export const born = looks => Date.parse(looks.grow.born + 'T05:00:00Z'); // midnight in the reef's own time (US Eastern, winter)

export function growth(looks, { now = Date.now(), built = 0, books = 0, guests = 0 } = {}) {
  const G = looks.grow, st = looks.stages, step = G.step || .1, days = Math.max(0, Math.floor((now - born(looks)) / DAY)), have = { days, built, books, guests };
  const lived = Math.min(+looks.now || 0, st.length - 1); // the look the body was last built at
  let earned = 1, next = null, from = G.from; // stages 0 and 1 were lived in before there was a rule
  for (let i = 2; i < st.length; i++) {
    const n = st[i].needs; if (!n) break;
    const time = part(days, from.days, n.days), parts = { built: part(built, from.built, n.built), books: part(books, from.books, n.books), guests: part(guests, from.guests, n.guests) };
    const done = (parts.built + parts.books + parts.guests) / 3, f = days >= 2 * n.days ? 1 : Math.min(time, done); // twice the days: time does its own growing
    if (f >= 1) { earned = i; from = n; continue; }
    earned = i - 1 + Math.floor(f / step + 1e-9) * step; next = { stage: i, name: st[i].name, needs: n, have, time, parts, soonest: born(looks) + n.days * DAY }; break;
  }
  const look = Math.round(Math.max(lived, earned) * 1000) / 1000, at = Math.min(Math.floor(lived + 1e-9), st.length - 1);
  return { days, look: lived, earned: look, ready: look >= lived + step - 1e-9, stage: at, name: st[at].name, since: st[at].since, next };
}
// how tall Ink stands at a look (top of the head above where the arms meet), blended between two stages like the model does it
export function tall(looks, f) { const st = looks.stages, a = Math.min(Math.floor(f), st.length - 1), b = Math.min(a + 1, st.length - 1), t = f - a; return st[a].head[0][1] + (st[b].head[0][1] - st[a].head[0][1]) * t; }
