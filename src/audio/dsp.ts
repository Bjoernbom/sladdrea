/** Small sample-by-sample synthesis kit. One-shots are computed once and then played as cheap buffer sources. */

export const SR = 32000;
const TAU = Math.PI * 2;

export type Fn = (t: number) => number;

export const sin = (p: number) => Math.sin(TAU * p);
export const tri = (p: number) => 1 - 4 * Math.abs((((p + 0.25) % 1) + 1) % 1 - 0.5);
export const saw = (p: number) => 2 * (p - Math.floor(p)) - 1;
/** Band-limited saw (dt = cycles per sample), for bright held notes that must not fizz. */
export const softSaw = (p: number, dt: number) => {
  const x = p - Math.floor(p);
  const c = x < dt ? -((x / dt - 1) ** 2) : x > 1 - dt ? ((x - 1) / dt + 1) ** 2 : 0;
  return 2 * x - 1 - c;
};
export const sq = (p: number, w = 0.5) => (p - Math.floor(p) < w ? 1 : -1);
export const clamp = (v: number, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
export const hz = (midi: number) => 440 * 2 ** ((midi - 69) / 12);

/** Phase accumulator: call once per sample with the current frequency. */
export function phase(start = 0) {
  let p = start;
  return (f: number) => (p += f / SR);
}

/** Deterministic white noise, -1..1. */
export function noise(seed = 1) {
  let s = (seed * 2654435761) >>> 0 || 1;
  return () => {
    s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0;
    return s / 2147483648 - 1;
  };
}

/** State variable filter. */
export function svf() {
  let ic1 = 0, ic2 = 0;
  const out = { lp: 0, bp: 0, hp: 0 };
  return (x: number, f: number, q = 0.7) => {
    const g = Math.tan(Math.PI * Math.min(f, SR * 0.45) / SR), k = 1 / q;
    const a1 = 1 / (1 + g * (g + k)), v3 = x - ic2;
    const v1 = a1 * (ic1 + g * v3), v2 = ic2 + g * v1;
    ic1 = 2 * v1 - ic1; ic2 = 2 * v2 - ic2;
    out.lp = v2; out.bp = v1 * k; out.hp = x - k * v1 - v2;
    return out;
  };
}

/** Attack + exponential decay starting at t0; zero before that. */
export const env = (t: number, t0: number, decay: number, attack = 0.002) => {
  const u = t - t0;
  return u < 0 ? 0 : u < attack ? u / attack : Math.exp(-(u - attack) / decay);
};

/** Rendered with short safety fades, so nothing can click, and normalised to the given peak. */
export function render(dur: number, make: () => Fn, peak = 0.9, loop = false): Float32Array<ArrayBuffer> {
  const n = Math.round(dur * SR), out = new Float32Array(n), fn = make();
  let max = 0, x0 = 0, y = 0;
  for (let i = 0; i < n; i++) {
    const x = fn(i / SR), v = y = 0.995 * (y + x - x0); // DC blocker, about 25 Hz
    x0 = x;
    out[i] = v;
    if (v > max) max = v; else if (-v > max) max = -v;
  }
  const g = max > 0 ? peak / max : 0, fade = loop ? 0 : Math.min(n >> 2, Math.round(0.012 * SR));
  for (let i = 0; i < n; i++) out[i] *= g * (i >= n - fade ? (n - 1 - i) / fade : 1);
  return out;
}

/** Ringing thin metal (cart grid, pallet, hook): a few inharmonic partials. */
export function metal(base: number, ratios: number[], decay: number, t0 = 0): Fn {
  const ph = ratios.map((_, i) => phase(i * 0.13));
  return t => {
    if (t < t0) return 0;
    let v = 0;
    for (let i = 0; i < ratios.length; i++) v += sin(ph[i](base * ratios[i])) * env(t, t0, decay / (1 + i * 0.45), 0.0008) / (1 + i * 0.35);
    return v;
  };
}

/** Karplus-Strong plucked string. */
export function pluck(f: number, damp: number, bright: number, seed = 3): Fn {
  const len = Math.floor(SR / f - 0.5), buf = new Float32Array(len), n = noise(seed);
  let lp = 0, i = 0;
  for (let k = 0; k < len; k++) buf[k] = lp += (n() - lp) * bright;
  return () => {
    const v = buf[i], j = (i + 1) % len;
    buf[i] = (v + buf[j]) * 0.5 * damp;
    i = j;
    return v;
  };
}
