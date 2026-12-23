// Join from a network where a direct browser to browser path is impossible (strict NAT, mobile network, firewall).
// Usage: node tools/blocked.mjs <address> [ws|p2p|auto]
import { chromium } from 'playwright'; import { chrome } from './chrome.mjs';
const net = process.argv[3] ?? 'ws', url = `${process.argv[2]}?${net === 'auto' ? 'a=1' : `net=${net}`}`; // auto = as players get it
const browser = await chromium.launch({ ...chrome });
try {
  const phone = async () => {
    const c = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
    await c.addInitScript(() => {
      const Real = window.RTCPeerConnection;
      window.RTCPeerConnection = class extends Real { constructor(o) { super({ ...o, iceTransportPolicy: 'relay' }); } };
    });
    await c.addInitScript(() => { localStorage.getItem('sladdrea.profil') || localStorage.setItem('sladdrea.profil', JSON.stringify({ name: 'Test' })); });
    return c.newPage();
  };
  const A = await phone(), B = await phone();
  await A.goto(url); await A.getByRole('button', { name: /skapa rum/i }).click();
  await A.waitForFunction(() => window.__sladd.state.lobby, null, { timeout: 15000 });
  const code = await A.evaluate(() => window.__sladd.state.lobby.code);
  await B.goto(`${url}&rum=${code}`);
  const t = Date.now(); await B.getByRole('button', { name: /gå med/i }).click();
  const joined = B.waitForFunction(() => window.__sladd.state.lobby?.players.length === 2, null, { timeout: 20000 }).then(() => 'gick med');
  const error = B.getByText(/för lång tid|Ingen kontakt|Hittar inget/).waitFor({ timeout: 20000 }).then(async () => 'FEL: ' + await B.getByText(/för lång tid|Ingen kontakt|Hittar inget/).innerText());
  const said = await Promise.any([joined, error]);
  console.log(`${said} efter ${((Date.now() - t) / 1000).toFixed(1)} s`);
  if (said !== 'gick med') process.exitCode = 1;
} finally { await browser.close(); }
