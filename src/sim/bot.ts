import { Kart, T, clamp, type Input } from './kart';
import { angDiff } from './track';

/** Drives like a customer who knows the store: looks ahead, drifts long bends, avoids furniture. */
export class Bot {
  private side = 0; private lane = 0; private laneT = 0; private drifting = false; private driftT = 0; itemT = 2;
  readonly keen: boolean;   // goes for a staff door when there is one
  constructor(public k: Kart, private skill: number, private rnd: () => number) { this.lane = rnd() * 1.2 - 0.6; this.keen = rnd() < 0.55; }

  think(dt: number, time: number, danger: { x: number; z: number; s: number; d: number }[], goal?: { s: number; d: number }, ball?: { s: number; r: number; speed: number; dAt(sec: number): number }): Input {
    const k = this.k, tr = k.track;
    this.laneT -= dt;
    if (this.laneT < 0) { this.laneT = 1.5 + this.rnd() * 3; this.lane = (this.rnd() * 2 - 1) * 0.65; }
    const look = 8 + Math.abs(k.speed) * 0.5, c = tr.at(k.s + look);
    let d = this.lane * c.w;
    const ahead = tr.at(k.s + 16), bend = (tr.at(k.s + 8).k + ahead.k + tr.at(k.s + 26).k) / 3;
    d += clamp(bend * 90, -1, 1) * c.w * 0.35;                       // aim for the inside of the bend
    const avoid = (s: number, od: number, r: number) => {
      const g = tr.delta(k.s, s);
      if (g > 0 && g < 24 && Math.abs(od - d) < r + 1.9) d = od + (d >= od ? 1 : -1) * (r + 2.1);
    };
    for (const f of tr.def.features) {
      const s = f.u * tr.length, g = tr.delta(k.s, s), w = tr.at(s).w;
      if (g < -20 || g > 28) continue;
      if (f.kind === 'boost' && g > 0 && this.skill > 0.4) d = f.d * w;
      else if (f.kind === 'belt' && f.push > 0) d = f.d * w;
      else if (f.kind === 'post') avoid(s, f.d * w, f.r);
      else if (f.kind === 'mover') avoid(s, tr.mover(f, time + g / Math.max(8, k.speed)).d, f.r);
      else if (f.kind === 'slow' && g + f.len > 0) avoid(s + Math.min(f.len / 2, Math.max(0, -g + 6)), f.d * w, f.width / 2 - 1);
    }
    if (goal && this.keen) { const g = tr.delta(k.s, goal.s); if (g > 0 && g < 45) d = goal.d; }
    for (const e of danger) avoid(e.s, e.d, 1);
    // The giant meatball comes towards us: aim for the side where it will not be when we meet.
    const gap = ball ? tr.delta(k.s, ball.s) : -1;
    if (ball && gap > -4 && gap < 60 + 40 * this.skill) { const at = ball.dAt(Math.max(0, gap) / (Math.max(8, k.speed) + ball.speed)); if (!this.side || at * this.side > 1) this.side = at > 0 ? -1 : 1; d = at + this.side * (ball.r + 3.1); } else this.side = 0;
    d = clamp(d, -c.w + 1.2, c.w - 1.2);
    const tx = c.x + c.rx * d, tz = c.z + c.rz * d;
    const err = -angDiff(Math.atan2(tx - k.x, tz - k.z), k.h);       // + = need to go right
    const steer = clamp(err * 2.6, -1, 1);

    this.driftT += dt;
    if (!this.drifting && Math.abs(bend) > 0.019 && Math.sign(bend) === Math.sign(steer) && Math.abs(steer) > 0.25 && k.speed > T.vmax * 0.7 && !k.air && this.driftT > 0.6 && this.rnd() < this.skill * dt * 9) { this.drifting = true; this.driftT = 0; }
    else if (this.drifting && this.driftT > 0.5 && (!k.drift || Math.abs(bend) < 0.011 || Math.sign(bend) !== k.drift || k.level >= 3)) { this.drifting = false; this.driftT = 0; }
    // In a drift the stick only trims the radius, so steer around the neutral line.
    const st = k.drift ? clamp(steer * 1.5 - k.drift * 0.35, -1, 1) : steer;
    return { steer: st, drift: this.drifting, brake: false };
  }
}
