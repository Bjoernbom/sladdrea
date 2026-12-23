import type { Award, Tally } from './shared/types';

export const noTally = (): Tally => ({ spin: 0, hits: 0, drift: 0, lists: 0, wrong: 0, slow: 0, climb: 0, air: 0 });
export function addTally(sum: Record<string, Tally>, race: Record<string, Tally>) {
  for (const id in race) { const t = (sum[id] ??= noTally()); for (const k of Object.keys(t) as (keyof Tally)[]) t[k] += race[id][k] || 0; }
}

const times = (n: number) => (n === 1 ? '1 gång' : `${n} gånger`), sec = (n: number) => `${Math.round(n)} sekunder`;
/** full = what counts as doing it thoroughly in one tournament. Prizes are compared by how thoroughly they were earned. */
const PRIZES: { by: keyof Tally; full: number; title: string; also: string; why: (n: number) => string }[] = [
  { by: 'spin', full: 10, title: 'Flest krockar', also: 'Karusellpriset', why: n => `Snurrade ${times(n)}. Varorna klarade sig.` },
  { by: 'hits', full: 7, title: 'Butikens skräck', also: 'Vassa armbågar', why: n => `Träffade andra ${times(n)}. Helt av misstag.` },
  { by: 'drift', full: 14, title: 'Sladdmästaren', also: 'Gummi mot golv', why: n => `${n === 1 ? '1 superrea' : `${n} superreor`} på två hjul.` },
  { by: 'lists', full: 9, title: 'Bäst på att handla', also: 'Vän av ordning', why: n => `${n === 1 ? '1 lista klar' : `${n} listor klara`}. Tänkte bara titta.` },
  { by: 'wrong', full: 8, title: 'Sämst på att följa pilar', also: 'Egen kompass', why: n => `${sec(n)} åt fel håll.` },
  { by: 'slow', full: 30, title: 'Egen väg genom butiken', also: 'Mattprovaren', why: n => `${sec(n)} bland mattor och kanter.` },
  { by: 'climb', full: 11, title: 'Årets comeback', also: 'Kämpaglöd', why: n => `Tog igen ${n === 1 ? '1 plats' : `${n} placeringar`}.` },
  { by: 'air', full: 45, title: 'Mest luft under hjulen', also: 'Lätt på foten', why: n => `${sec(n)} utan golvkontakt.` },
];
/** For people with nothing to show. They claim nothing, since a prize has to be true. */
const REST = [['Månadens kund', 'Personalen valde. Enhälligt.'], ['Trevligast i kön', 'Det var någon som sa det.'], ['Bästa jackan', 'Juryn var helt enig.'], ['Hederskund', 'Får gå före i kön. En gång.'],
  ['Lugnt och metodiskt', 'Hade nog tagit en fika på vägen.'], ['Folkets favorit', 'Folket är tillfrågat.'], ['Snyggast parkerat', 'Nästan mellan strecken.'], ['Butikens hopp', 'Nästa gång smäller det.']];

/** One prize each, a different one for everybody. */
export function awards(ids: string[], tally: Record<string, Tally>): Award[] {
  const out: Award[] = [], left = new Set(ids), free = new Set(PRIZES);
  const pairs = ids.flatMap(id => PRIZES.map(p => ({ id, p, n: Math.floor(tally[id]?.[p.by] ?? 0) }))).filter(q => q.n >= 1).sort((a, b) => b.n / b.p.full - a.n / a.p.full);
  // The superlative must be true, also against the computer drivers. Whoever did a lot, but not the most, gets the same thing under a humbler title.
  const top = (q: { p: (typeof PRIZES)[0]; n: number }) => [...ids, ...Object.keys(tally)].every(id => Math.floor(tally[id]?.[q.p.by] ?? 0) <= q.n);
  for (const q of pairs) if (left.has(q.id) && free.has(q.p) && top(q)) { out.push({ id: q.id, title: q.p.title, why: q.p.why(q.n) }); left.delete(q.id); free.delete(q.p); }
  for (const q of pairs) if (left.has(q.id) && free.has(q.p)) { out.push({ id: q.id, title: q.p.also, why: q.p.why(q.n) }); left.delete(q.id); free.delete(q.p); }
  let i = 0; for (const id of left) { const [title, why] = REST[i++ % REST.length]; out.push({ id, title, why }); }
  return out.sort((a, b) => ids.indexOf(a.id) - ids.indexOf(b.id));
}
