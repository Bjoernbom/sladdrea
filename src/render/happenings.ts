/** What the store's happenings look like. The rules are in src/sim/happenings.ts; everything here follows the race clock, so every phone shows the same thing. */
import type * as THREE from 'three';
import type { Happening } from '../sim/happenings';
import type { Track } from '../sim/track';
import { boll } from './happenings/boll';
import { bona } from './happenings/bona';
import { dorr } from './happenings/dorr';
import { paket } from './happenings/paket';
import { rea } from './happenings/rea';

export interface HappeningView { root: THREE.Object3D; update(time: number, dt: number, me: { x: number; y: number; z: number }): void; dispose(): void }

const LOOKS = { boll, bona, dorr, paket, rea };
export function createHappeningView(h: Happening, track: Track): HappeningView {
  const view = LOOKS[h.kind](h, track); view.root.name = 'happening:' + h.kind; return view;
}
