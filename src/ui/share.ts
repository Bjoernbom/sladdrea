import { KIOSK, WALKER, carHome } from './store';

/** A picture of the podium outside the tills and the prizes for the family chat. */
type Top = { name: string; points: number; portrait?: string; color: string };
const W = 1080, FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

const load = (src: string) => new Promise<HTMLImageElement | null>(ok => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = src; });

/** The drawings reach outside their own box; a picture does not, so give it a wider one. */
const PAD = 50, roomy = (svg: string) => svg.replace(/width="(\d+)" height="(\d+)" viewBox="[^"]*"/, (_, w, h) => `width="${(+w + 2 * PAD) * 3}" height="${(+h + 2 * PAD) * 3}" viewBox="${-PAD} ${-PAD} ${+w + 2 * PAD} ${+h + 2 * PAD}"`);

async function draw(top: Top[], fetched: number, prizes: { title: string; name: string; why: string }[]) {
  const H = Math.min(1350, Math.max(1080, 960 + Math.min(8, prizes.length) * 88));
  const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d')!;
  const text = (s: string, x: number, y: number, size: number, color: string, align: CanvasTextAlign = 'center', max = W - 120) => {
    g.fillStyle = color; g.textAlign = align; g.font = `900 ${size}px ${FONT}`; g.fillText(s, x, y, max);
  };
  g.fillStyle = '#3B1B4A'; g.fillRect(0, 0, W, H);
  // evening outside the store: the lit wall behind, the car park in front
  const FLOOR = 738;
  g.fillStyle = '#54306A'; g.fillRect(0, 200, W, H); g.fillStyle = '#2B7F6C'; g.fillRect(0, 300, W, H); g.fillStyle = '#FFF4E0'; g.fillRect(0, 288, W, 12);
  g.fillStyle = '#246C5C'; for (let x = 0; x < W; x += 54) g.fillRect(x, 300, 5, FLOOR - 300);
  g.fillStyle = '#241030'; g.fillRect(0, FLOOR - 14, W, H); g.fillStyle = '#FFF4E0'; for (let x = 24; x < W; x += 172) g.fillRect(x, FLOOR - 14, 6, 26);
  text('SLADDREA', W / 2, 104, 92, '#FF5A36'); text('Turneringen på Stora Lagom är avgjord', W / 2, 152, 32, '#FFF4E0');
  // first on the car home, second at the kiosk, third with the cart
  const spots = [{ svg: carHome(fetched), x: 540, w: 330, h: 258, up: 92, n: .745 }, { svg: KIOSK, x: 172, w: 260, h: 250, up: 18, n: .745 }, { svg: WALKER, x: 900, w: 260, h: 195, up: 18, n: .5 }];
  const [faces, props] = await Promise.all([Promise.all(top.map(q => (q.portrait ? load(q.portrait) : null))), Promise.all(spots.map(q => load('data:image/svg+xml,' + encodeURIComponent(roomy(q.svg)))))]);
  [1, 2, 0].forEach(n => {
    const q = top[n], s = spots[n], prop = props[n], f = faces[n]; if (!q) return;
    const y = FLOOR - s.h, name = y - s.up, cy = name - (128), k = s.w / Number(/width="(\d+)"/.exec(s.svg)![1]);
    if (prop) g.drawImage(prop, s.x - s.w / 2 - PAD * k, y - PAD * k, s.w + 2 * PAD * k, s.h + 2 * PAD * k);
    g.fillStyle = q.color; g.beginPath(); g.arc(s.x, cy, 86, 0, 7); g.fill();
    if (f) { g.save(); g.beginPath(); g.arc(s.x, cy, 80, 0, 7); g.clip(); g.drawImage(f, s.x - 80, cy - 80, 160, 160); g.restore(); }
    g.lineWidth = 9; g.lineJoin = 'round'; g.strokeStyle = '#241030'; g.textAlign = 'center'; g.font = `900 40px ${FONT}`; g.strokeText(q.name, s.x, name, 300);
    text(q.name, s.x, name, 40, '#FFF4E0', 'center', 300);
    text(String(n + 1), s.x, y + s.h * s.n + 14, n ? 50 : 62, '#3B1B4A'); text(`${q.points} p`, s.x, y + s.h * s.n + 42, 28, '#3B1B4A');
  });
  const rows = prizes.slice(0, 8), step = Math.min(88, 470 / Math.max(1, rows.length));
  if (rows.length) text('Kvällens priser', W / 2, 815, 44, '#3ED6A8');
  rows.forEach((p, i) => { const y = 870 + i * step; text(p.title, 70, y, 32, '#F2B632', 'left', 480); text(p.name, W - 70, y, 32, '#FFF4E0', 'right', 420); });
  text(location.host + location.pathname, W / 2, H - 30, 26, '#E2C6DD');
  return new Promise<Blob | null>(ok => c.toBlob(ok, 'image/png'));
}

let busy = false;
/** Returns a line to show, or nothing when the phone's own share sheet did the talking. A second tap while it works is ignored. */
export async function sharePodium(...a: Parameters<typeof share>) { if (busy) return; busy = true; try { return await share(...a); } finally { busy = false; } }
async function share(top: Top[], fetched: number, prizes: { title: string; name: string; why: string }[]): Promise<string | undefined> {
  const blob = await draw(top, fetched, prizes).catch(() => null); if (!blob) return 'Bilden gick inte att göra. Ta en skärmbild i stället.';
  const file = new File([blob], 'sladdrea.png', { type: 'image/png' });
  if (navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file], title: 'Sladdrea' }); return; } catch (e) { if (['AbortError', 'InvalidStateError'].includes((e as Error).name)) return; }
  }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'sladdrea.png'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 10000);
  return 'Bilden är sparad. Skicka den i släktchatten.';
}
