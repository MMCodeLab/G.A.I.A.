# Itinerari nel mondo (BETA 1)

PWA con un globo 3D: scegli un punto e si apre l'itinerario della città più vicina.

## Pubblicare su GitHub Pages
1. Crea un repository su GitHub e carica tutto il contenuto di questa cartella (index.html deve stare nella radice).
2. Repository > Settings > Pages > Source: "Deploy from a branch", branch `main`, cartella `/ (root)`.
3. Apri l'indirizzo `https://TUONOME.github.io/NOMEREPO/`. Il sito è in HTTPS, quindi si può installare come app.

## Aggiungere una città
1. Aggiungi una riga in `data/cities.json` (id, name, country, lat, lng, data).
2. Copia `data/madrid.json` in `data/<id>.json` e cambia centro, limiti della mappa e tappe.
3. (Facoltativo) aggiungi `data/<id>.json` all'elenco SHELL in `sw.js` e cambia il nome della cache.
