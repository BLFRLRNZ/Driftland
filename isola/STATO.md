# Driftland (isola 3D) — a che punto siamo

Il gioco si chiama **Driftland** (deciso dall'utente il 6 dicembre). Repository GitHub da creare a mano dall'utente (`BLFRLRNZ/Driftland`: da qui non si possono creare repository); poi: add_repo con accesso in scrittura, `git remote add origin …`, `git push -u origin main`, e GitHub Pages sul ramo main (cartella principale). Il sito si costruisce con `python3 sito.py` dalla cartella principale.

Artifact «Drift · isola» (slug 189565bd-cfe2-493f-8793-5b0465700cf1; artifact rinominato «Driftland», ultima versione pubblicata 1796517185-2f32, la numero 10; il garage è «Driftland · garage», slug b5246aee-9603-477d-9abb-486022bc41f1, versione 1796516120-3ff4). Si costruisce con `python3 build.py index.html` da questa cartella.
Strumenti di prova in /home/claude/isola/strumenti: vedi.py (foto in punti dati; angolo 9 = strada più vicina; `vis=N` sceglie la visuale),
guida.py (guida a fasi), giro.py (guida a caso con disegno), prove3.py (menu, tocco, verticale), traffico.py, carta.py (pianta dall'alto), foglio.py.

## Controllo generale del 6 dicembre mattina (compito delle 4:01, rifatto da capo alle 9:17)
Niente era rimasto a metà: deposito pulito, pagina costruita identica ai sorgenti, artifact «Driftland» alla versione 14 (1796545018-3ea6).
Confronto con la versione di partenza (a78ec7e, ricostruita a parte): pali sull'asfalto 170 → 0 (semafori 154 su 156 → 0), oggetti 1513 → 3163 (19 → 28 tipi), strade 66 → 70, luoghi 32 → 33.
Prove rifatte tutte sulla versione finale: guida (presa e derapata), giro a caso col disegno, menu/tocchi/verticale (prove3.py aggiornata: voci di adesso, tasto FRENO), pilota su 70 strade nei due versi (138 su 140 puliti; i due restanti sono il sentiero del parco, più stretto della tolleranza), prova di resistenza in città, garage nella base, audio, 13+1 scene d'urto. Nessun errore.
Nota sulle prove dei tocchi: il tocco finto di Chrome consegna un movimento solo quando arriva il successivo (non è un difetto del gioco).
Restano aperti: terreno piatto; auto in sosta e del traffico semplici; cielo senza nuvole (ci sono solo le ombre delle nuvole a terra); tetti piani non rifotografati in questo controllo; niente provato su telefono vero; il suono non si può ascoltare da qui; repository GitHub ancora da creare (lo deve fare l'utente).

## IN CORSO (chiesto il 6 dicembre, ore 1:36 e 1:41): prima di abbellire ancora la mappa
1. **Guida** — FATTO e pubblicato (versione 11). L'auto tiene in curva; la derapata parte col freno a mano, gas e sterzo la tengono (passoAuto in demo_auto.js, «COME SI GUIDA»). Tasto FRENO. Prove: `node strumenti/banco.js` (manovre a tavolino) e `strumenti/pista.py pagina [da:a] [auto]` (pilota automatico su tutte le strade, senza freno a mano: tutte pulite tranne i sentieri del parco, più stretti della tolleranza).
2. **Suono** — FATTO e pubblicato (versione 12). src/suono.js (ROMBO): cicli di scoppi calcolati per motore (V8 a croce per la GT, quattro contrapposto a scarichi diseguali per il Furetto), in passo tra loro, letti più o meno in fretta secondo i giri; gas = più forte, chiaro e graffiante; limitatore, cambiate (cambio a sei marce vero in demo.js), fischio del turbo, gomme e terra. Prove: `node strumenti/rombo.js` + `python3 strumenti/rombo.py` (spettro dei cicli), `strumenti/suono.py pagina motore uscita.wav` (suonata a tavolino con misure e figura), `strumenti/audio.py pagina` (audio vero nel gioco). NON ascoltato: da qui non si può; aspettare il giudizio dell'utente (più cupo, più forte, meno graffiante…: i numeri sono in MOTORI, in cima a suono.js).
3. **Fisica degli oggetti** — FATTO e pubblicato (versione 13). Tutto in src/fisica.js (incluso dentro demo.js: la costruzione ora accetta pezzi annidati). Pali che cadono davvero (ruotano attorno al piede, rimbalzo, restano storti alle botte leggere, si appoggiano ai palazzi, lampioni e semafori si spengono); oggetti leggeri in volo con gravità, ruzzolano e si posano su un fianco; barili che si rovesciano e rotolano; auto e cose pesanti come corpi rigidi (rettangoli, spinta nel punto d'urto, attrito diverso avanti/di traverso per le auto, urti tra loro, coi muri e coi pali, in acqua affondano); idranti col getto d'acqua. Prove: `strumenti/urti.py pagina prefisso [scene]` (13 scene sulla pista dell'aeroporto, con misure e foto; telecamera fissa con window.__guarda) e `strumenti/citta.py pagina [secondi]` (un pilota travolge tutto sulle strade di città: errori, numeri impazziti, oggetti rimasti in aria o dentro i muri).
4. **Di nuovo la mappa** — in corso (versione 14): bancarelle vere al mercato (oggetto «bancarella», 5 colori, si travolgono), cassonetti e bidoni sui marciapiedi vicino ai palazzi, lanterne nei vicoli del borgo (palo «lanterna», si abbatte), steccati di legno attorno all'aia e ai campi (oggetto «steccato», si sfonda). Restano dalla lista: parcheggi con le strisce, auto in sosta e del traffico meno «a blob», palazzi del centro più ricchi, fumo dai comignoli, barche che si muovono.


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
