// Contact sheets of all drivers, for looking at. Bundled and run by tools/sheet.mjs.
import * as THREE from 'three';
import { charPortrait, createKartView } from '../src/render/karts';
import { CHAR_COLOR, CHAR_NAME } from '../src/render/icons';
import type { CharId, KartVisual } from '../src/shared/types';
const ids = Object.keys(CHAR_NAME) as CharId[], r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
const vis = (o: Partial<KartVisual>) => ({ x: 0, y: 0, z: 0, h: 0, speed: 0, steer: 0, drift: 0, level: 0, boost: 0, rush: false, spin: 0, air: false, trick: false, slope: 0, item: null, shield: false, goods: [], slowed: false, ...o }) as unknown as KartVisual;
const w = window as any;
w.faces = (size: number, only?: CharId[]) => { document.body.innerHTML = '<div style="display:grid;grid-template-columns:repeat(5,1fr);gap:6px">' + (only ?? ids).map(c => `<div style="background:color-mix(in srgb,${CHAR_COLOR[c]} 45%,#FFF4E0)"><img style="width:100%;display:block" src="${charPortrait(r, c, size)}"><b>${CHAR_NAME[c]}</b></div>`).join('') + '</div>'; };
w.carts = (W: number, H: number, cam: number[], look: number[], cols: number, only: CharId[] | undefined, o: Partial<KartVisual>, dx = 2.3, dz = 3.4) => {
  document.body.innerHTML = ''; document.body.append(r.domElement); r.setSize(W, H);
  const s = new THREE.Scene(); s.background = new THREE.Color(0xe9dfd2); s.add(new THREE.HemisphereLight(0xfff6ea, 0xb79ad0, 2.2)); const d = new THREE.DirectionalLight(0xffffff, 1.8); d.position.set(3, 6, cam[2] > 0 ? 4 : -4); s.add(d);
  const list = only ?? ids, tri: Record<string, number> = {};
  list.forEach((c, i) => { const k = createKartView(c), v = vis({ ...o, x: ((cols - 1) / 2 - i % cols) * dx * (cam[2] > 0 ? -1 : 1), z: Math.floor(i / cols) * dz * (cam[2] > 0 ? -1 : 1) }); for (let t = 0; t < 90; t++) k.update(v, 1 / 60, t / 60 + i); s.add(k.root);
    k.root.traverse(m => { if (m instanceof THREE.SkinnedMesh) tri[c] = m.geometry.index!.count / 3; }); });
  const c = new THREE.PerspectiveCamera(30, W / H, 0.1, 100); c.position.set(cam[0], cam[1], cam[2]); c.lookAt(look[0], look[1], look[2]); r.render(s, c); return tri;
};
