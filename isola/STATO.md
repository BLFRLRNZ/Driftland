# Driftland (isola 3D) — a che punto siamo

Il gioco si chiama **Driftland** (deciso dall'utente il 6 dicembre). Repository GitHub: **BLFRLRNZ/Driftland** (creato dall'utente; `origin` di /home/claude/drift3d, ramo main: dopo ogni passo `git push origin main`). GitHub Pages lo deve accendere l'utente (Settings → Pages → ramo main, cartella principale); il sito si costruisce con `python3 sito.py` dalla cartella principale.

Artifact «Driftland» (slug 189565bd-cfe2-493f-8793-5b0465700cf1): ultima versione pubblicata la **17**, id `1796565344-c65c` (da passare come base_version alla prossima pubblicazione, dopo `list_files`). Si costruisce con `python3 build.py index.html` da questa cartella (i pezzi possono includerne altri: `/*@nome.js@*/`). Il vecchio «Driftland · garage» (slug b5246aee-9603-477d-9abb-486022bc41f1) è superato: chiedere all'utente se cancellarlo.
Strumenti di prova in /home/claude/isola/strumenti (copia in isola/strumenti): vedi.py (foto in punti dati; angolo 9 = strada più vicina; `vis=N` sceglie la visuale), **alto.py** (telecamera libera: "x,y,verso,distanza,inclinazione", senza scritte sopra),
guida.py (guida a fasi), giro.py (guida a caso con disegno), prove3.py (menu, tocco, verticale), base.py (garage), traffico.py, urti.py, citta.py (scorribanda), pista.py (pilota su tutte le strade), carta.py, foglio.py, js.py.
**giri.py** pagina [minuti] (il traffico da solo per N minuti di gioco, con un rottame seminato in corsia ogni 25 s: conta marce indietro, scatti di sterzo, salti, fuori asfalto, contromano, auto sovrapposte, auto bloccate, stalli, aggiramenti),
**manovre.py** pagina prefisso "strada,s,verso,k;x,y,angolo,dist,incl;quante;passi[;strada,dx,dy][;strada,s,verso,k,rotazione]" (fa nascere un'auto del traffico e la fotografa dall'alto mentre fa la manovra; il quinto pezzo forza una svolta, il sesto mette un rottame).

## Auto del traffico (chiesto il 6 dicembre, ore 12:13: «sono delle saponette colorate… vanno marcia indietro… arrivano alla fine della strada e si invertono con un movimento strano»)

FATTO, provato e pubblicato (versione 17). Che cosa non andava: i modelli erano cubetti lisciati a metà risoluzione (le «saponette»); le sagome avevano il muso dalla parte sbagliata rispetto al verso di marcia (sembravano in retromarcia);
la circonvallazione, la litoranea e la rotonda erano fuori dal traffico, così ogni via del centro finiva con un dietro-front sul posto.

- **Modelli** (`src/auto_npc.js`, incluso in mondo3d.js): sei auto a poligoni, disegni originali (berlina, utilitaria, furgone, pick-up col cassone, familiare con le barre, coupé) per dodici colori = 72 varianti, ~1000 triangoli l'una:
  scocca a sezioni, abitacolo con vetri, ruote con cerchi a razze, fari, frecce, calandra, targhe, fanali, paraurti, specchietti; il taxi è la berlina gialla. Muso verso +x. Materiali nuovi nello sfumatore: 160 vernice lucida, 176 metallo dei cerchi.
  Le misure per modello stanno in `MAPPA.AUTO_STILI` (le usa anche la fisica: `forma(o)` in fisica.js); `MAPPA.stileAuto(k)`. Le maglie si preparano una per fotogramma all'inizio (`magliaAuto`), ombra a terra per quelle in movimento. I cubetti restano solo per la carta 2D.
- **Rete** (`rete()` in demo.js): viali, litoranea, passi, rotonda (senso unico antiorario), strade d'asfalto e gli anelli di servizio corti. Per ogni strada i nodi `R._tn` (incroci, con `N.g` = capofila: gli incroci a meno di 24 m fanno gruppo),
  `R._tc` (scarto della corsia), `R._poi0/1` (la strada che la continua oltre l'incrocio, nei due sensi: corso Sud ↔ via al Mare, via dei Giardini ↔ la 53). In rotonda niente semafori (tolti anche dalla mappa).
- **Guida** (`traffico(dt)`): a ogni incrocio sceglie tra dritto e svolte possibili (`scelte`: niente forcelle, niente curve più strette di ~3 m, niente monconi senza uscita, strade cieche di rado); svolta lungo una curva di Bézier (`curvaVerso`), velocità secondo la curva;
  in fondo a una strada chiusa fa una vera inversione a U dentro la carreggiata (`inversione`) e torna nell'altra corsia; nasce lontano dagli occhi (185 m davanti, 85 m ai lati/dietro) e già voltata verso l'uscita nelle strade chiuse.
- **Precedenze**: registro `N.g.dentro` (Map auto → {fino, R, dir, gira}): entra chi arriva per primo ed è primo della sua fila; gli altri entrano solo se non gli tagliano la strada, se no aspettano fuori. Semaforo rosso: non ci si segna. Chi è fermo da più di 2,5 s dietro a un ostacolo lascia libero l'incrocio.
- **Chi c'è davanti**: si guarda lungo il proprio cammino (`cammino`: 11 punti fino a 17,5 m, anche in curva), non lungo il muso. Dietro alle altre auto 7,2 m, dietro a chi gioca fermo 10,5 m, dietro a rottami e oggetti pesanti 11 m.
- **Aggiramento** (`aggira`): dopo 1,6 s fermi dietro a un ostacolo che non si muove (rottame, cassonetto, auto ferma di chi gioca) l'auto si allarga dalla parte dove c'è posto, lo passa piano e rientra; contromano solo se dall'altra parte non arriva nessuno per 60 m;
  attraverso un incrocio solo impegnandolo tutto per sé; anche dagli ultimi metri di una svolta. Se non si può, aspetta. Stallo tra due auto ferme l'una per l'altra: dopo 4 s passa quella nata prima.
- **Rottami del traffico** (`ROTTAMI`): restano finché chi gioca è entro 240 m (150 m se sono più di 30), poi spariscono (se no la città si riempie).
- **Mappa**: un'auto in sosta finiva nella corsia della litoranea al porto (dove il viale del Porto le si affianca): le auto in sosta lungo i viali ora saltano i punti dentro la carreggiata di un'altra strada. Scansione di tutte le corsie: nessun ostacolo fermo.
- **Prove sulla versione finale**: giri.py 3 × 12 minuti con ~29 rottami l'una: marce indietro 0, scatti 0 (giro massimo 1,8 rad/s), salti 0 (massimo 0,29 m), fuori asfalto 0, contromano 0, sovrapposte 0, stalli 0, 5–17 aggiramenti, ~480 svolte e ~10 inversioni a prova;
  restano 7–9 attese oltre i 6 s a prova (rottame non aggirabile o traffico in arrivo). pista.py 138/140 senza una botta (le 2 sono il sentiero del parco, come prima), citta.py, urti.py, giro.py, prove3.py, base.py, traffico.py, vedi.py: nessun errore.
  Foto: prima/adesso nel parcheggio, traffico in rotonda dalla vista di gioco, sequenze dall'alto di rotonda, svolta, inversione e aggiramento. NON provato: telefono vero (il browser di prova non ha la GPU).
- **Da sapere / possibili passi avanti**: le auto del traffico non spostano gli oggetti leggeri finiti in strada (ci passano sopra); non sorpassano le auto in coda; le luci dei freni sono fisse; un rottame dentro un incrocio a T può fermare chi arriva dalla strada che finisce lì.

## Palazzi e case (chiesto il 6 dicembre, ore 9:58: «le case sono abbastanza spogli… prendi come esempio Smash Bandits, voglio quel tipo di pienezza nella mappa»)
FATTO, provato e pubblicato: versione 16 dell'artifact, id `1796554069-db5f` (poi superata dalla 17, vedi sopra); su GitHub fino al commit «Palazzi e case: botteghe del borgo…». Dove sta il lavoro:
- **src/palazzi.js** (nuovo, incluso in mondo3d.js): il costruttore 3D di tutti gli edifici. Famiglie: `pal` (fin 'finestre'), `casa`, `borgo` (fin 'persiane'), `capan` (fin 'nastro'), `torre` (fin 'vetrata'), `cont`, `nudo`.
  Stili che la mappa può dare a un edificio: `mat`/`matTetto` (materiale), `cat: 'liscio'` (palazzo serio: niente balconi né panni), `cat: 'mon'` (monumento di pietra), `cat: 'aereo'`, `fronte: [x, y]` (da che parte sta la facciata),
  `vialetto: [x, y]` (dove sta il garage delle villette), `facciata: [x, y]` (portali e rosone del duomo), `insegna: 'NOME'` (scritta in cima, sul muro e sul tetto), `botteghe: [...]` (mestieri tra cui scegliere), `chiosco`, `box: n`, `sopra` (eliporto, piscina).
  I volumi vanno nel cantiere della cella, i dettagli in `cantD` (uniti dopo `nEd`: oltre 430 m non si disegnano).
- **Materiali** (mondo3d.js, FS_M): il quarto numero del colore di ogni punto dice il materiale (tabella in cima allo shader): finestre, vetrine, porte, serrande, ringhiere (a bacchette, con lo scarto), insegne (atlante `uAtl`, 8 × 32 caselle da 256 × 64: `ATL` in palazzi.js), tetti, muri.
- **Botteghe** (mappa.js: `NEGOZI`, `botteghe`, `versoStrada`, `latoVerso`; chiamata in isola.js con `B.botteghe`): circa 730 negozi sui lati che danno sulla strada (l.neg), ognuno col nome, la tenda e la sua roba sul marciapiede.
  Oggetti nuovi: cavalletto, espositore, stender, botte, griglia, tavolo, piscinetta, altalena, cuccia, stendino, trampolino, pattumiera, cassetta; steccato in due colori. Gli oggetti sono passati da 3.200 a 10.000.
- **isola.js**: lotti delle villette (steccati, vialetto, garage, giardino dietro), piazze dei grattacieli (chioschi, fontane, aiuole, rastrelliere, fioriere), condomini (posti auto, giardino), alberghi (terrazza, piscina, tennis, bocce),
  capannoni (rimorchi, cataste), borgo (vasi, sedie, bici davanti alle case; qualche bottega), duomo col tetto a capanna, cabine a righe. Il posto della BASE è riservato con il bit 32 della griglia: la base ora è a (1092, 1179), 12 m più a sud di prima.
- Numeri: triangoli fermi da 720.000 a 945.000; costruzione del mondo 3D circa 1,2 s su questo computer; un passo di fisica 0,18 ms.
- Prove fatte (tutte senza errori): pilota su 70 strade nei due versi (138 su 140 pulite, zero urti; le 2 restanti sono il sentiero del parco, come prima), scorribanda in città 60 s, giro a caso, menù e comandi a tocco, garage, urti, traffico, foto prima/dopo in sei punti.
- NON verificato: niente su telefono vero (velocità, come si legge sullo schermo piccolo); le ringhiere a bacchette da lontano diventano una retina (sul telefono, più fitto di qui, dovrebbe vedersi meglio).
- Idee rimaste: camion e muletti veri nei piazzali, canestri e nani da giardino, fumo dai comignoli, insegne che si accendono.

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
- Chiome ancora migliorabili.
- Il terreno è piatto (il monte non sale). Le auto in sosta e del traffico sono figure semplici.
- Mai provato su un telefono vero: velocità sconosciuta.
- Domande aperte all'utente: accendere GitHub Pages; cancellare il vecchio artifact «Driftland · garage»?
