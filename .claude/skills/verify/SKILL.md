---
name: verify
description: Prova en ändring i Sladdrea på riktigt innan den kallas klar eller pushas. Bygger spelet, kör testerna och ett onlinerace mellan två telefoner, och visar vad som ska granskas med ögonen.
---

# Verifiera Sladdrea

1. Skriv ned de två eller tre saker som ändringen gör sanna.
2. I molnet: `bash scripts/cloud-setup.sh`, sedan `export CHROME_BIN=$PWD/scripts/cloud-chrome.sh`.
3. `npm run build && npm test`.
4. `npm run e2e`: två telefoner skapar rum, går med via länken och kör ett lopp.
5. Kör det prov som hör till ändringen. De flesta tar en adress till ett spel som är igång (`npm start`).

| Ändring | Prov |
|---|---|
| Rum, nätverk, `server/relay.mjs` | `node tools/rough.mjs`, `node tools/pause.mjs <adress>` |
| Styrning | `node tools/touch.mjs` |
| Turnering, poäng | `node tools/cup.mjs <adress>` |
| Händelser i loppet | `node tools/happen.mjs <adress>` |
| Banor, figurer, gränssnitt | `node tools/shots.mjs` eller `node tools/screens.mjs`, och öppna bilderna |

6. Rapportera varje påstående med vad som kördes och vad som kom tillbaka, och därefter det som inte provats.

Molnmaskinen saknar grafikkort och ritar långsamt. Vid proven den 23 december 2026 gick bygge och `npm test` igenom varje gång, `e2e` en av två gånger och `touch` ingen gång. Där räknas alltså bara bygge och `npm test` som besked, och ändringar i styrning, nätverk eller lopp körs med `npm run check` på en vanlig dator före merge. Bildfrekvens därifrån säger inget om en telefon, och ett tidsberoende prov som faller där ska köras om på en vanlig dator innan det kallas ett fel. Hoppa aldrig över ett prov och höj aldrig en gräns för att få grönt.
