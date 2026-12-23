import type { CharId } from '../shared/types';

/** 1..5 each, 3 = the cart as it was tuned. Everybody has 12 points, and nobody has the same four. */
export interface Stats { speed: number; accel: number; drift: number; weight: number }
const st = (speed: number, accel: number, drift: number, weight: number): Stats => ({ speed, accel, drift, weight });
export const STATS: Record<CharId, Stats> = {
  ella: st(2, 5, 4, 1), johan: st(4, 2, 1, 5), sandra: st(3, 3, 3, 3), willy: st(5, 2, 3, 2), julia: st(2, 3, 5, 2),
  kikki: st(3, 4, 2, 3), ulla: st(4, 1, 4, 3), janne: st(2, 3, 3, 4), freddy: st(4, 2, 4, 2), lena: st(4, 4, 2, 2),
};
export const STAT_NAME: Record<keyof Stats, string> = { speed: 'Fart', accel: 'Gas', drift: 'Sladd', weight: 'Tyngd' };

/** What one point above or below 3 is worth. tests/stats.test.ts checks that this stays noticeable and fair. */
export const PER = { speed: 0.0142, accel: 0.15, drift: 0.11, weight: 0.2, tough: 0.16 };
export function traits(char: CharId) {
  const s = STATS[char] ?? STATS.sandra;
  return {
    speed: 1 + PER.speed * (s.speed - 3),     // top speed
    accel: 1 + PER.accel * (s.accel - 3),     // back up to speed after a start, a crash or a spin
    charge: 1 + PER.drift * (s.drift - 3),    // how fast a drift charges
    mass: 1 + PER.weight * (s.weight - 3),    // pushes others away, is pushed less
    loss: 1 - PER.tough * (s.weight - 3),     // speed lost against furniture, walls and off the road
  };
}
