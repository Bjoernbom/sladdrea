import { SR, clamp, env, hz, metal, noise, phase, pluck, render, saw, sin, softSaw, sq, svf, tri, type Fn } from './dsp';

type Buf = Float32Array<ArrayBuffer>;
const once = (make: () => Buf) => { let b: Buf | undefined; return () => (b ??= make()); };

// ---------------------------------------------------------------- drums

export const DRUMS = {
  kick: once(() => render(0.32, () => { const p = phase(); return t => sin(p(48 + 150 * Math.exp(-t / 0.018))) * env(t, 0, 0.09, 0.001); })),
  boom: once(() => render(0.42, () => { const p = phase(), n = noise(9); return t => Math.tanh(2.2 * sin(p(46 + 210 * Math.exp(-t / 0.022))) * env(t, 0, 0.12, 0.001)) + n() * env(t, 0, 0.003) * 0.4; })),
  surdo: once(() => render(0.45, () => { const p = phase(); return t => sin(p(72 + 40 * Math.exp(-t / 0.03))) * env(t, 0, 0.14, 0.003); })),
  snare: once(() => render(0.24, () => { const p = phase(), n = noise(2), f = svf(); return t => sin(p(185 + 90 * Math.exp(-t / 0.01))) * env(t, 0, 0.045) * 0.7 + f(n(), 2600, 0.6).hp * env(t, 0, 0.055); })),
  brush: once(() => render(0.2, () => { const n = noise(4), f = svf(); return t => f(n(), 3800, 0.8).bp * env(t, 0, 0.055, 0.018); })),
  clap: once(() => render(0.26, () => { const n = noise(5), f = svf(); return t => f(n(), 1500, 1.3).bp * (env(t, 0, 0.006) + env(t, 0.011, 0.006) + env(t, 0.023, 0.055)); })),
  rim: once(() => render(0.07, () => { const p = phase(), q = phase(); return t => (sin(p(1720)) + tri(q(820)) * 0.7) * env(t, 0, 0.011, 0.0006); })),
  hat: once(() => render(0.06, () => { const n = noise(6), f = svf(); return t => f(n(), 8200, 1.1).hp * env(t, 0, 0.013, 0.0006); })),
  open: once(() => render(0.24, () => { const n = noise(7), f = svf(); return t => f(n(), 7400, 1.2).hp * env(t, 0, 0.065, 0.001); })),
  shaker: once(() => render(0.09, () => { const n = noise(8), f = svf(); return t => f(n(), 6200, 1.6).bp * env(t, 0, 0.02, 0.014); })),
  conga: once(() => render(0.26, () => { const p = phase(), n = noise(3); return t => sin(p(212 + 60 * Math.exp(-t / 0.012))) * env(t, 0, 0.06, 0.001) + n() * env(t, 0, 0.003) * 0.25; })),
  wood: once(() => render(0.1, () => { const p = phase(), q = phase(); return t => (sin(p(930)) + sin(q(1410)) * 0.5) * env(t, 0, 0.018, 0.0008); })),
  // pallet rack struck with a hook
  clang: once(() => render(0.5, () => { const m = metal(412, [1, 1.51, 2.37, 3.19, 4.83, 6.1], 0.11), n = noise(12); return t => m(t) + n() * env(t, 0, 0.004) * 0.8; })),
  // chain links dropped on concrete
  chain: once(() => render(0.22, () => { const m = [0, 0.028, 0.049, 0.083].map((d, i) => metal(2350 + i * 330, [1, 1.43, 2.11], 0.018, d)); return t => m.reduce((a, f) => a + f(t), 0); })),
  // plate against plate
  clink: once(() => render(0.35, () => { const a = metal(2090, [1, 1.86, 2.71], 0.07), b = metal(2480, [1, 1.79], 0.05, 0.035); return t => a(t) + b(t) * 0.6; })),
  // frosty jingling: many tiny rings, not a tuned bell
  frost: once(() => render(0.2, () => { const n = noise(13), f = svf(), g = svf(); return t => { const x = n(); return (f(x, 6900, 14).bp + g(x, 9300, 14).bp) * env(t, 0, 0.045, 0.004) * (0.6 + 0.4 * sin(t * 41)); }; })),
  pop: once(() => render(0.09, () => { const p = phase(); return t => sin(p(380 + 5200 * t)) * env(t, 0, 0.02, 0.001); })),
  tom: once(() => render(0.3, () => { const p = phase(); return t => sin(p(118 + 90 * Math.exp(-t / 0.03))) * env(t, 0, 0.09, 0.001); })),
  crash: once(() => render(1.3, () => { const n = noise(14), f = svf(), m = metal(3130, [1, 1.34, 1.71, 2.23], 0.3); return t => f(n(), 5200, 0.7).hp * env(t, 0, 0.3, 0.002) + m(t) * 0.12; })),
};
export type Drum = keyof typeof DRUMS;

// ---------------------------------------------------------------- struck / plucked instruments (played back at other pitches)

export const TONES = {
  nylon: { base: 57, get: once(() => render(1.2, () => { const s = pluck(hz(57), 0.994, 0.32), f = svf(); return t => f(s(t), 2600, 0.6).lp * Math.exp(-t / 0.55); })) },
  marimba: { base: 72, get: once(() => render(0.8, () => { const m = metal(hz(72), [1, 3.98, 9.2], 0.16); return t => m(t); })) },
  vibes: { base: 72, get: once(() => render(2.2, () => { const a = phase(), b = phase(), c = phase(); return t => (sin(a(hz(72))) * env(t, 0, 0.8, 0.003) + sin(b(hz(72) * 4)) * env(t, 0, 0.13, 0.002) * 0.24 + sin(c(hz(72) * 9.7)) * env(t, 0, 0.02, 0.001) * 0.1) * (1 + 0.16 * sin(t * 5.2)); })) },
  toy: { base: 81, get: once(() => render(0.9, () => { const m = metal(hz(81), [1, 2.01, 2.76, 5.41], 0.19), n = noise(20), f = svf(); return t => m(t) + f(n(), 2400, 2).bp * env(t, 0, 0.006) * 0.9; })) },
  bell: { base: 84, get: once(() => render(2.4, () => { const f0 = hz(84), c = phase(), m = phase(), d = phase(); return t => sin(c(f0) + sin(m(f0 * 3.01)) * 0.22 * Math.exp(-t / 0.25)) * env(t, 0, 0.55, 0.002) + sin(d(f0 * 0.5)) * env(t, 0, 0.35, 0.004) * 0.35; })) },
  piano: { base: 60, get: once(() => render(1.1, () => { const a = pluck(hz(60), 0.996, 0.55, 5), b = pluck(hz(60) * 1.004, 0.996, 0.55, 7), n = noise(6); return t => (a(t) + b(t)) * Math.exp(-t / 0.4) + n() * env(t, 0, 0.004) * 0.2; })) },
};
export type Tone = keyof typeof TONES;

// ---------------------------------------------------------------- sound effects

const grid = (t0: number, amp = 1, seed = 1): Fn => { // the wire basket of the cart shaking
  const hits = [0, 0.031, 0.052, 0.09, 0.118].map((d, i) => metal(1480 + ((i * 7 + seed * 3) % 5) * 260, [1, 1.47, 2.09, 2.9], 0.02, t0 + d));
  return t => { let v = 0; for (let i = 0; i < hits.length; i++) v += hits[i](t) * (1 - i * 0.16); return v * amp; };
};
/** Tuned mallet-ish note for the shop's own jingles. */
const note = (m: number, t0: number, dec = 0.16, amp = 1): Fn => {
  const a = phase(), b = phase(), c = phase(), f = hz(m);
  return t => t < t0 ? 0 : amp * (sin(a(f)) + tri(b(f * 2)) * 0.28 * Math.exp(-(t - t0) / 0.06) + sin(c(f * 5.04)) * 0.2 * Math.exp(-(t - t0) / 0.018)) * env(t, t0, dec, 0.002);
};
/** Reedy little horn, like a kazoo in a tin. */
const horn = (m: number, t0: number, len: number, amp = 1): Fn => {
  const a = phase(), b = phase(), f = svf(), f0 = hz(m);
  return t => {
    const u = t - t0;
    if (u < 0 || u > len + 0.12) return 0;
    const e = Math.min(1, u / 0.012) * (u > len ? Math.exp(-(u - len) / 0.03) : 1), vib = 1 + 0.006 * sin(u * 6.5) * clamp(u * 5);
    const d = f0 * vib / SR, q = b(f0 * 1.005 * vib);
    return f(softSaw(a(f0 * vib), d) + (softSaw(q, d) - softSaw(q + 0.7, d)) * 0.6, f0 * (2.2 + 2 * Math.exp(-u / 0.08)), 1.4).lp * e * amp;
  };
};
const sum = (...f: Fn[]): Fn => t => { let v = 0; for (let i = 0; i < f.length; i++) v += f[i](t); return v; };
const mk = (dur: number, make: () => Fn, drive = 1) => once(() => render(dur, () => { const f = make(); return drive === 1 ? f : t => Math.tanh(f(t) * drive); }));

const squeal = (from: number, to: number, t0: number, len: number, amp = 1): Fn => { // a dry caster turning into a tone
  const a = phase(), m = phase();
  return t => {
    const u = (t - t0) / len;
    if (u < 0 || u > 1.4) return 0;
    const f = from + (to - from) * clamp(u) ** 0.6;
    return (sin(a(f * (1 + 0.012 * sin(m(47))))) + tri(a(0) * 2) * 0.35) * Math.min(1, u * 9) * (u > 0.7 ? Math.exp(-(u - 0.7) * 7) : 1) * amp;
  };
};

/** Somebody singing "la": a buzz through two mouth shapes, the tongue leaving the palate at every note. m = [midi, start, length][] in seconds. */
const singer = (m: [number, number, number][], tune: number, seed: number, amp = 1): Fn => {
  const p = phase(seed * 0.17), f1 = svf(), f2 = svf(), f3 = svf(), n = noise(60 + seed); let i = 0, f = hz(m[0][0]);
  return t0 => {
    const t = t0 - seed * 0.011; // nobody comes in exactly together
    while (i < m.length - 1 && t >= m[i + 1][1]) i++;
    const [k, at, len] = m[i], u = t - at;
    if (u < 0) return 0;
    f += (hz(k) * tune - f) * 0.0011; // slides into the note
    const v = f * (1 + 0.007 * sin(t * (5.1 + seed * 0.3) + seed) * clamp(u * 4)), open = clamp((u - 0.03) / 0.05), e = (0.35 + 0.65 * open) * clamp(u / 0.015) * (u > len ? Math.exp(-(u - len) / 0.035) : 1);
    const x = softSaw(p(v), v / SR) + n() * 0.04;
    return (f1(x, 340 + 430 * open, 5).bp + f2(x, 1050 + 170 * open, 7).bp * 0.6 * open + f3(x, 2650, 8).bp * 0.25 * open) * e * amp;
  };
};
/** Small ceiling loudspeaker: no bass, no treble, a little too much of the rest. */
const tin = (f: Fn): Fn => { const a = svf(), b = svf(); return t => Math.tanh(b(a(f(t), 420, 0.8).hp, 3400, 0.9).lp * 1.8); };

export const SFX = {
  hop: mk(0.26, () => { const p = phase(), g = grid(0.0, 0.16); return t => tri(p(210 + 1500 * t * Math.exp(-t / 0.12) + 24 * sin(t * 31))) * env(t, 0, 0.065, 0.004) + g(t); }),
  land: mk(0.34, () => { const p = phase(), g = grid(0.008, 0.3, 2), n = noise(2), f = svf(); return t => sin(p(52 + 120 * Math.exp(-t / 0.02))) * env(t, 0, 0.07) * 1.3 + f(n(), 500).lp * env(t, 0, 0.03) + g(t); }, 1.4),
  charge1: mk(0.2, () => squeal(760, 1010, 0, 0.12)),
  charge2: mk(0.28, () => sum(squeal(900, 1190, 0, 0.09), squeal(1190, 1500, 0.09, 0.12))),
  charge3: mk(0.55, () => { const s = sum(squeal(1060, 1420, 0, 0.07), squeal(1420, 1780, 0.07, 0.07), squeal(1780, 2240, 0.14, 0.13), note(93, 0.16, 0.14, 0.5), note(100, 0.21, 0.14, 0.45)); return s; }),
  boost: mk(0.85, () => { const n = noise(4), f = svf(), a = phase(), b = phase(), g = svf(); return t => {
    const up = 1 - Math.exp(-t / 0.13), e = Math.min(1, t / 0.012) * Math.exp(-t / 0.27);
    return f(n(), 420 + 3600 * up, 1.6).bp * e * 1.5 + g(saw(a(92 + 210 * up)) + sq(b(93 + 212 * up), 0.35), 600 + 1700 * up, 1.2).lp * e * (0.62 + 0.38 * sq(t * 27)) * 0.6; }; }, 1.5),
  box: mk(0.42, () => { const n = noise(8), f = svf(), p = phase(), k = sum(note(74, 0.09, 0.09, 0.4), note(81, 0.14, 0.1, 0.4)); return t => // cardboard tears, lid pops
    f(n(), 900 + 5200 * t, 0.9).bp * env(t, 0, 0.055) * (0.45 + 0.55 * (sin(t * 71) > -0.2 ? 1 : 0)) * 1.7 + sin(p(150 + 260 * Math.exp(-t / 0.02))) * env(t, 0, 0.03) + k(t); }),
  roulette: mk(1.3, () => { const n = noise(15), f = svf(), p = phase(); let next = 0, last = -1, k = 0; return t => { // receipt printer slowing down
    if (t >= next) { last = next; next += 0.034 + 0.05 * (t / 1.3) ** 2; k++; }
    const u = t - last;
    return f(n(), k % 4 ? 3100 : 1900, 2.5).bp * Math.exp(-u / 0.006) + sq(p(k % 4 ? 640 + (k % 3) * 45 : 520)) * Math.exp(-u / 0.008) * 0.25; }; }),
  gotitem: mk(0.55, () => sum(note(67, 0, 0.07), note(76, 0.055, 0.07), note(74, 0.11, 0.09), note(83, 0.165, 0.17), note(79, 0.165, 0.15, 0.4))),
  use: mk(0.22, () => { const n = noise(5), f = svf(), p = phase(); return t => f(n(), 900 + 9000 * t, 2.4).bp * env(t, 0, 0.045, 0.012) * 1.6 + tri(p(340 + 1900 * t)) * env(t, 0, 0.045, 0.004) * 0.7; }),
  throw: mk(0.4, () => { const n = noise(6), f = svf(), p = phase(); return t => f(n(), 2600 * Math.exp(-t / 0.2) + 350, 2).bp * env(t, 0, 0.1, 0.04) * 1.8 + tri(p(620 * Math.exp(-t / 0.22) + 90)) * env(t, 0, 0.09, 0.008) * 0.55; }),
  hit: mk(0.95, () => { const g = sum(grid(0, 0.55, 1), grid(0.07, 0.4, 3), grid(0.19, 0.24, 2)), n = noise(7), f = svf(), p = phase(), q = phase(), m = metal(296, [1, 1.53, 2.44, 3.7], 0.13); return t => // basket crash, then the driver's dignity sliding away
    f(n(), 1700).lp * env(t, 0, 0.05) * 1.6 + sin(p(60 + 130 * Math.exp(-t / 0.025))) * env(t, 0, 0.08) * 1.3 + m(t) * 0.5 + g(t)
    + tri(q(760 * Math.exp(-t / 0.5) + 60 * sin(t * 9.5))) * env(t, 0.1, 0.24, 0.05) * 0.55; }, 1.5),
  shieldpop: mk(0.42, () => { const d = [0, 0.035, 0.06, 0.105, 0.13, 0.19, 0.27], p = d.map(() => phase()), n = noise(11); return t => { let v = 0; for (let i = 0; i < d.length; i++) if (t >= d[i]) { const u = t - d[i]; v += (sin(p[i](360 + ((i * 5) % 7) * 90 + 9000 * u)) + n() * 0.5 * Math.exp(-u / 0.002)) * env(t, d[i], 0.013, 0.0006) * (1 - i * 0.07); } return v; }; }),
  bump: mk(0.24, () => { const p = phase(), g = grid(0.004, 0.2, 4); return t => sin(p(88 + 90 * Math.exp(-t / 0.012))) * env(t, 0, 0.045, 0.001) * 1.2 + g(t); }, 1.3),
  good: mk(0.42, () => { const w = metal(330, [1, 2.7, 4.6], 0.035), p = phase(), g = grid(0.02, 0.14); return t => { const u = t - 0.09; return w(t) + g(t) + (u > 0 && u < 0.11 ? (sq(p(1318), 0.4) * 0.3 + sin(p(0)) * 0.4) * Math.min(1, u / 0.003, (0.11 - u) / 0.012) : 0); }; }), // clonk into the basket, scanned
  list: mk(1.35, () => { const n = noise(16), f = svf(), snip = (t: number, t0: number) => (env(t, t0, 0.012) + env(t, t0 + 0.05, 0.02)); // scissors, then the shop's fanfare
    const j = sum(horn(67, 0.2, 0.07), horn(71, 0.3, 0.07), horn(76, 0.4, 0.07), horn(74, 0.5, 0.07), horn(79, 0.6, 0.38), horn(71, 0.6, 0.38, 0.5), horn(64, 0.6, 0.38, 0.5), note(91, 0.6, 0.3, 0.6), note(98, 0.68, 0.3, 0.45)); return t => f(n(), 4800, 2.2).bp * (snip(t, 0) + snip(t, 0.12)) * 1.5 + j(t) * 0.8; }, 1.2),
  count: mk(0.4, () => sum(note(62, 0, 0.12), note(69, 0, 0.1, 0.5), metal(620, [1, 2.4], 0.02))),
  go: mk(0.95, () => sum(horn(74, 0, 0.42), horn(78, 0, 0.42, 0.6), horn(69, 0, 0.42, 0.6), note(86, 0, 0.3, 0.7), note(93, 0.07, 0.3, 0.5)), 1.2),
  lap: mk(0.6, () => sum(note(76, 0, 0.12), note(73, 0.09, 0.12, 0.8), note(81, 0.18, 0.2), note(85, 0.18, 0.16, 0.4))),
  finallap: mk(1.15, () => sum(...[0, 0.13, 0.26].flatMap((d, i) => [horn(69 + i, d, 0.06), note(81 + i, d, 0.07, 0.6)]), horn(74, 0.42, 0.34), horn(81, 0.42, 0.34, 0.6), note(86, 0.42, 0.25, 0.8), metal(1870, [1, 1.52, 2.4], 0.16, 0.42)), 1.2),
  finish: mk(2.1, () => { const c = DRUMS.crash(); const j = sum(horn(65, 0, 0.1), horn(69, 0.14, 0.1), horn(67, 0.28, 0.1), horn(72, 0.42, 0.22), horn(70, 0.7, 0.1), horn(77, 0.86, 0.75), horn(72, 0.86, 0.75, 0.6), horn(69, 0.86, 0.75, 0.6), horn(53, 0.86, 0.75, 0.8), note(89, 0.86, 0.4, 0.6), note(93, 0.95, 0.4, 0.5), note(96, 1.04, 0.45, 0.5)); let i = 0; return t => j(t) * 0.8 + (t >= 0.86 ? (c[i++] ?? 0) * 0.6 : 0); }, 1.1),
  click: mk(0.08, () => { const p = phase(), q = phase(); return t => sin(p(520 + 3400 * t)) * env(t, 0, 0.014, 0.001) + sin(q(1650)) * env(t, 0, 0.004, 0.0005) * 0.5; }),
  warn: mk(0.42, () => { const a = phase(), f = svf(); return t => { const u = t % 0.14, on = Math.min(1, u / 0.004, Math.max(0, 0.1 - u) / 0.015); return f(sq(a(t % 0.28 < 0.14 ? 587 : 494), 0.25), 2400, 1).lp * on; }; }),
  dark: mk(1.3, () => { const n = noise(17), a = phase(), b = phase(), f = svf(), m = metal(210, [1, 2.76, 5.1], 0.05); return t => { // breaker, then the ceiling lights giving up
    const d = Math.exp(-t / 0.42); return m(t) * 1.1 + n() * env(t, 0, 0.004) + f(saw(a(38 + 190 * d)) + saw(b(38.6 + 285 * d)) * 0.7, 160 + 1500 * d, 1.5).lp * env(t, 0.03, 0.42, 0.03) * 0.8; }; }, 1.2),
  break: mk(0.75, () => { const n = noise(18), f = svf(), k = [0, 0.02, 0.07, 0.12, 0.2, 0.31, 0.4].map((d, i) => metal(240 + ((i * 3) % 5) * 85, [1, 2.31, 3.9], 0.03, d)); return t => { // flat-pack boards giving way
    let v = f(n(), 1300, 0.8).bp * env(t, 0, 0.06) * 2.2; for (let i = 0; i < k.length; i++) v += k[i](t) * (1 - i * 0.09); return v; }; }, 1.4),
  super: mk(1.5, () => { // everything on the shelf shakes, then the shop's own chord
    const n = noise(70), f = svf(), a = phase(), b = phase(), k = phase(), m = metal(980, [1, 1.49, 2.3, 3.1], 0.3, 0.3), at = 0.3, l = 0.5;
    const j = sum(horn(57, at, l, 0.9), horn(64, at, l, 0.7), horn(69, at, l), horn(73, at, l, 0.7), horn(76, at + 0.1, l - 0.1, 0.8), note(93, at, 0.3, 0.6), note(97, at + 0.07, 0.3, 0.55), note(100, at + 0.14, 0.35, 0.55), note(105, at + 0.21, 0.4, 0.5));
    return t => { const r = clamp(t / at), up = t < at ? r * r : Math.exp(-(t - at) / 0.05), h = 150 + 620 * r * r;
      return (f(n(), 500 + 5200 * r * r, 1.4).bp * 1.3 + (tri(a(h)) + tri(b(h * 1.5)) * 0.6) * (0.6 + 0.4 * sin(t * 34)) * 0.6) * up + (t > at ? sin(k(50 + 170 * Math.exp(-(t - at) / 0.03))) * env(t, at, 0.16, 0.001) * 1.6 : 0) + m(t) * 0.25 + j(t) * 0.75; }; }, 1.3),
  ready: mk(0.8, () => { const s = sum(note(76, 0, 0.09), note(83, 0.07, 0.1), note(81, 0.14, 0.1), note(88, 0.21, 0.28), note(95, 0.21, 0.22, 0.4)), n = noise(71), f = svf(); return t => s(t) + f(n(), 7200, 9).bp * env(t, 0.2, 0.16, 0.03) * (0.5 + 0.5 * sin(t * 29)) * 0.9; }),
  pa: mk(1.75, () => { // click, "dong ding dång", and the caretaker breathing in
    const s = sum(note(69, 0.1, 0.32), note(74, 0.36, 0.32), note(71, 0.62, 0.32), note(78, 0.88, 0.5), note(62, 0.88, 0.5, 0.4)), n = noise(72), c = metal(700, [1, 2.2], 0.008, 0.01);
    return tin(t => s(t) + c(t) * 0.8 + n() * (0.035 * clamp(t * 40) + 0.05 * env(t, 1.45, 0.09, 0.05))); }),
  notice: mk(0.62, () => { const a = phase(), b = phase(), s = sum(note(86, 0.25, 0.06, 0.8), note(79, 0.33, 0.06, 0.8), note(91, 0.41, 0.12, 0.8)); return t => { // buzzing on a table, then the blip
    const on = (t < 0.09 || (t > 0.12 && t < 0.21)) ? 1 : 0; return (sq(a(148), 0.3) * 0.35 + tri(b(296))) * on * 0.5 * (0.7 + 0.3 * sin(t * 50)) + s(t); }; }),
  yarn: mk(0.85, () => { const p = phase(), q = phase(), n = noise(73), f = svf(); return t => { // the ball unrolls, the end goes boing
    const w = clamp(t / 0.34), k = t - 0.34, boing = k > 0 ? tri(p(215 * (1 + 0.45 * Math.exp(-k / 0.12) * sin(k * 17)))) * env(t, 0.34, 0.15, 0.004) : 0;
    return f(n(), 900 + 2600 * w, 3).bp * (t < 0.34 ? 1 : Math.exp(-k / 0.03)) * clamp(t * 60) * (0.35 + 0.65 * (sin(t * (24 + 40 * w)) > 0 ? 1 : 0.2)) * 1.1 + tri(q(300 + 700 * w)) * (t < 0.34 ? 0.28 : 0.28 * Math.exp(-k / 0.02)) + boing * 1.1; }; }),
  song: mk(4.1, () => { // the whole aisle joins in: our own tune, two bars and a landing
    const q = 60 / 148, T: [number, number, number][] = [[67, 0, 1.4], [64, 1.5, 0.4], [69, 2, 0.8], [71, 3, 0.8], [72, 4, 0.4], [71, 4.5, 0.4], [67, 5, 0.8], [62, 6, 0.4], [66, 6.5, 0.4], [69, 7, 0.4], [66, 7.5, 0.4], [67, 8, 1.5]];
    const low = [59, 60, 60, 62, 64, 62, 59, 57, 57, 60, 57, 59], L = (f: (m: number, i: number) => number) => T.map(([m, a, l], i): [number, number, number] => [f(m, i), a * q, l * q * 0.92]);
    const s = sum(singer(L(m => m), 1, 1), singer(L(m => m), 1.006, 2, 0.7), singer(L((_, i) => low[i]), 0.997, 3, 0.75), singer(L(m => m - 12), 1.003, 4, 0.8), singer(L(m => m + 12), 1.004, 5, 0.3));
    const cl = DRUMS.clap(); return t => { let v = s(t); for (const b of [1, 3, 5, 7, 8]) { const i = Math.round((t - b * q) * SR); if (i >= 0 && i < cl.length) v += cl[i] * 0.28; } return v; }; }),
  gift: mk(1.35, () => { const p = phase(), q = phase(), n = noise(74), f = svf(), s = sum(note(84, 0.98, 0.09, 0.45), note(91, 1.04, 0.16, 0.45)); return t => { // play it when the parcel appears: it lands after 0.9 s
    const u = clamp(t / 0.88), w = t < 0.9 ? sin(p((1750 - 1050 * u ** 1.6) * (1 + 0.012 * sin(t * 9)))) * clamp(t * 14) * (0.25 + 0.3 * u) : 0;
    return w + (t > 0.9 ? sin(q(58 + 130 * Math.exp(-(t - 0.9) / 0.02))) * env(t, 0.9, 0.09, 0.001) * 1.5 + f(n(), 1100, 0.8).lp * env(t, 0.9, 0.04, 0.001) : 0) + s(t); }; }, 1.1),
  receipt: mk(0.95, () => { const n = noise(75), f = svf(), p = phase(), d = metal(1980, [1, 1.51, 2.76], 0.17, 0.5); return t => { // printed, torn off, and paid back
    const u = t % 0.032, pr = t < 0.32 ? (f(n(), t % 0.064 < 0.032 ? 2900 : 2100, 2.5).bp + sq(p(560 + 500 * t)) * 0.2) * Math.exp(-u / 0.009) : f(n(), 1800 + 9000 * (t - 0.32), 1.1).bp * env(t, 0.34, 0.05, 0.03) * 1.5;
    return pr + d(t) * 0.8; }; }),
  award: mk(1.9, () => { const c = DRUMS.crash(); let i = 0; const j = sum(horn(67, 0, 0.08), horn(67, 0.12, 0.06), horn(71, 0.24, 0.1), horn(69, 0.4, 0.1), horn(74, 0.56, 0.62), horn(71, 0.56, 0.62, 0.6), horn(62, 0.56, 0.62, 0.7), horn(55, 0.56, 0.62, 0.7), note(86, 0.56, 0.35, 0.6), note(90, 0.66, 0.35, 0.5), note(95, 0.76, 0.45, 0.5), note(98, 0.86, 0.5, 0.45));
    return t => j(t) * 0.8 + (t >= 0.56 ? (c[i++] ?? 0) * 0.45 : 0); }, 1.1),
  trick: mk(0.5, () => { const n = [72, 79, 76, 83, 88].map((m, i) => note(m, i * 0.042, 0.075, 0.8)), w = noise(19), f = svf(), s = sum(...n); return t => s(t) + f(w(), 1600 + 5200 * Math.abs(sin(t * 3.4)), 3).bp * env(t, 0, 0.12, 0.05) * 0.5; }),
};

// ---------------------------------------------------------------- engine loops

/** One second of cart rolling over a seamed floor. Impacts wrap around, so the loop is seamless. */
export const rollLoop = once(() => {
  const N = 32000, out = new Float32Array(N), n = noise(31), f = svf();
  // rumble: run the filter once around first so the seam matches as well as noise can
  const src = Float32Array.from({ length: N }, () => n());
  for (let k = 0; k < 2; k++) for (let i = 0; i < N; i++) out[i] = f(src[i], 340, 0.8).lp * 0.75;
  // front and rear casters crossing tile joints, with a slightly uneven gait
  const joints = [0, 0.085, 0.25, 0.338, 0.5, 0.583, 0.752, 0.84];
  joints.forEach((t0, j) => {
    const m = metal(j % 2 ? 610 : 470, [1, 1.62, 2.9], 0.016), nn = noise(40 + j), g = svf(), a = j % 2 ? 0.34 : 0.5;
    for (let i = 0; i < 4000; i++) { const t = i / 32000; out[(Math.round(t0 * N) + i) % N] += (m(t) * 0.5 + g(nn(), 1500).lp * env(t, 0, 0.009)) * a; }
  });
  // loose basket wires
  [0.03, 0.11, 0.17, 0.29, 0.37, 0.44, 0.53, 0.61, 0.68, 0.79, 0.87, 0.95].forEach((t0, j) => {
    const m = metal(1900 + ((j * 5) % 7) * 210, [1, 1.47, 2.2], 0.011), a = 0.07 + ((j * 3) % 4) * 0.035;
    for (let i = 0; i < 2500; i++) out[(Math.round(t0 * N) + i) % N] += m(i / 32000) * a;
  });
  let max = 0; for (const v of out) max = Math.max(max, Math.abs(v));
  return out.map(v => v * 0.9 / max) as Buf;
});

/** The one wheel nobody has oiled: two uneven squeaks per loop. */
export const squeakLoop = once(() => render(0.7, () => {
  const p = phase(), q = phase();
  const chirp = (u: number, f0: number, f1: number) => { // u 0..1
    if (u < 0 || u > 1) return 0;
    const f = f0 + (f1 - f0) * sin(u * 0.32);
    return (sin(p(f)) + sin(q(f * 2.02)) * 0.3) * Math.sin(Math.PI * u) ** 1.5 * (0.7 + 0.3 * sin(u * 9));
  };
  return t => chirp((t - 0.05) / 0.15, 1240, 1690) + chirp((t - 0.36) / 0.09, 1480, 1290) * 0.6;
}, 0.9, true));

export const noiseLoop = once(() => { const n = noise(50); return Float32Array.from({ length: 32000 }, () => n() * 0.8) as Buf; });
