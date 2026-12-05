# Drift — garage (titolo provvisorio)

Un gioco di drift a tutto schermo, da giocare col telefono in orizzontale. Per ora c'è il **garage**: i primi due modelli (Kaminari GT e Furetto, disegni originali) in 3D, da girare col dito, con vernici, alettoni e cerchi da cambiare.

Una pagina sola, senza librerie e senza immagini: `python3 build.py` mette insieme `index.html` dai file in `src/`.

- `00_base.js` numeri, curve, matrici
- `10_maglia.js` le maglie di triangoli e i modi per costruirle (superfici da funzioni, tornio, lastre, tagli netti fra materiali)
- `20_gl.js` il disegno (WebGL 2): vernice, vetro, metallo, gomma, fari; pavimento lucido con riflesso e ombra
- `30_carrozzeria.js` dal disegno dell'auto (fianco, alto, muso, coda) alla maglia
- `35_ruote.js` gomma, cerchio (tre disegni), disco e pinza
- `40_gt.js`, `41_furetto.js` i due modelli
- `50_parti.js` specchietti, scarichi, lama, estrattore, alettoni
- `90_garage.js` la scena, la telecamera, le scelte
