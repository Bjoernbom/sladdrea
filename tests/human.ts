import type { CharId } from '../src/shared/types';
import { Kart, T, clamp } from '../src/sim/kart';
import { Track, angDiff } from '../src/sim/track';
import { rng } from '../src/sim/items';

/** A person with a thumb, not a bot: sees late, moves the thumb at a limited speed, trembles, and presses SLADD too early or too late. */
export interface Person { name: string; delay: number; gain: number; slew: number; noise: number; look: number; bang: boolean; jitter: number; drifts: boolean; asleep?: boolean }
export const PEOPLE: Person[] = [
  { name: 'nybörjare', delay: 0.3, gain: 2.4, slew: 7, noise: 0.16, look: 0.62, bang: true, jitter: 0.3, drifts: true },   // thumb is either at rest or fully out
  { name: 'vanlig', delay: 0.24, gain: 2.2, slew: 7, noise: 0.12, look: 0.65, bang: false, jitter: 0.2, drifts: true },
  { name: 'van', delay: 0.18, gain: 2.2, slew: 10, noise: 0.07, look: 0.7, bang: false, jitter: 0.1, drifts: true },
  { name: 'utan sladd', delay: 0.26, gain: 2.2, slew: 7, noise: 0.13, look: 0.65, bang: false, jitter: 0, drifts: false },
];
const DT = 1 / 60;
export function drive(tr: Track, p: Person, seed: number, laps = 2, char: CharId = 'projekt') {
  const k = new Kart('h', char, tr), r = rng(seed); k.place(-5, 0); (k as any).assist = 1;
  const seen: { s: number; d: number; x: number; z: number; h: number }[] = [];
  let thumb = 0, wob = 0, hold = false, wait = 0, t = 0, bumps = 0, posts = 0, off = 0, started = 0, good = 0, lvl = 0, clean = true, was = 0, dir = 0, turns = 0, sumD = 0, n = 0, top = 0, inDrift = 0, rescues = 0, lastDist = 0;
  for (; t < 200 && k.dist < tr.length * laps; t += DT) {
    seen.push({ s: k.s, d: k.d, x: k.x, z: k.z, h: k.h }); if (seen.length > p.delay * 60) seen.shift();
    const o = seen[0], v = Math.max(8, k.speed), ahead = v * p.look, c = tr.at(o.s + v * p.delay + ahead);
    // People do reckon with their own speed, but not with how much the cart has turned since.
    const px = o.x + Math.sin(o.h) * v * p.delay, pz = o.z + Math.cos(o.h) * v * p.delay;
    let td = 0;   // steer round furniture that is standing in the way
    for (const f of tr.def.features) if (f.kind === 'post' || f.kind === 'mover') {
      const fs = f.u * tr.length, g = tr.delta(o.s, fs), fd = f.kind === 'post' ? f.d * tr.at(fs).w : tr.mover(f, t - p.delay + g / v).d;
      if (g > 0 && g < 34 && Math.abs(fd - td) < f.r + 2.2) td = fd + (o.d >= fd ? 1 : -1) * (f.r + 2.4);
    }
    const err = -angDiff(Math.atan2(c.x + c.rx * td - px, c.z + c.rz * td - pz), o.h);
    wob += (r() * 2 - 1) * p.noise * 0.9 - wob * 0.08;
    const want = p.asleep ? 0 : p.bang ? (Math.abs(err) < 0.09 ? 0 : Math.sign(err)) : clamp(err * p.gain, -1, 1);
    thumb += clamp(want - thumb, -p.slew * DT, p.slew * DT);
    const steer = clamp(thumb + (Math.abs(thumb) > 0.05 ? wob : 0), -1, 1);
    // SLADD: pressed when a bend shows up, released when it looks over.
    const bend = (tr.at(o.s + 10).k + tr.at(o.s + 18).k + tr.at(o.s + 26).k) / 3;
    wait -= DT;
    if (p.drifts) {
      const goal: boolean = hold ? Math.abs(bend) > 0.010 : Math.abs(bend) > 0.022 && Math.sign(bend) === Math.sign(steer) && Math.abs(steer) > 0.3;
      if (goal === hold) wait = Math.max(wait, 0); else if (wait <= 0) { if (wait > -0.5 && wait <= 0) { hold = goal; wait = 0.15 + r() * p.jitter; } }
    }
    k.step({ steer, drift: hold, brake: false }, DT, t);
    if (k.drift && !was) { started++; clean = true; lvl = 0; }
    if (k.drift) { lvl = k.level; inDrift += DT; }
    for (const e of k.events) if (e === 'bump') { if (Math.abs(k.d) > tr.at(k.s).w) bumps++; else posts++; clean = false; }
    k.events = [];
    if (was && !k.drift && clean && lvl > 0) { good++; top = Math.max(top, lvl); }
    was = k.drift;
    if (Math.abs(k.d) > tr.at(k.s).w) off += DT;
    const nd = Math.abs(steer) < 0.25 ? dir : Math.sign(steer); if (nd !== dir) { if (dir) turns++; dir = nd; }
    sumD += Math.abs(k.d) / tr.at(k.s).w; n++;
    if (k.speed < 3 && t > 3) rescues++; lastDist = k.dist;
  }
  return { t: t / laps, bumps: bumps / laps, posts: posts / laps, off: 100 * off / t, started: started / laps, good: started ? 100 * good / started : 0, turns: turns / t, mid: sumD / n, inDrift: 100 * inDrift / t, done: lastDist >= tr.length * laps };
}
export function average(tr: Track, p: Person, seeds = 6, char: CharId = 'projekt') {
  const a = Array.from({ length: seeds }, (_, i) => drive(tr, p, 11 + i * 37, 2, char)), m = (f: (x: typeof a[0]) => number) => a.reduce((s, x) => s + f(x), 0) / seeds;
  return { t: m(x => x.t), bumps: m(x => x.bumps), posts: m(x => x.posts), off: m(x => x.off), started: m(x => x.started), good: m(x => x.good), turns: m(x => x.turns), mid: m(x => x.mid), inDrift: m(x => x.inDrift), done: a.every(x => x.done) };
}
