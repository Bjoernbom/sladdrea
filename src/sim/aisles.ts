import type { TrackDef } from '../shared/types';
import type { Track } from './track';

/** The aisles of the store are numbered 1 to 42 along the lap, so a number always tells how far away something is. */
const AISLES = 42;
const fwd = (a: number, b: number, L: number) => (((b - a) % L) + L) % L;
const plain = (u: number) => 1 + Math.floor(fwd(0, u, 1) * AISLES);

/** The aisle each pickup place stands in, same order as def.goods. */
export const goodAisles = (def: TrackDef) => def.goods.map(g => plain(g.u));

/** The aisle at s metres. All of the floor close to a pickup place has the number of that place. */
export function aisleAt(track: Track, s: number) {
  const L = track.length, near = track.def.goods.find(g => Math.abs(track.delta(g.u * L, s)) < 14);
  return plain(near ? near.u : s / L);
}
/** The aisle of something that stands beside the road on the ground floor. */
export function aisleBeside(track: Track, x: number, z: number) {
  let best = 1e18, s = 0; track.samples.forEach((c, i) => { const q = (c.x - x) ** 2 + (c.z - z) ** 2; if (c.y < 1 && q < best) { best = q; s = i * track.step; } });
  return aisleAt(track, s);
}

/**
 * The next pickup place with the good in a slot of the list (0..2): its aisle, and how many metres are left to it. null = no more before the finish.
 * dist = metres driven, total = metres in the whole race, spot = the place where the last list was completed (it gives nothing until the cart has left it).
 */
export function nextAisle(def: TrackDef, L: number, slot: number, dist: number, total: number, spot = -1): { aisle: number; left: number } | null {
  const REACH = 1.5; let best: { aisle: number; left: number } | null = null;   // so far behind a place can still be reached
  def.goods.forEach((g, i) => {
    if (i % 3 !== slot) return;
    const left = fwd(dist - REACH, g.u * L, L) - REACH, m = i === spot && left < REACH ? left + L : left;
    if (dist + m <= total && (!best || m < best.left)) best = { aisle: plain(g.u), left: m };
  });
  return best;
}
