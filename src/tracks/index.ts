import type { TrackDef, TrackPoint } from '../shared/types';

const p = (x: number, z: number, y = 0, extra: Partial<TrackPoint> = {}): TrackPoint => ({ x, z, y, ...extra });

export const TRACKS: TrackDef[] = [
  {
    id: 'visningsrundan', name: 'Visningsrundan', tagline: 'Följ pilarna. Eller sladda förbi dem.',
    theme: 'showroom', difficulty: 1, laps: 3, halfW: 7.5, shoulder: 2.5,
    points: [p(0, 0), p(0, 50), p(6, 95), p(36, 118), p(68, 102), p(80, 68), p(106, 48), p(140, 58), p(156, 94), p(190, 108),
      p(216, 80), p(212, 32), p(186, 2), p(150, -10), p(118, -34), p(84, -54), p(40, -60), p(8, -40)],
    features: [
      { kind: 'boost', u: 0.075, d: 0.45 }, { kind: 'boost', u: 0.30, d: -0.5 }, { kind: 'boost', u: 0.655, d: 0 }, { kind: 'boost', u: 0.86, d: 0.5 },
      { kind: 'slow', u: 0.235, len: 14, d: 0.62, width: 5 }, { kind: 'slow', u: 0.60, len: 14, d: -0.62, width: 5 },
      { kind: 'post', u: 0.345, d: 0.1, r: 0.8, look: 'lamp' }, { kind: 'post', u: 0.70, d: -0.45, r: 0.9, look: 'plant' }, { kind: 'post', u: 0.735, d: 0.45, r: 0.9, look: 'chair' },
      { kind: 'ramp', u: 0.785, d: 0, width: 6, len: 7, h: 1.6 },
    ],
    boxes: [0.115, 0.42, 0.68, 0.90],
    goods: [{ u: 0.16, d: -0.7 }, { u: 0.27, d: 0.7 }, { u: 0.39, d: -0.7 }, { u: 0.55, d: 0.75 }, { u: 0.80, d: 0 }, { u: 0.95, d: -0.7 }],
  },
  {
    id: 'sjalvplocket', name: 'Självplocket', tagline: 'Gång 1 till 42. Se upp för truckarna.',
    theme: 'warehouse', difficulty: 2, laps: 3, halfW: 7.5, shoulder: 1.5,
    points: [p(0, 0), p(0, 65), p(2, 118), p(26, 142), p(58, 140), p(80, 116), p(82, 70), p(82, 30), p(82, -10), p(84, -52), p(106, -74),
      p(142, -72), p(162, -48), p(162, 0, 1), p(142, 27, 4), p(112, 31, 7), p(82, 31, 7), p(62, 26, 6), p(48, 6, 3), p(47, -30, 0), p(42, -56), p(23, -69), p(4, -56), p(0, -28)],
    features: [
      { kind: 'boost', u: 0.06, d: 0 }, { kind: 'boost', u: 0.36, d: -0.5 }, { kind: 'boost', u: 0.59, d: 0.5 }, { kind: 'boost', u: 0.835, d: 0 },
      { kind: 'mover', u: 0.125, amp: 0.8, period: 6.5, phase: 0, r: 1.5, look: 'forklift' }, { kind: 'mover', u: 0.40, amp: 0.75, period: 5.5, phase: 0.3, r: 1.5, look: 'forklift' },
      { kind: 'mover', u: 0.625, amp: 0.7, period: 5, phase: 0.6, r: 1.2, look: 'trolley' },
      { kind: 'post', u: 0.235, d: 0.5, r: 1, look: 'pallet' }, { kind: 'post', u: 0.31, d: -0.35, r: 1, look: 'pallet' }, { kind: 'post', u: 0.88, d: 0.4, r: 0.6, look: 'cone' }, { kind: 'post', u: 0.89, d: 0.1, r: 0.6, look: 'cone' },
      { kind: 'ramp', u: 0.335, d: 0.35, width: 6, len: 8, h: 2 }, { kind: 'ramp', u: 0.79, d: 0, width: 9, len: 7, h: 1.4 },
    ],
    boxes: [0.095, 0.29, 0.555, 0.75],
    goods: [{ u: 0.16, d: 0.75 }, { u: 0.35, d: 0.35 }, { u: 0.46, d: -0.75 }, { u: 0.66, d: 0.7 }, { u: 0.80, d: 0 }, { u: 0.92, d: -0.7 }],
  },
  {
    id: 'kottbullekroken', name: 'Köttbullekröken', tagline: 'Hal sås, vassa svängar, fri påfyllning.',
    theme: 'restaurant', difficulty: 2, laps: 3, halfW: 6.8, shoulder: 2,
    points: [p(0, 0), p(0, 42), p(14, 74), p(44, 78), p(62, 52), p(80, 26), p(108, 28), p(120, 58), p(114, 92), p(134, 120), p(168, 114),
      p(182, 84), p(166, 54), p(166, 20), p(186, -10), p(176, -46), p(142, -56), p(110, -36), p(80, -32), p(58, -58), p(28, -66), p(4, -42)],
    features: [
      { kind: 'boost', u: 0.05, d: 0.4 }, { kind: 'boost', u: 0.335, d: -0.4 }, { kind: 'boost', u: 0.765, d: 0.4 },
      { kind: 'slip', u: 0.115, len: 12, d: 0.35, width: 6 }, { kind: 'slip', u: 0.385, len: 12, d: -0.35, width: 6 }, { kind: 'slip', u: 0.69, len: 13, d: 0.2, width: 6 },
      { kind: 'belt', u: 0.575, len: 34, d: -0.5, width: 5.5, push: 9 }, { kind: 'belt', u: 0.575, len: 34, d: 0.5, width: 5.5, push: -7 },
      { kind: 'mover', u: 0.235, amp: 0.75, period: 5, phase: 0.2, r: 1.5, look: 'ball' }, { kind: 'mover', u: 0.86, amp: 0.75, period: 5.6, phase: 0.5, r: 1.2, look: 'trolley' },
      { kind: 'post', u: 0.465, d: 0, r: 0.9, look: 'pepper' }, { kind: 'post', u: 0.93, d: 0.4, r: 0.9, look: 'pepper' },
      { kind: 'ramp', u: 0.80, d: 0, width: 6, len: 7, h: 1.6 },
    ],
    boxes: [0.085, 0.31, 0.54, 0.74],
    goods: [{ u: 0.14, d: -0.7 }, { u: 0.27, d: 0.7 }, { u: 0.43, d: 0.7 }, { u: 0.60, d: 0.5 }, { u: 0.812, d: 0 }, { u: 0.95, d: -0.65 }],
  },
  {
    id: 'parkeringskaos', name: 'Parkeringskaos', tagline: 'Dagen före julafton. Isigt. Var står bilen?',
    theme: 'parking', difficulty: 3, laps: 3, halfW: 9, shoulder: 4,
    points: [p(0, 0), p(0, 70), p(16, 126), p(60, 150), p(106, 136), p(130, 96), p(170, 76), p(218, 92), p(256, 68), p(258, 18), p(222, -10),
      p(166, -6), p(124, -34), p(88, -72), p(40, -80), p(6, -50)],
    features: [
      { kind: 'boost', u: 0.05, d: -0.4 }, { kind: 'boost', u: 0.47, d: 0.4 }, { kind: 'boost', u: 0.70, d: 0 },
      { kind: 'slip', u: 0.12, len: 24, d: -0.3, width: 9 }, { kind: 'slip', u: 0.285, len: 24, d: 0.35, width: 9 }, { kind: 'slip', u: 0.52, len: 22, d: 0, width: 10 }, { kind: 'slip', u: 0.83, len: 22, d: 0.3, width: 9 },
      { kind: 'mover', u: 0.37, amp: 0.75, period: 8, phase: 0, r: 1.9, look: 'plow' }, { kind: 'mover', u: 0.745, amp: 0.75, period: 7, phase: 0.4, r: 1.3, look: 'trolley' },
      { kind: 'post', u: 0.215, d: 0.1, r: 1, look: 'snowman' }, { kind: 'post', u: 0.62, d: -0.35, r: 1, look: 'tree' }, { kind: 'post', u: 0.64, d: 0.4, r: 1, look: 'tree' }, { kind: 'post', u: 0.93, d: 0, r: 1, look: 'snowman' },
      { kind: 'ramp', u: 0.42, d: -0.35, width: 7, len: 8, h: 2 }, { kind: 'ramp', u: 0.775, d: 0, width: 8, len: 8, h: 2.2 },
    ],
    boxes: [0.09, 0.33, 0.58, 0.80],
    goods: [{ u: 0.17, d: 0.75 }, { u: 0.26, d: -0.75 }, { u: 0.433, d: -0.35 }, { u: 0.55, d: 0.8 }, { u: 0.79, d: 0 }, { u: 0.96, d: 0.7 }],
  },
  {
    id: 'bollhavet', name: 'Bollhavet', tagline: 'Lilla Kalle väntar på sin mamma i kassan.',
    theme: 'playland', difficulty: 2, laps: 3, halfW: 7.5, shoulder: 2,
    points: [p(0, 0), p(0, 48, 1), p(12, 88, 4), p(46, 108, 7), p(82, 92, 9), p(98, 54, 9), p(98, 14, 9), p(98, -30, 5), p(122, -62, 2), p(160, -62),
      p(182, -26), p(168, 14), p(136, 32), p(98, 34), p(64, 34), p(48, 10), p(50, -26), p(45, -54), p(25, -68), p(5, -54), p(0, -26)],
    features: [
      { kind: 'boost', u: 0.055, d: 0 }, { kind: 'boost', u: 0.18, d: 0.4 }, { kind: 'boost', u: 0.60, d: -0.45 }, { kind: 'boost', u: 0.785, d: 0.4 },
      { kind: 'ramp', u: 0.395, d: 0, width: 10, len: 8, h: 1.8 }, { kind: 'ramp', u: 0.735, d: -0.4, width: 6, len: 7, h: 1.6 },
      { kind: 'slow', u: 0.505, len: 18, d: -0.55, width: 6 }, { kind: 'slow', u: 0.65, len: 14, d: 0.6, width: 5 }, { kind: 'slow', u: 0.875, len: 14, d: -0.6, width: 5 },
      { kind: 'mover', u: 0.27, amp: 0.7, period: 5, phase: 0, r: 1.6, look: 'ball' }, { kind: 'mover', u: 0.625, amp: 0.75, period: 4.6, phase: 0.5, r: 1.6, look: 'ball' }, { kind: 'mover', u: 0.92, amp: 0.7, period: 6, phase: 0.25, r: 0.9, look: 'vacuum' },
      { kind: 'post', u: 0.215, d: -0.4, r: 1, look: 'blocks' }, { kind: 'post', u: 0.84, d: 0.35, r: 1, look: 'blocks' },
    ],
    boxes: [0.095, 0.33, 0.56, 0.81],
    goods: [{ u: 0.145, d: 0.7 }, { u: 0.245, d: -0.7 }, { u: 0.413, d: 0 }, { u: 0.53, d: -0.6 }, { u: 0.75, d: -0.4 }, { u: 0.955, d: 0.65 }],
  },
];

export const trackById = (id: string) => TRACKS.find(t => t.id === id) ?? TRACKS[0];
