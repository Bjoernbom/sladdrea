/** A picture of the podium and the prizes for the family chat. */
type Top = { name: string; points: number; portrait?: string; color: string };
const W = 1080, H = 1350, FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

const load = (src: string) => new Promise<HTMLImageElement | null>(ok => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = src; });

async function draw(top: Top[], prizes: { title: string; name: string; why: string }[]) {
  const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d')!;
  const text = (s: string, x: number, y: number, size: number, color: string, align: CanvasTextAlign = 'center', max = W - 120) => {
    g.fillStyle = color; g.textAlign = align; g.font = `900 ${size}px ${FONT}`; g.fillText(s, x, y, max);
  };
  g.fillStyle = '#3B1B4A'; g.fillRect(0, 0, W, H);
  g.fillStyle = '#4A2459'; for (let y = 0; y < H; y += 90) for (let x = (y / 90) % 2 ? 90 : 0; x < W; x += 180) g.fillRect(x, y, 90, 90);
  text('SLADDREA', W / 2, 120, 96, '#FF5A36'); text('Turneringen på Stora Lagom är avgjord', W / 2, 172, 34, '#FFF4E0');
  const faces = await Promise.all(top.map(t => (t.portrait ? load(t.portrait) : null)));
  [1, 0, 2].forEach((n, i) => {
    const t = top[n]; if (!t) return;
    const w = 290, x = 90 + i * 305, h = [250, 175, 125][n], y = 720 - h;
    g.fillStyle = '#FFF4E0'; g.fillRect(x, y, w, h);
    g.fillStyle = t.color; g.beginPath(); g.arc(x + w / 2, y - 150, 92, 0, 7); g.fill();
    const f = faces[n]; if (f) { g.save(); g.beginPath(); g.arc(x + w / 2, y - 150, 88, 0, 7); g.clip(); g.drawImage(f, x + w / 2 - 88, y - 238, 176, 176); g.restore(); }
    text(t.name, x + w / 2, y - 18, 40, '#FFF4E0', 'center', w);
    text(String(n + 1), x + w / 2, y + 78, 76, '#3B1B4A'); text(`${t.points} p`, x + w / 2, y + 114, 30, '#6A3B80');
  });
  const rows = prizes.slice(0, 8), step = Math.min(66, 500 / Math.max(1, rows.length));
  if (rows.length) text('Kvällens priser', W / 2, 785, 44, '#3ED6A8');
  rows.forEach((p, i) => { const y = 838 + i * step; text(p.title, 70, y, 32, '#F2B632', 'left', 480); text(p.name, W - 70, y, 32, '#FFF4E0', 'right', 420); });
  text(location.host + location.pathname, W / 2, H - 30, 26, '#E2C6DD');
  return new Promise<Blob | null>(ok => c.toBlob(ok, 'image/png'));
}

let busy = false;
/** Returns a line to show, or nothing when the phone's own share sheet did the talking. A second tap while it works is ignored. */
export async function sharePodium(...a: Parameters<typeof share>) { if (busy) return; busy = true; try { return await share(...a); } finally { busy = false; } }
async function share(top: Top[], prizes: { title: string; name: string; why: string }[]): Promise<string | undefined> {
  const blob = await draw(top, prizes).catch(() => null); if (!blob) return 'Bilden gick inte att göra. Ta en skärmbild i stället.';
  const file = new File([blob], 'sladdrea.png', { type: 'image/png' });
  if (navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file], title: 'Sladdrea' }); return; } catch (e) { if (['AbortError', 'InvalidStateError'].includes((e as Error).name)) return; }
  }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'sladdrea.png'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 10000);
  return 'Bilden är sparad. Skicka den i släktchatten.';
}
