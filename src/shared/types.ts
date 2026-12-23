/**
 * Shared contract between modules.
 *
 * World: metres, three.js axes, y up. Heading h: forward = (sin h, 0, cos h).
 * Right of forward = (-cos h, 0, sin h). Steer +1 = right (heading decreases).
 * Track coordinates: s = metres along the centre line, d = metres right of it.
 */

export type ThemeId = 'showroom' | 'warehouse' | 'restaurant' | 'parking' | 'playland' | 'garden' | 'market' | 'night';

export interface TrackPoint {
  x: number; z: number;
  y?: number;      // height, default 0
  w?: number;      // half width of the drivable floor, default def.halfW
  sl?: number;     // slow shoulder width left, default def.shoulder
  sr?: number;     // slow shoulder width right
}

/** u = 0..1 along the lap. d = -1..1 across the road (1 = right road edge). */
export type Feature =
  | { kind: 'boost'; u: number; d: number }                                       // 3 m wide, 5 m long arrow pad
  | { kind: 'ramp'; u: number; d: number; width: number; len: number; h: number } // wedge rising along +s; width in metres
  | { kind: 'slip'; u: number; len: number; d: number; width: number }            // ice / spilled gravy: low grip
  | { kind: 'slow'; u: number; len: number; d: number; width: number }            // thick rug / ball pit: slows down
  | { kind: 'belt'; u: number; len: number; d: number; width: number; push: number } // conveyor, m/s along +s
  | { kind: 'post'; u: number; d: number; r: number; look: PostLook }             // solid round obstacle
  | { kind: 'mover'; u: number; amp: number; period: number; phase: number; r: number; look: MoverLook }; // crosses the road

export type PostLook = 'lamp' | 'plant' | 'pallet' | 'pillar' | 'cone' | 'chair' | 'pepper' | 'snowman' | 'blocks' | 'tree';
export type MoverLook = 'forklift' | 'trolley' | 'plow' | 'ball' | 'vacuum';

export interface TrackDef {
  id: string;
  name: string;
  tagline: string;
  theme: ThemeId;            // decides music and menu colours
  look?: 'store';            // builds another world than the theme's own
  difficulty: 1 | 2 | 3;
  laps: number;
  halfW: number;
  shoulder: number;
  points: TrackPoint[];      // closed loop, driven in order. Start line is at points[0].
  features: Feature[];
  boxes: number[];           // u of each row of parcel boxes (4 across)
  goods: { u: number; d: number }[]; // shopping-list pickup spots
}

/** Goods from the shop's (invented) range. Used for the shopping list. */
export type GoodId = 'lamp' | 'plant' | 'chair' | 'pillow' | 'sofa' | 'bed' | 'table' | 'shelf';

export type ItemId =
  | 'coffee'   // KAFFELINE: speed boost
  | 'coffee3'  // three of them
  | 'meatball' // BULLBERT: rolls straight ahead, bounces off walls
  | 'pillow'   // KUDDOLF: flies along the aisle, homes in on the kart ahead
  | 'vacuum'   // SUGRID: robot vacuum that hunts the leader
  | 'rug'      // HALKAN: dropped behind, slippery
  | 'flatpack' // PLATTAN: builds a bookcase behind you, a wall that breaks when hit
  | 'bubble'   // BUBBLAN: bubble-wrap shield, absorbs one hit
  | 'lamp'     // SLOCKAN: turns the lights out for everybody else
  | 'rush';    // REARUSCH: invincible and fast

/** Shoppers everybody has met. rymling = the escaped child, tonaring = the teenager, projekt = the project manager, genvag = the shortcut taker,
 * inredare = the decorator, skruv = the self-taught assembler, bulle = the bun queen, garn = the yarn league, kvitto = the receipt keeper,
 * semester = the holiday uncle, motion = the exerciser, tomte = Santa on his day off. */
export type CharId = 'rymling' | 'tonaring' | 'projekt' | 'genvag' | 'inredare' | 'skruv' | 'bulle' | 'garn' | 'kvitto' | 'semester' | 'motion' | 'tomte';

/** What a super trick is doing to a cart right now, for drawing it. */
export type Spell = 'tangle' | 'wobble' | 'receipt' | 'ghost' | 'notice';

/** Something the store thinks up in the middle of a race: sale, giant meatball, staff door, a parcel each, polished floor. */
export type HappeningKind = 'rea' | 'boll' | 'dorr' | 'paket' | 'bona';

/** Everything the renderer needs to draw one kart in one frame. */
export interface KartVisual {
  id: string;
  x: number; y: number; z: number;
  h: number;                 // travel heading
  speed: number;             // m/s
  steer: number;             // smoothed, -1..1
  drift: -1 | 0 | 1;         // locked drift direction (+1 = right)
  level: 0 | 1 | 2 | 3;      // charge level reached in the current drift
  air: boolean;
  slope: number;             // dy/ds under the kart, for pitch
  spin: number;              // seconds left of spin-out
  boost: number;             // seconds left of boost
  shield: boolean;
  rush: boolean;
  trick: boolean;            // doing an air trick right now
  slowed: boolean;           // on shoulder / thick rug
  trip: boolean;             // stumbling right now
  goods: GoodId[];           // goods in the cart, max 3, in pickup order
  item: ItemId | null;       // held item (for showing it in hand)
  charged: boolean;          // the super trick is ready
  spell: Spell | null;       // tangle: wrapped in yarn, wobble: swaying to the song, receipt: next hit goes back, ghost: drives through things, notice: staring at a phone
}

/** Items lying or moving in the world. */
export interface EntityVisual {
  id: string;
  type: 'meatball' | 'pillow' | 'vacuum' | 'rug' | 'flatpack' | 'ball' | 'gift' | 'ramp'; // ball: from the ball pit, gift: falls from the ceiling, ramp: home-made
  x: number; y: number; z: number; h: number;
  age: number;
}

export type NetId = string;

export interface NetRoom {
  readonly code: string;
  readonly isHost: boolean;
  readonly myId: NetId;
  readonly hostId: NetId;
  /** Deliver to everybody else, or only to `to`. `fast` may be dropped or arrive out of order. */
  send(msg: unknown, opts?: { to?: NetId; fast?: boolean }): void;
  onMessage: (from: NetId, msg: any) => void;
  onJoin: (id: NetId) => void;      // host only: a guest's channel is open
  onLeave: (id: NetId) => void;     // host only: a guest is gone
  onClosed: (reason: 'host-left' | 'network' | 'moved') => void; // guest: room is over. host: lost for good. moved: open in another tab
  onAway: (id: NetId, away: boolean) => void;          // somebody left the browser for a while, or came back. host: a guest. guest: the host
  onLink: (up: boolean, peers?: NetId[], away?: NetId[]) => void; // our own connection. up: back in the same seat, missed messages follow
  readonly resumed: { peers: NetId[]; away: NetId[] } | null;     // set if the page was loaded again and took its old seat
  close(): void;
}

export class NetError extends Error {
  constructor(public code: 'not-found' | 'full' | 'network' | 'timeout', msg?: string) { super(msg ?? code); }
}

export interface PlayerInfo {
  id: string;
  name: string;
  char: CharId;
  bot: boolean;
  host: boolean;
  away?: boolean;    // in another app, the seat is kept
  points: number;      // total for the evening
  vote: string | null; // track id
}

export interface LobbyState {
  code: string;
  players: PlayerInfo[];
  fillBots: boolean;
  racing: boolean;     // a race is running; late joiners wait
  raceNo: number;
  tournament: boolean; // the next start opens a tournament
  cup: Cup | null;     // the one going on
}

/** Several races in a row. Points by player id, computer drivers included. */
export interface Cup { tracks: string[]; no: number; bots: { id: string; name: string; char: CharId; bot: boolean }[]; points: Record<string, number>; tally: Record<string, Tally> }
/** What somebody has been up to, for the prizes at the end. */
export interface Tally { spin: number; hits: number; drift: number; lists: number; wrong: number; slow: number; climb: number; air: number }
export interface Award { id: string; title: string; why: string }
/** Sent with the results: races driven and races in all. */
export interface CupInfo { no: number; races: number }

export interface ResultRow {
  id: string; name: string; char: CharId; bot: boolean;
  place: number;
  time: number | null; // ms, null = did not finish
  lists: number;       // shopping lists completed
  gained: number;
  points: number;      // total after this race
}

export interface HudState {
  place: number; count: number;
  lap: number; laps: number;
  timeMs: number;
  item: ItemId | null; itemCount: number; rolling: boolean; // rolling = roulette spinning
  driftLevel: 0 | 1 | 2 | 3; driftCharge: number;           // charge 0..1 towards the next level
  list: { good: GoodId; got: boolean; aisle: number | null; next: boolean }[]; // aisle of the next place ahead, null = fetched or none left. next = the closest of them
  near: boolean;      // the closest of them is just ahead: its sign must be readable
  wrongWay: boolean;
  dark: number;       // 0..1 lights-out amount
  speed: number;      // 0..1.4 of normal top speed
  charged: CharId | null; // whose super trick is ready to use
  notice: number;     // 0..1 a message covers the screen
  event: { kind: HappeningKind; left: number } | null; // what is going on in the store, left = 1..0 of its time
  map: { id: string; u: number; x: number; z: number; char: CharId; me: boolean }[];
}

export interface Controls { steer: number; drift: boolean; brake: boolean; item: boolean; trick: boolean }  // trick = the super trick
