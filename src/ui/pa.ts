import type { HappeningKind } from '../shared/types';

/**
 * The store loudspeaker. Lines are at most 90 characters, dry, and never about how anybody looks, where they come from,
 * what they believe or how they are feeling. {namn} is replaced by a player's name; without a name those lines are skipped.
 */

export type Moment = 'start' | 'midrace' | 'lastlap' | 'crash' | 'list' | 'finish' | 'idle' | HappeningKind;

/** The name of the store as the loudspeaker says it. */
const STORE = 'Stora Lagom';

export const PA: Record<Moment, readonly string[]> = {
  start: [
    `Välkommen till ${STORE}. Följ pilarna. Eller gör som ni brukar.`,
    `God morgon, ${STORE}. Vi har nu öppnat. Spring inte. Tack för att ni inte lyssnade.`,
    'Kära kunder, vagnen drar åt vänster. Det gör alla vagnar. Det är så vi känner igen dem.',
    `${STORE} påminner: ni skulle bara ha ett paket servetter.`,
    'Varuhuset är öppet. Utgången ligger där den alltid ligger, långt bort.',
    'Dagens erbjudande: fri fart i alla gångar, så länge golvet räcker.',
    'Alla som sa ”vi går in en snabbis” ombeds nu bevisa det.',
    'Var god håll till höger. Eller till vänster. Håll åtminstone i vagnen.',
  ],
  midrace: [
    'En bokhylla har setts röra sig i gång sju. Personalen har inte byggt den än.',
    '{namn} söks i kassan. Och i gång fyra. Och nu i gång nio.',
    'Ni har just passerat sofforna. Igen.',
    'Den som har tagit alla blyertspennor kan behålla en. Bara en.',
    'Genvägen genom sängavdelningen är tillfälligt upptagen av någon som provar.',
    'Köttbullarna är klara. De säljs i portioner om tolv, eller i fart.',
    'Vi söker ägaren till en bärkasse med elva andra bärkassar i.',
    '{namn}, ditt sällskap väntar vid entrén. De har fika. Ta den tid du behöver.',
    'Vi påminner om att hyllan är en hylla och inte en målgång.',
    'Gång tolv är avstängd. Gång tolv har aldrig funnits. Tack för visat intresse.',
    'Någon har monterat ett bord mitt i gången. Det blev faktiskt riktigt bra.',
    'Kundtjänst har nummer 86. Ni har nummer 412. Kör ett varv till.',
  ],
  lastlap: [
    'Varuhuset stänger om ett varv. Var god ångra er snabbt.',
    'Sista varvet. Nu är det för sent att byta kö.',
    'Kassorna är inom synhåll. Så även hyllan med saker ni inte behöver.',
    'Sista varvet, {namn}. Kvittot ligger säkert i den andra fickan.',
    'Ett varv kvar. Den som redan packat bilen har gjort något fel.',
    'Vi närmar oss utgången. Det har vi sagt förut, men nu menar vi det.',
    'Sista chansen att köpa värmeljus. Ni vet att ni kommer att göra det.',
  ],
  crash: [
    'Städning i gång fem. Och sex. Det går nog fortare att säga vilka som är rena.',
    '{namn}, det där var en utställningsmodell. Nu är den ett fyndexemplar.',
    'Smällen ni hörde var helt enligt monteringsanvisningen.',
    'Inga vagnar kom till skada. Hyllan tar det däremot personligt.',
    'Fyndhörnan tackar för påfyllningen.',
    'Det ska bli några skruvar över. Kanske inte riktigt så många.',
    '{namn} har öppnat en ny gång. Vi hade ingen där, så tack.',
    'Någon har provat hållbarheten. Den var god, men inte så god.',
    'Den som körde in i byrån får gärna skjuta in lådorna efter sig.',
  ],
  list: [
    '{namn} har handlat allt på listan. Personalen är rörd.',
    'En inköpslista är avprickad. Det har inte hänt sedan vi öppnade.',
    '{namn} hittade allt utan att fråga. Vi har ringt tidningen.',
    'En kund köpte bara det som stod på listan. Vi utreder saken.',
    'Lista klar. Belöningen är fart, och en ny lista.',
    'Tre av tre varor i vagnen. Någon får gärna applådera i gång åtta.',
    'Grattis till full vagn. Nu ska den bara få plats i bilen.',
  ],
  finish: [
    `Tack för besöket på ${STORE}. Glöm inte barnen, kassen och var ni ställde bilen.`,
    '{namn} är framme vid kassan. Korvkiosken är förvarnad.',
    'Målgång. Allt ska nu bara bäras in, packas upp och byggas ihop.',
    '{namn} vann. Priset är två plankor och en insexnyckel.',
    'Loppet är slut. Öppet köp gäller i 365 dagar, dock ej på placeringen.',
    'Vi har en vinnare. Övriga får en varm korv, och det är nästan bättre.',
    'Alla är i mål. Vagnarna ställs tillbaka på sin plats. Ja, alla. Ja, ni också.',
    'Bra kört, alla. Vi ses på söndag, som alla andra.',
  ],
  rea: [
    'Blixtrea! Alla får extra fart. Den som ligger sist får mest rabatt.',
    'Tio sekunders rea. Störst rabatt till den som är längst från kassan.',
    'Priserna faller och farten stiger. Sist i kön får bäst pris.',
  ],
  boll: [
    'En köttbulle har rymt från köket. Den är stor. Den kommer mot er.',
    'Varning: jätteköttbulle på väg mot trafiken. Håll undan. Ta ingen sås.',
    'Köket beklagar. Portionen blev lite väl stor och rullar nu åt ert håll.',
  ],
  dorr: [
    'Personaldörren står öppen. Kör igenom, så kommer ni längre fram.',
    'Någon glömde låsa personaldörren. Kör igenom den, det är en genväg.',
    'Genväg genom personaldörren, en kort stund. Endast personal. Eller ni.',
  ],
  paket: [
    'Ett paket till varje kund. Har du redan ett får du fart i stället.',
    'Vi delar ut paket. Den som redan har fullt får en knuff framåt.',
    'Lagret ska tömmas. Paket till tomma händer, fart till fulla.',
  ],
  bona: [
    'Golvet är nybonat. Det blänker. Sladda hellre än att svänga.',
    'Nybonat golv! Det är svårt att svänga. Sladda, så får du fart snabbare.',
    'Vi har just bonat golvet. Det är jättehalt. Sladda er fram.',
  ],
  idle: [
    'Det är lugnt i varuhuset. Misstänkt lugnt.',
    'En gungstol står ledig vid entrén. Den som väntar på någon kan gunga lite.',
    'Tomten är ledig i dag. Han står i kö som alla andra.',
    'Någon har somnat på sängavdelningen. Var god viska när ni kör förbi.',
    'Vi har hittat en insexnyckel. Beskriv den gärna så noga ni kan.',
    'Rulltrappan går åt det håll den går. Tack för alla förslag.',
    'Restaurangen meddelar att mandeltårtan är nybakad och att kön är lika färsk.',
    'Julgranarna får följa med hem. En i taget, och helst med kvitto.',
  ],
};

const GAP = 12_000;       // ms between announcements, start and finish excepted
const GUARD = 14_000;     // some browsers never report that a voice has finished
const used: Partial<Record<Moment, number[]>> = {};
let last = -Infinity, watch: ReturnType<typeof setInterval> | undefined;

const clean = (name?: string) => (name ?? '').replace(/[{}<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, 16);

/** A line that has not been heard for as long as possible: never one of the latest half. */
function pick(moment: Moment, name: string): string {
  const lines = PA[moment], old = (used[moment] ??= []);
  const fits = lines.map((_, i) => i).filter(i => name || !lines[i].includes('{namn}'));
  const recent = old.slice(-Math.floor(fits.length / 2)), fresh = fits.filter(i => !recent.includes(i));
  const i = fresh[Math.floor(Math.random() * fresh.length)];
  old.push(i); if (old.length > lines.length) old.shift();
  return lines[i].split('{namn}').join(name);
}

function hush() {
  clearInterval(watch); watch = undefined;
  try { window.speechSynthesis?.cancel(); } catch { /* no voice, no problem */ }
}

/** The best Swedish voice on this device, or none: a line read in another language is only noise. */
function swedish(s: SpeechSynthesis) {
  const v = s.getVoices().filter(q => /^sv\b/i.test(q.lang.replace('_', '-')));
  return v.find(q => q.localService) ?? v[0];
}

function speak(text: string, muted: () => boolean) {
  if (navigator.webdriver) return;   // our own test runs would talk out loud in the room
  try {
    hush();
    const s = window.speechSynthesis, voice = s && !muted() ? swedish(s) : undefined;
    if (!voice) return;
    // capitals would be spelled out letter by letter
    const u = new SpeechSynthesisUtterance(text.replace(/\p{Lu}{3,}/gu, w => w[0] + w.slice(1).toLowerCase()));
    u.voice = voice; u.lang = voice.lang; u.rate = 1.04; u.pitch = 0.95; u.volume = 0.9;
    const until = Date.now() + GUARD, id = setInterval(() => { if (muted() || document.hidden || Date.now() > until) hush(); }, 200);
    watch = id;
    u.onend = u.onerror = () => { if (watch === id) { clearInterval(id); watch = undefined; } };
    s.speak(u);
  } catch { hush(); }
}

/** Picks a line for the moment, hands the text to say() and reads it aloud if the phone has a Swedish voice. Call it as often as you like. Play the 'pa' sound from say(). */
export function announce(moment: Moment, o: { say(text: string): void; muted(): boolean; name?: string }): void {
  const now = Date.now(), always = !['midrace', 'lastlap', 'crash', 'list', 'idle'].includes(moment);
  if (!always && (now - last < GAP || watch !== undefined)) return;
  last = now;
  const text = pick(moment, clean(o.name));
  try { o.say(text); } catch { /* the race goes on */ }
  speak(text, o.muted);
}

// Browsers load the list of voices the first time somebody asks for it.
try { window.speechSynthesis?.getVoices(); } catch { /* fine */ }
