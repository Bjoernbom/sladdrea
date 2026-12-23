import type { Controls } from '../shared/types';
import { el } from './dom';
import { itemButton, sladdButton, trickButton } from './faces';

const LOCK = 55, DEAD = 4, BRAKE_ON = 72, BRAKE_OFF = 52;
type Role = 'steer' | 'drift' | 'item' | 'trick';

const KEYS: Record<string, 'left' | 'right' | 'drift' | 'brake' | 'item' | 'trick'> = {
  ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right',
  Space: 'drift', ShiftLeft: 'drift', ShiftRight: 'drift',
  ArrowDown: 'brake', KeyS: 'brake', KeyE: 'item', Enter: 'item', ArrowUp: 'item', KeyQ: 'trick', KeyR: 'trick',
};

const learned = () => { try { return localStorage.getItem('sladdrea.kan') === '1'; } catch { return false; } };

export class ControlsInput {
  private layer = el('div', 'controls');
  private knob = el('i');
  private stick = el('div', 'stick', this.knob);
  private ghost = el('div', 'ghost', el('div', 'stick', el('i')), el('span', 'for-touch', 'Dra i sidled för att styra. Dra nedåt för att bromsa.'), el('span', 'for-keys', 'Styr med A och D eller pilarna. S bromsar.'));
  private on = false;
  private pointers = new Map<number, Role>();
  private keys = new Set<string>();
  private bx = 0; private by = 0; private lx = 0;
  private old: { id: number; bx: number; by: number } | null = null;   // steering thumb that another finger pushed aside
  private touchSteer = 0; private touchBrake = false;
  private keySteer = 0; private last = 0;
  private itemQueued = false; private trickQueued = false; private padTrick = false; private padItem = false;
  private hintTimer = 0;
  private steered = 0;
  private teachBox = el('div', 'teach-box', 'Håll SLADD i kurvan. Släpp för fart!');
  /** The player has released a charged drift: no more teaching. */
  gotIt() { if (!this.layer.classList.contains('teach')) return; this.layer.classList.remove('teach'); try { localStorage.setItem('sladdrea.kan', '1'); } catch { /* private mode */ } }
  private abort = new AbortController();

  constructor(root: HTMLElement) {
    this.layer.append(this.ghost, this.stick, trickButton, itemButton, sladdButton, this.teachBox);
    root.append(this.layer);
    const o = { signal: this.abort.signal }, hard = { ...o, passive: false };
    const stop = (e: Event) => { if (e.cancelable) e.preventDefault(); };
    // Pointer events drive the game; cancelling the touch events is what stops iOS from scrolling, zooming, selecting and swiping back.
    for (const t of ['touchstart', 'touchmove', 'touchend', 'contextmenu', 'selectstart', 'dragstart', 'dblclick']) this.layer.addEventListener(t, stop, hard);
    for (const t of ['gesturestart', 'gesturechange']) document.addEventListener(t, stop, hard);
    this.layer.addEventListener('pointerdown', this.down, o);
    this.layer.addEventListener('pointermove', this.move, o);
    for (const t of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) this.layer.addEventListener(t, this.up, o);
    window.addEventListener('keydown', this.key, o);
    window.addEventListener('keyup', this.key, o);
    window.addEventListener('blur', this.release, o);
    window.addEventListener('resize', this.release, o); // rotating the phone moves everything under the thumbs
    document.addEventListener('visibilitychange', this.release, o);
  }

  enable(on: boolean) {
    if (on === this.on) return;
    this.on = on;
    this.release();
    this.layer.classList.toggle('on', on);
    clearTimeout(this.hintTimer);
    this.layer.classList.toggle('hints', on);
    this.layer.classList.toggle('teach', on && !learned());
    this.steered = 0;
    if (on) this.hintTimer = window.setTimeout(() => this.layer.classList.remove('hints'), 14000);
  }

  read(): Controls {
    const now = performance.now(), dt = Math.min(0.1, (now - this.last) / 1000);
    this.last = now;
    if (!this.on) return { steer: 0, drift: false, brake: false, item: false, trick: false };
    const target = (this.held('right') ? 1 : 0) - (this.held('left') ? 1 : 0);
    // Keys are eased in over about 0.1 s so that a tap is a nudge, but let go at once.
    if (!target || target * this.keySteer < 0) this.keySteer = 0;
    this.keySteer += Math.max(-dt * 10, Math.min(dt * 10, target - this.keySteer));
    const roles = [...this.pointers.values()], pad = this.pad();
    const steer = roles.includes('steer') ? this.touchSteer : this.keySteer || pad.steer;
    if (Math.abs(steer) > 0.2 && (this.steered += dt) > 1.2) this.layer.classList.remove('hints');
    const item = this.itemQueued;
    const trick = this.trickQueued;
    this.itemQueued = this.trickQueued = false;
    return {
      steer: Math.max(-1, Math.min(1, steer)),
      drift: roles.includes('drift') || this.held('drift') || pad.drift,
      brake: this.touchBrake || this.held('brake') || pad.brake,
      item, trick,
    };
  }

  dispose() { this.on = false; clearTimeout(this.hintTimer); this.abort.abort(); this.layer.remove(); }

  private held(k: string) { for (const c of this.keys) if (KEYS[c] === k) return true; return false; }

  private pad() {
    const p = navigator.getGamepads?.().find(g => g?.connected && g.mapping === 'standard');
    if (!p) { this.padItem = this.padTrick = false; return { steer: 0, drift: false, brake: false }; }
    const x = p.axes[0] ?? 0, b = (i: number) => !!p.buttons[i]?.pressed;
    const item = b(2) || b(4), trick = b(3);
    if (trick && !this.padTrick) this.trickQueued = true;
    this.padTrick = trick;
    if (item && !this.padItem) this.itemQueued = true;
    this.padItem = item;
    const stick = Math.abs(x) < 0.12 ? 0 : Math.sign(x) * ((Math.abs(x) - 0.12) / 0.88) ** 1.2;
    return { steer: stick || (b(15) ? 1 : 0) - (b(14) ? 1 : 0), drift: b(0) || b(5) || b(7), brake: b(1) || b(6) };
  }

  /** The visible buttons have generous invisible borders: thumbs are not looked at while racing. */
  private zone(x: number, y: number): Role | null {
    if (x < innerWidth / 2) return 'steer';
    const i = itemButton.getBoundingClientRect();
    if (trickButton.classList.contains('on')) { // beside the item button or above it; the line between them is halfway
      const t = trickButton.getBoundingClientRect(), beside = t.right <= i.left;
      if (x > t.left - 14 && x < (beside ? (t.right + i.left) / 2 : innerWidth) && y > t.top - 14 && y < (beside ? t.bottom + 10 : (t.bottom + i.top) / 2)) return 'trick';
    }
    const s = sladdButton.getBoundingClientRect();
    const border = (i.bottom + s.top) / 2;
    if (y > border && x > s.left - 44) return 'drift';
    if (y > i.top - 26 && y <= border && x > i.left - 34) return 'item';
    return null;
  }

  private down = (e: PointerEvent) => {
    if (!this.on || (e.pointerType === 'mouse' && e.button !== 0)) return;
    const role = this.zone(e.clientX, e.clientY);
    if (!role) return;
    // A role has one owner. A new finger takes over: the old one is resting, or its release was lost.
    for (const [id, r] of this.pointers) if (r === role) { this.pointers.delete(id); if (role === 'steer') this.old = { id, bx: this.bx, by: this.by }; }
    this.pointers.set(e.pointerId, role);
    try { this.layer.setPointerCapture(e.pointerId); } catch { /* already gone */ }
    if (role === 'steer') { this.bx = this.lx = e.clientX; this.by = e.clientY; this.steerTo(e.clientX, e.clientY); }
    if (role === 'item') { this.itemQueued = true; navigator.vibrate?.(12); }
    if (role === 'trick') { this.trickQueued = true; navigator.vibrate?.(12); }
    this.paint();
  };

  private move = (e: PointerEvent) => {
    // A palm brushed the glass and left again: the thumb that is still down goes on steering.
    if (this.old?.id === e.pointerId && ![...this.pointers.values()].includes('steer')) {
      this.pointers.set(e.pointerId, 'steer'); this.bx = this.old.bx; this.by = this.old.by; this.lx = e.clientX; this.old = null; this.paint();
    }
    if (this.pointers.get(e.pointerId) === 'steer') this.steerTo(e.clientX, e.clientY);
  };

  private up = (e: PointerEvent) => {
    if (this.old?.id === e.pointerId) this.old = null;
    const role = this.pointers.get(e.pointerId);
    if (!role) return;
    this.pointers.delete(e.pointerId);
    if (role === 'steer') { this.touchSteer = 0; this.touchBrake = false; }
    this.paint();
  };

  private steerTo(x: number, y: number) {
    // The base trails a finger that goes past full lock, so turning back always answers at once.
    this.bx = Math.max(x - LOCK, Math.min(x + LOCK, this.bx));
    // A thumb swings in an arc. Sinking while it moves sideways is not a pull on the brake, so the base sinks along.
    if (Math.abs(x - this.lx) > 3) { if (!this.touchBrake && y > this.by) this.by = Math.min(y, this.by + 0.7 * Math.abs(x - this.lx)); this.lx = x; }
    this.by = Math.min(y + 24, this.by);
    const dx = x - this.bx, dy = y - this.by, m = Math.max(0, Math.abs(dx) - DEAD) / (LOCK - DEAD);
    this.touchSteer = Math.sign(dx) * m ** 1.25;
    this.touchBrake = dy > (this.touchBrake ? BRAKE_OFF : BRAKE_ON + 0.5 * Math.abs(dx));
    this.stick.style.transform = `translate(${this.bx}px,${this.by}px)`;
    this.knob.style.transform = `translate(${dx}px,${Math.max(-24, Math.min(BRAKE_ON, dy))}px)`;
    this.stick.classList.toggle('braking', this.touchBrake);
  }

  private key = (e: KeyboardEvent) => {
    const k = KEYS[e.code];
    if (e.type === 'keyup') { if (this.keys.delete(e.code)) this.paint(); return; }
    const t = e.target as Element | null;
    if (!k || !this.on || e.ctrlKey || e.metaKey || e.altKey || t?.closest?.('input,.modal')) return;
    e.preventDefault();
    if (e.repeat) return;
    this.keys.add(e.code);
    if (k === 'item') this.itemQueued = true;
    if (k === 'trick') this.trickQueued = true;
    this.paint();
  };

  private release = () => {
    this.pointers.clear(); this.keys.clear(); this.old = null;
    this.touchSteer = this.keySteer = 0; this.touchBrake = this.itemQueued = this.trickQueued = false;
    this.paint();
  };

  private paint() {
    const r = [...this.pointers.values()];
    this.layer.classList.toggle('steering', r.includes('steer'));
    sladdButton.classList.toggle('down', r.includes('drift') || this.held('drift'));
    trickButton.classList.toggle('down', r.includes('trick') || this.held('trick'));
    itemButton.classList.toggle('down', r.includes('item') || this.held('item'));
  }
}
