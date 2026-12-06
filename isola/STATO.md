# Driftland (isola 3D) — a che punto siamo

Il gioco si chiama **Driftland** (deciso dall'utente il 6 dicembre). Repository GitHub: **BLFRLRNZ/Driftland** (creato dall'utente; `origin` di /home/claude/drift3d, ramo main: dopo ogni passo `git push origin main`). GitHub Pages lo deve accendere l'utente (Settings → Pages → ramo main, cartella principale); il sito si costruisce con `python3 sito.py` dalla cartella principale.

Artifact «Driftland» (slug 189565bd-cfe2-493f-8793-5b0465700cf1): ultima versione pubblicata la **20**, id `1796575566-22a5` (da passare come base_version alla prossima pubblicazione, dopo `list_files`). Si costruisce con `python3 build.py index.html` da questa cartella (i pezzi possono includerne altri: `/*@nome.js@*/`). Il vecchio «Driftland · garage» (slug b5246aee-9603-477d-9abb-486022bc41f1) è superato: chiedere all'utente se cancellarlo.
Strumenti di prova in /home/claude/isola/strumenti (copia in isola/strumenti): vedi.py (foto in punti dati; angolo 9 = strada più vicina; `vis=N` sceglie la visuale), **alto.py** (telecamera libera: "x,y,verso,distanza,inclinazione", senza scritte sopra),
guida.py (guida a fasi), giro.py (guida a caso con disegno), prove3.py (menu, tocco, verticale), base.py (garage), traffico.py, urti.py, citta.py (scorribanda), pista.py (pilota su tutte le strade), carta.py, foglio.py, js.py.
**tenuta.js** (`node strumenti/tenuta.js [demo_auto.js] [breve]`: la «tenibilità» a tavolino: 418 prove tra gas e leva tenuti su tre fondi, uscite dal traverso, freno a mano, spintoni; conta le volte che l'auto è persa, cioè oltre i 60° di traverso),
**banco.js** (`node strumenti/banco.js [demo_auto.js]`: la guida a tavolino: linea retta, colpo di sterzo, tutto sterzo a vari gas (dove parte la coda), curva a gomito, rilascio/frenata/gas a fondo in curva, la ripresa, slalom, freno a mano, passo d'uomo, fondi scivolosi),
guida.py accetta fasi «passi|st|gas|mano|freno», `vis=N` e `lato=dist,incl[,angolo]` (telecamera libera sull'auto), pista.py [da:a] [auto] [alat] (il pilota dosa il gas in curva e sterza secondo la curva: è la guida «pulita»),
prove3.py prova anche la leva del gas col tocco (gas, freno, retromarcia, scivolata sul tasto MANO),
**giri.py** pagina [minuti] (il traffico da solo per N minuti di gioco, con un rottame seminato in corsia ogni 25 s: conta marce indietro, scatti di sterzo, salti, fuori asfalto, contromano, auto sovrapposte, auto bloccate, stalli, aggiramenti),
**manovre.py** pagina prefisso "strada,s,verso,k;x,y,angolo,dist,incl;quante;passi[;strada,dx,dy][;strada,s,verso,k,rotazione]" (fa nascere un'auto del traffico e la fotografa dall'alto mentre fa la manovra; il quinto pezzo forza una svolta, il sesto mette un rottame).

## Guida tenibile: il traverso si comanda, niente più testacoda (chiesto il 6 dicembre, ore 16:33)

«Ma non c'è qualche pacchetto già con la fisica per la macchina da scaricare gratuitamente? Perché ora l'hai resa ingestibile praticamente. La macchina si gira del tutto.»
FATTO, provato al banco e nel gioco, pubblicato (versione 20: l'id è in cima). Il modello a due assi della versione 19 resta (sezione sotto); cambia chi tiene il volante quando il retrotreno scivola, e come le ruote dietro perdono tenuta col gas.
- **I pacchetti**: da questa chat npm si raggiunge e i repository pubblici di GitHub si clonano (con add_repo). Scaricato e letto `spacejack/carphysics2d` (licenza MIT; è il modello di Marco Monster, «Car Physics for Games», quello che usano in tanti):
  sta in /home/claude/spacejack/carphysics2d, NON è nel gioco. È più semplice del nostro: gomme che arrivate al massimo non perdono più niente, il gas non toglie tenuta di lato (quindi niente sovrasterzo di potenza: la coda parte solo
  col freno a mano), sterzata ridotta con la velocità. È «gestibile» proprio perché gli manca quello che l'utente aveva chiesto alle 15:57. Motori completi (Planck.js, cannon-es, Rapier, ammo.js) fanno la stessa fisica delle gomme
  e vorrebbero rifare urti e mappa: non servono. La docilità viene da taratura e aiuti, non dal pacchetto: è quello che si è fatto qui.
- **Che cosa non andava** (versione 19): col gas a fondo alle ruote dietro restava il 30% della tenuta di lato fino a 80 km/h, e se la leva restava dalla parte della curva l'aiuto al controsterzo spariva (`dentro`):
  ogni sbandata diventava un testacoda (al banco: 81° di traverso in 1,8 s e auto quasi ferma). In 40 minuti di guida «da telefono» a caso (`node strumenti/teppista.js [demo_auto.js] [quello di prima]`): auto persa 459 volte con la GT, velocità media 40 km/h.
- **Le mani sul volante** (`passetto` in src/demo_auto.js, parametri spiegati sopra AUTO): quando il retrotreno scivola (`scivR`) le ruote davanti seguono la direzione della corsa (`cas`) e in più tirano dentro o fuori
  quel tanto (`aS`, al massimo `derivaS`) che porta il traverso all'angolo chiesto dalla leva: `traverso` 0,7 rad a fondo corsa (a regime sono 34°), metà leva metà angolo, leva al centro l'auto si raddrizza, leva dall'altra parte passa di là.
  La rotazione è frenata rispetto a quella della corsa (`tieniD` su `r - c.wP`; `c.wP` è la velocità con cui gira la corsa, filtrata con `tauD`: derivare l'angolo di traverso direttamente faceva dondolare sotto i 50 km/h).
  Col freno a mano l'angolo chiesto sale a `traversoM` (1,0 rad) e la frenata della rotazione cala (`tieniM`): la coda parte svelta e arriva a 50-60°; mollandolo l'angolo in più se ne va piano (`tauMano`), così il traverso continua nel gas senza buche.
  Oltre `tag0` (0,95 rad) il motore taglia e oltre 0,7 rad mollano i freni davanti: sono le due cose che facevano girare l'auto del tutto.
- **Le gomme dietro col gas**: finché tengono, il gas toglie tenuta di lato più dolcemente (`ell` 3 invece del cerchio netto); una gomma che sta già scivolando di lato ha meno da dare (`tieneS` 0,8) e slitta prima: per far partire il traverso
  serve il gas quasi a fondo (da 0,9 in su con la GT sotto i 75 km/h circa), per tenerlo ne basta 0,7-0,8. `giroPieno` 0,35 (col volante in buone mani può essere basso: dà margine alle ruote davanti per tenere l'angolo).
- **Che cosa fa** (tenuta.js e banco.js, GT): tutto gas e tutto sterzo → la coda esce in un secondo, si ferma a 34° e ci resta mentre l'auto accelera (da 50 a 92 km/h in 2,7 s); leva a 0,6 → 19°; gas fino a 0,85 → pulita, niente traverso;
  oltre i 90 km/h il motore non ce la fa e l'auto sottosterza (giusto). Via il gas o leva al centro → dritta in 0,6-1 s, dall'altra parte al massimo 2-4°. Leva dall'altra parte → cambio di lato in 1,3 s senza girarsi.
  Freno a mano 0,4-0,5 s → 40-48° e poi 34° tenuti col gas; tenuto 1,2 s → 55-60°, e mollandolo torna a 34° (col gas) o dritta (senza). Da fermi tutto gas e tutto sterzo → parte in traverso, non fa più il tondo.
  Su bagnato ed erba tiene 29-36° a ogni gas. In presa non è cambiato niente (0-100 in 4,2 s, 1,1 g di lato, slalom, rilascio, frenata in curva: uguali alla 19). Furetto: col gas la coda parte solo sotto i 45 km/h; col freno a mano 35-55° che durano 1-3 s.
  Conteggio: auto persa (oltre 60°) 4 prove su 418 (prima 217): sono gli spintoni da 170°/s presi mentre si è già in traverso a tutto gas. Guida a caso 40 minuti: persa 12 volte (prima 459), velocità media 108 km/h (prima 40).
- **Nel gioco** (demo.js): coi tasti e in automatico il gas cala del 25% a tutto sterzo (prima 32%: così un traverso partito col freno a mano si tiene). Suggerimenti nuovi: «DI TRAVERSO: MENO GAS E RIENTRA» e «LO STERZO DECIDE L'ANGOLO, IL GAS LO TIENE»
  (tre volte in tutto, chiave `isola_coda2`). I punti delle derapate non sono stati toccati: adesso un traverso lungo è facile, quindi i punti salgono più in fretta di prima.
- **Prove**: tenuta.js, banco.js, robustezza (576 mila passi a caso: nessun numero impazzito), pilota su tutte le 70 strade nei due versi con le due auto (138/140 ciascuna, zero botte: fuori solo il sentiero del parco), scorribanda in città, urti,
  giro a caso, menu e tocco con la leva, base, traffico; nel gioco il traverso tenuto, il freno a mano e il cambio di lato danno gli stessi angoli del banco. NON provato: il telefono vero e la sensazione al pollice.
- **Se l'utente la vuole diversa** (numeri in AUTO): più o meno angolo a leva piena = `traverso` (0,6 → 28°, 0,8 → 39°); coda che parte già con meno gas = `ell` più basso o `spinta` più alta; che parta solo col gas proprio a fondo = `ell` più alto (provato 5: a 0,95 di gas non parte più, a 1 sì);
  traverso che si tiene con meno gas = `tieneS` più basso (provato 0,7: si tiene da 0,6 di gas); freno a mano più o meno cattivo = `traversoM`, `tieniM`; rientro più lento e morbido = `tieniP` più basso; di nuovo il testacoda a leva piena = `traverso` 1,3 e `taglio` 0 (provato: persa 86 prove su 418);
  un interruttore «AIUTI» nel menu non c'è: si può aggiungere.

## (in parte superata dalla sezione qui sopra: sterzo in sbandata, `giroPieno`, testacoda) Guida come una vera trazione posteriore + leva del gas (chiesto il 6 dicembre, ore 15:57)

«Quando giri adesso rallenta, frena molto la macchina. In una macchina vera a trazione posteriore, quando acceleri e giri troppo, vai in testacoda. Vorrei una fisica di guida più simile a una macchina vera.
Come acceleratore, invece che un tasto, una leva: avanti accelera al massimo, tutta indietro prima frena, poi da fermi continua in retromarcia.»
FATTO, provato al banco e nel gioco, pubblicato (versione 19: l'id è in cima). La «guida in presa» del pomeriggio (sezione sotto: strisciata, cerchio sulla spinta, prontezza) NON C'È PIÙ: il passo dell'auto è stato riscritto.
- **Il modello** (`passetto`/`passoAuto` in src/demo_auto.js; i parametri sono spiegati lì, sopra AUTO): due assi. Per ogni asse l'angolo di deriva delle gomme e la loro curva (salgono fino al picco, poi scivolano tenendo l'88%);
  carico che si sposta accelerando/frenando (h/passo) con gomme che rendono un po' meno se più caricate; cerchio di aderenza: quel che la gomma spende in avanti (motore alle ruote dietro, freni 76% davanti) non c'è più di lato
  (dietro, col gas, resta almeno `giroPieno` = 30%); freno a mano = ruote dietro bloccate che strisciano; la rotazione dell'auto nasce dalle forze (non è più comandata). Passetti da 1/240 s; sotto i 3,5 m/s l'auto segue le ruote (cinematica).
  Niente più «der», «tieni l'angolo», strisciata, prontezza: quello che succede viene dalle forze.
- **Lo sterzo**: la leva gira le ruote (c.dst, quello che si vede). Ad andatura a fondo corsa dà la sterzata della curva più stretta che le gomme reggono (`ayMax`, `sterzoAlta`). Unico aiuto: quando il retrotreno scivola (deriva dietro oltre il picco)
  le ruote davanti seguono da sole la direzione della corsa (`allinea` 0,85: il controsterzo viene da sé lasciando la leva); ma se la leva è tenuta dalla parte della sbandata l'aiuto sparisce, e l'auto si gira.
- **Che cosa fa** (banco, GT): tutto sterzo e gas fino a 0,7 → gira pulita e intanto accelera (niente più rallentamento finto); gas 0,85 → la coda parte piano; gas a fondo sotto i ~90 km/h → testacoda in 1,5 s (oltre, il motore non ce la fa: giusto);
  da fermi tutto sterzo e tutto gas → il tondo. Leva al centro (anche a gas giù) → si riprende da sola in 1-1,5 s. Rilascio in curva → il muso entra (5-15° di traverso) ma non si gira. Frenata a fondo in curva → stabile, gira poco; a metà freno gira.
  Freno a mano → 45-70° di traverso dopo un secondo, poi con gas a metà tiene un paio di secondi e torna dritta. Slalom a 90 e 140 km/h: composta. Furetto: più leggero, la coda parte col gas solo sotto i 50 km/h.
  Tenuta di lato ~1,1 g (prima 1,5 finti): 0-100 in 4,2 s (GT) e 5,1 s (Furetto), frenata da 100 in 37 m.
- **La leva del gas** (demo.js: LEVA, leva(), valoreLeva, suLeva, comandi): guida verticale a destra, il dito la prende ovunque nella sua fascia; in su il gas (proporzionale, a fondo prima del bordo), al centro un po' di folle,
  in giù il freno e, da fermi, la retromarcia (è passoAuto che passa dal freno alla retromarcia sotto i 0,6 m/s). Lasciata torna al centro. Il tasto MANO sta alla sua sinistra: il pollice può scivolarci sopra dalla leva e tornare.
  Con la leva, la leva dello sterzo non frena più tirandola indietro. Menu: GAS: LEVA / TASTI / AUTOMATICO (`opt.comando` 0/1/2); coi tasti e in automatico il gas cala del 32% a tutto sterzo (un tasto non si dosa). Tastiera: frecce, X, C, Z/spazio.
- **Effetti**: fumo e segni dalle gomme dietro quando scivolano davvero (deriva oltre il picco, slittamento del motore, freno a mano), segni davanti in frenata forte e in sottosterzo, motore che va su di giri quando le ruote slittano, fischio vicino al limite,
  ruote davanti disegnate all'angolo vero. Suggerimenti: «CODA CHE PARTE? MENO GAS, LEVA AL CENTRO» (tre volte), scritta sulla leva nei primi secondi. Tolto «CURVA LARGA?».
- **Prove**: banco.js; robustezza (comandi, fondi e passi di tempo a caso per 576 mila passi: nessun numero impazzito; da ferma non si muove; retromarcia); nel gioco: pilota su tutte le 70 strade nei due versi con le due auto (138/140 ciascuna, zero botte: fuori solo il sentiero del parco),
  scorribanda in città, urti, giro a caso, menu, tocco con la leva, base. NON provato: il telefono vero e la sensazione al pollice (soprattutto: quanto è facile tenere una derapata con leva e sterzo).
- **Se l'utente la vuole diversa** (numeri in AUTO): coda che parte prima/dopo col gas = `spinta` (e `giroPieno`); più stabile al rilascio/in frenata = `muD` più alto o `h` più basso, `rf`; più pronta/pigra a girarsi = `kz`; più aiuto nel controsterzo = `allinea`;
  più aderenza in generale = `muA` e `muD` insieme; derapata più lunga col freno a mano = `muMano` più basso.

## (superata dalla sezione qui sopra) Guida in presa (chiesto il 6 dicembre, ore 15:09: «la macchina non gira, non è reattiva; il drift va bene così, ma sul resto la macchina non va bene… più realistica»)

FATTO, provato al banco e nel gioco, pubblicato (versione 18). Tutto in `passoAuto` (src/demo_auto.js), e vale solo a retrotreno a posto e gomme sotto il picco (`inPresa`): in derapata non cambia niente
(50 righe di derapata del banco confrontate prima/dopo: uguali entro l'ultima cifra).
- **Che cosa non andava** (misure di prima, GT): a tutto sterzo l'auto ci metteva 0,3 s a girare e dopo mezzo secondo si era spostata di 20-30 cm; col gas giù non girava proprio (da 50 km/h servivano 67 m in avanti per una curva a gomito,
  perché accelerava e allargava: cerchio di 150 m a 130 km/h); frenando andava quasi dritta; cambio di corsia in 1,6 s.
- **Sterzo pronto** (`pronta`, `tauPresa`): il muso si mette subito all'angolo che serve alle gomme per la curva chiesta (correzione sull'angolo di deriva, con il valore di regime calcolato dalla curva delle gomme), invece di arrivarci girando al passo della curva.
  Rotazione al 90% in 0,13 s; accelerazione di lato piena in 0,25-0,3 s; smorzato (uno slalom resta entro ±6° di deriva).
- **Più tenuta in presa** (`presa` 1,55 GT / 1,65 Furetto fino a 60 km/h, `presaAlta` 1,2 / 1,25 oltre i 190): circa 1,5 g di lato a piede alzato, 1,3 col gas. Raggio minimo più stretto (`raggio` 5,4 / 4,6 m).
- **La curva si stringe da sola** (`strisciata`): le gomme sterzate frenano (fino a ~3 m/s² a tutto sterzo); **cerchio di aderenza** (`cerchio`): a gomme tutte impegnate di lato la spinta cala (resta il 20-25%).
  Così: tutto sterzo col gas = l'auto perde un po' di velocità e chiude (da fermi finisce in tondo a 29 km/h su 5,5 m di raggio, non più a 130 km/h su 150 m); alzando il piede chiude di più; frenando ancora di più (`frenoGiro` 0,2: si entra in curva frenando).
- **Numeri adesso** (GT, `node strumenti/presa.js`): gomito da 90 km/h a piede alzato 31 m in avanti (prima 55), col gas 48 m (prima 142), frenando si ferma in 21 m girando; da 50 km/h col gas 17 m (prima 67), alzato 11 m (prima 19);
  di lato dopo 0,5 s 0,8 m (prima 0,2), dopo 1 s 4,3 m (prima 1,8); cambio di corsia 1,2 s (prima 1,6). Il Furetto un po' più svelto.
- **A vista** (demo.js, mondo3d.js): la carrozzeria si corica in curva e beccheggia in frenata e accelerazione dalle accelerazioni vere (`car.rollio`, `car.becco`); le ruote davanti ad andatura sterzano di quanto serve alla curva (poco, in velocità);
  gli stop si accendono frenando (tasto, leva tirata o freno a mano), se no stanno a luce di posizione.
- **Suggerimento**: le prime tre volte che si allarga in curva a gas giù compare «CURVA LARGA? ALZA IL GAS O FRENA» (`isola_larga` nel telefono).
- **Prove**: banco (presa.js, banco.js), fondi che tengono meno e passaggi asfalto/erba (niente scatti né derapate involontarie), nel gioco: pilota automatico su tutte le 70 strade nei due versi con le due auto (GT 139/140, Furetto 140/140, zero botte; la sola fuori è il sentiero del parco)
  e con curve tirate a 11 m/s² di lato (prima impossibile: tutte le strade d'asfalto pulite), scorribanda in città, urti, giro a caso, menu/tocco/garage, traffico: nessun errore. NON provato: il telefono vero e soprattutto la sensazione al pollice.
- **Se l'utente la vuole diversa**, i numeri sono nelle due righe di AUTO in demo_auto.js: più/meno agile = `presa`; più/meno nervosa = `pronta`; rallenta troppo/poco in curva = `strisciata` e `cerchio`; gira troppo poco frenando = `frenoGiro`.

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
