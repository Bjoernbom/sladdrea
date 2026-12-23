import type { ResultRow } from './shared/types';

const sec = (ms: number) => (ms / 1000).toFixed(ms < 995 ? 2 : 1).replace('.', ',') + ' sekunder', pts = (n: number) => `${n} poäng`;
const same = (name: string) => `Du och ${name} kom i mål nästan exakt samtidigt.`;
/**
 * How close it was. Only true things, and only when it really was close: at most two lines, the most exciting first.
 * best = own record on this track before this race. final = the tournament is over.
 */
export function nearMiss(rows: ResultRow[], me: string, o: { best?: number | null; cup?: boolean; final?: boolean; next?: boolean } = {}): string[] {
  const mine = rows.find(r => r.id === me), out: string[] = []; if (!mine) return out;
  const total = [...rows].sort((a, b) => b.points - a.points || a.place - b.place), at = total.indexOf(mine), up = total[at - 1], third = total[2];
  if (o.final) {
    const short = third ? third.points - mine.points : 0, down = total[1];
    if (at > 2 && short > 0 && short <= 6) out.push(`${pts(short)} från pallen.`);
    else if (up && up.points === mine.points) out.push(`Samma poäng som ${up.name}, som kom före i sista loppet.`);
    else if (up && up.points - mine.points <= 6) out.push(`${pts(up.points - mine.points)} från ${at === 1 ? 'segern' : up.name}.`);
    else if (at === 0 && down && mine.points - down.points <= 3) out.push(mine.points === down.points ? `Samma poäng som ${down.name}, men du kom före i sista loppet.` : `${down.name} var ${pts(mine.points - down.points)} efter.`);
    return out;
  }
  const byPlace = (n: number) => rows.find(r => r.place === n), front = byPlace(mine.place - 1), back = byPlace(mine.place + 1);
  if (mine.time !== null) {
    const gap = front?.time != null ? mine.time - front.time : -1, lead = back?.time != null ? back.time - mine.time : -1, miss = o.best ? mine.time - o.best : -1;
    if (gap >= 0 && gap <= 3000) out.push(gap < 10 ? same(front!.name) : `${sec(gap)} från ${mine.place === 2 ? 'segern' : mine.place === 4 ? 'pallen' : front!.name}.`);
    else if (mine.place === 1 && lead >= 0 && lead <= 1500) out.push(lead < 10 ? same(back!.name) : `${back!.name} var ${sec(lead)} efter.`);
    if (miss > 0 && miss <= 3000) out.push(`${sec(Math.max(10, miss))} från ditt rekord.`);
  }
  if (o.cup && o.next && out.length < 2) {
    const down = total[at + 1];
    if (up && up.points - mine.points <= 6) out.push(up.points === mine.points ? `Lika många poäng som ${up.name} i turneringen.` : `${pts(up.points - mine.points)} från ${up.name} i turneringen.`);
    else if (at === 0 && down && mine.points - down.points <= 4) out.push(mine.points === down.points ? `Lika många poäng som ${down.name} i turneringen.` : `${down.name} är ${pts(mine.points - down.points)} efter dig i turneringen.`);
  }
  return out.slice(0, 2);
}
