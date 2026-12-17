# Inverno Cup 2026

Web app per seguire la Inverno Cup 2026 ULMi: risultati, calendario, classifica, marcatori e cartellini. Non è un'app ufficiale ULMi.

Indirizzo: https://pomertommaso-21.github.io/InvernoCup/

Link d'invito: https://pomertommaso-21.github.io/InvernoCup/#installa apre l'app con le istruzioni per metterla sulla schermata Home, su iPhone o Android.

Sull'iPhone: apri l'indirizzo in Safari, tocca **Condividi**, poi **Aggiungi alla schermata Home**.

## Come si aggiorna

Da sola. A ogni apertura legge partite, risultati e tabellini dal sito ulmilano.it. Se il sito non risponde mostra gli ultimi dati salvati e lo scrive in fondo alla pagina.

La classifica è calcolata dall'app con l'ordine del regolamento: punti, vittorie, differenza reti, gol fatti, gol subiti, scontro diretto.

## File

| File | Cosa contiene |
|---|---|
| `index.html`, `app.css`, `app.js` | L'app |
| `data.json` | Copia dei dati del 17 dicembre 2026, usata solo se alla prima apertura il sito ULMi non risponde |
| `sw.js` | Tiene una copia dell'app sul telefono, così si apre anche senza rete |
| `sofia.woff2`, `sofia-stretto.woff2` | I caratteri (Sofia Sans, licenza libera in `LICENSE-fonts.txt`) |
| `stemma-*.jpg` | Copia degli stemmi: serve per l'immagine del risultato da condividere e quando il sito ULMi non risponde. Se una squadra cambia stemma va sostituita |
| `anteprima.jpg` | Immagine che WhatsApp mostra sotto il link |
| `icon.svg`, `icon-*.png`, `manifest.webmanifest` | Icona e installazione |

## Cose da sapere per modificarla

- Da 1000 pixel di larghezza in su c'è la disposizione da computer: barra a lato, elenco a sinistra e dettaglio accanto. Sotto c'è quella da telefono, con le schede che salgono dal basso. La soglia è in `pc()` in `app.js` e nei blocchi `@media (min-width:1000px)` di `app.css`.
- Le scritte grandi scelgono da sole la misura: se cambia il nome di una squadra vanno aggiornati `w` e `w1` in `SQ`.
- In cima ad `app.js` ci sono il numero del torneo sul sito ULMi (`TORNEO`), le squadre con colori e stemmi (`SQ`), le giornate della prima fase (`GIORNATE`) e quante squadre vanno in Ice League (`IN_ICE`).
- La seconda fase (Ice League e Frost League) va aggiunta quando ULMi ne pubblica il calendario.
- A ogni modifica cambia `VERSIONE` in `app.js`.
