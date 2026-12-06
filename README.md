# Driftland

Gioco di drift in 3D su un'isola da esplorare, da giocare sul telefono in orizzontale e a tutto schermo.
Tutto è fatto a mano in JavaScript e WebGL 2, senza librerie e senza immagini: auto, isola e interfaccia sono disegnate dal codice.

- **L'isola**: l'Isola del Traverso in 3D, con la telecamera dall'alto inclinata (nel menu ci sono anche una visuale media e una da dietro), traffico, oggetti da travolgere, punti per le derapate.
- **La base**: un capannone con la serranda, vicino alla partenza (sulla minimappa è il quadratino giallo con la G). Ci si ferma davanti alla serranda e si entra nel **garage**: i modelli di auto (Kaminari GT e Furetto) con vernici, alettoni e cerchi da scegliere. Si esce in strada con l'auto montata.

## Come è fatto

| Cartella | Cosa c'è |
| --- | --- |
| `src/` | il motore delle auto (forme, maglie, materiali, garage) |
| `isola/src/` | la mappa (`mappa.js`, `isola.js`), il mondo 3D (`mondo3d.js`), la guida e il traffico (`demo.js`) |
| `icons/`, `manifest.webmanifest`, `sw.js` | quello che serve per installare il gioco sul telefono e usarlo senza rete |

Per ricostruire il sito dopo una modifica: `python3 sito.py` (scrive `index.html`, il gioco intero).
Le singole pagine si costruiscono anche da sole con `python3 build.py [uscita]` (garage) e `python3 isola/build.py [uscita]` (isola).
Lo stato dei lavori e i prossimi passi sono in `isola/STATO.md`.

## Installarlo sul telefono

Con GitHub Pages attivo sul ramo `main`, il gioco sta all'indirizzo della pagina del repository.
Su iPhone: aprirlo in Safari, poi Condividi → Aggiungi alla schermata Home. Si apre a tutto schermo; il telefono va girato in orizzontale.
