# Driftland (isola 3D) — a che punto siamo

Il gioco si chiama **Driftland** (deciso dall'utente il 6 dicembre). Repository GitHub da creare a mano dall'utente (`BLFRLRNZ/Driftland`: da qui non si possono creare repository); poi: add_repo con accesso in scrittura, `git remote add origin …`, `git push -u origin main`, e GitHub Pages sul ramo main (cartella principale). Il sito si costruisce con `python3 sito.py` dalla cartella principale.

Artifact «Drift · isola» (slug 189565bd-cfe2-493f-8793-5b0465700cf1; artifact rinominato «Driftland», ultima versione pubblicata 1796517185-2f32, la numero 10; il garage è «Driftland · garage», slug b5246aee-9603-477d-9abb-486022bc41f1, versione 1796516120-3ff4). Si costruisce con `python3 build.py index.html` da questa cartella.
Strumenti di prova in /home/claude/isola/strumenti: vedi.py (foto in punti dati; angolo 9 = strada più vicina; `vis=N` sceglie la visuale),
guida.py (guida a fasi), giro.py (guida a caso con disegno), prove3.py (menu, tocco, verticale), traffico.py, carta.py (pianta dall'alto), foglio.py.

## IN CORSO (chiesto il 6 dicembre, ore 1:36 e 1:41): prima di abbellire ancora la mappa
1. **Guida**: «è impossibile guidare senza driftare, e quindi è impossibile affrontare certe curve». L'auto deve tenere in curva; la derapata parte solo quando la si cerca (freno a mano), il gas la tiene. Modello in demo_auto.js (passoAuto).
2. **Fisica degli oggetti**: «i pali della luce si schiacciano semplicemente a terra», «le macchine rimbalzano». Pali che cadono davvero, oggetti che volano e rotolano, auto urtate come corpi rigidi.
3. **Suono**: «il rumore delle auto è pessimo, vorrei un vero rombo». Motore rifatto con cicli di scoppi generati.
Ordine: guida, suono, oggetti; a ogni passo prova, commit, pubblicazione. Poi si torna alla mappa (lista qui sotto).

## Fatto (5-6 dicembre)
- Garage e gioco uniti (chiesto dall'utente): sull'isola c'è LA BASE (M.base, costruita in isola.js vicino alla partenza); fermandosi sul piazzale davanti alla serranda si entra nel garage, che gira dentro la stessa pagina in un riquadro isolato (creaGarage in pagina.html, codice di ../src/90_garage.js); si esce in strada con l'auto montata. Il garage a parte (garage.html, artifact «Driftland · garage») non serve più.
- Mondo 3D (mondo3d.js): terreno a più misure, palazzi con finestre e tetti, muretti, alberi a più ciuffi, pali, oggetti lisci dai cubetti, auto del garage.
- Visuali: DALL'ALTO (di serie, 41° dalla verticale, alla Smash Bandits), MEDIA, DA DIETRO. Finestra rotonda su ciò che copre l'auto.
- Semafori e lampioni spostati sul marciapiede (MAPPA.sistemaPali). Linee d'arresto agli incroci. Cartelli di stop.
- Borgo vecchio: vicoli lastricati con scolo, quattro stradine in più, fontana, cortili con ulivi.
- Oggetti nuovi: tavolino, sedia, bici, posta, fioriera, vaso; auto in sosta lungo i viali.
- Traffico (demo.js: traffico): 16 auto che girano, frenano, svoltano; urtate diventano rottami.
- Ombre delle nuvole; tetti con coppi, comignoli, macchine dell'aria.
- Il traffico si ferma al rosso e svolta con una curva (demo.js: semaforoPer, nodi, T.curva). Facciate con portoni, marcapiano, cornicioni, balconi.
- Semafori che cambiano colore (verde, giallo, rosso), gabbiani con l'ombra, pensiline ed edicole, tende sopra le vetrine, barche in mare, frecce a terra sui viali.

## Chiesto dall'utente, ancora da fare o da migliorare
- «Vedi dove mancano cose che normalmente ci sono, metticele»: altri dettagli di città (fermate dell'autobus, edicole, insegne, tombini, parcheggi segnati, passaggi a livello…).
- Più vita: pedoni?, fumo dai comignoli, barche che si muovono, polizia?
- Prossimi passi già decisi: bancarelle del mercato con i tendoni in Piazza del Mercato, cassonetti vicino ai palazzi, parcheggi con le strisce, lampioni a muro nel borgo, staccionate in campagna; poi auto in sosta e del traffico meno «a blob».
- Chiome ancora migliorabili; palazzi del centro poveri (facciate piatte, niente portoni e negozi visibili dall'alto).
- Il terreno è piatto (il monte non sale). Le auto in sosta e del traffico sono figure semplici.
- Mai provato su un telefono vero: velocità sconosciuta.
- Domande aperte all'utente: repository GitHub nuovo per il gioco? nome del gioco?
