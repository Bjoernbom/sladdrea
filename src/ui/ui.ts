import './style.css';
import qrcode from 'qrcode-generator';
import type { CharId, CupInfo, GoodId, HudState, LobbyState, PlayerInfo, ResultRow, TrackDef } from '../shared/types';
import { CHAR_BLURB, CHAR_COLOR, CHAR_NAME, CHAR_SHORT, GOOD_ICON, GOOD_NAME } from '../render/icons';
import { STATS, STAT_NAME, type Stats } from '../sim/stats';
import { TRACKS } from '../tracks/index';
import { ARC, CART, ICON, LOGO } from './art';
import { art, button, cleanName, el, fmtTime, ordinal, store, toggle } from './dom';
import { updateFaces } from './faces';

export interface UiActions {
  create(): void; join(code: string): void; solo(trackId: string | null, bots: boolean): void; next(): void; tournament(on: boolean): void; // no track = a tournament
  profile(name: string, char: CharId): void;
  vote(trackId: string | null): void; fillBots(on: boolean): void; start(): void; leave(): void; backToLobby(): void;
  mute(on: boolean): void; pause(on: boolean): void;
}

const CHARS = Object.keys(CHAR_NAME) as CharId[];
const LEVEL = ['', 'GNISSEL', 'SLADD', 'SUPERREA'];
const NS = 'http://www.w3.org/2000/svg';
const isChar = (c: unknown): c is CharId => CHARS.includes(c as CharId);
const cleanCode = (s: string) => (/[?&]rum=([a-z]+)/i.exec(s)?.[1] ?? s).toUpperCase().replace(/[^A-HJ-NP-Z]/g, '').slice(0, 4);

export class Ui {
  profile: { name: string; char: CharId };
  private screen = el('div', 'screen-host');
  private hudEl = el('div', 'hud');
  private over = el('div', 'over');
  private portraits: Partial<Record<CharId, string>> = {};
  private maps: Record<string, string> = {};
  private isMuted = store.get('ljud') === 'av';
  private inRoom = false;
  private lastSolo: { track: string | null; bots: boolean } = { track: null, bots: true };
  private live: { lobby?: ReturnType<Ui['buildLobby']>; key?: string } = {};
  private h = this.buildHud();
  private toastTimer = 0; private bannerTimer = 0; private introTimer = 0; private countTimer = 0; private noteTimer = 0;
  private modal: HTMLElement | null = null;

  constructor(private root: HTMLElement, private a: UiActions) {
    let p: { name?: unknown; char?: unknown } = {};
    try { p = JSON.parse(store.get('profil') ?? '{}') ?? {}; } catch { /* start fresh */ }
    this.profile = { name: cleanName(p.name), char: isChar(p.char) ? p.char : CHARS[Math.floor(Math.random() * CHARS.length)] };
    if (p.char && !isChar(p.char)) { // saved before the family moved in: drop a name borrowed from a driver who is gone
      if (/^(Farmor Gull|Lager-Lasse|Algot|Kock-Kajsa|Soff-Sigge|Inredar-Iris|Korv|Bebis-Bosse)$/.test(this.profile.name)) this.profile.name = '';
      this.saveProfile(false);
    }
    // Before names were required, an empty one was filled in with the driver's. Ask those players once.
    if (!store.get('namn') && this.profile.name === CHAR_SHORT[this.profile.char]) { this.profile.name = ''; this.saveProfile(false); }
    root.classList.add('sladdrea');
    root.append(this.h.dark, this.hudEl, this.over, this.screen);
    window.addEventListener('keydown', e => {
      if (e.code === 'Escape' && !e.repeat && this.hudEl.classList.contains('on')) this.pause(!this.modal);
    });
    if (this.isMuted) queueMicrotask(() => a.mute(true)); // remembered from last time
  }

  // ---------- shared bits ----------

  setPortraits(p: Record<CharId, string>) {
    this.portraits = p;
    this.root.querySelectorAll<HTMLElement>('[data-char]').forEach(e => this.fillPortrait(e));
  }

  setTrackMaps(m: Record<string, string>) {
    this.maps = m;
    this.root.querySelectorAll<HTMLElement>('[data-map]').forEach(e => this.fillMap(e));
  }

  private portrait(char: CharId, cls = '') {
    const e = el('span', `portrait ${cls}`);
    e.dataset.char = isChar(char) ? char : CHARS[0];
    this.fillPortrait(e);
    return e;
  }

  private fillPortrait(e: HTMLElement) {
    const c = e.dataset.char as CharId, src = this.portraits[c];
    e.style.setProperty('--c', CHAR_COLOR[c]);
    if (!src) { e.textContent = CHAR_NAME[c][0]; return; }
    const img = el('img'); img.src = src; img.alt = ''; img.draggable = false;
    e.replaceChildren(img);
  }

  private map(id: string) {
    const e = el('span', 'map'); e.dataset.map = id; this.fillMap(e); return e;
  }

  private fillMap(e: HTMLElement) {
    const m = this.maps[e.dataset.map!];
    if (!m) return;
    if (m.trimStart().startsWith('<')) { e.innerHTML = m; return; } // our own generated svg
    const img = el('img'); img.src = m; img.alt = ''; img.draggable = false; e.replaceChildren(img);
  }

  private muteButton() {
    const b = button('icon-btn mute', () => {
      this.isMuted = !this.isMuted; store.set('ljud', this.isMuted ? 'av' : 'på');
      this.a.mute(this.isMuted);
      this.root.querySelectorAll<HTMLElement>('.mute').forEach(x => this.paintMute(x));
      b.blur();
    });
    this.paintMute(b);
    return b;
  }

  private paintMute(b: HTMLElement) {
    b.replaceChildren(art('', this.isMuted ? ICON.muted : ICON.sound));
    b.setAttribute('aria-label', this.isMuted ? 'Slå på ljudet' : 'Stäng av ljudet');
  }

  private show(name: string, ...kids: (Node | null)[]) {
    this.live = {};
    const s = el('div', `screen ${name}`, el('div', 'floor'), el('div', `page ${name.split(' ')[0]}-page`, ...kids));
    this.screen.replaceChildren(s);
    this.closeModal();
    if (name !== 'results') this.hudOff();
    return s;
  }

  private back(label: string, on: () => void) { return button('back-btn', on, art('', ICON.back), label); }

  private saveProfile(tell = true) {
    store.set('profil', JSON.stringify(this.profile));
    if (tell) this.a.profile(this.profile.name, this.profile.char);
  }

  // ---------- menu ----------

  menu(o: { code?: string; error?: string } = {}) {
    this.inRoom = false;
    const invite = o.code ? cleanCode(o.code) : '';
    /** Everybody races under their own name. */
    const go = (f: () => void) => () => {
      this.profile.name = cleanName(name.value).trim();
      if (!this.profile.name) {
        name.value = ''; name.classList.remove('missing'); void name.offsetWidth; name.classList.add('missing'); name.placeholder = 'Skriv ditt namn';
        error.textContent = 'Skriv ditt namn först.'; error.hidden = false; name.focus(); return;
      }
      store.set('namn', 'ja'); this.saveProfile(); (document.activeElement as HTMLElement | null)?.blur?.(); f();
    };

    const name = el('input', 'name');
    Object.assign(name, { type: 'text', value: this.profile.name, placeholder: 'Ditt namn', autocomplete: 'off', spellcheck: false, enterKeyHint: 'done' });
    name.setAttribute('aria-label', 'Ditt namn, högst 12 tecken');
    name.addEventListener('input', e => {
      if ((e as InputEvent).isComposing) return;
      const v = cleanName(name.value);
      if (v !== name.value) name.value = v;
      if (v.trim() && name.classList.contains('missing')) { name.classList.remove('missing'); error.hidden = true; }
      this.profile.name = v;
    });
    name.addEventListener('change', () => { this.profile.name = cleanName(name.value).trim(); name.value = this.profile.name; this.saveProfile(); });
    name.addEventListener('keydown', e => { if (e.key === 'Enter') name.blur(); });

    const big = el('div', 'card-face'), who = el('b', 'who'), blurb = el('span', 'blurb'), stats = el('div', 'traits');
    const picks = CHARS.map(c => {
      const b = button('pick', () => { this.profile.char = c; paint(); this.saveProfile(); }, this.portrait(c));
      b.setAttribute('role', 'radio'); b.setAttribute('aria-label', CHAR_NAME[c]);
      return b;
    });
    const paint = () => {
      const c = this.profile.char;
      big.replaceChildren(this.portrait(c, 'xl'));
      who.textContent = CHAR_NAME[c]; blurb.textContent = CHAR_BLURB[c];
      stats.replaceChildren(...(Object.keys(STAT_NAME) as (keyof Stats)[]).map(k => {
        const e = el('span', '', el('b', '', STAT_NAME[k]), el('span', 'dots', ...[1, 2, 3, 4, 5].map(i => el('i', i <= STATS[c][k] ? 'on' : ''))));
        e.setAttribute('role', 'img'); e.setAttribute('aria-label', `${STAT_NAME[k]} ${STATS[c][k]} av 5`); return e;
      }));
      picks.forEach((b, i) => b.setAttribute('aria-checked', String(CHARS[i] === c)));
    };
    paint();
    const grid = el('div', 'picks', ...picks);
    grid.setAttribute('role', 'radiogroup'); grid.setAttribute('aria-label', 'Välj förare');
    const card = el('section', 'club',
      el('header', '', el('b', '', 'KUNDKORT'), el('span', '', 'Stora Lagom')),
      el('div', 'club-row', big, el('div', 'club-text', name, who, blurb)),
      stats, grid);

    const error = el('p', 'error', o.error ?? ''); error.setAttribute('role', 'alert'); error.hidden = !o.error;
    let acts: HTMLElement;
    if (invite) {
      acts = el('div', 'acts',
        error,
        button('tag-btn', go(() => this.a.join(invite)), el('span', '', 'GÅ MED'), el('small', '', `Rum ${invite}`)),
        o.error ? button('flat-btn', () => this.menu(), 'Till startsidan') : null);
    } else {
      const code = el('input', 'code');
      Object.assign(code, { type: 'text', placeholder: 'KOD', autocomplete: 'off', autocapitalize: 'characters', spellcheck: false, enterKeyHint: 'go' });
      code.setAttribute('aria-label', 'Rumskod, fyra bokstäver');
      const join = button('craft-btn', go(() => this.a.join(cleanCode(code.value))), 'GÅ MED');
      join.disabled = true;
      code.addEventListener('input', () => { code.value = cleanCode(code.value); join.disabled = code.value.length < 4; });
      code.addEventListener('keydown', e => { if (e.key === 'Enter' && !join.disabled) join.click(); });
      acts = el('div', 'acts', error,
        button('tag-btn', go(() => this.solo()), el('span', '', 'SPELA SJÄLV')),
        el('div', 'online', button('craft-btn', go(() => this.a.create()), 'SKAPA RUM MED VÄNNER'), el('div', 'join', code, join)));
    }
    this.show(invite ? 'menu invite' : 'menu', el('div', 'logo-box', art('logo', LOGO), el('p', 'motto', 'Allt ska ut. Genom kurvan.')), card, acts, this.muteButton());
  }

  // ---------- solo ----------

  private solo() {
    this.inRoom = false;
    const bots = toggle('Datorförare', this.lastSolo.bots, v => { this.lastSolo.bots = v; });
    const go = (id: string | null) => { this.lastSolo.track = id; this.a.solo(id, this.lastSolo.bots); };
    this.show('solo',
      el('div', 'bar', this.back('Meny', () => { this.a.leave(); this.menu(); }), bots.root),
      el('h1', '', 'Kör själv'),
      button('tag-btn cup-btn', () => go(null), el('span', '', 'TURNERING'), el('small', '', 'Fyra lopp')),
      el('h2', '', 'Eller ett enda lopp'),
      el('div', 'tracks', ...TRACKS.map(t => this.trackCard(t, () => go(t.id)).root),
        this.trackCard(null, () => go(TRACKS[Math.floor(Math.random() * TRACKS.length)].id)).root));
  }

  /** Track label like a shelf sign. null = "Slumpa". */
  private trackCard(t: TrackDef | null, on: () => void) {
    const votes = el('span', 'votes');
    const level = t && el('span', 'level', ...[1, 2, 3].map(i => el('i', i <= t.difficulty ? 'on' : '')));
    if (level) { level.setAttribute('role', 'img'); level.setAttribute('aria-label', `Svårighet ${t!.difficulty} av 3`); }
    const root = button(`track ${t ? t.theme : 'random'}`, on,
      t ? this.map(t.id) : art('map', ICON.dice),
      el('span', 'track-text', el('b', '', t ? t.name : 'Slumpa'), el('small', '', t ? t.tagline : 'Personalen väljer.')), level, votes);
    return { root, votes };
  }

  busy(text: string) {
    const p = el('p', '', text); p.setAttribute('role', 'status');
    this.show('busy', art('cart', CART), p, button('flat-btn', () => { this.a.leave(); this.menu(); }, 'Avbryt'));
  }

  /** Stays on top of everything until it is cleared: somebody lost the connection. */
  private pill: HTMLElement | null = null;
  status(text: string | null) {
    if (!text) { this.pill?.remove(); this.pill = null; return; }
    if (!this.pill) { this.pill = el('p', 'link-status'); this.pill.setAttribute('role', 'status'); this.root.append(this.pill); }
    this.pill.textContent = text;
  }

  // ---------- lobby ----------

  lobby(s: LobbyState, me: string) {
    this.inRoom = true;
    if (!this.live.lobby || this.live.key !== s.code) {
      const l = this.buildLobby(s.code);
      this.show('lobby', ...l.parts);
      this.live = { lobby: l, key: s.code };
    }
    this.live.lobby!.update(s, me);
  }

  private buildLobby(code: string) {
    const link = `${location.origin}${location.pathname}?rum=${encodeURIComponent(code)}`;
    const qr = qrcode(0, 'M'); qr.addData(link); qr.make();
    const n = qr.getModuleCount();
    let d = '';
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (qr.isDark(y, x)) d += `M${x} ${y}h1v1h-1z`;
    const qrSvg = `<svg viewBox="-3 -3 ${n + 6} ${n + 6}" shape-rendering="crispEdges"><path fill="#FFF" d="M-3-3h${n + 6}v${n + 6}H-3z"/><path fill="#241030" d="${d}"/></svg>`;
    const qrBtn = button('qr', () => {
      const m = this.openModal('qr-big', art('', qrSvg), el('b', 'big-code', code), el('p', '', 'Skanna med kameran.'));
      m.addEventListener('click', () => this.closeModal());
    }, art('', qrSvg));
    qrBtn.setAttribute('aria-label', 'Visa QR-koden stort');
    const codeEl = el('b', 'big-code', code); codeEl.setAttribute('aria-label', `Rumskod ${[...code].join(' ')}`);
    const ticket = el('section', 'ticket', el('div', 'ticket-text', el('small', '', 'Rumskod'), codeEl,
      button('tag-btn small', () => this.share(link), art('', ICON.share), el('span', '', 'DELA'))), qrBtn);

    const count = el('span'), players = el('ul', 'players'), notice = el('p', 'notice', 'Ett lopp pågår just nu. Du är med i nästa.');
    const bots = toggle('Datorförare', true, v => this.a.fillBots(v)), cup = toggle('Turnering', true, v => this.a.tournament(v));
    const startText = el('span', '', 'KÖR'), startInfo = el('small');
    const start = button('tag-btn go', () => this.a.start(), startText, startInfo);
    const wait = el('p', 'wait');
    let mine: string | null = null;
    const vote = (id: string | null) => { if (id !== mine) this.a.vote(id); };
    const cards = new Map<string | null, ReturnType<Ui['trackCard']>>();
    cards.set(null, this.trackCard(null, () => vote(null)));   // first: it is what you get without a choice, and must be in view
    for (const t of TRACKS) cards.set(t.id, this.trackCard(t, () => vote(t.id)));

    const parts = [
      el('div', 'bar', this.back('Lämna', () => { this.a.leave(); this.menu(); }), this.muteButton()),
      ticket,
      el('section', 'crowd', el('h2', '', 'I kön', count), players),
      el('section', 'voting', el('h2', '', 'Rösta på bana'), el('div', 'tracks', ...[...cards.values()].map(c => c.root))),
      el('div', 'dock', notice, el('div', 'switches', cup.root, bots.root), start, wait),
    ];
    let seen = '';
    const update = (s: LobbyState, me: string) => {
      const json = JSON.stringify([s, me]);
      if (json === seen) return; // buttons are never rebuilt under a finger
      seen = json;
      const host = s.players.find(p => p.host), isHost = host?.id === me, humans = s.players.filter(p => !p.bot);
      mine = s.players.find(p => p.id === me)?.vote ?? null;
      count.textContent = `${humans.length} av 8`;
      players.replaceChildren(...s.players.map(p => this.playerRow(p, me)));
      for (const [id, c] of cards) {
        const v = humans.filter(p => (cards.has(p.vote) ? p.vote : null) === id);
        c.votes.replaceChildren(...v.map(p => this.portrait(p.char, 'xs')));
        c.root.classList.toggle('mine', id === mine);
        c.root.setAttribute('aria-pressed', String(id === mine));
      }
      notice.hidden = !s.racing;
      cup.root.hidden = bots.root.hidden = start.hidden = !isHost || s.racing;
      bots.input.checked = s.fillBots; cup.input.checked = s.tournament; cup.root.hidden ||= !!s.cup;
      startText.textContent = s.cup ? 'FORTSÄTT' : 'KÖR'; startInfo.textContent = s.cup ? `Lopp ${s.cup.no + 1} av ${s.cup.tracks.length}` : s.tournament ? 'Fyra lopp i rad' : '';
      startInfo.hidden = !startInfo.textContent;
      wait.hidden = isHost || s.racing;
      wait.textContent = `Väntar på ${cleanName(host?.name) || 'värden'}`;
    };
    return { parts, update };
  }

  private playerRow(p: PlayerInfo, me: string) {
    const li = el('li', `${p.bot || p.away ? 'bot' : ''} ${p.id === me ? 'me' : ''}`, this.portrait(p.char),
      el('b', '', cleanName(p.name)),
      el('small', '', p.bot ? 'Datorn kör' : p.away ? 'Snart tillbaka' : p.host ? `Värd, ${p.points} p` : `${p.points} p`));
    return li;
  }

  private async share(url: string) {
    if (navigator.share) {
      try { await navigator.share({ title: 'Sladdrea', text: 'Häng med på kundvagnsrace!', url }); return; }
      catch (e) { if ((e as Error).name === 'AbortError') return; }
    }
    let ok = false;
    try { await navigator.clipboard.writeText(url); ok = true; }
    catch { // plain http on the home network has no clipboard API
      const t = el('textarea'); t.value = url; t.style.cssText = 'position:fixed;opacity:0;font-size:16px';
      this.root.append(t); t.select();
      try { ok = document.execCommand('copy'); } catch { /* shown below */ }
      t.remove();
    }
    this.toast(ok ? 'Länken är kopierad. Klistra in den i chatten.' : url);
  }

  // ---------- modal ----------

  private openModal(cls: string, ...kids: Node[]) {
    this.closeModal();
    this.modal = el('div', 'modal', el('div', `sheet ${cls}`, ...kids));
    this.modal.setAttribute('role', 'dialog'); this.modal.setAttribute('aria-modal', 'true');
    this.root.append(this.modal);
    const sheet = this.modal.firstElementChild as HTMLElement;
    sheet.tabIndex = -1; sheet.focus({ preventScroll: true });
    return this.modal;
  }

  private closeModal() { this.modal?.remove(); this.modal = null; }

  pause(on: boolean) {
    if (!on) { this.closeModal(); this.a.pause(false); return; }
    this.openModal('paused', el('h1', '', 'Paus'),
      el('p', '', this.inRoom ? 'De andra kör vidare utan dig.' : 'Vagnen står där du ställde den.'),
      button('tag-btn', () => this.pause(false), el('span', '', 'FORTSÄTT')),
      button('flat-btn', () => { this.closeModal(); this.a.pause(false); this.a.leave(); this.menu(); }, 'Lämna loppet'));
    this.a.pause(true);
  }

  // ---------- race ----------

  intro(t: TrackDef, cup: CupInfo | null = null) {
    this.screen.replaceChildren(); this.live = {};
    const e = el('div', 'intro', this.map(t.id), cup && el('em', '', `Lopp ${cup.no} av ${cup.races}`), el('b', '', t.name), el('span', '', t.tagline), el('small', '', `${t.laps} varv · Hämta allt på inköpslistan`));
    this.h.intro.replaceChildren(e);
    clearTimeout(this.introTimer);
    this.introTimer = window.setTimeout(() => e.remove(), 4500);
  }

  countdown(n: 3 | 2 | 1 | 0) {
    this.h.intro.replaceChildren();
    const e = el('div', `count c${n}`, el('b', '', n ? `${n}:-` : 'KÖR!'));
    this.h.count.replaceChildren(e);
    clearTimeout(this.countTimer);
    this.countTimer = window.setTimeout(() => e.remove(), 950);
  }

  private buildHud() {
    const num = el('b'), ord = el('sup'), of = el('small');
    const place = el('div', 'place', el('div', 'place-in', el('span', '', num, ord), of));
    const lap = el('b'), time = el('span'), stats = el('div', 'stats', lap, time);
    const list = el('ul', 'note'), feed = el('div', 'feed');
    const mini = el('div', 'mini');
    const pause = button('icon-btn', () => { pause.blur(); this.pause(true); }, art('', ICON.pause));
    pause.setAttribute('aria-label', 'Pausa');
    const arcArt = art('', ARC), arcText = el('b'), arc = el('div', 'arc', arcArt, arcText);
    const wrong = el('div', 'wrong', art('', ICON.turn), el('b', '', 'FEL HÅLL'), el('span', '', 'Kassan ligger åt andra hållet.'));
    const dark = el('div', 'dark'), intro = el('div', 'intro-slot'), count = el('div', 'count-slot'), banner = el('div', 'banner-slot');
    this.hudEl.append(el('div', 'hud-left', el('div', 'hud-top', place, stats), list),
      el('div', 'hud-right', el('div', 'hud-btns', this.muteButton(), pause), mini), feed, arc);
    this.over.append(wrong, intro, count, banner);
    wrong.hidden = true;
    return { num, ord, of, place, lap, time, list, feed, mini, arc, arcText, fills: [...arcArt.querySelectorAll<SVGPathElement>('.fill')],
      wrong, dark, intro, count, banner, dots: new Map<string, { e: SVGCircleElement; x: number; z: number }>(), r: 5, dotLayer: null as SVGGElement | null,
      was: {} as Record<string, unknown> };
  }

  private hudOff() { if (this.hudEl.classList.contains('on')) this.hud(false); }

  hud(on: boolean, map?: { path: string; box: string }) {
    const h = this.h;
    this.hudEl.classList.toggle('on', on);
    h.was = {}; h.wrong.hidden = true; h.dark.style.opacity = '0';
    if (!on) {
      clearTimeout(this.bannerTimer); clearTimeout(this.introTimer);
      h.intro.replaceChildren(); h.count.replaceChildren(); h.banner.replaceChildren(); h.feed.replaceChildren();
      updateFaces({ item: null, itemCount: 0, rolling: false, driftLevel: 0 });
      this.closeModal();
      return;
    }
    this.screen.replaceChildren(); this.live = {};
    h.dots.clear(); h.mini.replaceChildren(); h.dotLayer = null;
    if (!map) return;
    const s = (t: string, at: Record<string, string>) => { const e = document.createElementNS(NS, t); for (const k in at) e.setAttribute(k, at[k]); return e; };
    const b = map.box.trim().split(/[\s,]+/).map(Number), size = Math.max(b[2], b[3]) || 100;
    h.r = size * 0.05;
    const pad = h.r * 1.6;
    const svg = s('svg', { viewBox: `${b[0] - pad} ${b[1] - pad} ${b[2] + pad * 2} ${b[3] + pad * 2}` });
    h.dotLayer = s('g', {}) as SVGGElement;
    svg.append(s('path', { d: map.path, class: 'edge', 'stroke-width': String(size * 0.105) }), s('path', { d: map.path, class: 'road', 'stroke-width': String(size * 0.055) }), h.dotLayer);
    h.mini.append(svg);
  }

  updateHud(s: HudState) {
    const h = this.h, w = h.was;
    const ch = (k: string, v: unknown) => (w[k] === v ? false : ((w[k] = v), true));
    if (ch('place', s.place)) {
      h.num.textContent = String(s.place); h.ord.textContent = ordinal(s.place);
      h.place.classList.toggle('first', s.place === 1);
      h.place.classList.remove('pop'); requestAnimationFrame(() => h.place.classList.add('pop'));
    }
    if (ch('count', s.count)) h.of.textContent = `av ${s.count}`;
    if (ch('lap', s.lap * 100 + s.laps)) h.lap.textContent = `Varv ${Math.max(1, Math.min(s.lap, s.laps))}/${s.laps}`;
    if (ch('time', Math.floor(Math.max(0, s.timeMs) / 100))) h.time.textContent = fmtTime(s.timeMs);
    let key = '';
    for (const x of s.list) key += x.good + (x.got ? '1' : '0');
    if (ch('list', key)) this.paintList(s.list);
    if (ch('wrong', s.wrongWay)) h.wrong.hidden = !s.wrongWay;
    if (ch('dark', Math.round(s.dark * 50))) h.dark.style.opacity = String(Math.round(s.dark * 50) / 50);
    const drifting = s.driftLevel > 0 || s.driftCharge > 0.01;
    if (ch('arc', drifting)) h.arc.classList.toggle('on', drifting);
    if (ch('level', s.driftLevel)) { h.arc.dataset.level = String(s.driftLevel); h.arcText.textContent = LEVEL[s.driftLevel]; }
    if (ch('charge', s.driftLevel * 100 + Math.round(s.driftCharge * 50))) h.fills.forEach((f, i) => {
      const v = i < s.driftLevel ? 1 : i === s.driftLevel ? Math.min(1, s.driftCharge) : 0;
      f.style.strokeDashoffset = String(1 - v); f.style.opacity = v > 0.02 ? '1' : '0';
    });
    updateFaces(s);
    this.moveDots(s.map);
  }

  private paintList(list: { good: GoodId; got: boolean }[]) {
    this.h.list.replaceChildren(...list.map(x => {
      const li = el('li', x.got ? 'got' : '', art('good', GOOD_ICON[x.good]), el('b', '', GOOD_NAME[x.good]), art('check', ICON.tick));
      return li;
    }));
    this.h.list.classList.add('open'); clearTimeout(this.noteTimer);
    this.noteTimer = window.setTimeout(() => this.h.list.classList.remove('open'), list.some(x => x.got) ? 2400 : 9000);
  }

  private moveDots(map: HudState['map']) {
    const h = this.h;
    if (!h.dotLayer) return;
    for (const m of map) {
      let d = h.dots.get(m.id);
      if (!d) {
        const e = document.createElementNS(NS, 'circle');
        e.setAttribute('r', String(h.r * (m.me ? 1.35 : 0.95)));
        e.setAttribute('fill', CHAR_COLOR[m.char] ?? '#FFF4E0');
        e.setAttribute('stroke', m.me ? '#FF5A36' : '#FFF4E0'); e.setAttribute('stroke-width', String(h.r * (m.me ? 0.75 : 0.35)));
        d = { e, x: 1e9, z: 1e9 };
        h.dots.set(m.id, d);
        if (m.me) h.dotLayer.append(e); else h.dotLayer.prepend(e);
      }
      if (Math.abs(d.x - m.x) + Math.abs(d.z - m.z) < h.r * 0.12) continue;
      d.x = m.x; d.z = m.z;
      d.e.setAttribute('transform', `translate(${m.x.toFixed(1)} ${m.z.toFixed(1)})`);
    }
    if (h.dots.size > map.length) for (const [id, d] of h.dots) if (!map.some(m => m.id === id)) { d.e.remove(); h.dots.delete(id); }
  }

  banner(text: string, tone: 'good' | 'bad' | 'info' = 'info') {
    this.h.banner.replaceChildren(el('div', `banner ${tone}`, text));
    clearTimeout(this.bannerTimer);
    this.bannerTimer = window.setTimeout(() => this.h.banner.replaceChildren(), tone === 'info' ? 1000 : 1800);
  }

  feed(text: string) {
    const e = el('p', '', text), f = this.h.feed;
    f.append(e);
    while (f.childElementCount > 3) f.firstElementChild!.remove();
    setTimeout(() => e.remove(), 3600);
  }

  toast(text: string) {
    this.root.querySelector('.toast')?.remove();
    const t = el('div', 'toast', text); t.setAttribute('role', 'status');
    this.root.append(t);
    clearTimeout(this.toastTimer);
    this.toastTimer = window.setTimeout(() => t.remove(), 3200);
  }

  // ---------- results ----------

  results(rows: ResultRow[], me: string, o: { isHost: boolean; solo: boolean; best?: boolean; cup?: CupInfo | null }) {
    const cup = o.cup, final = !!cup && cup.no >= cup.races, next = cup && !final ? `Lopp ${cup.no + 1} av ${cup.races}` : '';
    const again = !!this.screen.querySelector('.results');
    const mine = rows.find(r => r.id === me), sorted = [...rows].sort((a, b) => (final ? b.points - a.points : 0) || a.place - b.place), rank = (r: ResultRow) => (final ? sorted.indexOf(r) + 1 : r.place);
    const line = (r: ResultRow) => el('li', r.id === me ? 'me' : '',
      el('b', 'r-place', String(rank(r))), this.portrait(r.char), el('span', 'r-name', cleanName(r.name)),
      el('span', 'r-time', final ? '' : r.time === null ? 'kom ej fram' : fmtTime(r.time, 2)),
      el('span', 'r-gain', `+${r.gained}`), el('b', 'r-total', String(r.points)));
    const receipt = el('section', `receipt ${again ? 'still' : ''}`,
      el('header', '', el('b', '', 'STORA LAGOM'), el('small', '', final ? 'Slutsumma. Inga byten.' : cup ? `Kvitto ${cup.no} av ${cup.races}. Listor ger en poäng.` : 'Kvitto. Spara det, du kommer skryta.')),
      el('div', 'r-head', el('span', '', 'Plats'), el('span', '', final ? '' : 'Tid'), el('span', '', 'Poäng'), el('span', '', cup || o.solo ? 'Totalt' : 'Kväll')),
      el('ol', '', ...sorted.map(line)),
      el('footer', '', el('span', '', 'Inget öppet köp på placeringar.'), el('i', 'barcode')));
    const step = (n: number) => { const r = sorted[n - 1]; return r && el('div', `step s${n} ${r.id === me ? 'me' : ''}`, this.portrait(r.char), el('b', '', cleanName(r.name)), el('span', '', String(n), el('small', '', `${r.points} p`))); };
    const podium = final && el('div', 'podium', el('h1', '', 'Turneringen är slut'), el('div', 'steps', step(2), step(1), step(3)), el('div', 'bits', ...Array.from({ length: 28 }, (_, i) => { const b = el('i'); b.style.cssText = `left:${(i * 37) % 100}%;animation-delay:${(i * 0.17) % 2.4}s;background:${['#FF5A36', '#3ED6A8', '#F2B632', '#9B6BFF'][i % 4]}`; return b; })));
    const head = podium || mine && el('div', 'my-place', el('b', '', `${mine.place}${ordinal(mine.place)}`),
      o.best ? el('div', 'stamp', 'NYTT REKORD') : el('span', '', mine.time === null ? 'Kassan hann stänga.' : ['Snabbast i kassan!', 'Nästan först i kön.', 'Pallplats, helt okej.'][mine.place - 1] ?? 'Du hittade ut till slut.'));
    const leave = () => { this.a.leave(); this.menu(); };
    const acts = o.solo
      ? el('div', 'acts', next ? button('tag-btn', () => this.a.next(), el('span', '', 'NÄSTA LOPP'), el('small', '', next)) : button('tag-btn', () => this.a.solo(this.lastSolo.track, this.lastSolo.bots), el('span', '', final ? 'NY TURNERING' : 'KÖR IGEN')),
        el('div', 'pair', button('flat-btn', () => { this.a.leave(); this.solo(); }, 'Byt bana'), button('flat-btn', leave, 'Meny')))
      : o.isHost
        ? next ? el('div', 'acts', button('tag-btn', () => this.a.next(), el('span', '', 'NÄSTA LOPP'), el('small', '', next)), button('flat-btn', () => this.a.backToLobby(), 'Avsluta turneringen'))
          : el('div', 'acts', button('tag-btn', () => this.a.backToLobby(), el('span', '', 'TILL LOBBYN')))
        : el('div', 'acts', el('p', 'wait', next ? `${next} startar när värden trycker` : 'Väntar på värden'), button('flat-btn', leave, 'Lämna'));
    const top = this.screen.querySelector('.receipt-scroll')?.scrollTop ?? 0;
    this.hudOff();
    const scroll = el('div', 'receipt-scroll', receipt);
    this.show('results', head ?? null, scroll, acts);
    if (again) scroll.scrollTop = top;
    else { // make sure my own line is on the visible part of the receipt
      const m = scroll.querySelector<HTMLElement>('li.me');
      if (m) scroll.scrollTop = Math.max(0, m.getBoundingClientRect().bottom - scroll.getBoundingClientRect().bottom + 12);
    }
  }
}
