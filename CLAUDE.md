# Sladdrea

Kaosrace med kundvagnar i webbläsaren. `README.md` säger hur man kör, `DESIGN.md` vad spelet är och hur modulerna hänger ihop, `docs/hotmodell.md` vad som ska skyddas.

**Repot är publikt och en push till `main` publicerar spelet.** Arbeta på en egen gren och fråga före merge. Lägg aldrig in nycklar, personuppgifter eller privata adresser.

## Så arbetar du

- Gör det som efterfrågas. Skriv annat som vore värt att göra sist och låt det vara.
- Med ett mål och ett sätt att bedöma det väljer du vägen själv. Saknas sättet, föreslå ett först.
- Kör proven för det du ändrat en gång och skillen `verify` en gång före push.
- För en siffra att nå: mät först, behåll bara det som tydligt förbättrar den, visa före och efter.
- Allt som syns är ett utkast tills du tittat på det i telefonformat, stående och liggande.
- Skriv "verifierat" bara om det du kört och sett. Säg vad du inte provat.
- Är något blockerat, säg det. Leta inte efter en väg runt.
- Text i spelet är på svenska. Alla namn och figurer är egna (`tests/names.test.ts`).
- Ändras reglerna i `server/relay.mjs` måste rumsservern läggas upp före spelet. Det gör ägaren.

## I molnet

Kör `bash scripts/cloud-setup.sh` om `node_modules` saknas. Vanliga molnsessioner gör det själva, trådar i Projects gör det inte.
