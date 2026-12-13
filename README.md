# G.A.I.A. (BETA 4)

PWA con un globo 3D: scegli un punto e si apre l'itinerario della città più vicina.

## Pubblicare
Carica tutto il contenuto di questa cartella nella radice del repository (index.html accanto a .git).
GitHub: Settings > Pages > branch `main`, cartella `/ (root)`.

## Versioni
- Radice = ultima versione (BETA 4). Le vecchie sono in `v/beta1/`, `v/beta2/` e `v/beta3/`.
- Nuova beta (es. BETA 4): copia i file attuali (tranne `v`) in `v/beta3/`, metti i file nuovi nella radice,
  cambia `version` in `js/config.js` e il nome della cache in `sw.js`, e aggiorna `versions.json`
  (BETA 4 path "./", BETA 3 path "v/beta3/", ...). In `v/beta3/versions.json` metti i path relativi a quella cartella.

## Aggiungere una città
1. Riga in `data/cities.json` (id, name, country, flag, lat, lng, data).
2. Copia `data/paris.json` in `data/<id>.json`: cambia centro, limiti della mappa e tappe.
3. Aggiungi `data/<id>.json` all'elenco SHELL in `sw.js`.
Una tappa con `"far": true` resta fuori dal giro finché non la aggiungi.

## File
- `js/plan.js` giorni, ordine e spostamento delle tappe (nessun accesso alla pagina)
- `js/city.js` mappa, pannello, percorso stradale, alloggio, visitato
- `js/share.js` immagine "I miei viaggi", PDF, tracciato su Maps, link
- `js/app.js` globo, elenco, impostazioni

## BETA 4
- `js/config.js` contiene anche le icone (ICONS) usate nell'app.
- Tipi di mappa: `BASES` in `js/city.js` (aggiungere un livello = una riga).
- Introduzione e consenso: si mostrano solo se in `localStorage` manca `gaia.intro`.
- Posizione: `gaia.geo` vale yes/no. Se no, la richiesta ricompare a ogni apertura.
