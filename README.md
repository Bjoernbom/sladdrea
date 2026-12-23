# Sladdrea

**Spela: https://bjoernbom.github.io/sladdrea/**

Kaosrace med kundvagnar i det påhittade svenska möbelvaruhuset **Stora Lagom**. Spelas direkt i mobilens webbläsare, upp till 8 vagnar, ingen app och inget konto.

1. En trycker **SKAPA RUM** och delar länken, QR-koden eller den fyra bokstäver långa koden.
2. Alla röstar på bana. Turnering är förvalt: fyra lopp, fyra banor, poängen läggs ihop och prispallen kommer sist. Banor någon röstat på kommer med. Slå av Turnering för ett enda lopp.
3. Värden trycker **KÖR**. Tomma platser fylls av datorstyrda kunder.

## Styrning

| | Mobil | Tangentbord |
|---|---|---|
| Styra | dra med vänster tumme | ← → eller A D |
| Sladda | håll **SLADD** | mellanslag eller Shift |
| Använda föremål | tryck på föremålet | E, Enter eller ↑ |
| Supertrick | tryck på **SUPER** | Q eller R |
| Bromsa | dra nedåt | ↓ eller S |

Vagnen gasar själv. Tryck SLADD och styr: vagnen hoppar och låser sladden. Håll kvar för att ladda (Gnissel, Sladd, Superrea) och släpp för boost.
I sladden följer vagnen kurvan när tummen är i mitten. Styr inåt för att svänga tvärare och ladda snabbare, utåt för en vidare sväng. Sladden laddar bara i kurvor. Sladd i luften efter en ramp ger ett trick, och håll SLADD precis före KÖR för en rivstart.
Kör på paketen med frågetecken för ett föremål. Inköpslistan säger i vilken gång varje vara finns: leta efter samma siffra på en grön skylt. Tre varor ger 1 poäng och laddar karaktärens supertrick.
Tolv kunder att välja mellan, var och en med egna egenskaper och ett eget supertrick. Mitt i loppet hittar varuhuset på något, till exempel blixtrea, en jätteköttbulle eller en öppen personaldörr. Sista loppet i turneringen ger dubbla poäng, och på prispallen får alla ett pris. Tryck på ditt namn i lobbyn eller på kvittot för att byta det.

## Köra lokalt

```bash
npm install
npm run dev
```

Öppna adressen som skrivs ut. Telefoner på samma wifi når spelet via datorns LAN-adress.

## Lägga ut spelet

- **Egen server:** `npm run build && npm start`, eller `Dockerfile`. Spelet använder då den inbyggda rumsservern (WebSocket).
- **Gratis rumsserver för den publicerade sidan:** `cd cloud && npm install && npm run login && npm run deploy` (Cloudflares gratisnivå). Lägg adressen i repovariabeln `RELAY_URL`. Utan den kopplas telefonerna direkt till varandra, vilket inte fungerar mellan alla nät. `node tools/relay.mjs <adress>` testar servern och `node tools/pause.mjs <spelets adress>` att man kan lämna webbläsaren och komma tillbaka. Reglerna för rummen ligger i `server/relay.mjs`. Lägg upp servern före spelet när de ändras.
- **Statisk sida, till exempel GitHub Pages:** spelarna kopplas direkt till varandra (WebRTC). PeerJS öppna mäklare används för att hitta rummet. Sätt repo-variabeln `PAGES` till `true` och välj GitHub Actions som källa under Pages.

Värdens telefon håller i rummet. Stänger värden spelet avslutas rummet för alla.

## Utveckling

`npm test` kör fysik-, ban- och nätverkstester. `npm run build && npm run e2e` kör ett onlinerace mellan två klienter (kräver Chrome).
`node tools/cup.mjs <adress>` kör en hel turnering på två klienter. `node tools/happen.mjs <adress>` provar händelserna i loppet på två klienter. `node tools/shots.mjs` tar bilder på alla banor. Design och modulkontrakt finns i [DESIGN.md](DESIGN.md).

Alla namn, figurer, varor, banor, bilder och all musik är egna för spelet. Det har ingen koppling till något verkligt varuhus eller annat spel.
