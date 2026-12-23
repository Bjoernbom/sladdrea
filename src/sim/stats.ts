import type { CharId } from '../shared/types';

/** 1..5 each, 3 = the cart as it was tuned. Everybody has 12 points, and nobody has the same four. */
export interface Stats { speed: number; accel: number; drift: number; weight: number }
const st = (speed: number, accel: number, drift: number, weight: number): Stats => ({ speed, accel, drift, weight });
export const STATS: Record<CharId, Stats> = {
  rymling: st(2, 5, 4, 1), tomte: st(4, 2, 1, 5), projekt: st(3, 3, 3, 3), genvag: st(5, 2, 3, 2), inredare: st(3, 2, 5, 2),
  bulle: st(3, 4, 2, 3), garn: st(4, 1, 4, 3), kvitto: st(2, 3, 3, 4), semester: st(4, 2, 4, 2), motion: st(4, 4, 2, 2), skruv: st(2, 3, 5, 2), tonaring: st(3, 5, 3, 1),
};
export const STAT_NAME: Record<keyof Stats, string> = { speed: 'Fart', accel: 'Gas', drift: 'Sladd', weight: 'Tyngd' };

/** Everybody also has one thing of their own. Numbers are what the cart does; 1 or 0 = like everybody else. */
export const COMMON = { rough: 1, open: 1.2, goods: 0.35, start: 1.1, big: 1, spin: 1, crash: 1, grip: false, stumble: false, draft: 1.3, straight: 0, quick: 1 };
export type Perk = typeof COMMON;
export const PERK: Record<CharId, Partial<Perk>> = {
  rymling: { rough: 0.5 },       // small enough for the edges and the carpets
  tomte: { open: 0.4 },       // opens parcels for a living
  projekt: { goods: 0.75 },    // more speed from things on the list
  genvag: { start: 1.8 },      // flying start
  inredare: { big: 1.3 },        // the longest drift boost
  bulle: { spin: 0.55 },      // quickly back on her feet
  garn: { grip: true },       // never slips
  kvitto: { crash: 0.5 },      // keeps his speed in a crash
  semester: { stumble: true },  // stumbles now and then, and gets a shove forward afterwards
  motion: { draft: 0.75 },      // quick in the slipstream
  tonaring: { quick: 1.25 },  // back up to speed before anybody has noticed
  skruv: { straight: 0.15 },   // charges a drift without a bend too
};

/** What one point above or below 3 is worth. tests/stats.test.ts checks that this stays noticeable and fair. */
export const PER = { speed: 0.0142, accel: 0.15, drift: 0.11, weight: 0.2, tough: 0.16 };
export function traits(char: CharId) {
  const s = STATS[char] ?? STATS.projekt;
  return {
    ...COMMON, ...PERK[char],
    speed: 1 + PER.speed * (s.speed - 3),     // top speed
    accel: (1 + PER.accel * (s.accel - 3)) * (PERK[char]?.quick ?? 1),     // back up to speed after a start, a crash or a spin
    charge: 1 + PER.drift * (s.drift - 3),    // how fast a drift charges
    mass: 1 + PER.weight * (s.weight - 3),    // pushes others away, is pushed less
    loss: 1 - PER.tough * (s.weight - 3),     // speed lost against furniture, walls and off the road
  };
}
