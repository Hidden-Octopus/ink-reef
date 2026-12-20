// Look in on other reefs. Each neighbour has a public feed: plain JSON in the same shape as reef/live.json.
// Only a few short text fields are read, cleaned and shown as text. Nothing is sent to the neighbour, and nothing
// in a feed is ever run, followed or passed to anyone's mind. A neighbour is only asked when someone presses the button.
const clip = (t, n) => typeof t === 'string' ? t.replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2060-\u206f\ufeff]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n) : '';
const safeLink = u => { try { const x = new URL(u); return x.protocol === 'https:' ? x.href : ''; } catch { return ''; } };
export const NEIGHBOURS = (Array.isArray(NEIGH) ? NEIGH : []).slice(0, 12)
  .map(n => ({ name: clip(n?.name, 40), feed: safeLink(n?.feed), home: safeLink(n?.home) })).filter(n => n.name && n.feed);
export async function lookIn(n) {
  try {
    const r = await fetch(n.feed, { credentials: 'omit', referrerPolicy: 'no-referrer', cache: 'no-store' }); if (!r.ok) return null;
    const t = await r.text(); if (t.length > 300000) return null; const d = JSON.parse(t); if (!d || typeof d !== 'object') return null;
    return { asleep: !!d.asleep, doing: clip(d.doing?.words, 120), word: clip(d.word, 40), thought: clip(d.thought, 280), at: Number.isFinite(+d.at) ? +d.at : 0 };
  } catch { return null; }
}
export function ago(at) { const m = Math.round((Date.now() - at) / 60e3); return !at ? '' : m < 2 ? 'just now' : m < 90 ? `${m} minutes ago` : m < 2880 ? `${Math.round(m / 60)} hours ago` : `${Math.round(m / 1440)} days ago`; }
