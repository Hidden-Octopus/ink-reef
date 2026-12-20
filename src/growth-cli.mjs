// The growth sum from the command line (see growth.mjs). Prints one line of JSON.
import { readFileSync } from 'node:fs'; import { growth, born, DAY } from './growth.mjs';
const here = new URL('..', import.meta.url), read = f => JSON.parse(readFileSync(new URL(f, here), 'utf8'));
const looks = read('model/looks.json'), n = process.argv.slice(2).map(Number); let built = n[0], books = n[1], guests = n[2];
if (!Number.isFinite(books)) try { books = read('reef/library.json').books.length; } catch { books = 0; }
if (!Number.isFinite(guests)) try { guests = read('reef/visitors.json').length; } catch { guests = 0; }
if (!Number.isFinite(built)) try { built = read('live/out.json').builds.length; } catch { built = looks.grow.from.built; }
console.log(JSON.stringify({ ...growth(looks, { built, books, guests, now: Number.isFinite(n[3]) ? born(looks) + n[3] * DAY + 36e5 : Date.now() }), counted: { built, books, guests } }));
