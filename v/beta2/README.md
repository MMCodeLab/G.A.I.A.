# Gaia (BETA 2)

PWA con un globo 3D: scegli un punto e si apre l'itinerario della città più vicina.

## Pubblicare
Carica tutto il contenuto di questa cartella nella radice del repository (index.html accanto a .git).
GitHub: Settings > Pages > branch `main`, cartella `/ (root)`.

## Aggiungere una città
1. Riga in `data/cities.json` (id, name, country, flag, lat, lng, data).
2. Copia `data/paris.json` in `data/<id>.json`: cambia centro, limiti della mappa e tappe.
3. Aggiungi `data/<id>.json` all'elenco SHELL in `sw.js`.

## Nuova versione beta (es. BETA 3)
1. Copia i file attuali (tranne la cartella `v`) in `v/beta2/`.
2. Metti i file nuovi nella radice, cambia `version` in `js/config.js` e il nome della cache in `sw.js`.
3. In `versions.json` aggiungi la riga "BETA 3" con path "./" e cambia il path di BETA 2 in "v/beta2/".

## Feedback
Il pulsante "Invia su GitHub" apre una nuova segnalazione (Issue) nel repository: chi la invia deve avere un account GitHub.
Per ricevere anche email, scrivi la tua in `js/config.js` (`feedbackEmail`).
