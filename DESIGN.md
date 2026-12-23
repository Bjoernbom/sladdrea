# SLADDREA – design och modulkontrakt

**Sladdrea** (sladd + rea) är ett originalspel: kaosrace med kundvagnar i det påhittade svenska möbelvaruhuset
**STORA LAGOM**. Allt är eget: namn, logotyp, figurer, varor, banor, musik, färger. Inga riktiga varumärken,
inga riktiga produktnamn, ingen blå/gul varuhusprofil, inga figurer, ljud, menyer eller föremål som liknar andra spel.
All text i spelet är på svenska, kort och torrt rolig.

## Spelet på 20 sekunder
Öppna länken → skriv namn, välj förare → värden trycker KÖR. Vagnen gasar själv. Vänster tumme styr, höger tumme
håller SLADD (hopp, sladd, laddning, boost när man släpper) och trycker på varan man håller i. 3 varv, upp till 8 vagnar,
tomma platser fylls av datorförare (visas som "Dator 1" osv, förarnamnen syns bara i förarvalet). Man måste skriva ett namn. En klar inköpslista ger en poäng. Poäng räknas ihop över hela kvällen.

**Eget grepp: inköpslistan.** Alla har samma lista på tre varor som står på podier längs banan. Kör igenom dem så hamnar
de i vagnen. Full lista = KLIPP! en kort REARUSCH, och en ny lista.

**Gångarna.** Varuhuset har gång 1 till 42, numrerade längs varvet (`src/sim/aisles.ts`). Lappen visar i vilken gång nästa exemplar av varje vara står,
och samma nummer hänger på en mintgrön skylt över varan och är målat på golvet framför (`src/render/world/aisles.ts`). Mint betyder alltid "på din lista";
alla andra gångskyltar är plommonfärgade och räknas ut med `aisleAt`, så att de stämmer. Finns inget mer före målet står det "nästa gång".

Laddningsnivåer: 1 GNISSEL (mint), 2 SLADD (korall), 3 SUPERREA (vit/violett).

## Palett
plommon #3B1B4A (mörk bas/text) · tomat #FF5A36 (huvudfärg) · grädde #FFF4E0 (ytor) · mint #3ED6A8 · korall #FF8A6B ·
violett #9B6BFF · senap #F2B632 (sparsamt) · kraftpapper #C89B6A. Tjocka rundade former, prislappar, kvitton, kartong,
pilar på golvet. Inte generisk "AI-gradient". Typsnitt: systemstack, tung rundad (ui-rounded, "Arial Rounded MT Bold", …). Inga nätresurser.

## Förare (CharId, namn, vagnsfärg)
rymling Rymlingen #FF9EC4 · tonaring Tonåringen #A9CF2B · projekt Projektledaren #3ED6A8 · genvag Genvägaren #3F8EE8 · inredare Inredaren #9B6BFF ·
skruv Skruvmästaren #F2B632 · bulle Bulldrottningen #E0567A · garn Garnligan #C89B6A · kvitto Kvittogubben #2F9E6E · semester Semesterfarbrorn #FF8A1F ·
motion Motionären #3B1B4A · tomte Tomten (ledig) #D62839. Alla har 12 poäng, en egen egenskap och ett eget supertrick (`src/sim/stats.ts`, `SUPER_NAME`). Datorn kör dem som ingen har valt.
Butiken, namnen och färgerna är våra egna. `tests/names.test.ts` stoppar riktiga varumärken.

## Varor på inköpslistan (GoodId → namn)
lamp LYSOLINE · plant KRUKBERT · chair SITTULF · pillow KUDDELINA · mug SLURKAN · candle STEARINA · clock TICKBERT · shelf HYLLDA

## Föremål ur paketen (ItemId → namn)
coffee KAFFELINE · coffee3 KAFFELINE ×3 · meatball BULLBERT · pillow KUDDOLF · vacuum SUGRID · rug HALKAN ·
flatpack PLATTAN · bubble BUBBLAN · lamp SLOCKAN · rush REARUSCH

## Händelser i loppet (HappeningKind)
Två olika per lopp, när ledaren har kört 27 % och 60 %. Värden bestämmer sort, tid och plats och skickar ett enda meddelande 2,5 s i förväg;
alla telefoner räknar ut resten av det (`src/sim/happenings.ts`, utseendet i `src/render/happenings/`).
rea BLIXTREA (alla +5 till +30 % fart, sist får mest) · boll JÄTTEKÖTTBULLEN (rullar mot trafiken, nära ögat ger boost) ·
dorr PERSONALDÖRREN (75 m längre fram, aldrig framför ledaren eller över mållinjen) · paket ETT PAKET VAR · bona HALT GOLV (sladden laddar snabbare).
Efter loppet säger `src/nearmiss.ts` hur nära det var. Raden måste vara sann och visas bara när det verkligen var nära.

## Rummen på varuhusbanorna
Hela varuhuset och Visningsrundan körs rum för rum. `src/render/world/floors.ts` har golven (en gemensam bild, en kolumn per golv), `rooms.ts` dörröppningarna,
prislapparna, det som är tryckt på golvet, jättesängen, våningssängen och soffraden. Regler: tryckta mattor är platta och går tvärs över hela vägen, den tjocka mattan som bromsar
är lila med fransar. Inget hänger lägre än 6 m över vägen eller står innanför kanten. Klistermärken med pilar ligger på den långsamma kanten och pekar åt sidan, aldrig bakåt.
Bilderna ligger i en egen textur, inte i skyltkartan.

## Teknik
TypeScript + Vite + three.js, inga externa bilder/ljud/typsnitt: all grafik är procedurell geometri och canvas-texturer,
allt ljud WebAudio-syntes. Mål: 60 fps på en vanlig telefon. Budget per bana: < 120 draw calls, < 150k trianglar.
Använd InstancedMesh/merge (three/addons/utils/BufferGeometryUtils.js), delade material, MeshLambertMaterial/MeshBasicMaterial,
inga realtidsskuggor (blob-skuggor), inga postprocess-pass. Allt som skapas ska kunna dispose:as.
Strikt TypeScript. Kör `npx tsc --noEmit` (fel i andras filer ignoreras). Läs `src/shared/types.ts` och `src/sim/track.ts` först.
Koordinater: se huvudet i types.ts. `track.at(s)`, `track.pos(s,d)`, `track.clearance(x,z)`, `track.mover(f,t)`.

### src/render/world.ts  (+ valfria filer src/render/world/*)
```ts
export interface WorldView {
  group: THREE.Group;
  background: THREE.Color; fog: { color: number; near: number; far: number };
  update(time: number /* racetid s, kan vara negativ */, dt: number): void;   // flyttar movers, snurrar podier, animerar bälten
  setBoxes(alive: boolean[]): void;               // index = rad*4 + kolumn, d = [-0.6,-0.2,0.2,0.6][kolumn] * w
  setGoods(goods: (GoodId | null)[]): void;       // index = def.goods[i]; null = dold
  setDark(v: number): void;                       // 0..1 släckt: dämpa ljuset (ljus sköts av världen)
  dispose(): void;
}
export function buildWorld(track: Track): WorldView;
export function goodMesh(id: GoodId): THREE.Object3D; // delas med karts.ts och UI-ikoner, ca 0.8 m hög, origo i botten
```
### src/render/karts.ts och src/render/fx.ts
```ts
export interface KartView { root: THREE.Group; update(v: KartVisual, dt: number, time: number): void; setLabel(name: string | null): void; dispose(): void }
export function createKartView(char: CharId): KartView;          // kundvagn ca 1.3 m bred, 2.0 m lång, origo på golvet mitt i
export function createEntityView(type: EntityVisual['type']): { root: THREE.Object3D; update(e: EntityVisual, dt: number): void; dispose(): void };
export class Fx { constructor(scene: THREE.Scene); kart(v: KartVisual, dt: number): void; // gnistor, rök, däckspår, boostlåga
  burst(kind: 'hit'|'pickup'|'box'|'boost'|'confetti'|'break'|'land', x: number, y: number, z: number): void; update(dt: number, camera: THREE.Camera): void; clear(): void }
export function charPortrait(renderer: THREE.WebGLRenderer, char: CharId, size: number): string; // dataURL
```
### src/audio/audio.ts
```ts
export type Sfx = 'hop'|'land'|'charge1'|'charge2'|'charge3'|'boost'|'box'|'roulette'|'gotitem'|'use'|'hit'|'shieldpop'|'bump'|'good'|'list'|'count'|'go'|'lap'|'finallap'|'finish'|'click'|'warn'|'dark'|'throw'|'break'|'trick';
export const audio: { unlock(): void; sfx(n: Sfx, o?: { vol?: number; pan?: number }): void;
  engine(o: { speed: number; drift: boolean; level: number; slowed: boolean; air: boolean } | null): void; // varje bildruta; null = tyst
  music(m: ThemeId | 'menu' | 'results' | null): void; tempo(mult: number): void; muted: boolean; setMuted(m: boolean): void; suspend(): void; resume(): void }
```
### src/net/room.ts och server/index.mjs
```ts
export function createRoom(): Promise<NetRoom>; export function joinRoom(code: string): Promise<NetRoom>; // kastar NetError
export function normalizeCode(s: string): string; // 4 tecken ur ABCDEFGHJKLMNPQRSTUVWXYZ
```
### src/ui/ui.ts, src/ui/controls.ts, src/ui/style.css, index.html
```ts
export interface UiActions { create(): void; join(code: string): void; solo(trackId: string, bots: boolean): void; profile(name: string, char: CharId): void;
  vote(trackId: string | null): void; fillBots(on: boolean): void; start(): void; leave(): void; backToLobby(): void; mute(on: boolean): void; pause(on: boolean): void }
export class Ui { constructor(root: HTMLElement, a: UiActions);
  setPortraits(p: Record<CharId, string>): void; setTrackMaps(m: Record<string, string>): void; // dataURL / svg-sträng
  profile: { name: string; char: CharId };                       // sparas i localStorage
  menu(o?: { code?: string; error?: string }): void;             // code = kom via inbjudningslänk: visa bara namn/förare + GÅ MED
  busy(text: string): void; lobby(s: LobbyState, me: string): void;
  intro(track: TrackDef): void; countdown(n: 3|2|1|0): void;     // 0 = KÖR!
  hud(on: boolean, map?: { path: string; box: string }): void; updateHud(h: HudState): void; // varje bildruta: rör bara DOM vid ändring
  banner(text: string, tone?: 'good'|'bad'|'info'): void; feed(text: string): void;
  results(rows: ResultRow[], me: string, o: { isHost: boolean; solo: boolean; best?: boolean }): void; toast(text: string): void }
export class ControlsInput { constructor(root: HTMLElement); enable(on: boolean): void; read(): Controls; dispose(): void }
```
