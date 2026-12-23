import type { ThemeId } from '../shared/types';
import { Engine, Player, Rack, type EngineState } from './rack';

export type Sfx = 'hop' | 'land' | 'charge1' | 'charge2' | 'charge3' | 'boost' | 'box' | 'roulette' | 'gotitem' | 'use' | 'hit' | 'shieldpop' | 'bump' | 'good' | 'list' | 'count' | 'go'
  | 'lap' | 'finallap' | 'finish' | 'click' | 'warn' | 'dark' | 'throw' | 'break' | 'trick'
  | 'super' | 'ready' | 'pa' | 'notice' | 'yarn' | 'song' | 'gift' | 'receipt' | 'award';
export type Music = ThemeId | 'menu' | 'results' | null;

const KEY = 'sladdrea.muted';
const readMuted = () => { try { return localStorage.getItem(KEY) === '1'; } catch { return false; } };

let ctx: AudioContext | null = null, rack: Rack | null = null, engine: Engine | null = null, player: Player | null = null;
let muted = readMuted(), paused = false, wanted: Music = null, tempo = 1;
let timer = 0, napTimer = 0, gestureAt = -1e9;

const hidden = () => typeof document !== 'undefined' && document.hidden;
const awake = () => !muted && !paused && !hidden();
const running = () => !!ctx && ctx.state === 'running';

function tick() {
  if (ctx && player && awake() && running()) player.schedule(ctx.currentTime + 0.26, ctx.currentTime);
}

/** Makes the player match the wanted tune. Crossfades when audible, cuts when not. */
function sync() {
  if (!ctx || !rack || (player?.id ?? null) === wanted) return;
  const t = ctx.currentTime, audible = running() && awake();
  if (player) { if (audible) player.stop(t, 0.7); else player.kill(); }
  player = wanted ? new Player(rack, wanted, t, player && audible ? 0.5 : 0.03) : null;
  player?.setTempo(tempo, t);
  tick();
}

/** Brings the context in line with muted / paused / hidden. Suspending also saves the battery. */
function apply() {
  if (!ctx || !rack) return;
  const g = rack.master.gain, t = ctx.currentTime;
  clearTimeout(napTimer);
  clearInterval(timer); timer = 0;
  if (awake()) {
    if (ctx.state !== 'running') ctx.resume().then(tick, () => { /* needs a touch; the listener below tries again */ });
    g.cancelScheduledValues(t);
    g.setTargetAtTime(1, t, 0.015);
    sync();
    timer = window.setInterval(tick, 60);
    tick();
  } else if (ctx.state === 'running') {
    g.cancelScheduledValues(t);
    g.setTargetAtTime(0, t, 0.012);
    const c = ctx;
    napTimer = window.setTimeout(() => { if (!awake()) c.suspend().catch(() => { /* already interrupted */ }); }, 70);
  }
}

function create() {
  const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AC) return;
  try { ctx = new AC({ latencyHint: 'interactive' }); } catch { return; }
  rack = new Rack(ctx);
  rack.master.gain.value = 0;
  const warm = rack.warm(), c = ctx;
  const go = () => { if (!warm.next().done) setTimeout(go, 12); else engine ??= new Engine(rack!); };
  setTimeout(go, 60);
  // iOS: a phone call or Siri leaves the context "interrupted"; some versions only wake inside a touch
  const wake = () => { if (awake() && c.state !== 'running') { gestureAt = performance.now(); apply(); } };
  for (const e of ['touchend', 'pointerup', 'keydown'] as const) window.addEventListener(e, wake, { passive: true, capture: true });
  document.addEventListener('visibilitychange', apply);
  window.addEventListener('pageshow', apply);
  c.addEventListener('statechange', () => { if (c.state === 'running') { if (awake()) tick(); else apply(); } });
}

export const audio: {
  unlock(): void; sfx(n: Sfx, o?: { vol?: number; pan?: number }): void;
  /** speed in m/s (about 24 = normal top speed). null = silent. */
  engine(o: EngineState | null): void;
  music(m: Music): void; tempo(mult: number): void; muted: boolean; setMuted(m: boolean): void; suspend(): void; resume(): void;
} = {
  /** Call from any touch/click handler, as often as you like. */
  unlock() {
    gestureAt = performance.now();
    if (!ctx) {
      create();
      if (!ctx || !rack) return;
      // the classic nudge: old iOS wants a source started inside the gesture
      const c: AudioContext = ctx, s = c.createBufferSource(); s.buffer = c.createBuffer(1, 1, 22050); s.connect(c.destination); s.start(0);
      apply();
    } else if (awake() && ctx.state !== 'running') apply();
  },
  sfx(n, o) {
    if (!ctx || !rack || !awake()) return;
    // while suspended sounds would pile up, except right after the touch that is waking the context
    if (!running() && performance.now() - gestureAt > 400) return;
    rack.sfx(n, o);
  },
  engine(o) {
    if (!ctx || !rack || !running()) return;
    if (!engine) { if (!o) return; engine = new Engine(rack); }
    engine.update(o, ctx.currentTime);
  },
  /** Another tune crossfades in and starts at normal tempo. The same tune just keeps playing. */
  music(m) {
    if (m === wanted) return;
    wanted = m; tempo = 1;
    sync();
  },
  tempo(mult) {
    tempo = Math.max(0.5, Math.min(2, mult || 1));
    if (ctx) player?.setTempo(tempo, ctx.currentTime);
  },
  get muted() { return muted; },
  set muted(m: boolean) { audio.setMuted(m); },
  setMuted(m) {
    if (m === muted) return;
    muted = m;
    gestureAt = performance.now();
    try { localStorage.setItem(KEY, m ? '1' : '0'); } catch { /* private mode */ }
    apply();
  },
  suspend() { paused = true; apply(); },
  resume() { paused = false; apply(); },
};
