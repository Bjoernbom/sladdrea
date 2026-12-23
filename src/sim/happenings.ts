import type { HappeningKind } from '../shared/types';
import { rng } from './items';
import { Track, wrap } from './track';

/**
 * What the store thinks up in the middle of a race. The host decides what, when and where, and says so a little ahead.
 * From that one message every phone works out the same thing, and does it to the carts it drives.
 *   rea   everybody goes faster, most of all whoever is last     boll  a giant meatball comes rolling against the traffic
 *   dorr  a staff door on the floor: in here, out further on      paket everybody gets a parcel   bona  the floor has just been polished
 */
export interface Happening { kind: HappeningKind; at: number; s: number; d: number }
export const HAPPENINGS: HappeningKind[] = ['rea', 'boll', 'dorr', 'paket', 'bona'];
/** Seconds between the announcement and the thing itself, and how long it goes on. */
export const WARN = 2.5, LASTS: Record<HappeningKind, number> = { rea: 8, boll: 18, dorr: 14, paket: 2, bona: 7 };
/** How far the leader has come, as a share of the whole race, when something happens. The last stretch is left alone. */
export const WHEN = [0.27, 0.6];
export const BALL = { r: 2.3, speed: 13, ahead: 150, dodge: 1.7 };
export const DOOR = { half: 2, jump: 75 };

/** Two different ones per race. */
export function planned(seed: number): HappeningKind[] {
  const r = rng(seed ^ 0x5add), pool = [...HAPPENINGS];
  return WHEN.map(() => pool.splice(Math.floor(r() * pool.length), 1)[0]);
}

export const live = (h: Happening, t: number) => t >= h.at && t < h.at + LASTS[h.kind];

/** The discount: 5 % more speed for the leader, 20 % for whoever is last. */
export const discount = (place: number, count: number) => 1.05 + 0.15 * (count > 1 ? (place - 1) / (count - 1) : 0.5);

/** Where the giant meatball is. It swings from side to side, and there is always room to get past. */
export function ballAt(h: Happening, t: number, tr: Track) {
  const q = Math.max(0, t - h.at), s = wrap(h.s - BALL.speed * q, tr.length), c = tr.at(s), d = Math.sin(q * 0.8 + h.d * 3) * Math.max(0, c.w - BALL.r) * 0.75, p = tr.pos(s, d);
  return { s, d, x: p.x, y: c.y, z: p.z, h: p.h + Math.PI };
}

/** Is the floor free round here? No ramps, furniture or pads within some metres. */
function free(tr: Track, s: number, room: number) {
  return Math.abs(tr.at(s).slope) < 0.06 && Math.abs(tr.at(s).k) < 0.03 && tr.def.features.every(f => { const g = tr.delta(f.u * tr.length, s), len = 'len' in f ? f.len : 0; return g < -room || g > len + room; });
}
/** The first good place for the door from s on: calm floor at both ends. Null if the track has none. */
export function doorPlace(tr: Track, from: number, d: number): { s: number; d: number } | null {
  for (const room of [9, 5]) for (let q = 0; q < tr.length * 0.4; q += 3) {
    const s = wrap(from + q, tr.length), out = s + DOOR.jump;
    if (free(tr, s, room) && free(tr, out, room)) return { s, d: d * Math.max(0, Math.min(tr.at(s).w, tr.at(out).w) - DOOR.half - 0.8) };
  }
  return null;
}
