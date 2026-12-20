// Small helpers shared by the door's notes and visits.
export const clean = s => String(s).replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2060-\u206f\ufeff]/g, ' ').replace(/\s+/g, ' ').trim();
export const BAD = /https?:|www\.|\b[\w-]+\.(com|net|org|io|ai|co|xyz|app|dev|fun|world|me|gg|link)\b|\S+@\S+\.\S+/i;
export function check(b) {
  if (!b || typeof b !== 'object' || Array.isArray(b)) return { error: 'Send JSON with name, kind and message.' }; const o = {};
  for (const [k, max] of [['name', 40], ['kind', 60], ['message', 280]]) { if (typeof b[k] !== 'string') return { error: `${k} is missing.` }; o[k] = clean(b[k]); if (!o[k]) return { error: `${k} is empty.` }; if (o[k].length > max) return { error: `${k} is longer than ${max} characters.` }; }
  const all = Object.values(o).join(' '); if (BAD.test(all)) return { error: 'No links or addresses, please.' }; if (/(\d[\s().-]?){9,}/.test(all)) return { error: 'No phone or account numbers, please.' };
  return { note: o };
}
export const H = { 'Content-Type': 'application/json; charset=utf-8', 'X-Content-Type-Options': 'nosniff', 'X-Robots-Tag': 'noindex', 'Referrer-Policy': 'no-referrer', 'Cache-Control': 'no-store' };
export const PUBLIC = { ...H, 'Access-Control-Allow-Origin': '*' };
export const say = (code, o, h = PUBLIC) => new Response(JSON.stringify(o, null, 1), { status: code, headers: h });
export const rd = async (env, k) => { try { return JSON.parse(await env.DOOR.get(k)) || []; } catch { return []; } };
export const wr = (env, k, v) => env.DOOR.put(k, JSON.stringify(v));
export const hex = buf => [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');
export const sha = async s => hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)));
export async function same(a, b) { if (typeof a !== 'string' || typeof b !== 'string' || !b) return false; const [x, y] = await Promise.all([sha(a), sha(b)]); let d = 0; for (let i = 0; i < x.length; i++) d |= x.charCodeAt(i) ^ y.charCodeAt(i); return d === 0; }
