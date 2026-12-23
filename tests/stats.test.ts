import { expect, it } from 'vitest';
import { Kart } from '../src/sim/kart';
import { STATS, traits } from '../src/sim/stats';
import { Track } from '../src/sim/track';
import { TRACKS } from '../src/tracks';
import type { CharId } from '../src/shared/types';
import { PEOPLE, average } from './human';

const chars = Object.keys(STATS) as CharId[], tr = new Track(TRACKS[0]);
const go = (c: CharId, sec: number, drift = false) => { const k = new Kart('a', c, tr); k.place(2, 0); for (let t = 0; t < sec; t += 1 / 60) k.step({ steer: 0, drift, brake: false }, 1 / 60, t); return k; };
it('alla förare är olika men har lika många poäng', () => {
  expect(new Set(chars.map(c => Object.values(STATS[c]).join())).size).toBe(chars.length);
  for (const c of chars) { const v = Object.values(STATS[c]); expect(v.reduce((a, b) => a + b)).toBe(12); for (const x of v) { expect(x).toBeGreaterThanOrEqual(1); expect(x).toBeLessThanOrEqual(5); } }
  expect(Object.values(traits('sandra'))).toEqual([1, 1, 1, 1, 1]);
});
it('egenskaperna märks: Ella drar iväg, Johan knuffas', () => {
  expect(go('ella', 0.8).speed).toBeGreaterThan(go('ulla', 0.8).speed * 1.3);
  const j = go('johan', 1), e = go('ella', 1); const at = { x: j.x, y: j.y, z: j.z };
  e.x = at.x + 1; e.y = at.y; e.z = at.z; const jx = j.x, ex = e.x, other = { ...at, rush: false, speed: 5 };
  j.collide({ x: ex, y: e.y, z: e.z, rush: false, speed: 5 }, e.own.mass); e.collide(other, j.own.mass);
  expect(Math.abs(e.x - ex)).toBeGreaterThan(Math.abs(j.x - jx) * 1.8);
});
it('ingen förare är självklart bäst', () => {
  const t = chars.map(c => TRACKS.slice(0, 4).reduce((s, d) => s + average(new Track(d), PEOPLE[1], 3, c).t, 0) / 4);
  expect(Math.max(...t) / Math.min(...t)).toBeLessThan(1.05);
}, 60000);
