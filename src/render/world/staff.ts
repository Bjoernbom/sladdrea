/** People beside the road: cleaners who pick up litter, customers who have lost their way, one member of staff who points.
 *  Everybody is one rigid-skinned figure; two or three neighbours share a mesh so that the camera culls the rest. */
import * as THREE from 'three';
import { Builder, C, css, fitText, mix, rr, seeded, type Atlas, type Spot } from './kit';
import type { Kit } from './road';
import { glowDisc } from './props';

const LIME = 0xd6f03c, SKIN = [0xf3c7a4, 0xe0a57c, 0xa9714c, 0x7a4a30, 0xf7d5bb], HAIR = [0x3a2418, 0xb5762f, 0xe8c46a, 0x8b8b93, 0x20161c, 0xc4512d];
const SCALE = 1.62, LIFT = 0.45, TRASH = 2.3, HIP = 0.95, SHOULDER = 0.52, ARM = 0.6, TOOL = 0.95, LEAN = 0.75;
const REACH = Math.acos((HIP + SHOULDER * Math.cos(LEAN) - 0.07) / (ARM + TOOL)), FORE = SHOULDER * Math.sin(LEAN) + (ARM + TOOL) * Math.sin(REACH);
type Role = 'cleaner' | 'trolley' | 'map' | 'bags' | 'carton' | 'staff';
const enum B { torso, head, armL, armR, legL, legR, tool, carry, cart, lamp }
const BONES = 10;

/** Draws one person in bone space: every part is modelled around its own joint. */
function figure(role: Role, rnd: () => number, part: (bone: number, draw: (b: Builder) => void) => void) {
  const pick = <T,>(a: readonly T[]) => a[Math.floor(rnd() * a.length)], clean = role === 'cleaner' || role === 'trolley';
  const skin = pick(SKIN), hair = pick(HAIR), long = rnd() < 0.45, wide = 0.9 + rnd() * 0.3;
  const top = clean ? LIME : role === 'staff' ? C.tomato : pick([C.violet, C.coral, 0x2f8f86, 0x5a7bd0, C.mustard, 0xb8476b]), legs = clean ? 0x4d2a5e : role === 'staff' ? C.plum : pick([0x3d4a63, 0x6a4a3a, 0x4a3a5a, 0x8d7a62]);
  part(B.torso, b => {
    b.lathe(0, -0.06, 0, [[0, 0], [0.24 * wide, 0], [0.27 * wide, 0.2], [0.25, 0.5], [0.14, 0.64], [0, 0.66]], 8, clean ? LIME : top, { smooth: true });
    if (clean) { for (const y of [0.08, 0.32]) b.lathe(0, y, 0, [[0.29 * wide, 0], [0.285 * wide, 0.1]], 8, y > 0.2 ? C.white : 0xff8a2a); b.box(0, 0, 0.25 * wide, 0.035, 0.46, 0.03, C.plum, { b: 0 }); }
    if (role === 'staff') { b.box(0.11, 0.3, 0.245, 0.15, 0.1, 0.03, C.cream, { b: 0 }); b.tube([[-0.1, 0.55, 0.16], [0, 0.3, 0.29], [0.1, 0.55, 0.16]], 0.014, C.cream, 3); b.box(0, 0.17, 0.29, 0.12, 0.15, 0.02, C.mint, { b: 0 }); }
    if (role === 'map') b.lathe(0, 0.5, 0, [[0.2, 0], [0.17, 0.13]], 8, C.cream);
  });
  part(B.head, b => {
    b.ball(0, 0.27, 0, 0.29, skin, { seg: 9, sy: 1.05 }); b.ball(0, 0.23, 0.29, 0.06, mix(skin, C.tomato, 0.3), { seg: 5 });
    for (const x of [-0.1, 0.1]) b.box(x, 0.28, 0.262, 0.055, 0.09, 0.03, C.dark, { b: 0 });
    b.box(0, 0.12, 0.255, 0.12, 0.025, 0.03, mix(skin, C.dark, 0.55), { b: 0 });
    if (clean) { // cap with a peak
      b.lathe(0, 0.36, 0, [[0.3, 0], [0.28, 0.15], [0.15, 0.25], [0, 0.26]], 9, C.tomato, { smooth: true }); b.box(0, 0.36, 0.31, 0.36, 0.04, 0.26, C.tomato, { b: 0, rx: 0.12 }); b.box(0, 0.42, 0.275, 0.16, 0.11, 0.03, C.cream, { b: 0, rx: -0.2 });
      b.ball(0, 0.26, -0.07, 0.275, hair, { seg: 7, sy: 0.75 });
    } else { b.ball(0, 0.41, -0.05, 0.3, hair, { seg: 8, sy: 0.72 }); if (long) b.ball(0, 0.2, -0.13, 0.27, hair, { seg: 7, sy: 1.15 }); }
  });
  const arm = (b: Builder) => { b.cyl(0, -0.32, 0, 0.07, 0.095, 0.36, top, 6); b.cyl(0, -0.54, 0, 0.05, 0.055, 0.24, clean ? top : skin, 5); b.ball(0, -ARM, 0, 0.085, clean ? C.mint : skin, { seg: 5 }); };
  part(B.armL, arm); part(B.armR, arm);
  for (const l of [B.legL, B.legR]) part(l, b => { b.cyl(0, -0.86, 0, 0.09, 0.13, 0.9, legs, 6); if (clean) b.lathe(0, -0.62, 0, [[0.115, 0], [0.12, 0.07]], 6, C.white); b.box(0, -HIP, 0.06, 0.18, 0.13, 0.33, clean ? C.dark : mix(legs, C.dark, 0.6), { b: 0.03 }); });
  if (clean) part(B.tool, b => { // grabber: origin at the hand, claw at -TOOL
    b.box(0, -TOOL + 0.12, 0, 0.045, TOOL - 0.06, 0.045, C.steel, { b: 0 }); b.box(0, -0.07, 0.03, 0.06, 0.2, 0.13, C.tomato, { b: 0 }); for (const s of [-1, 1]) b.box(0, -TOOL - 0.01, s * 0.05, 0.07, 0.17, 0.03, C.tomato, { b: 0, rx: s * 0.35 });
  });
  if (role === 'cleaner') part(B.carry, b => { b.lathe(0, -0.78, 0, [[0, 0], [0.2, 0.03], [0.27, 0.25], [0.2, 0.6], [0.26, 0.72]], 8, C.violet, { smooth: true }); b.lathe(0, -0.74, 0, [[0.25, 0.68], [0.18, 0.52], [0, 0.5]], 8, C.dark); });
  if (role === 'trolley') part(B.cart, b => { // front = +z
    b.box(0, 0.16, 0, 0.66, 0.1, 1.15, C.steel, { b: 0 }); for (const x of [-0.27, 0.27]) for (const z of [-0.45, 0.45]) b.cyl(x - 0.04, 0.09, z, 0.09, 0.09, 0.08, C.dark, 6, { rz: -Math.PI / 2 });
    b.lathe(0, 0.26, -0.28, [[0, 0], [0.24, 0], [0.31, 0.3], [0.3, 0.86]], 9, C.violet, { smooth: true }); b.lathe(0, 1.1, -0.28, [[0.33, 0], [0.33, 0.06], [0.24, 0.06], [0.2, -0.12], [0, -0.14]], 9, C.dark);
    b.cyl(0, 0.26, 0.3, 0.2, 0.25, 0.34, C.tomato, 8); b.box(0.12, 0.3, 0.32, 0.045, 1.5, 0.045, C.oak, { b: 0, rz: -0.12 }); b.ball(0.02, 0.62, 0.32, 0.17, C.cream, { seg: 6, sy: 0.7 });
    b.box(-0.24, 0.26, 0.12, 0.045, 1.55, 0.045, C.oak, { b: 0, rz: 0.06 }); b.box(-0.33, 1.72, 0.12, 0.36, 0.2, 0.12, C.mint, { b: 0, rz: 0.06 }); b.box(0, 1, -0.62, 0.6, 0.05, 0.05, C.plum, { b: 0 }); for (const x of [-0.27, 0.27]) b.box(x, 0.2, -0.57, 0.05, 0.84, 0.05, C.plum, { b: 0, rx: -0.06 });
  });
  if (role === 'trolley') part(B.lamp, b => { b.lathe(0, 0, 0, [[0.15, 0], [0.15, 0.12], [0.08, 0.22], [0, 0.24]], 8, 0xffd23c, { smooth: true }); for (let i = 0; i < 6; i++) b.box(Math.sin(i * 1.047) * 0.27, 0.06, Math.cos(i * 1.047) * 0.27, 0.05, 0.06, 0.16, 0xfff0b0, { b: 0, ry: i * 1.047 }); });
  if (role === 'map') part(B.tool, b => { b.box(0.2, -0.02, 0.1, 0.62, 0.46, 0.02, C.cream, { b: 0, rx: -0.5 }); b.box(0.2, 0.08, 0.115, 0.5, 0.05, 0.02, C.tomato, { b: 0, rx: -0.5 }); b.box(0.1, 0.2, 0.06, 0.25, 0.05, 0.02, C.mint, { b: 0, rx: -0.5 }); });
  if (role === 'bags') for (const bone of [B.carry, B.tool]) part(bone, b => { b.box(0, -0.62, 0, 0.18, 0.46, 0.46, bone === B.tool ? C.mint : C.coral, { b: 0 }); b.tube([[0, -0.18, -0.15], [0, 0.02, 0], [0, -0.18, 0.15]], 0.02, C.cream, 3); if (bone === B.tool) { b.cyl(0, -0.3, 0.05, 0.05, 0.05, 0.5, C.oak, 5); b.lathe(0, 0.16, 0.05, [[0.17, 0], [0.09, 0.2], [0, 0.2]], 8, C.tomato); } });
  if (role === 'carton') part(B.tool, b => { b.box(0, 0, 0, 0.32, 0.2, 2.1, C.kraft, { b: 0 }); for (const z of [-0.6, 0.6]) b.box(0, -0.01, z, 0.34, 0.22, 0.1, C.mint, { b: 0 }); b.box(0.17, 0.04, 0, 0.01, 0.13, 0.5, C.tomato, { b: 0 }); });
  if (role === 'staff') part(B.tool, b => { b.box(0, -0.08, 0.1, 0.34, 0.44, 0.03, C.oak, { b: 0, rx: -0.7 }); b.box(0, -0.05, 0.12, 0.28, 0.36, 0.03, C.white, { b: 0, rx: -0.7 }); });
}
/** Litter: a roll of tape, a paper cup, a short pencil, a ball of wrapping paper, a scrap of carton. */
const LITTERS: ((b: Builder) => void)[] = [
  b => { b.lathe(0, 0, 0, [[0.1, 0], [0.17, 0], [0.17, 0.09], [0.1, 0.09], [0.1, 0]], 9, C.cream); b.box(0.2, 0, 0.12, 0.05, 0.02, 0.42, C.tomato, { b: 0, ry: 0.5 }); },
  b => { b.cyl(0, 0.1, -0.12, 0.08, 0.115, 0.26, C.tomato, 7, { rx: Math.PI / 2 }); b.lathe(0, 0.1, 0.02, [[0.12, 0], [0.12, 0.04], [0, 0.04]], 7, C.cream, { rx: Math.PI / 2 }); },
  b => { b.box(0, 0.01, 0, 0.055, 0.055, 0.34, C.mustard, { b: 0 }); b.lathe(0, 0.037, 0.17, [[0.035, 0], [0, 0.09]], 4, C.dark, { rx: Math.PI / 2 }); },
  b => { b.ball(0, 0.13, 0, 0.17, C.kraft, { seg: 5 }); b.box(0.03, 0.08, 0.02, 0.24, 0.17, 0.2, 0xdcb688, { b: 0, ry: 0.6, rz: 0.4 }); },
  b => { b.box(0, 0.02, 0, 0.38, 0.03, 0.28, C.kraft, { b: 0, rz: 0.12 }); b.box(0.05, 0.05, 0, 0.07, 0.02, 0.29, C.mint, { b: 0, rz: 0.12 }); },
];

interface Litter { x: number; y: number; z: number; r: number; state: 'lies' | 'falls' | 'held' | 'flies' | 'gone'; t: number; fx: number; fy: number; fz: number }
interface Pose { lean: number; aL: number; aR: number; tool: number; yaw: number; nod: number }
interface Person { role: Role; spot: Spot; w: number; d: number; id: number; bones: THREE.Bone[]; litter: Litter[]; root: THREE.Matrix4 }

const NIL = new THREE.Matrix4().makeScale(0, 0, 0), E = new THREE.Euler(), Q = new THREE.Quaternion(), P = new THREE.Vector3(), S = new THREE.Vector3();
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v)), turn = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
const local = (m: THREE.Matrix4, x: number, y: number, z: number, rx = 0, ry = 0, rz = 0, s = 1) => m.compose(P.set(x, y, z), Q.setFromEuler(E.set(rx, ry, rz, 'YXZ')), S.setScalar(s));

/** Moves one person. cam() = where the player's camera is, or null when nobody is looking. */
function behave(p: Person, seed: string, cam: () => THREE.Vector3 | null, shade: (i: number, m: THREE.Matrix4) => void, shadeAt: number) {
  const rnd = seeded(seed), clean = p.role === 'cleaner' || p.role === 'trolley', half = Math.max(0.1, p.w / 2 - 0.55), lane = p.role === 'trolley' ? 0.45 : 0;
  const M = p.bones.map(b => b.matrixWorld), T = new THREE.Matrix4(), G = new THREE.Matrix4(), inv = p.root.clone().invert(), v = new THREE.Vector3(), eye = new THREE.Vector3();
  const pose: Pose = { lean: 0, aL: 0, aR: 0, tool: 0, yaw: 0, nod: 0 }, want: Pose = { ...pose };
  let x = rnd.r(-half, half), z = lane, face = rnd() < 0.5 ? Math.PI / 2 : -Math.PI / 2, state: 'plan' | 'walk' | 'wait' | 'bend' | 'lift' | 'drop' = 'plan', t = 0, wait = 0, step = rnd() * 6, gait = 0, tx = x, tz = z, aim = face, prey: Litter | null = null, cartX = x, cartF = face, stare = 0, rest = 0;
  /** Where the feet must be for the claw to reach (lx, lz) when facing dir (+1 = +x). The grabber is in the right hand. */
  const stand = (lx: number, lz: number, dir: number): [number, number] => [lx - dir * FORE * SCALE, lz - dir * 0.27 * SCALE];
  return (time: number, dt: number) => {
    dt = Math.min(dt, 0.1); t += dt; const c = cam(); let near = false, camYaw = 0, camNod = 0;
    if (c) { eye.copy(c).applyMatrix4(inv); const dx = eye.x - x, dz = eye.z - z, far = Math.hypot(dx, dz); near = far < 21; camYaw = Math.atan2(dx, dz); camNod = -Math.atan2(eye.y - 1.9, far); }
    rest -= dt; if (near && rest < 0) { stare += dt; if (stare > 2.6) { rest = 5; stare = 0; } } else if (!near) stare = 0; const gaze = near && rest < 0;
    let speed = 0;
    if (state === 'plan') {
      prey = clean ? p.litter.filter(l => l.state === 'lies').sort((a, b) => Math.abs(a.x - x) - Math.abs(b.x - x))[0] ?? null : null;
      if (prey) { let dir = Math.sign(prey.x - x) || 1; if (Math.abs(stand(prey.x, prey.z, dir)[0]) > half + 0.3) dir = -dir; [tx, tz] = stand(prey.x, prey.z, dir); aim = dir * Math.PI / 2; }
      else { tx = rnd.r(-half, half); tz = lane; aim = clean ? face : p.role === 'staff' ? rnd.r(-0.7, 0.7) : rnd.r(-1.4, 1.4); }
      state = 'walk'; t = 0;
    } else if (state === 'walk') {
      const dx = tx - x, dz = tz - z, l = Math.hypot(dx, dz);
      if (l > 0.03 && t < 14) { if (!gaze) { const to = Math.atan2(dx, dz), off = Math.abs(turn(to - face)); speed = off > 0.9 && l > 0.25 ? 0.15 : Math.min(l / dt, (clean ? 1.25 : 0.85)); x += dx / l * speed * dt; z += dz / l * speed * dt; if (l > 0.35) face += clamp(turn(to - face), -4.5 * dt, 4.5 * dt); else face += clamp(turn(aim - face), -5 * dt, 5 * dt); } }
      else { x = tx; z = tz; const q = turn(aim - face); face += clamp(q, -5 * dt, 5 * dt); if (Math.abs(q) < 0.02) { state = prey ? 'bend' : 'wait'; t = 0; wait = clean ? rnd.r(0.6, 2) : rnd.r(2, 6); } }
    } else if (state === 'wait') { if (t > wait) state = 'plan'; }
    else if (state === 'bend') { if (gaze && !(prey?.state === 'held')) t = Math.min(t, 0.35); if (t > 0.85 && prey!.state === 'lies') prey!.state = 'held'; if (t > 1.05) { state = 'lift'; t = 0; } }
    else if (state === 'lift') { if (t > 0.9) { state = 'drop'; t = 0; } }
    else if (state === 'drop') { if (t > 0.35 && prey!.state === 'held') { prey!.state = 'flies'; prey!.t = 0; } if (t > 1.15) state = 'plan'; }
    // the trolley trails behind and stays a little further from the road
    if (p.role === 'trolley') { const back = Math.sin(face) >= 0 ? -1 : 1, goal = clamp(x + back * 1.6, -p.w / 2 + 0.8, p.w / 2 - 0.8); const mv = clamp(goal - cartX, -1.5 * dt, 1.5 * dt); cartX += mv; if (Math.abs(mv) > 0.1 * dt) cartF += clamp(turn((mv > 0 ? 1 : -1) * Math.PI / 2 - cartF), -3 * dt, 3 * dt); }

    // what the body is doing
    gait += ((speed > 0.3 ? 1 : 0) - gait) * Math.min(1, dt * 9); step += dt * (3 + speed * 4.6); const sw = Math.sin(step) * 0.55 * gait, look = clamp(turn(camYaw - face), -1.25, 1.25), idle = Math.sin(time * 1.3 + p.id);
    Object.assign(want, { lean: 0.05, aL: -sw, aR: sw, tool: 0, yaw: idle * 0.25, nod: 0.05 });
    if (clean) {
      want.aL = p.role === 'cleaner' ? 0.35 : -sw; want.aR = 0.25 + sw * 0.4; want.tool = 0.75; want.nod = 0.25;
      if (state === 'bend') { want.lean = LEAN; want.aR = LEAN + REACH; want.tool = 0; want.nod = -0.15; want.aL = LEAN + 0.35; want.yaw = 0; }
      if (state === 'lift' || state === 'drop') { want.lean = -0.05; want.aR = 1.75; want.tool = 0.55; want.nod = state === 'lift' ? -0.2 : 0.1; want.yaw = -0.15; want.aL = 0.8; }
      if (gaze && state !== 'lift' && state !== 'drop') { want.aR = 2.5 + Math.sin(time * 13) * 0.25; want.tool = 0.3; want.lean = 0; } // shakes the grabber at traffic
    } else if (p.role === 'map') { want.aR = 1.25; want.aL = Math.sin(time * 0.7 + p.id) > 0.2 && speed < 0.1 ? 2.75 + Math.sin(time * 9) * 0.12 : 1.2; want.tool = 0; want.nod = 0.35; }
    else if (p.role === 'carton') { want.aR = 2.3; want.aL = -sw; }
    else if (p.role === 'staff') { want.aR = 1.1; want.aL = Math.sin(time * 0.45 + p.id) > -0.3 ? 1.65 + Math.sin(time * 5) * 0.06 : 0.1; want.yaw = want.aL > 1 ? 0.35 : -0.2; }
    if (gaze) { want.yaw = look; want.nod = clamp(camNod, -0.5, 0.3); if (p.role === 'bags' || p.role === 'map') want.lean = -0.18; }
    const ease = Math.min(1, dt * 8); for (const k in pose) pose[k as keyof Pose] += (want[k as keyof Pose] - pose[k as keyof Pose]) * ease;

    // bones
    const body = local(G, x, 0, z, 0, face, 0, SCALE).premultiply(p.root), bob = Math.abs(Math.cos(step)) * 0.05 * gait;
    const set = (i: number, parent: THREE.Matrix4, bx: number, by: number, bz: number, rx: number, ry = 0, rz = 0) => M[i].multiplyMatrices(parent, local(T, bx, by, bz, rx, ry, rz));
    set(B.torso, body, 0, HIP + bob, 0, pose.lean, sw * 0.12); set(B.head, M[B.torso], 0, 0.55, 0, pose.nod - pose.lean * 0.4, pose.yaw);
    set(B.armL, M[B.torso], 0.29, SHOULDER, 0, -pose.aL, 0, 0.09); set(B.armR, M[B.torso], -0.29, SHOULDER, 0, -pose.aR, 0, clean ? 0.013 : -0.09);
    const wide = clean && state === 'bend' ? 0.22 : 0.03; set(B.legL, body, 0.13, HIP + bob, 0, sw * 1.05 - wide); set(B.legR, body, -0.13, HIP + bob, 0, -sw * 1.05 + wide);
    if (p.role === 'carton') set(B.tool, M[B.torso], -0.27, 0.68, 0, -0.08); else if (p.role === 'bags') { v.set(0, -ARM, 0).applyMatrix4(M[B.armR]).applyMatrix4(inv); local(M[B.tool], v.x, v.y, v.z, -sw * 0.3, face, 0, SCALE).premultiply(p.root); }
    else set(B.tool, M[B.armR], 0, -ARM, 0, clean ? -pose.tool : pose.aR + pose.lean);
    if (p.role === 'cleaner' || p.role === 'bags') { v.set(0, -ARM, 0).applyMatrix4(M[B.armL]).applyMatrix4(inv); local(M[B.carry], v.x, v.y, v.z, sw * 0.2, face, 0, SCALE).premultiply(p.root); } else M[B.carry].copy(NIL);
    if (p.role === 'trolley') { local(M[B.cart], cartX, 0, -0.75, 0, cartF, 0, 1.5).premultiply(p.root); M[B.lamp].multiplyMatrices(M[B.cart], local(T, 0.24, 1.86, 0.32, 0, time * 5, 0, 0.75 + 0.75 * Math.max(0, Math.sin(time * 9)))); } else { M[B.cart].copy(NIL); M[B.lamp].copy(NIL); }
    shade(shadeAt, local(T, x, 0.03, z, 0, face, 0, 1.6).premultiply(p.root)); if (p.role === 'trolley') shade(shadeAt + 1, local(T, cartX, 0.03, -0.75, 0, cartF, 0, 2.2).premultiply(p.root));

    // litter
    p.litter.forEach((l, i) => {
      const m = M[BONES + i]; l.t += dt; let k = 1, spin = 0;
      if (l.state === 'gone') { if (l.t > 0) { l.state = 'falls'; l.t = 0; l.x = rnd.r(-half, half); l.z = lane + rnd.r(-0.1, 0.2); l.r = rnd() * 6; l.fx = l.x + rnd.r(-1.6, 1.6); } else { m.copy(NIL); return; } } // somebody in a cart threw it
      if (l.state === 'falls') { const u = Math.min(1, l.t / 0.9); if (u >= 1) l.state = 'lies'; l.y = 1.3 * (1 - u) + 5 * u * (1 - u); local(m, l.fx + (l.x - l.fx) * u, l.y, p.d / 2 + 0.6 + (l.z - p.d / 2 - 0.6) * u, u * 9 * (1 - u), l.r, 0, TRASH).premultiply(p.root); return; }
      if (l.state === 'held') { v.set(0, -TOOL - 0.05, 0).applyMatrix4(M[B.tool]).applyMatrix4(inv); l.x = l.fx = v.x; l.y = l.fy = Math.max(0, v.y - 0.1); l.z = l.fz = v.z; }
      if (l.state === 'flies') { // into the bag
        const u = Math.min(1, l.t / 0.55), cart = p.role === 'trolley'; v.set(0, cart ? 1.1 : -0.1, cart ? -0.28 : 0).applyMatrix4(M[cart ? B.cart : B.carry]).applyMatrix4(inv);
        l.x = l.fx + (v.x - l.fx) * u; l.y = l.fy + (v.y - l.fy) * u + 2.2 * u * (1 - u); l.z = l.fz + (v.z - l.fz) * u; k = 1 - 0.55 * u * u; spin = u * 7;
        if (u >= 1) { l.state = 'gone'; l.t = -rnd.r(2.5, 9); m.copy(NIL); return; }
      }
      local(m, l.x, l.y + (l.state === 'lies' ? 0.01 : 0), l.z, spin, l.r, 0, TRASH * k).premultiply(p.root);
    });
  };
}

/** The cleaner who pushes a loaded trolley to and fro across the road, at the marked crossing. root() = the trolley. */
function crosser(p: Person, root: () => THREE.Object3D | undefined, shade: (i: number, m: THREE.Matrix4) => void, shadeAt: number) {
  const M = p.bones.map(b => b.matrixWorld), T = new THREE.Matrix4(), G = new THREE.Matrix4(), was = new THREE.Vector3(NaN); let step = 0, gait = 0;
  return (_time: number, dt: number) => {
    const o = root(); if (!o) return; const v = Number.isNaN(was.x) || dt <= 0 ? 0 : was.distanceTo(o.position) / dt; was.copy(o.position); gait += (Math.min(1, v / 1.5) - gait) * Math.min(1, dt * 6); step += dt * Math.min(11, 2 + v * 1.9);
    const sw = Math.sin(step) * 0.55 * gait, body = local(G, 0, 0, -1.95, 0, 0, 0, SCALE).premultiply(T.makeRotationY(o.rotation.y).setPosition(o.position)), A = new THREE.Matrix4();
    const set = (i: number, parent: THREE.Matrix4, x: number, y: number, z: number, rx: number, ry = 0) => M[i].multiplyMatrices(parent, local(A, x, y, z, rx, ry));
    set(B.torso, body, 0, HIP + Math.abs(Math.cos(step)) * 0.05 * gait, 0, 0.22); set(B.head, M[B.torso], 0, 0.55, 0, -0.15, Math.sin(step * 0.21) * 0.6); set(B.armL, M[B.torso], 0.27, SHOULDER, 0, -1.25); set(B.armR, M[B.torso], -0.27, SHOULDER, 0, -1.25); set(B.legL, body, 0.13, HIP, 0, sw); set(B.legR, body, -0.13, HIP, 0, -sw);
    shade(shadeAt, local(A, 0, 0.03, -1.95, 0, 0, 0, 1.6).premultiply(T));
  };
}

/** A narrow service deck beside a raised road, so that nobody walks on air. */
function deck(k: Kit, p: Spot, w: number, d: number) {
  const { b } = k; b.at(p.x, p.y, p.z, p.ry, () => {
    b.box(0, -0.24, 0, w, 0.22, d + 0.5, C.steel, { b: 0 }); b.box(0, -0.25, d / 2 + 0.26, w, 0.24, 0.06, C.mustard, { b: 0 });
    for (const y of [0.55, 1.05]) b.box(0, y, -d / 2 - 0.2, w, 0.07, 0.07, C.plum, { b: 0 }); for (let i = 0, n = Math.max(2, Math.round(w / 1.8)); i <= n; i++) b.box(-w / 2 + 0.05 + i * (w - 0.1) / n, -0.05, -d / 2 - 0.2, 0.07, 1.15, 0.07, C.plum, { b: 0 });
  });
  if (p.y > 0.4) b.at(p.x, 0, p.z, p.ry, () => { for (const x of [-w / 2 + 0.4, w / 2 - 0.4]) { b.cyl(x, 0, -0.1, 0.16, 0.16, p.y - 0.2, C.steel, 6); b.cyl(x, 0, -0.1, 0.36, 0.3, 0.16, C.plum, 8); } });
}

/** People for the whole lap. At most seven draw calls: six groups of figures and one layer of shadows. */
export function staff(kit: Kit, o: { cleaners?: number; customers?: number } = {}): void {
  const nc = o.cleaners ?? 5, nu = o.customers ?? 8, total = nc + nu + (nu > 0 ? 1 : 0); if (total < 1) return;
  const { track, place } = kit, rnd = seeded(track.def.id + kit.rnd()), L = track.length, people: Person[] = [];
  const flat = (s: number, w: number) => { const y = track.at(s).y; return Math.abs(track.at(s - w / 2).y - y) < 0.04 && Math.abs(track.at(s + w / 2).y - y) < 0.04; };
  // Cleaners work where the player looks straight at them: after the start, before the boxes and on the outside of bends. The others fill the gaps.
  const bends: { s: number; side: number }[] = [], posts: { s: number; side: number }[] = [];
  for (let s = 30, on = 0; s < L - 30; s += 3) { const q = track.at(s + 6).k, d = Math.abs(q) > 1 / 48 ? Math.sign(q) : 0; if (d && d !== on) bends.push({ s: s + 16, side: -d }); on = d; }
  posts.push({ s: 26, side: rnd() < 0.5 ? 1 : -1 }); bends.forEach((q, i) => { posts.push(q); const u = track.def.boxes[i]; if (u !== undefined) posts.push({ s: u * L - 10, side: i % 2 ? 1 : -1 }); });
  const seat = (role: Role, s0: number, first: number, reach: number) => {
    const clean = role === 'cleaner' || role === 'trolley', i = people.length;
    for (const k of [1, 0.82, 0.64]) { const w = (clean ? 9.4 : 5) * k, d = role === 'trolley' ? 3 : 2.2;
      for (let j = 0; j < 12; j++) { const s = s0 + (j % 2 ? 1 : -1) * Math.ceil(j / 2) * reach; if (!flat(s, w)) continue;
        const spot = place.beside(s, first, w, d, 0.4, clean ? 2 : 1) ?? (clean && j < 6 ? null : place.beside(s, -first, w, d, 0.4, 1)); if (!spot) continue;
        const id = people.length, half = w / 2 - 0.55, lane = role === 'trolley' ? 0.45 : 0, y = spot.y + (clean ? LIFT : 0);
        people.push({ role, spot, w, d, id, bones: [], root: new THREE.Matrix4().makeRotationY(spot.ry).setPosition(spot.x, y, spot.z),
          litter: clean ? LITTERS.map((_, q) => ({ x: (q - 2) / 2 * half * 0.9, y: 0, z: lane + rnd.r(-0.1, 0.2), r: rnd() * 6, state: q % 2 ? 'gone' : 'lies', t: q % 2 ? -rnd.r(3, 9) : 0, fx: 0, fy: 0, fz: 0 })) : [] });
        if (spot.y > 0.03 && !place.storeys) deck(kit, spot, w, d); // in a building with storeys the placer only gives spots on a floor
        if (clean) kit.b.at(spot.x, spot.y, spot.z, spot.ry, () => { // a low stage with a striped edge, and the folding sign
          kit.b.box(0, 0, 0, w, LIFT, d, 0x6d5a94, { b: 0 }); const n = Math.round(w / 0.9); for (let e = 0; e < n; e++) kit.b.box(-w / 2 + (e + 0.5) * w / n, 0.06, d / 2 + 0.02, w / n, LIFT - 0.06, 0.06, e % 2 ? C.plum : LIME, { b: 0, k: 1.3 });
          const q = (i % 2 ? 1 : -1) * (w / 2 - 0.5), [big, small] = i % 2 ? ['HALT? JA.', 'nymoppat'] : ['NYSTÄDAT', 'tyvärr'];
          const r = kit.a.rect('wet' + big, 192, 176, (c, W, H) => { c.fillStyle = css(C.mustard); c.fillRect(-2, -2, W + 4, H + 4); c.strokeStyle = c.fillStyle = css(C.plum); c.lineWidth = 9; rr(c, 9, 9, W - 18, H - 18, 18); c.stroke(); fitText(c, big, W / 2, H * 0.4, W - 40, 62); fitText(c, small, W / 2, H * 0.73, W - 50, 40); });
          for (const e of [-1, 1]) kit.b.box(q, LIFT, -d / 2 + 0.45 + e * 0.2, 1.4, 2, 0.07, C.mustard, { b: 0, rx: -e * 0.12 }); kit.b.sign(q, LIFT + 1.3, -d / 2 + 0.69, 1.3, 1.19, r, { rx: -0.12 });
        });
        return true;
      } }
    return false;
  };
  let got = 0; for (const [i, q] of posts.entries()) { if (got >= nc) break; if (people.some(p => Math.abs(track.delta(p.spot.s, q.s)) < L / 14)) continue; if (seat(i % 2 ? 'trolley' : 'cleaner', q.s, q.side, 4)) got++; }
  for (let i = 0, n = total - nc; i < n; i++) seat(i === 3 ? 'staff' : (['bags', 'map', 'carton'] as const)[i % 3], (i + 0.5) / n * L, rnd() < 0.5 ? 1 : -1, L / n / 14);
  const walkers = new Map<Person, () => THREE.Object3D | undefined>(), moving = track.def.features.filter(f => f.kind === 'mover');
  moving.forEach((f, i) => { if (f.look !== 'trolley') return; const c = track.at(f.u * L), p: Person = { role: 'cleaner', spot: { x: c.x, y: c.y, z: c.z, ry: 0, s: f.u * L, side: 0 }, w: f.amp * c.w * 2 + 4, d: 2, id: people.length, bones: [], litter: [], root: new THREE.Matrix4() };
    people.push(p); walkers.set(p, () => kit.group.children.filter(o => (o as THREE.Group).isGroup)[i]); }); // the moving things are the first groups in the world, in the order of the features
  if (!people.length) return;

  const mat = new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0x1c1420 }), disc = glowDisc(), eye = new THREE.Vector3(); let seen = -9, clock = 0;
  const shades = people.length + people.filter(p => p.role === 'trolley').length;
  const shadow = new THREE.InstancedMesh(new THREE.PlaneGeometry(1.3, 1.3).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: disc, color: 0x000000, transparent: true, opacity: 0.45, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 }), shades);
  shadow.frustumCulled = false; shadow.renderOrder = 5; shadow.geometry.addEventListener('dispose', () => { shadow.dispose(); disc.dispose(); });
  const cam = () => (clock - seen < 0.3 ? eye : null), acts: ((t: number, dt: number) => void)[] = []; let shadeAt = 0;
  const groups = Math.min(6, people.length), crowd: THREE.SkinnedMesh[] = []; kit.group.add(shadow);
  for (let q = 0; q < groups; q++) {
    const crew = people.slice(Math.floor(q * people.length / groups), Math.floor((q + 1) * people.length / groups)), b = new Builder(null as unknown as Atlas, 0, false), skin: number[] = [], bones: THREE.Bone[] = [];
    const n = () => b.solid.get('0')?.n ?? 0, part = (bone: number, draw: (b: Builder) => void) => { const a = n(); draw(b); for (let i = a; i < n(); i++) skin.push(bone, 0, 0, 0); };
    for (const p of crew) {
      const at = bones.length; for (let i = 0; i < BONES + p.litter.length; i++) { const x = new THREE.Bone(); x.matrixAutoUpdate = x.matrixWorldAutoUpdate = false; x.matrixWorld.copy(NIL); bones.push(x); p.bones.push(x); }
      figure(p.role, rnd, (bone, draw) => { if (!walkers.has(p) || bone < B.tool) part(at + bone, draw); }); p.litter.forEach((_, i) => part(at + BONES + i, LITTERS[i]));
      const to = walkers.get(p), shade = (i: number, m: THREE.Matrix4) => shadow.setMatrixAt(i, m); shadow.setMatrixAt(shadeAt, NIL); acts.push(to ? crosser(p, to, shade, shadeAt) : behave(p, track.def.id + p.id, cam, shade, shadeAt)); shadeAt += p.role === 'trolley' ? 2 : 1;
    }
    const g = b.solid.get('0')!.build(); g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(skin, 4)); g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(skin.map((_, i) => (i % 4 ? 0 : 1)), 4));
    const mesh = new THREE.SkinnedMesh(g, mat), sk = new THREE.Skeleton(bones, bones.map(() => new THREE.Matrix4())); mesh.bind(sk, new THREE.Matrix4());
    const box = new THREE.Box3(); for (const p of crew) box.expandByPoint(P.set(p.spot.x, p.spot.y + 1.2, p.spot.z)); mesh.boundingSphere = box.getBoundingSphere(new THREE.Sphere()); mesh.boundingSphere.radius += Math.max(6, ...crew.map(p => p.w / 2 + 2)); // figures move, the sphere does not
    g.addEventListener('dispose', () => sk.dispose()); kit.group.add(mesh); crowd.push(mesh);
  }
  shadow.onBeforeRender = (_r, _s, c) => { eye.setFromMatrixPosition(c.matrixWorld); seen = clock; }; // never culled, so it always knows where the camera is
  const tick = (_time: number, dt: number) => { clock += dt; for (const f of acts) f(clock, dt); shadow.instanceMatrix.needsUpdate = true; const e = cam(); for (const m of crowd) { const q = m.boundingSphere!; m.visible = !e || e.distanceTo(q.center) - q.radius < 46; } };
  for (let i = 0; i < 40; i++) tick(0, 0.1); // already at work when the race begins
  kit.tick.push(tick);
}
