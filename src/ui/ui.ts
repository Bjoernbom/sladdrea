import './style.css';
import './store.css';
import qrcode from 'qrcode-generator';
import type { Award, CharId, CupInfo, GoodId, HappeningKind, HudState, LobbyState, PlayerInfo, ResultRow, TrackDef } from '../shared/types';
import { CHAR_BLURB, CHAR_COLOR, CHAR_NAME, CHAR_SHORT, GOOD_ICON, GOOD_NAME } from '../render/icons';
import { STATS, STAT_NAME, type Stats } from '../sim/stats';
import { TRACKS } from '../tracks/index';
import { ARC, CART, ICON, LOGO, PENCIL, STROKE } from './art';
import { art, button, cleanName, el, fmtTime, ordinal, store, toggle } from './dom';
import { updateFaces, updateTrick } from './faces';
import { sharePodium } from './share';
import { ASIGN, CARTS, DOOR, DOOR_FRONT, HEXKEY, KIOSK, PIN, PLAN, SCREWS, STAND, STEP, WAITING, WALK, WALKER, carHome } from './store';
import { nearMiss } from '../nearmiss';

/** What to do about it, in two words. */
const EVENT: Record<HappeningKind, string> = { rea: 'Extra fart', boll: 'Akta köttbullen', dorr: 'Genväg: genom dörren', paket: '', bona: 'Halt golv: sladda' };

export interface UiActions {
  create(): void; join(code: string): void; solo(trackId: string | null, bots: boolean): void; next(): void; tournament(on: boolean): void; // no track = a tournament
  profile(name: string, char: CharId): void;
  vote(trackId: string | null): void; fillBots(on: boolean): void; start(): void; leave(): void; backToLobby(): void;
  rematch(): void; mute(on: boolean): void; pause(on: boolean): void;
}

const CHARS = Object.keys(CHAR_NAME) as CharId[];
const NOTES = ['Vem tar med gräddsåsen?', 'Var är du?? Vi står vid kassan', 'Köp batterier också', 'Mormor har skickat 14 bilder', 'Såg du mitt förra meddelande?', 'Glöm inte måtten till hyllan!', 'Kan du ringa mig? Inget viktigt'];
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
  private toastTimer = 0; private bannerTimer = 0; private introTimer = 0; private countTimer = 0; private noteTimer = 0; private slip: HudState['list'] = []; private stamped = 0;
  private modal: HTMLElement | null = null;

  constructor(private root: HTMLElement, private a: UiActions) {
    let p: { name?: unknown; char?: unknown } = {};
    try { p = JSON.parse(store.get('profil') ?? '{}') ?? {}; } catch { /* start fresh */ }
    this.profile = { name: cleanName(p.name), char: isChar(p.char) ? p.char : CHARS[Math.floor(Math.random() * CHARS.length)] };
    if (p.char && !isChar(p.char)) this.saveProfile(false);   // that driver has left the store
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
    if (!name.startsWith('results')) this.hudOff();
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
      store.set('namn', 'ja'); this.saveProfile(); (document.activeElement as HTMLElement | null)?.blur?.();
      if (store.get('forklarat') || navigator.webdriver) f(); else this.explain(f);   // once, before the first race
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
    this.show(invite ? 'menu invite' : 'menu', this.entrance(), card, acts, button('flat-btn help', () => this.explain(), 'Så funkar det'), this.muteButton());
  }

  /** The front of the store at dusk, with the name on the roof. */
  private entrance() {
    const door = el('div', 'door', art('door-in', DOOR), el('div', 'wings', el('i'), el('i'), el('i'), el('i')), art('door-front', DOOR_FRONT)); door.setAttribute('aria-hidden', 'true');
    return el('div', 'front', el('div', 'shop', el('i'), el('i')), el('div', 'ground'),
      el('div', 'front-in', el('div', 'sign', art('logo', LOGO), el('p', 'motto', 'Allt ska ut. Genom kurvan.')), art('carts', CARTS), art('asign', ASIGN), art('stand', STAND), door));
  }

  /** The three things everybody asks about, as the leaflet in the parcel. */
  explain(then?: () => void) {
    const step = (i: number, title: string, text: string) => el('li', '', el('i', 'nr', String(i)), art('pic', STEP[i - 1]), el('b', '', title), el('span', '', text));
    this.openModal('explain', el('header', '', el('h1', '', 'Så funkar det'), art('hex', HEXKEY), el('span', 'spare', art('', SCREWS), el('small', '', 'En blir över.'))), el('ol', '',
      step(1, 'Paket med frågetecken', 'Kör igenom. Du får en hemlig sak.'),
      step(2, 'Rutan nere till höger', 'Där ligger saken. Tryck för att använda den.'),
      step(3, 'Grön skylt: PÅ LISTAN', 'Samma siffra på lappen och på skylten. Hämta alla tre: 1 poäng och ditt supertrick.'),
      step(4, 'Knappen SUPER', 'Dyker upp när listan är klar. Tryck när det passar.')),
      button('tag-btn', () => { store.set('forklarat', 'ja'); this.closeModal(); then?.(); }, el('span', '', 'JAG FATTAR')));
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
      this.storeMap(TRACKS.map(t => this.trackCard(t, () => go(t.id)).root).concat(
        this.trackCard(null, () => go(TRACKS[Math.floor(Math.random() * TRACKS.length)].id)).root)));
  }

  /** The map at the entrance: the rooms in order, and between the rows a walk that takes its time. */
  private storeMap(rooms: HTMLElement[]) {
    const walk = (cls: string, i: number) => { const e = el('i', `walk ${cls}`, art('', WALK[i % WALK.length])); e.setAttribute('aria-hidden', 'true'); return e; };
    const kids: HTMLElement[] = [];
    rooms.forEach((r, i) => { if (i && i % 2 === 0) kids.push(walk('w2', i / 2)); if (i && i % 3 === 0) kids.push(walk('w3', i / 3)); if (rooms[i + 1]) r.classList.add(...[i % 2 < 1 && 'on2', i % 3 < 2 && 'on3'].filter(x => !!x) as string[]); kids.push(r); });
    return el('div', 'store-map', el('p', 'here', art('', PIN), el('b', '', 'DU ÄR HÄR'), el('i')), el('div', 'tracks', ...kids), el('p', 'exit', el('i'), el('b', '', 'UTGÅNG'), el('span', '', 'via allt annat')));
  }

  /** Track as a room on the map. null = "Slumpa". */
  private trackCard(t: TrackDef | null, on: () => void) {
    const votes = el('span', 'votes');
    const level = t && el('span', 'level', ...[1, 2, 3].map(i => el('i', i <= t.difficulty ? 'on' : '')));
    if (level) { level.setAttribute('role', 'img'); level.setAttribute('aria-label', `Svårighet ${t!.difficulty} av 3`); }
    const root = button(`track ${t ? t.theme : 'random'}`, on,
      t ? this.map(t.id) : art('map', ICON.dice), t && art('plan', PLAN[t.id] ?? ''),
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
      el('div', 'bar', this.back('Lämna', () => { this.a.leave(); this.menu(); }), art('waiting', WAITING), this.muteButton()),
      ticket,
      el('section', 'crowd', el('h2', '', 'I kön', count), players),
      el('section', 'voting', el('h2', '', 'Rösta på bana'), this.storeMap([...cards.values()].map(c => c.root))),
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
      players.replaceChildren(...s.players.map((p, i) => this.playerRow(p, me, i + 1)));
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

  /** A queue ticket each. */
  private playerRow(p: PlayerInfo, me: string, nr: number) {
    const li = el('li', `${p.bot || p.away ? 'bot' : ''} ${p.id === me ? 'me' : ''}`, el('i', 'q-nr', String(nr)), this.portrait(p.char),
      p.id === me ? this.nameButton(cleanName(p.name)) : el('b', '', cleanName(p.name)),
      el('small', '', p.bot ? 'Datorn kör' : p.away ? 'Snart tillbaka' : p.host ? `Värd, ${p.points} p` : `${p.points} p`));
    return li;
  }

  /** Our own name, anywhere it stands: tap to change it. */
  private nameButton(name: string, done?: (v: string) => void) {
    const label = el('b', '', name), b = button('name-btn', () => this.rename(v => { label.textContent = v; say(v); done?.(v); }), label, art('', ICON.pen));
    const say = (v: string) => b.setAttribute('aria-label', `Byt namn, nu ${v}`); say(name); return b;
  }
  private rename(done: (v: string) => void) {
    const input = el('input', 'name'), error = el('p', 'error', 'Skriv ditt namn först.'); error.hidden = true; error.setAttribute('role', 'alert');
    Object.assign(input, { type: 'text', value: this.profile.name, placeholder: 'Ditt namn', autocomplete: 'off', spellcheck: false, enterKeyHint: 'done' });
    input.setAttribute('aria-label', 'Ditt namn, högst 12 tecken');
    const save = () => {
      const v = cleanName(input.value).trim(); if (!v) { error.hidden = false; input.focus(); return; }
      this.profile.name = v; store.set('namn', 'ja'); this.saveProfile(); this.closeModal(); done(v);
    };
    input.addEventListener('input', e => { if ((e as InputEvent).isComposing) return; const v = cleanName(input.value); if (v !== input.value) input.value = v; error.hidden = true; });
    input.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.isComposing) save(); });
    this.typed = () => { if (cleanName(input.value).trim()) save(); };
    this.openModal('rename', el('h1', '', 'Byt namn'), input, error, button('tag-btn', save, el('span', '', 'SPARA')), button('flat-btn', () => this.closeModal(), 'Avbryt'));
    input.focus(); input.select();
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

  private typed: (() => void) | null = null;   // saves a half finished name when the race starts under it
  private closeModal() { this.modal?.remove(); this.modal = null; this.typed = null; }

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
    const e = el('div', 'intro', this.map(t.id), cup && el('em', '', cup.no === cup.races ? 'Sista loppet · DUBBLA POÄNG' : `Lopp ${cup.no} av ${cup.races}`), el('b', '', t.name), el('span', '', t.tagline), el('small', '', `${t.laps} varv · Hämta allt på inköpslistan`));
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
    const list = el('ul', 'note'), pencil = art('pencil', PENCIL), feed = el('div', 'feed');
    const mini = el('div', 'mini');
    const pause = button('icon-btn', () => { pause.blur(); this.pause(true); }, art('', ICON.pause));
    pause.setAttribute('aria-label', 'Pausa');
    const arcArt = art('', ARC), arcText = el('b'), arc = el('div', 'arc', arcArt, arcText);
    const event = el('div', 'event', el('b'), el('i')); event.hidden = true;
    const wrong = el('div', 'wrong', art('', ICON.turn), el('b', '', 'FEL HÅLL'), el('span', '', 'Kassan ligger åt andra hållet.'));
    const notice = el('div', 'phone-note', el('small', '', 'Familjechatten · nu'), el('b'), el('span', '', '47 olästa meddelanden')), pa = el('div', 'pa');
    notice.hidden = true;
    const dark = el('div', 'dark'), intro = el('div', 'intro-slot'), count = el('div', 'count-slot'), banner = el('div', 'banner-slot');
    this.hudEl.append(el('div', 'hud-left', el('div', 'hud-top', place, stats), el('div', 'slip', list, pencil)),
      el('div', 'hud-right', el('div', 'hud-btns', this.muteButton(), pause), mini), feed, arc, event);
    this.over.append(notice, pa, wrong, intro, count, banner);
    wrong.hidden = true;
    return { num, ord, of, place, lap, time, list, pencil, feed, mini, arc, arcText, fills: [...arcArt.querySelectorAll<SVGPathElement>('.fill')],
      wrong, event, notice, pa, dark, intro, count, banner, dots: new Map<string, { e: SVGCircleElement; x: number; z: number }>(), r: 5, dotLayer: null as SVGGElement | null,
      was: {} as Record<string, unknown> };
  }

  private hudOff() { if (this.hudEl.classList.contains('on')) this.hud(false); }

  hud(on: boolean, map?: { path: string; box: string }) {
    const h = this.h;
    if (on) { this.typed?.(); this.closeModal(); }   // nothing may cover the race
    this.hudEl.classList.toggle('on', on);
    clearTimeout(this.stamped); this.stamped = 0; this.slip = []; this.heldUntil = 0; h.was = {}; h.wrong.hidden = h.event.hidden = h.notice.hidden = true; h.pa.replaceChildren(); updateTrick(null); h.dark.style.opacity = '0';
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
    for (const x of s.list) key += x.good + (x.got ? '1' : '0') + x.aisle + (x.next ? '*' : '');
    if (ch('list', key)) this.paintList(s.list);
    if (ch('near', s.near)) this.hudEl.classList.toggle('near', s.near);
    if (ch('wrong', s.wrongWay)) h.wrong.hidden = !s.wrongWay;
    if (ch('event', s.event?.kind)) { h.event.hidden = !s.event; if (s.event) { h.event.dataset.kind = s.event.kind; h.event.children[0].textContent = EVENT[s.event.kind]; } }
    if (s.event && ch('eventLeft', Math.round(s.event.left * 40))) (h.event.children[1] as HTMLElement).style.transform = `scaleX(${Math.round(s.event.left * 40) / 40})`;
    if (ch('dark', Math.round(s.dark * 50))) h.dark.style.opacity = String(Math.round(s.dark * 50) / 50);
    const drifting = s.driftLevel > 0 || s.driftCharge > 0.01;
    if (ch('arc', drifting)) h.arc.classList.toggle('on', drifting);
    if (ch('level', s.driftLevel)) { h.arc.dataset.level = String(s.driftLevel); h.arcText.textContent = LEVEL[s.driftLevel]; }
    if (ch('charge', s.driftLevel * 100 + Math.round(s.driftCharge * 50))) h.fills.forEach((f, i) => {
      const v = i < s.driftLevel ? 1 : i === s.driftLevel ? Math.min(1, s.driftCharge) : 0;
      f.style.strokeDashoffset = String(1 - v); f.style.opacity = v > 0.02 ? '1' : '0';
    });
    if (ch('notice', s.notice > 0)) { h.notice.hidden = !(s.notice > 0); if (s.notice > 0) h.notice.children[1].textContent = NOTES[Math.floor(Math.random() * NOTES.length)]; }
    updateFaces(s); updateTrick(s.charged);
    this.moveDots(s.map);
  }

  /** The slip: what to fetch and in which aisle. A thing just fetched is crossed out, and a full list gets its stamp before the next one is written. */
  private paintList(list: HudState['list']) {
    const note = this.h.list, was = this.slip, got = (l: HudState['list']) => l.filter(x => x.got).length;
    if (this.stamped) { this.slip = list; return; }   // the new list waits for the stamp
    const done = was.length > 0 && got(was) === list.length - 1 && !got(list), show = done ? was.map(x => ({ ...x, got: true, aisle: null, next: false })) : list;
    const fresh = done || !was.length || got(was) !== got(list) || was.some((x, i) => x.good !== list[i].good); this.slip = list;
    note.replaceChildren(...show.map((x, i) => {
      const old = was[i], now = x.got && old?.good === x.good && !old.got, moved = !x.got && old?.good === x.good && old.aisle !== x.aisle;
      const where = x.got ? [] : x.aisle === null ? [el('span', 'later', 'nästa gång')] : [el('i', '', 'gång '), el('b', '', String(x.aisle))];
      return el('li', `${x.got ? 'got' : ''}${now ? ' now' : ''}${x.next ? ' next' : ''}${moved ? ' moved' : ''}`, art('good', GOOD_ICON[x.good]), el('span', 'what', el('em', '', GOOD_NAME[x.good]), el('span', 'where', ...where)), art('stroke', STROKE));
    }));
    if (done) { note.append(el('li', 'klart', 'KLART')); this.stamped = window.setTimeout(() => { const l = this.slip; this.stamped = 0; this.slip = []; this.paintList(l); }, 1500); }
    if (!fresh) return;
    const row = show.findIndex((x, i) => x.got && !was[i]?.got), pencil = this.h.pencil; pencil.className = 'pencil';
    if (row >= 0 && was.length) { pencil.style.setProperty('--row', String(row)); void pencil.offsetWidth; pencil.classList.add('write'); }
    note.classList.add('open'); clearTimeout(this.noteTimer);
    this.noteTimer = window.setTimeout(() => note.classList.remove('open'), got(list) ? 2400 : 9000);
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

  private heldUntil = 0;
  banner(text: string, tone: 'good' | 'bad' | 'info' = 'info', hold = false) {
    if (!hold && performance.now() < this.heldUntil) return;
    if (hold) this.heldUntil = performance.now() + 1400;
    this.h.banner.replaceChildren(el('div', `banner ${tone}`, text));
    clearTimeout(this.bannerTimer);
    this.bannerTimer = window.setTimeout(() => this.h.banner.replaceChildren(), tone === 'info' ? 1000 : 1800);
  }

  /** What the store loudspeaker says, for those who play without sound. */
  pa(text: string) {
    const e = el('p', '', art('', ICON.sound), el('span', '', text)); this.h.pa.replaceChildren(e);
    setTimeout(() => e.remove(), 4200);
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

  results(rows: ResultRow[], me: string, o: { isHost: boolean; solo: boolean; best?: boolean; before?: number | null; cup?: CupInfo | null; awards?: Award[] }) {
    const cup = o.cup, final = !!cup && cup.no >= cup.races, next = cup && !final ? `Lopp ${cup.no + 1} av ${cup.races}` : '';
    const again = !!this.screen.querySelector('.results');
    const mine = rows.find(r => r.id === me), sorted = [...rows].sort((a, b) => (final ? b.points - a.points : 0) || a.place - b.place), rank = (r: ResultRow) => (final ? sorted.indexOf(r) + 1 : r.place);
    const line = (r: ResultRow) => el('li', r.id === me ? 'me' : '',
      el('b', 'r-place', String(rank(r))), this.portrait(r.char), r.id === me ? this.nameButton(cleanName(r.name), v => { r.name = v; this.results(rows, me, o); }) : el('span', 'r-name', cleanName(r.name)),
      el('span', 'r-time', final ? '' : r.time === null ? 'kom ej fram' : fmtTime(r.time, 2)),
      el('span', 'r-gain', `+${r.gained}`), el('b', 'r-total', String(r.points)));
    const receipt = el('section', `receipt ${again ? 'still' : ''}`,
      el('header', '', el('b', '', 'STORA LAGOM'), el('small', '', final ? 'Slutsumma. Inga byten.' : cup ? cup.no === cup.races - 1 ? 'Sista loppet ger dubbla poäng!' : `Kvitto ${cup.no} av ${cup.races}. Listor ger en poäng.` : 'Kvitto. Spara det, du kommer skryta.')),
      el('div', 'r-head', el('span', '', 'Plats'), el('span', '', final ? '' : 'Tid'), el('span', '', 'Poäng'), el('span', '', cup || o.solo ? 'Totalt' : 'Kväll')),
      el('ol', '', ...sorted.map(line)),
      el('footer', '', el('span', '', 'Inget öppet köp på placeringar.'), el('i', 'barcode')));
    const fetched = rows.reduce((n, r) => n + r.lists * 3, 0), prop = final ? [carHome(fetched), KIOSK, WALKER] : [];   // outside the tills: the car home, the kiosk, the cart
    const step = (n: number) => { const r = sorted[n - 1]; return r && el('div', `step s${n} ${r.id === me ? 'me' : ''}`, this.portrait(r.char), el('b', '', cleanName(r.name)), el('span', '', art('prop', prop[n - 1]), el('em', '', String(n), el('small', '', `${r.points} p`)))); };
    const podium = final && el('div', 'podium', el('h1', '', 'Turneringen är slut'), el('div', 'steps', step(2), step(1), step(3)), el('div', 'bits', ...Array.from({ length: 28 }, (_, i) => { const b = el('i'); b.style.cssText = `left:${(i * 37) % 100}%;animation-delay:${(i * 0.17) % 2.4}s;background:${['#FF5A36', '#3ED6A8', '#F2B632', '#9B6BFF'][i % 4]}`; return b; })));
    const prizes = final && o.awards?.length ? el('section', 'prizes', el('h2', '', 'Kvällens priser'), el('ul', '', ...o.awards.flatMap(w => { const r = rows.find(q => q.id === w.id); return r ? [el('li', r.id === me ? 'me' : '', this.portrait(r.char), el('div', '', el('b', '', w.title), el('span', '', `${cleanName(r.name)}. ${w.why}`)))] : []; }))) : null;
    const shareBtn = () => button('craft-btn', () => void sharePodium(sorted.slice(0, 3).map(r => ({ name: cleanName(r.name), points: r.points, portrait: this.portraits[r.char], color: CHAR_COLOR[r.char] })), fetched,
      (o.awards ?? []).flatMap(w => { const r = rows.find(q => q.id === w.id); return r ? [{ title: w.title, name: cleanName(r.name), why: w.why }] : []; })).then(t => t && this.toast(t)), 'DELA BILDEN');
    const head = podium || mine && el('div', 'my-place', el('b', '', `${mine.place}${ordinal(mine.place)}`),
      o.best ? el('div', 'stamp', 'NYTT REKORD') : el('span', '', mine.time === null ? 'Kassan hann stänga.' : ['Snabbast i kassan!', 'Nästan först i kön.', 'Pallplats, helt okej.'][mine.place - 1] ?? 'Du hittade ut till slut.'));
    const close = nearMiss(rows.map(r => ({ ...r, name: cleanName(r.name) })), me, { best: o.before, cup: !!cup, final, next: !!next }), nearly = close.length ? el('div', 'nearly', el('b', '', close[0]), close[1] ? el('span', '', close[1]) : null) : null;
    const leave = () => { this.a.leave(); this.menu(); };
    const acts = o.solo
      ? el('div', 'acts', next ? button('tag-btn', () => this.a.next(), el('span', '', 'NÄSTA LOPP'), el('small', '', next)) : button('tag-btn', () => this.a.solo(this.lastSolo.track, this.lastSolo.bots), el('span', '', final ? 'REVANSCH' : 'KÖR IGEN')), 
        el('div', 'pair', final ? shareBtn() : button('flat-btn', leave, 'Meny'), button('flat-btn', () => { this.a.leave(); this.solo(); }, 'Byt bana')))
      : o.isHost
        ? next ? el('div', 'acts', button('tag-btn', () => this.a.next(), el('span', '', 'NÄSTA LOPP'), el('small', '', next)), button('flat-btn', () => this.a.backToLobby(), 'Avsluta turneringen'))
          : final ? el('div', 'acts', button('tag-btn', () => this.a.rematch(), el('span', '', 'REVANSCH'), el('small', '', 'Nya banor')), el('div', 'pair', shareBtn(), button('flat-btn', () => this.a.backToLobby(), 'Till lobbyn')))
          : el('div', 'acts', button('tag-btn', () => this.a.backToLobby(), el('span', '', 'TILL LOBBYN')))
        : el('div', 'acts', final && shareBtn(), el('p', 'wait', next ? `${next} startar när värden trycker` : 'Väntar på värden'), button('flat-btn', leave, 'Lämna'));
    const top = this.screen.querySelector('.receipt-scroll')?.scrollTop ?? 0;
    this.hudOff();
    const scroll = el('div', 'receipt-scroll', prizes, receipt);
    this.show(final ? 'results final' : 'results', nearly ? el('div', 'res-head', head ?? null, nearly) : head ?? null, scroll, acts);
    if (again) scroll.scrollTop = top;
    else if (!prizes) { // make sure my own line is on the visible part of the receipt
      const m = scroll.querySelector<HTMLElement>('li.me');
      if (m) scroll.scrollTop = Math.max(0, m.getBoundingClientRect().bottom - scroll.getBoundingClientRect().bottom + 12);
    }
  }
}
