import { hz, SR } from './dsp';
import { DRUMS, SFX, TONES, noiseLoop, rollLoop, squeakLoop, type Tone } from './samples';
import { compile, TUNES, type Ev, type Part, type Score, type Tune, type TuneId, type Voice, type Wave } from './tunes';

export type SfxName = keyof typeof SFX;

/** Harmonic recipes; every sustained note is a single (or doubled) oscillator. */
const WAVES: Record<Wave, number[]> = {
  sub: [1, 0.35, 0.12, 0.05], flute: [1, 0.16, 0.09, 0.02], ep: [1, 0.08, 0.22, 0.03, 0.06], brass: [1, 0.75, 0.6, 0.42, 0.3, 0.2, 0.12, 0.08],
  reed: [0.8, 1, 0.35, 0.7, 0.2, 0.42, 0.12, 0.25, 0.08, 0.14], pad: [1, 0.4, 0.28, 0.14, 0.1, 0.05],
  growl: Array.from({ length: 24 }, (_, i) => (i % 3 === 2 ? 0.6 : 1) / (i + 1)),
  square: Array.from({ length: 20 }, (_, i) => (i % 2 ? 0.12 : 1) / (i + 1)), fizz: Array.from({ length: 24 }, (_, i) => 1 / (i + 1)),
};
/** attack, sustain level, decay time constant */
const SHAPE: Record<Wave, [number, number, number]> = {
  sub: [0.006, 0.55, 0.16], flute: [0.03, 0.85, 0.1], ep: [0.004, 0.25, 0.28], brass: [0.014, 0.72, 0.09], reed: [0.012, 0.85, 0.08], pad: [0.06, 0.8, 0.3],
  growl: [0.003, 0.45, 0.07], square: [0.004, 0.55, 0.1], fizz: [0.006, 0.7, 0.1],
};

/** Measured so that all tunes sit at the same loudness. */
export const TRIM: Record<TuneId, number> = { menu: 0.33, showroom: 0.42, warehouse: 0.41, restaurant: 0.44, parking: 0.44, playland: 0.41, garden: 0.42, market: 0.43, night: 0.42, results: 0.38 };

const SFX_VOL: Record<SfxName, number> = {
  hop: 0.38, land: 0.42, charge1: 0.2, charge2: 0.2, charge3: 0.32, boost: 0.5, box: 0.45, roulette: 0.4, gotitem: 0.42, use: 0.5, hit: 0.62, shieldpop: 0.5, bump: 0.45,
  good: 0.45, list: 0.34, count: 0.5, go: 0.36, lap: 0.45, finallap: 0.34, finish: 0.34, click: 0.42, warn: 0.22, dark: 0.55, throw: 0.52, break: 0.55, trick: 0.4,
  super: 0.6, ready: 0.4, pa: 0.26, notice: 0.42, yarn: 0.7, song: 0.7, gift: 0.46, receipt: 0.75, award: 0.33,
};
/** How deep the music dips and for how long. */
const DUCK: Partial<Record<SfxName, [number, number]>> = { list: [0.45, 0.9], go: [0.6, 0.5], finallap: [0.4, 0.9], finish: [0.35, 1.7], hit: [0.6, 0.35], dark: [0.45, 0.9], charge3: [0.8, 0.2], lap: [0.7, 0.35],
  super: [0.4, 0.8], ready: [0.75, 0.3], pa: [0.4, 1.3], song: [0.3, 3.7], award: [0.4, 1.5] };
const MAX_SFX = 12, MAX_NOTES = 44;

/** Everything that lives in one audio context. Also runs in an OfflineAudioContext for the tests. */
export class Rack {
  readonly master: GainNode;
  readonly music: GainNode;
  readonly fx: GainNode;
  private bufs = new Map<unknown, AudioBuffer>();
  private waves = new Map<Wave, PeriodicWave>();
  private live: { n: SfxName; src: AudioBufferSourceNode; g: GainNode; t: number }[] = [];

  constructor(readonly ctx: BaseAudioContext) {
    const c = ctx;
    this.master = c.createGain();
    this.music = c.createGain();
    this.fx = c.createGain();
    this.music.connect(this.master);
    this.fx.connect(this.master);
    const lim = c.createDynamicsCompressor();
    lim.threshold.value = -9; lim.knee.value = 6; lim.ratio.value = 16; lim.attack.value = 0.002; lim.release.value = 0.16;
    // The compressor adds its own make-up gain and lets the first milliseconds through, so a soft ceiling follows it.
    const post = c.createGain(); post.gain.value = 0.25;
    const ceil = c.createWaveShaper(), N = 4097, curve = new Float32Array(N);
    for (let i = 0; i < N; i++) { const x = (i / (N - 1) * 2 - 1) * 4 * 0.78, a = Math.abs(x); curve[i] = Math.sign(x) * (a < 0.7 ? a : 0.7 + 0.25 * Math.tanh((a - 0.7) / 0.25)); }
    ceil.curve = curve;
    this.master.connect(lim).connect(post).connect(ceil).connect(c.destination);
  }

  buffer(get: () => Float32Array<ArrayBuffer>): AudioBuffer {
    let b = this.bufs.get(get);
    if (!b) { const d = get(); b = this.ctx.createBuffer(1, d.length, SR); b.copyToChannel(d, 0); this.bufs.set(get, b); }
    return b;
  }
  wave(w: Wave): PeriodicWave {
    let p = this.waves.get(w);
    if (!p) { const h = WAVES[w], im = new Float32Array(h.length + 1); h.forEach((v, i) => { im[i + 1] = v; }); p = this.ctx.createPeriodicWave(new Float32Array(im.length), im); this.waves.set(w, p); }
    return p;
  }
  pan(p: number): AudioNode {
    if (!this.ctx.createStereoPanner) return this.ctx.createGain();
    const n = this.ctx.createStereoPanner(); n.pan.value = Math.max(-1, Math.min(1, p)); return n;
  }

  /** Prepares sounds one by one so the first hit in a race does not cost a frame. */
  *warm() {
    for (const s of Object.values(SFX)) yield void this.buffer(s);
    for (const l of [rollLoop, squeakLoop, noiseLoop]) yield void this.buffer(l);
    for (const d of Object.values(DRUMS)) yield void this.buffer(d);
    for (const t of Object.values(TONES)) yield void this.buffer(t.get);
  }

  sfx(n: SfxName, o: { vol?: number; pan?: number } = {}, t = this.ctx.currentTime): void {
    const get = SFX[n], vol = o.vol ?? 1;
    if (!get || !(vol > 0.01)) return;
    // same sound twice in a blink is one sound; the printer rattle runs to its end
    const gap = n === 'roulette' ? 1 : n === 'song' ? 3.5 : 0.045;
    if (this.live.some(v => v.n === n && Math.abs(t - v.t) < gap)) return;
    if (n === 'gotitem') this.live.filter(v => v.n === 'roulette').forEach(v => this.cut(v, t));
    while (this.live.length >= MAX_SFX) this.cut(this.live[0], t);
    const src = this.ctx.createBufferSource(), g = this.ctx.createGain(), p = o.pan ? this.pan(o.pan) : null;
    src.buffer = this.buffer(get);
    if (n === 'bump' || n === 'hop' || n === 'land' || n === 'hit' || n === 'click' || n === 'shieldpop') src.playbackRate.value = 0.94 + Math.random() * 0.12;
    g.gain.value = SFX_VOL[n] * Math.min(vol, 1.5);
    src.connect(g);
    if (p) g.connect(p).connect(this.fx); else g.connect(this.fx);
    const v = { n, src, g, t };
    src.onended = () => { this.live = this.live.filter(x => x !== v); g.disconnect(); p?.disconnect(); };
    this.live.push(v);
    src.start(t);
    const d = DUCK[n];
    if (d && vol > 0.4) {
      const a = this.music.gain;
      a.cancelScheduledValues(t);
      a.setTargetAtTime(d[0], t, 0.03);
      a.setTargetAtTime(1, t + d[1], 0.25);
    }
  }
  private cut(v: { src: AudioBufferSourceNode; g: GainNode }, t: number) {
    this.live = this.live.filter(x => x !== v);
    v.g.gain.setTargetAtTime(0, t, 0.008);
    v.src.stop(t + 0.05);
  }
}

interface Strip { v: Voice; in: AudioNode; prev: number }

/** One tune being played. Call schedule() often with a time a little ahead of now. */
export class Player {
  readonly out: GainNode;
  tempo = 1;
  next = 0;
  private step = 0;
  private score: Score;
  private tune: Tune;
  private strips: Partial<Record<Part, Strip>> = {};
  private kit: GainNode;
  private pump: GainNode;
  private lfo: OscillatorNode;
  private wob = new Map<Part, GainNode>();
  private echo: DelayNode | null = null;
  private notes = 0;

  constructor(private rack: Rack, readonly id: TuneId, at: number, fade = 0.02) {
    const c = rack.ctx, t = this.tune = TUNES[id];
    this.score = compile(t);
    this.next = at + 0.06;
    this.out = c.createGain();
    this.out.gain.setValueAtTime(0, at);
    this.out.gain.linearRampToValueAtTime(t.gain * TRIM[id], at + fade);
    this.out.connect(rack.music);
    this.kit = c.createGain(); this.kit.connect(this.out);
    this.pump = c.createGain(); this.pump.connect(this.out);
    this.lfo = c.createOscillator(); this.lfo.frequency.value = id === 'restaurant' ? 4.1 : 5.6; this.lfo.start(at);
    if (t.echo) {
      const d = this.echo = c.createDelay(1.5), fb = c.createGain(), lp = c.createBiquadFilter(), v = c.createGain();
      lp.type = 'lowpass'; lp.frequency.value = 2600; fb.gain.value = t.echo.fb; v.gain.value = t.echo.vol;
      d.delayTime.value = t.echo.steps * 15 / t.bpm;
      d.connect(lp).connect(fb).connect(d); lp.connect(v).connect(this.pump);
    }
    for (const part of ['lead', 'lead2', 'bass', 'riff', 'comp'] as Part[]) {
      const v = t[part];
      if (!v) continue;
      const pan = rack.pan(v.pan ?? 0);
      let head: AudioNode = pan;
      if (v.cut) { const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = v.cut; f.Q.value = 1.5; f.connect(pan); head = f; }
      pan.connect(this.pump);
      if (v.echo && this.echo) { const s = c.createGain(); s.gain.value = v.echo; pan.connect(s).connect(this.echo); }
      if (v.wobble) { const w = c.createGain(); w.gain.value = v.wobble; this.lfo.connect(w); this.wob.set(part, w); }
      this.strips[part] = { v, in: head, prev: 0 };
    }
  }

  setTempo(m: number, t: number) {
    this.tempo = m;
    if (this.echo && this.tune.echo) this.echo.delayTime.setTargetAtTime(this.tune.echo.steps * 15 / (this.tune.bpm * m), t, 0.1);
  }

  private stepLen(i: number) {
    const base = 15 / (this.tune.bpm * this.tempo), sw = this.tune.swing;
    return sw ? base * 2 * (i % (sw[0] * 2) < sw[0] ? sw[1] : 1 - sw[1]) : base;
  }

  schedule(until: number, now = 0) {
    if (this.next < now - 0.02) this.next = now + 0.02; // after a stall: carry on, never play a burst of late notes
    while (this.next < until) {
      const evs = this.score.steps[this.step], len = this.stepLen(this.step);
      for (let i = 0; i < evs.length; i++) this.play(evs[i], this.next, 15 / (this.tune.bpm * this.tempo));
      this.next += len;
      this.step = (this.step + 1) % this.score.steps.length;
    }
  }

  private play(e: Ev, t: number, sl: number) {
    if (e.hot && this.tempo < 1.05) return; // the last-lap layer
    const c = this.rack.ctx;
    if ('drum' in e) {
      const lvl = (this.tune.kit?.[e.drum] ?? 0.2) * e.vel;
      this.hit(this.rack.buffer(DRUMS[e.drum]), 1, lvl, t, 0, this.kit);
      if (this.tune.pump && e.drum === 'boom') {
        const g = this.pump.gain;
        g.setValueAtTime(1 - this.tune.pump * e.vel, t);
        g.linearRampToValueAtTime(1, t + Math.min(0.2, sl * 1.9));
      }
      return;
    }
    const s = this.strips[e.part]!, v = s.v, tone = TONES[v.inst as Tone];
    const full = this.notes >= MAX_NOTES;
    if (full && (e.part === 'comp' || e.part === 'riff')) return;
    const dur = e.len * sl;
    for (let i = 0; i < e.midi.length; i++) {
      const m = e.midi[i], at = t + (e.part === 'comp' && tone ? i * 0.009 : 0);
      if (tone) { this.hit(this.rack.buffer(tone.get), 2 ** ((m - tone.base) / 12), v.vol * e.vel, at, Math.max(dur, 0.12), s.in); continue; }
      const w = v.inst as Wave, [atk, sus, dec] = SHAPE[w], rel = v.rel ?? 0.05, g = c.createGain(), a = Math.min(atk, dur * 0.5), end = at + Math.max(a + 0.01, dur * 0.94), f = hz(m), vol = v.vol * e.vel;
      g.gain.setValueAtTime(0, at);
      g.gain.linearRampToValueAtTime(vol, at + a);
      g.gain.setTargetAtTime(vol * sus, at + a, dec);
      g.gain.setTargetAtTime(0, end, rel);
      g.connect(s.in);
      const wob = this.wob.get(e.part), n = v.dual ? 2 : 1;
      for (let k = 0; k < n; k++) {
        const o = c.createOscillator();
        o.setPeriodicWave(this.rack.wave(w));
        if (v.glide && s.prev && Math.abs(s.prev - m) < 13) { o.frequency.setValueAtTime(hz(s.prev), at); o.frequency.exponentialRampToValueAtTime(f, at + v.glide); }
        else o.frequency.setValueAtTime(f, at);
        if (v.dual) o.detune.value = k ? v.dual : -v.dual;
        wob?.connect(o.detune);
        o.connect(g);
        o.start(at); o.stop(end + rel * 6);
        this.notes++;
        o.onended = () => { this.notes--; wob?.disconnect(o.detune); if (k === n - 1) g.disconnect(); };
      }
      s.prev = m;
    }
  }

  private hit(b: AudioBuffer, rate: number, vol: number, t: number, dur: number, to: AudioNode) {
    const c = this.rack.ctx, s = c.createBufferSource(), g = c.createGain();
    s.buffer = b; s.playbackRate.value = rate; g.gain.value = vol;
    if (dur) { g.gain.setValueAtTime(vol, t); g.gain.setTargetAtTime(0, t + dur + 0.05, 0.09); }
    s.connect(g).connect(to);
    s.start(t);
    if (dur) s.stop(t + dur + 0.6);
    this.notes++;
    s.onended = () => { this.notes--; g.disconnect(); };
  }

  /** Fades out; afterwards the whole chain is dropped. */
  stop(t: number, fade: number) {
    const g = this.out.gain;
    g.cancelScheduledValues(t);
    g.setTargetAtTime(0, t, fade / 3);
    this.lfo.stop(t + fade * 2);
    this.lfo.onended = () => this.kill();
  }
  kill() { this.out.disconnect(); this.wob.forEach(w => w.disconnect()); try { this.lfo.stop(); } catch { /* already stopped */ } }
}

export interface EngineState { speed: number; drift: boolean; level: number; slowed: boolean; air: boolean }
/** Normal top speed in m/s that the rolling sound is tuned for. */
const TOP = 24;

/** The cart itself: a handful of permanent nodes whose parameters are nudged a few times a second. */
export class Engine {
  private roll: AudioBufferSourceNode; private rollF: BiquadFilterNode; private rollG: GainNode;
  private sq: AudioBufferSourceNode; private sqG: GainNode;
  private saw: OscillatorNode; private top: OscillatorNode; private topG: GainNode;
  private scrF: BiquadFilterNode; private hiss: BiquadFilterNode; private jit: OscillatorNode; private jitG: GainNode; private scrG: GainNode;
  private out: GainNode;
  private last = -1; private key = '';
  private silent = true;

  constructor(rack: Rack) {
    const c = rack.ctx, G = (v = 0) => { const g = c.createGain(); g.gain.value = v; return g; };
    const L = (get: () => Float32Array<ArrayBuffer>) => { const s = c.createBufferSource(); s.buffer = rack.buffer(get); s.loop = true; s.start(); return s; };
    const F = (type: BiquadFilterType, f: number, q: number) => { const b = c.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; return b; };
    this.out = G(1); this.out.connect(rack.fx);
    this.roll = L(rollLoop); this.rollF = F('lowpass', 900, 0.8); this.rollG = G();
    this.roll.connect(this.rollF).connect(this.rollG).connect(this.out);
    this.sq = L(squeakLoop); this.sqG = G(); this.sq.connect(this.sqG).connect(this.out);
    // drift: rubber caster dragged sideways = jittery saw through a resonance, plus a band of hiss
    this.scrG = G(); this.scrG.connect(this.out);
    this.saw = c.createOscillator(); this.saw.type = 'sawtooth'; this.saw.frequency.value = 430;
    this.top = c.createOscillator(); this.top.type = 'triangle'; this.top.frequency.value = 1300; this.topG = G();
    this.jit = c.createOscillator(); this.jit.type = 'triangle'; this.jit.frequency.value = 23; this.jitG = G(26);
    this.jit.connect(this.jitG); this.jitG.connect(this.saw.frequency); this.jitG.connect(this.top.frequency);
    this.scrF = F('bandpass', 1300, 3.5); this.hiss = F('bandpass', 2600, 5);
    const sg = G(0.5), hg = G(0.7);
    this.saw.connect(sg).connect(this.scrF).connect(this.scrG);
    this.top.connect(this.topG).connect(this.scrG);
    L(noiseLoop).connect(this.hiss).connect(hg).connect(this.scrG);
    this.saw.start(); this.top.start(); this.jit.start();
  }

  update(o: EngineState | null, t: number) {
    if (!o) { if (this.silent) return; } else if (this.silent && o.air) return;
    const key = o ? `${o.drift}${o.level}${o.slowed}${o.air}` : '-';
    if (key === this.key && (!o || t - this.last < 0.05)) return; // parameters glide, no need to touch them every frame
    this.key = key; this.last = t; this.silent = !o;
    const set = (p: AudioParam, v: number, tc = 0.06) => p.setTargetAtTime(v, t, tc);
    const sp = o ? Math.max(0, Math.abs(o.speed) || 0) / TOP : 0, x = Math.min(1.5, sp);
    if (!o || o.air || sp < 0.01) { // wheels off the floor
      const tc = o?.air ? 0.02 : 0.05;
      set(this.rollG.gain, 0, tc); set(this.sqG.gain, 0, tc); set(this.scrG.gain, 0, tc);
      return;
    }
    const soft = o.slowed ? 0.45 : 1, lv = Math.max(0, Math.min(3, o.level | 0));
    set(this.roll.playbackRate, 0.45 + 0.85 * x);
    set(this.rollF.frequency, (o.slowed ? 420 : 900) + 3600 * x * (o.slowed ? 0.15 : 1));
    set(this.rollG.gain, 0.34 * Math.min(1, x * 1.5) ** 0.7 * soft * (o.drift ? 0.75 : 1));
    // the squeak drifts in and out and is loudest at walking pace
    set(this.sq.playbackRate, 0.72 + 0.4 * x);
    set(this.sqG.gain, 0.06 * Math.min(1, x * 4) * (1.15 - 0.7 * Math.min(1, x)) * (0.55 + 0.45 * Math.sin(t * 0.83) * Math.sin(t * 0.31 + 1)) * soft * (o.drift ? 0.2 : 1), 0.15);
    if (o.drift) {
      const f = [410, 500, 625, 790][lv] * (0.93 + 0.1 * x);
      set(this.saw.frequency, f, 0.03); set(this.scrF.frequency, f * [2.6, 2.8, 3, 3.1][lv], 0.03); set(this.hiss.frequency, f * 5.1, 0.03);
      set(this.jit.frequency, [21, 25, 31, 39][lv], 0.03); set(this.jitG.gain, [30, 24, 20, 34][lv]);
      set(this.top.frequency, f * [2, 2, 2.5, 3][lv], 0.03); set(this.topG.gain, [0, 0.05, 0.1, 0.17][lv]);
      set(this.scrG.gain, [0.13, 0.16, 0.18, 0.2][lv] * Math.min(1, x * 2) * soft, 0.03);
    } else set(this.scrG.gain, 0, 0.03);
  }
}
