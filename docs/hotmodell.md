# Hotmodell

Vad som ska skyddas i Sladdrea, mot vem, och vad som inte är ett hot. Skriven ur koden i december 2026.

## Det som ska skyddas

- **Spelarnas integritet.** Inget konto. Namn och meddelanden loggas eller sparas aldrig på rumsservern, som bara minns platser och slumpade nycklar medan rummet finns.
- **Att kvällen fungerar.** En trasig eller elak klient ska inte kunna krascha loppet för de andra.
- **Rumsservern.** Den ska klara sig på gratisnivån.

## Hot som ska hålla

1. **Trasiga eller påhittade meddelanden.** Allt från en annan telefon är opålitligt och kontrolleras innan det används. `node tools/rough.mjs` provar det.
2. **Översvämning.** `server/relay.mjs` begränsar storlek, takt och antal platser. `server/index.mjs` begränsar rum och anslutningar.
3. **Någon tar en annans plats.** Att komma tillbaka kräver platsens slumpade nyckel.
4. **Andra sidor använder rumsservern.** `ORIGINS` i `cloud/wrangler.jsonc` avgör vilka som får.
5. **Namn som blir kod.** Text från andra spelare visas som text, aldrig som HTML.
6. **Riktiga varumärken i spelet.** `tests/names.test.ts` stoppar dem.

## Accepterat

- En rumskod har fyra bokstäver och går att gissa. Den som lyckas hamnar i en lobby, inget mer.
- Värdens telefon räknar ut loppet, så värden kan fuska.
- Utan rumsserver kopplas telefonerna direkt till varandra och kan då se varandras nätadress.

## I molnet

Inga nycklar behövs. Inloggning och uppläggning hos Cloudflare görs av ägaren.
