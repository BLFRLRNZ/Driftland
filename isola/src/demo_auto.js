// ===================== L'AUTO: guida, modelli a fette (per la vista di scorta in 2D), suoni =====================
// Nati in Pixel Drift 2.45 (src/g_drift.js e src/sys_core.js del repository Pixel-Box); in Driftland la guida (passoAuto) è un'altra:
// un'auto a trazione posteriore con le sue gomme davanti e dietro (vedi «COME SI GUIDA» più sotto).
const PD = (() => {
'use strict';
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t, sstep = (a, b, x) => { x = (x - a) / (b - a); x = x < 0 ? 0 : x > 1 ? 1 : x; return x * x * (3 - 2 * x); };
const angd = a => { a = (a + Math.PI) % (Math.PI * 2); if (a < 0) a += Math.PI * 2; return a - Math.PI; };
function rng(seed) { let a = seed >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

// ---------- il carattere, 5×7 punti ----------
const F57 = {
  A: [14, 17, 17, 31, 17, 17, 17], B: [30, 17, 17, 30, 17, 17, 30], C: [14, 17, 16, 16, 16, 17, 14], D: [30, 17, 17, 17, 17, 17, 30], E: [31, 16, 16, 30, 16, 16, 31], F: [31, 16, 16, 30, 16, 16, 16],
  G: [14, 17, 16, 23, 17, 17, 14], H: [17, 17, 17, 31, 17, 17, 17], I: [14, 4, 4, 4, 4, 4, 14], J: [7, 2, 2, 2, 2, 18, 12], K: [17, 18, 20, 24, 20, 18, 17], L: [16, 16, 16, 16, 16, 16, 31],
  M: [17, 27, 21, 21, 17, 17, 17], N: [17, 25, 21, 19, 17, 17, 17], O: [14, 17, 17, 17, 17, 17, 14], P: [30, 17, 17, 30, 16, 16, 16], Q: [14, 17, 17, 17, 21, 18, 13], R: [30, 17, 17, 30, 20, 18, 17],
  S: [15, 16, 16, 14, 1, 1, 30], T: [31, 4, 4, 4, 4, 4, 4], U: [17, 17, 17, 17, 17, 17, 14], V: [17, 17, 17, 17, 17, 10, 4], W: [17, 17, 17, 21, 21, 27, 17], X: [17, 17, 10, 4, 10, 17, 17],
  Y: [17, 17, 10, 4, 4, 4, 4], Z: [31, 1, 2, 4, 8, 16, 31], '0': [14, 17, 19, 21, 25, 17, 14], '1': [4, 12, 4, 4, 4, 4, 14], '2': [14, 17, 1, 2, 4, 8, 31], '3': [30, 1, 1, 14, 1, 1, 30],
  '4': [2, 6, 10, 18, 31, 2, 2], '5': [31, 16, 30, 1, 1, 17, 14], '6': [14, 16, 16, 30, 17, 17, 14], '7': [31, 1, 2, 4, 8, 8, 8], '8': [14, 17, 17, 14, 17, 17, 14], '9': [14, 17, 17, 15, 1, 1, 14],
  ' ': [0, 0, 0, 0, 0, 0, 0], '!': [4, 4, 4, 4, 4, 0, 4], '.': [0, 0, 0, 0, 0, 12, 12], ':': [0, 12, 12, 0, 12, 12, 0], '-': [0, 0, 0, 31, 0, 0, 0], '+': [0, 4, 4, 31, 4, 4, 0],
  '/': [1, 1, 2, 4, 8, 16, 16], '?': [14, 17, 1, 2, 4, 0, 4], 'x': [0, 0, 17, 10, 4, 10, 17], '<': [2, 4, 8, 16, 8, 4, 2], '>': [8, 4, 2, 1, 2, 4, 8], '=': [0, 0, 31, 0, 31, 0, 0],
  'Ù': [8, 4, 17, 17, 17, 17, 14], 'À': [8, 4, 14, 17, 31, 17, 17], 'È': [8, 4, 31, 16, 30, 16, 31], "'": [4, 4, 8, 0, 0, 0, 0], '°': [12, 18, 18, 12, 0, 0, 0], ',': [0, 0, 0, 0, 12, 4, 8], 'É': [2, 4, 31, 16, 30, 16, 31]
};
function txt(c, s, x, y, k, col, al, om) {   // k: la misura (la scritta è alta 7k); al: 0 da sinistra, 1 centrato, 2 da destra; om: con l'ombra
  s = String(s); c.font = '800 ' + (k * 9.4).toFixed(1) + 'px system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'; c.textAlign = al === 1 ? 'center' : al === 2 ? 'right' : 'left'; c.textBaseline = 'alphabetic';
  if (om) { c.fillStyle = 'rgba(0,0,0,0.55)'; c.fillText(s, x + k * 0.7, y + 7 * k + k * 0.7); }
  c.fillStyle = col; c.fillText(s, x, y + 7 * k); c.textAlign = 'left';
}
const kFit = (s, kmax, maxW) => Math.max(1, Math.min(kmax, Math.floor(maxW / (String(s).length * 6 - 1))));
const fmtT = (s, dec) => { s = Math.floor(s * 10 + 1e-6) / 10; const m = Math.floor(s / 60), r = s - m * 60; return m + ':' + (r < 10 ? '0' : '') + (dec ? r.toFixed(1) : String(Math.floor(r))); };
const hex = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const mix = (a, t, b) => { const A = hex(a), B = hex(b); return 'rgb(' + A.map((v, i) => Math.round(v + (B[i] - v) * t)).join(',') + ')'; };
// ---------- FISICA ----------
// Le due auto: trazione posteriore, modello a due assi. Misure in metri, secondi, chili; le forze sono «per chilo» (cioè accelerazioni).
//  massa: chili (conta negli urti) · passo: distanza tra gli assi · a: dal baricentro all'asse davanti · h: altezza del baricentro (quanto peso si sposta accelerando e frenando)
//  kz: quanto è pigra a girarsi su se stessa (1 = normale) · muA, muD: aderenza delle gomme davanti e dietro · piccoA, piccoD: l'angolo di deriva oltre il quale scivolano
//  scivola: quanta aderenza resta quando scivolano · carico: quanto rende di meno la gomma più caricata
//  spinta: accelerazione massima che il motore dà alle ruote dietro · pot: potenza per chilo (oltre una certa velocità la spinta cala) · cx, rotol: aria e rotolamento · motore: freno motore
//  freno: frenata massima · rf: quanta ne va davanti · retro, vRetro: retromarcia · muMano: l'attrito delle ruote dietro bloccate dal freno a mano (rispetto alla loro aderenza)
//  ell: quanto il gas toglie tenuta di lato alle ruote dietro finché tengono (2 = il cerchio di aderenza netto; 3 = più dolce: la coda parte solo col gas quasi a fondo)
//  tieneS: quanto resta da dare a una gomma dietro che sta già scivolando di lato (per questo, una volta partito, il traverso si tiene con meno gas di quello che è servito per farlo partire)
//  giroPieno: quanta tenuta di lato resta alle ruote dietro quando il motore le fa slittare del tutto
//  sterzoMax: sterzata massima a bassa velocità · ayMax, sterzoAlta: ad andatura la leva a fondo dà la sterzata che serve per la curva più stretta che le gomme reggono, più questo margine
//  velSterzo: quanto in fretta girano le ruote · corsa: sterzata massima in controsterzo
//  LE MANI SUL VOLANTE (quando il retrotreno scivola: da all0 a all1 volte l'angolo di picco). L'auto controsterza da sola, come farebbe un pilota bravo, e la leva dice quanto traverso si vuole:
//  traverso: l'angolo di traverso che chiede la leva a fondo (in radianti; leva a metà, metà angolo; leva al centro, l'auto si raddrizza) · traversoM: lo stesso mentre si tira il freno a mano
//  (tauMano: in quanto tempo, mollato il freno a mano, si torna all'angolo normale) · tieniP: con quanta decisione le ruote davanti inseguono quell'angolo · tieniD: quanto frenano la rotazione
//  (tauD: rispetto a come stava girando la corsa poco fa) · tieniM: col freno a mano tirato la frenano meno, così la coda parte svelta · derivaS: la deriva massima che il controsterzo chiede alle gomme davanti
//  tauAll: il ritardo con cui le ruote seguono la direzione della corsa · taglio, tag0, tag1: oltre tag0 radianti di traverso il motore taglia (fino a «taglio» a tag1): di lì in su l'auto si girerebbe
//  mezzaL, mezzaW: ingombro per gli urti
// COME SI GUIDA. Come un'auto vera a trazione posteriore, con due mani esperte sul volante. In curva le gomme davanti tirano il muso dentro e quelle dietro tengono la coda: finché si resta
// sotto la loro aderenza l'auto va dove punta lo sterzo, e accelera anche girando. Quello che le gomme dietro spendono per spingere non c'è più per tenere di lato: col gas a fondo e tanto sterzo
// il retrotreno parte (sovrasterzo di potenza). A quel punto il controsterzo lo fa l'auto: la leva dello sterzo decide l'angolo di traverso (a fondo, una quarantina di gradi scarsi), il gas lo tiene.
// Per rientrare basta alzare il gas o riportare la leva al centro: in meno di un secondo l'auto è dritta, senza frustata dall'altra parte. Con leva e gas non si arriva al testacoda.
// Frenando e alzando il gas il peso va davanti: l'auto entra meglio in curva e il retrotreno si alleggerisce. Il freno a mano blocca le ruote dietro: la coda parte subito e va più in là
// (fin verso i sessanta gradi tenendolo tirato: è l'inversione col freno a mano); mollandolo col gas giù il traverso continua, senza gas l'auto si raddrizza.
// Arrivando troppo forte le gomme davanti non ce la fanno e l'auto allarga (sottosterzo): si alza il gas o si frena. In traverso si allarga un po' di più che in presa: è il prezzo dello spettacolo.
const AUTO = [
  { nome: 'KAMINARI GT', sotto: 'COUPÉ BITURBO: PESANTE E POTENTE', voti: [5, 2, 4], massa: 1480, passo: 2.7, a: 1.30, h: 0.45, kz: 0.95, muA: 1.18, muD: 1.42, piccoA: 0.15, piccoD: 0.14, scivola: 0.88, carico: 0.18,
    spinta: 7.4, pot: 165, cx: 0.0012, rotol: 0.25, motore: 1.3, freno: 10.5, rf: 0.76, retro: 4, vRetro: 9, muMano: 0.9, ell: 3, tieneS: 0.8, giroPieno: 0.35,
    sterzoMax: 0.56, sterzoAlta: 0.1, ayMax: 11.5, velSterzo: 4.5, corsa: 0.9, all0: 1.0, all1: 2.0, traverso: 0.7, traversoM: 1.0, tauMano: 0.6, tieniP: 0.6, tieniD: 0.3, tauD: 0.3, tieniM: 0.6, derivaS: 0.15, tauAll: 0.03,
    taglio: 0.9, tag0: 0.95, tag1: 1.25, mezzaL: 2.3, mezzaW: 0.98, voce: [46, 150, 'sawtooth'], turbo: 1 },
  { nome: 'FURETTO', sotto: 'LEGGERA E NERVOSA: GIRA IN UN FAZZOLETTO', voti: [3, 5, 5], massa: 1040, passo: 2.45, a: 1.2, h: 0.46, kz: 0.9, muA: 1.2, muD: 1.44, piccoA: 0.15, piccoD: 0.14, scivola: 0.88, carico: 0.18,
    spinta: 7.8, pot: 110, cx: 0.00118, rotol: 0.25, motore: 1.1, freno: 10.5, rf: 0.76, retro: 4, vRetro: 9, muMano: 0.9, ell: 3, tieneS: 0.8, giroPieno: 0.35,
    sterzoMax: 0.6, sterzoAlta: 0.1, ayMax: 11.7, velSterzo: 5, corsa: 0.9, all0: 1.0, all1: 2.0, traverso: 0.7, traversoM: 1.0, tauMano: 0.6, tieniP: 0.6, tieniD: 0.3, tauD: 0.3, tieniM: 0.6, derivaS: 0.15, tauAll: 0.03,
    taglio: 0.9, tag0: 0.95, tag1: 1.25, mezzaL: 2.0, mezzaW: 0.86, voce: [68, 215, 'square'], turbo: 0 }
];
const GRAV = 9.81, gomma = (s, sc) => s <= 1 ? Math.sin(s * Math.PI / 2) : sc + (1 - sc) * Math.exp(-(s - 1) * (s - 1) / 2.2);   // quanto tiene una gomma: sale fino all'angolo di picco (s = 1), oltre scivola
// Un passetto (dt piccolo). c: { x, y, vx, vy, a, w, … } (a: direzione del muso, cresce girando a destra; w: quanto in fretta gira) · inp: { st, gas, freno, mano } · mu: tenuta del fondo (1 asfalto)
// Tiene nell'auto: c.dst (l'angolo vero delle ruote davanti), c.cas (dove andrebbero da sole), c.wP (quanto gira la corsa), c.manoK (freno a mano appena usato), c.axF (l'accelerazione che sposta il carico), e per gli effetti c.der (quanto il retrotreno scivola, 0-1),
// c.pattina (ruote dietro che slittano o bloccate, 0-1), c.scivA e c.scivD (deriva delle gomme davanti e dietro, in angoli di picco).
function passetto(c, P, inp, mu, dt, erba) {
  mu = Math.max(mu, 0.05);
  const ca = Math.cos(c.a), sa = Math.sin(c.a), u = c.vx * ca + c.vy * sa, v = -c.vx * sa + c.vy * ca, r = c.w, L = P.passo, a = P.a, b = L - a;   // u: velocità in avanti, v: di lato (verso destra)
  // il carico sui due assi: accelerando va dietro, frenando davanti; la gomma più caricata rende un po' meno
  const axF = c.axF || 0, Nf0 = GRAV * b / L, Nr0 = GRAV * a / L, Nf = Math.max(0.1 * GRAV, Nf0 - axF * P.h / L), Nr = Math.max(0.1 * GRAV, Nr0 + axF * P.h / L);
  const capF = P.muA * mu * (1 - P.carico * (Nf / Nf0 - 1)) * Nf, capR = P.muD * mu * (1 - P.carico * (Nr / Nr0 - 1)) * Nr;   // quanto possono dare in tutto le gomme davanti e dietro
  const vf = v + a * r, vr = v - b * r, uu = Math.max(Math.abs(u), 2.5);   // la velocità di lato ai due assi
  // lo sterzo. La leva gira le ruote: a bassa velocità fino a sterzoMax, ad andatura fin dove serve per la curva più stretta che le gomme reggono.
  // Quando il retrotreno scivola (scivR) lo sterzo passa alle «mani esperte»: le ruote davanti seguono la direzione in cui l'auto sta andando (cas) e in più tirano dentro o fuori quel tanto (aS)
  // che porta il traverso all'angolo chiesto dalla leva, frenando la rotazione dell'auto rispetto a quella della corsa (c.wP: quanto in fretta stava girando la corsa, appena filtrato).
  const st = inp.st, sR = Math.abs(Math.atan2(vr, uu)) / P.piccoD, scivR = sstep(P.all0, P.all1, sR) * sstep(2, 5, u);
  const casN = u > 0.5 ? Math.atan2(vf, u) : 0, beN = u > 0.5 ? Math.atan2(v, u) : 0, largo = sstep(2, 5, u);   // beN: il traverso (negativo col muso a destra della corsa)
  c.cas = (c.cas || 0) + (casN - (c.cas || 0)) * (1 - Math.exp(-dt / P.tauAll));
  const dLim = Math.min(P.sterzoMax, L * P.ayMax * Math.min(1, mu + 0.2) / Math.max(u * u, 1) + P.sterzoAlta);
  c.manoK = (c.manoK || 0) + ((inp.mano ? 1 : 0) - (c.manoK || 0)) * (1 - Math.exp(-dt / (inp.mano ? 0.08 : P.tauMano)));   // (col freno a mano si chiede più angolo; mollandolo si torna piano a quello normale)
  const aS = clamp(P.tieniP * (st * lerp(P.traverso, P.traversoM, c.manoK) + beN) - P.tieniD * (inp.mano ? P.tieniM : 1) * (r - (c.wP || 0)), -P.derivaS, P.derivaS);
  const dT = clamp(lerp(st * dLim, c.cas + aS, scivR), -P.corsa, P.corsa);
  c.dst = (c.dst || 0) + clamp(dT - (c.dst || 0), -P.velSterzo * dt, P.velSterzo * dt); const d = c.dst, cd = Math.cos(d), sd = Math.sin(d);
  // gli angoli di deriva: di quanto ogni gomma sta andando di traverso rispetto a dove punta
  const vlF = u * cd + vf * sd, vtF = -u * sd + vf * cd, aF = Math.atan2(vtF, Math.max(Math.abs(vlF), 2.5)), aR = Math.atan2(vr, uu);
  // quel che si chiede alle gomme in avanti: motore (alle ruote dietro; troppo di traverso taglia), freni (più davanti che dietro), retromarcia
  const fr = inp.freno || 0, gas = inp.gas || 0; let FxF = 0, FxR = 0;
  if (fr > 0) { if (u > 0.6) { FxF = -fr * P.freno * P.rf * (1 - 0.7 * sstep(0.7, 1.0, Math.abs(beN)) * largo); FxR = -fr * P.freno * (1 - P.rf); } else if (u > -P.vRetro) FxR = -fr * P.retro; }   // (molto di traverso i freni davanti mollano: frenando lì l'auto si girerebbe)
  else if (gas > 0) { if (u < -0.6) { FxF = gas * P.freno * P.rf * 0.6; FxR = gas * P.freno * (1 - P.rf) * 0.6; } else FxR = gas * Math.min(P.spinta, P.pot / Math.max(Math.abs(u), 3)) * (1 - P.taglio * sstep(P.tag0, P.tag1, Math.abs(beN)) * largo); }
  else FxR = -clamp(u, -1, 1) * P.motore;
  // il cerchio di aderenza: quel che una gomma spende in avanti (per spingere o per frenare) non c'è più per tenere di lato
  let kyF, FyR, pattina = 0;
  { const us = Math.min(1, Math.abs(FxF) / (capF * 0.97)); FxF = clamp(FxF, -capF * 0.97, capF * 0.97); kyF = Math.sqrt(Math.max(0.16, 1 - us * us)); }   // (davanti c'è l'antibloccaggio: frenando a fondo si sterza ancora un po')
  if (inp.mano) {   // freno a mano: le ruote dietro sono bloccate e strisciano contro la direzione in cui il retrotreno si sta muovendo; di lato non tengono più
    const s = Math.hypot(u, vr), k = Math.min(1, s / 1.5), F = P.muMano * capR * k; FxR = s > 1e-3 ? -F * u / s : 0; FyR = s > 1e-3 ? -F * vr / s : 0; pattina = k;
  } else {
    const sl = sstep(1, 2, sR), capL = capR * lerp(1, P.tieneS, sl), us = Math.abs(FxR) / capL;   // (una gomma che sta già scivolando di lato ha meno da dare, e slitta prima)
    if (us > 1) { pattina = Math.min(1, 0.35 + (us - 1) * 3); FxR = Math.sign(FxR) * capL * 0.95; } else if (FxR > 0) pattina = sstep(0.8, 1, us) * 0.35;
    const pav = FxR > 0 ? P.giroPieno : 0.55, kyR = Math.sqrt(Math.max(pav * pav, 1 - Math.min(1, us) ** (FxR > 0 ? lerp(P.ell, 2, sl) : 2)));
    FyR = -Math.sign(aR) * capR * kyR * gomma(Math.abs(aR) / P.piccoD, P.scivola);
  }
  const FyF = -Math.sign(aF) * capF * kyF * gomma(Math.abs(aF) / P.piccoA, P.scivola);
  // la somma: in avanti, di lato, e quanto fa girare l'auto (le gomme davanti tirano il muso, quelle dietro lo trattengono)
  const X = FxR + FxF * cd - FyF * sd - P.cx * u * Math.abs(u) - (Math.abs(u) > 0.3 ? P.rotol * Math.sign(u) : 0) - (erba ? erba * clamp(u / 8, -1, 1) : 0), Y = FyR + FxF * sd + FyF * cd;
  c.vx += (ca * X - sa * Y) * dt; c.vy += (sa * X + ca * Y) * dt; c.w += (a * (FxF * sd + FyF * cd) - b * FyR) / (P.kz * a * b) * dt;
  // a passo d'uomo l'auto segue le ruote e basta (niente scivolate finte da quasi fermi)
  const lento = 1 - sstep(1.0, 3.5, Math.abs(u));
  if (lento > 0) { const k = 1 - Math.exp(-dt * 18 * lento), rK = u * Math.tan(d) / L, u2 = c.vx * ca + c.vy * sa, v2 = -c.vx * sa + c.vy * ca, v3 = v2 + (b * rK - v2) * k; c.vx = ca * u2 - sa * v3; c.vy = sa * u2 + ca * v3; c.w += (rK - c.w) * k; }
  if (!gas && !fr && Math.hypot(c.vx, c.vy) < 0.25) { c.vx = 0; c.vy = 0; c.w *= 0.8; }
  { const V2 = u * u + v * v; c.wP = (c.wP || 0) + ((V2 > 4 ? (u * Y - v * X) / V2 : r) - (c.wP || 0)) * (1 - Math.exp(-dt / P.tauD)); }   // quanto in fretta sta girando la corsa (serve alle mani sul volante)
  c.axF = axF + ((FxR + FxF * cd - FyF * sd) - axF) * (1 - Math.exp(-dt / 0.1));   // (solo le forze delle gomme spostano il carico: l'aria no)
  c.a += c.w * dt; c.x += c.vx * dt; c.y += c.vy * dt;
  c.scivA = Math.abs(aF) / P.piccoA; c.scivD = sR; c.pattina = pattina; c.der = Math.abs(u) > 2 ? Math.max(sstep(1.15, 2.4, sR), inp.mano ? pattina : 0) : 0;
  return Math.hypot(u, v) > 0.8 ? Math.atan2(v, Math.abs(u) + 0.4) : 0;
}
// Un passo dell'auto (spezzato in passetti da non più di un duecentoquarantesimo di secondo: le gomme reagiscono in fretta).
// Ritorna l'angolo di traverso: di quanto la corsa è spostata rispetto al muso (negativo quando il muso punta a destra della corsa).
function passoAuto(c, P, inp, mu, dt, erba) {
  const n = Math.max(1, Math.ceil(dt * 240 - 1e-6)); let beta = 0;
  for (let i = 0; i < n; i++) beta = passetto(c, P, inp, mu, dt / n, erba);
  const sc = c.scossa || 0; if (sc > 0) c.scossa = Math.max(0, sc - dt * 2.2);
  return beta;
}
// ---------- modelli a strati ----------
// Un modello è una pila di fette orizzontali, una ogni 10 cm. pal: per ogni colore [r, g, b, luce sopra, luce di fianco].
function pila(NX, NY, NZ, riempi, pal, passo) {
  const v = new Uint8Array(NX * NY * NZ), I = (x, y, z) => (z * NY + y) * NX + x;
  const M = { NX, NY, NZ,
    set(x, y, z, c) { if (x >= 0 && x < NX && y >= 0 && y < NY && z >= 0 && z < NZ) v[I(x, y, z)] = c; },
    get(x, y, z) { return x >= 0 && x < NX && y >= 0 && y < NY && z >= 0 && z < NZ ? v[I(x, y, z)] : 0; },
    box(x0, x1, y0, y1, z0, z1, c) { for (let z = z0; z <= z1; z++) for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) M.set(x, y, z, c); } };
  riempi(M);
  // le facce in vista dall'alto sono chiare, i fianchi più scuri; più in basso, più scuro
  const fette = [], ombra = document.createElement('canvas'); ombra.width = NX; ombra.height = NY;
  const og = ombra.getContext('2d'), od = og.createImageData(NX, NY);
  for (let z = 0; z < NZ; z++) {
    let pieno = false; const cv = document.createElement('canvas'); cv.width = NX; cv.height = NY;
    const g = cv.getContext('2d'), d = g.createImageData(NX, NY);
    for (let y = 0; y < NY; y++) for (let x = 0; x < NX; x++) {
      const c = v[I(x, y, z)]; if (!c) continue; pieno = true;
      const p = pal[c] || [255, 0, 255], sopra = z === NZ - 1 || !v[I(x, y, z + 1)], k = (sopra ? p[3] || 1.06 : p[4] || 0.74) * (0.82 + 0.18 * z / Math.max(1, NZ - 1)), o = (y * NX + x) * 4;
      d.data[o] = Math.min(255, p[0] * k); d.data[o + 1] = Math.min(255, p[1] * k); d.data[o + 2] = Math.min(255, p[2] * k); d.data[o + 3] = 255; od.data[o + 3] = 255;
    }
    g.putImageData(d, 0, 0); fette.push(pieno ? cv : null);
  }
  og.putImageData(od, 0, 0);
  return { NX, NY, NZ, fette, ombra, passo: passo || 1 };
}
const K = { CORPO: 1, KIT: 2, VETRO: 3, GOMMA: 4, CERCHIO: 5, FARO: 6, STOP: 7, ACC: 8, NERO: 9, CARB: 10, CROMO: 11, RADIO: 12, GIUNTO: 13 };
// La scocca: un profilo di fianco (altezza del tetto lungo l'auto), una pianta (mezza larghezza in basso) e un abitacolo più stretto sopra la cintura.
function scocca(M, D) {
  const cy = (M.NY - 1) / 2, dentro = (y, hw) => Math.abs(y - cy) <= hw - 0.5 + 1e-6;
  for (let xr = 0; xr < D.L; xr++) {
    const top = D.prof(xr), x = D.x0 + xr;
    for (let z = 2; z <= top; z++) {
      const hw = z <= D.cint ? D.hb(xr) - (z === D.cint || z === 2 ? 0.5 : 0) : D.hc(z);
      for (let y = 0; y < M.NY; y++) if (dentro(y, hw)) M.set(x, y, z, K.CORPO);
    }
  }
  // i vetri: tutto ciò che dell'abitacolo si vede sotto il tetto, tranne i montanti
  for (let z = D.cint + 1; z < D.tetto; z++) for (let xr = 0; xr < D.L; xr++) for (let y = 0; y < M.NY; y++) {
    const x = D.x0 + xr; if (M.get(x, y, z) !== K.CORPO) continue;
    if (M.get(x, y, z + 1) && M.get(x - 1, y, z) && M.get(x + 1, y, z) && M.get(x, y - 1, z) && M.get(x, y + 1, z)) continue;
    const bordo = Math.abs(y - cy) > D.hc(z) - 1.5 + 1e-6, top = D.prof(xr), pend = top < D.tetto;
    if (pend && bordo && z >= top - (xr < D.L / 2 ? D.montDietro : 0)) continue;
    if (!pend && bordo && D.montanti.includes(xr)) continue;
    M.set(x, y, z, K.VETRO);
  }
  // i passaruota: un arco scavato nel fianco, con il parafango allargato sopra
  for (const a of D.assi) for (let xr = a - 6; xr <= a + 6; xr++) for (let z = 1; z <= 8; z++) {
    const d = Math.hypot(xr - a, z - 2.6), x = D.x0 + xr;
    for (const lato of [-1, 1]) {
      const yb = lato < 0 ? Math.ceil(cy - D.hb(a) + 0.5 - 1e-6) : Math.floor(cy + D.hb(a) - 0.5 + 1e-6);   // la fila del fianco
      if (d <= D.arco) { for (let k = 0; k < 4; k++) M.set(x, yb - lato * k, z, 0); M.set(x, yb + lato, z, 0); }
      else if (d <= D.arco + 1.5 && z >= 2 && z <= 7) M.set(x, yb + lato, z, D.parafango);
    }
  }
}
function autoGT(M) {   // KAMINARI GT: coupé grossa, coda alta, alettone alto su due sostegni
  const x0 = 2, L = 47, cy = (M.NY - 1) / 2, ay = d => [Math.round(cy - d), Math.round(cy + d)];
  const D = { x0, L, cint: 8, tetto: 12, assi: [10, 37], arco: 4.3, parafango: K.CORPO, montDietro: 1, montanti: [20, 21],
    prof: xr => xr <= 1 ? 7 : xr <= 8 ? 8 : xr <= 15 ? 8 + Math.round((xr - 8) * 4 / 7) : xr <= 26 ? 12 : xr <= 32 ? 12 - Math.round((xr - 26) * 4 / 6) : xr <= 38 ? 8 : xr <= 43 ? 7 : 50 - xr,
    hb: xr => xr >= 46 ? 8 : xr >= 44 ? 9 : xr <= 0 ? 9 : 10, hc: z => z <= 9 ? 8 : z <= 11 ? 7 : 6 };
  scocca(M, D);
  const X = xr => x0 + xr;
  // riga di vernice fuori asse, dal muso alla coda
  for (let xr = 0; xr < L; xr++) for (const y of [7, 8, 10]) { const z = D.prof(xr); if (M.get(X(xr), y, z) === K.CORPO && !M.get(X(xr), y, z + 1)) M.set(X(xr), y, z, K.ACC); }
  // muso: presa d'aria con lo scambiatore, fari, lama sotto il paraurti, gancio di traino
  for (let y = 0; y < M.NY; y++) { const d = Math.abs(y - cy);
    if (d <= 5.5) { M.set(X(46), y, 2, K.NERO); M.set(X(46), y, 3, d <= 3.5 ? K.RADIO : K.NERO); M.set(X(45), y, 2, K.NERO); }
    if (d >= 5.5 && d <= 8.5) { M.set(X(45), y, 5, K.FARO); M.set(X(44), y, 6, K.FARO); if (d <= 7.5) M.set(X(46), y, 4, K.FARO); }
    if (d <= 9.5) for (let xr = 43; xr <= 47; xr++) if (xr <= 46 || d <= 8.5) M.set(X(xr), y, 1, K.KIT);
    if (d <= 7.5) for (let xr = 0; xr <= 3; xr++) M.set(X(xr), y, 1, d === 1.5 || d === 4.5 ? K.NERO : K.KIT);     // estrattore
    if (d <= 8.5) M.set(X(0), y, 7, K.STOP); if (d >= 5.5 && d <= 8.5) M.set(X(0), y, 6, K.STOP);                   // una barra di luce a tutta larghezza
    if (d === 2.5) M.set(X(0), y, 2, K.CROMO);                                                                         // due scarichi al centro
    if (d >= 3.5 && d <= 4.5) for (let xr = 35; xr <= 38; xr++) M.set(X(xr), y, 8, K.NERO);                             // sfoghi sul cofano
  }
  M.set(X(47), Math.round(cy + 6), 2, K.ACC); M.set(X(48), Math.round(cy + 6), 2, K.ACC);
  for (let xr = 15; xr <= 32; xr++) for (const y of ay(9.5)) { M.set(X(xr), y, 1, K.KIT); M.set(X(xr), y, 2, K.KIT); }   // minigonne
  for (const y of ay(9.5)) M.set(X(31), y, 9, K.CORPO); for (const y of ay(10.5)) M.set(X(31), y, 9, K.NERO);            // specchietti
  // alettone: due sostegni, la pala in carbonio, le paratie col colore d'accento
  for (const y of ay(5.5)) for (let z = 9; z <= 13; z++) M.set(X(3), y, z, K.CARB);
  for (let y = 1; y <= M.NY - 2; y++) { for (let xr = -1; xr <= 5; xr++) M.set(X(xr), y, 14, xr === 5 ? K.CARB : K.CORPO); M.set(X(-1), y, 13, K.CARB); }
  for (const y of [1, M.NY - 2]) for (let xr = -1; xr <= 6; xr++) for (let z = 12; z <= 14; z++) M.set(X(xr), y, z, K.ACC);
  // giunture: cofano, baule, tetto
  for (let y = 3; y <= M.NY - 4; y++) { for (const xr of [33, 4]) if (M.get(X(xr), y, D.prof(xr)) === K.CORPO) M.set(X(xr), y, D.prof(xr), K.GIUNTO); }
}
function autoFuretto(M) {   // FURETTO: tre porte squadrata e leggera, cofano nero, parafanghi neri avvitati, codina alzata
  const x0 = 2, L = 41, cy = (M.NY - 1) / 2, ay = d => [Math.round(cy - d), Math.round(cy + d)];
  const D = { x0, L, cint: 8, tetto: 12, assi: [7, 32], arco: 3.8, parafango: K.NERO, montDietro: 0, montanti: [15],
    prof: xr => xr === 0 ? 7 : xr === 1 ? 9 : xr <= 9 ? 8 + Math.round((xr - 1) * 4 / 9) : xr <= 20 ? 12 : xr <= 25 ? 12 - Math.round((xr - 20) * 4 / 5) : xr <= 31 ? 8 : xr <= 39 ? 7 : 6,
    hb: xr => xr <= 0 ? 8 : 8.5, hc: z => z <= 10 ? 7.5 : 6.5 };
  scocca(M, D);
  const X = xr => x0 + xr;
  for (let xr = 26; xr <= 38; xr++) for (let y = 0; y < M.NY; y++) { const z = D.prof(xr); if (Math.abs(y - cy) <= 6 && M.get(X(xr), y, z) === K.CORPO && !M.get(X(xr), y, z + 1)) M.set(X(xr), y, z, K.CARB); }   // cofano in carbonio
  for (let y = 0; y < M.NY; y++) { const d = Math.abs(y - cy);
    if (d <= 4) { M.set(X(40), y, 4, K.NERO); M.set(X(40), y, 5, K.NERO); M.set(X(40), y, 3, d <= 2 ? K.RADIO : K.NERO); }             // calandra
    if (d >= 5 && d <= 7) { M.set(X(40), y, 5, K.FARO); M.set(X(40), y, 6, K.FARO); M.set(X(39), y, 7, K.FARO); }                       // fari rettangolari
    if (d <= 8) for (let xr = 38; xr <= 41; xr++) { M.set(X(xr), y, 1, K.KIT); if (xr >= 40) M.set(X(xr), y, 2, d >= 6 ? K.ACC : K.KIT); }   // labbro davanti
    if (d >= 4 && d <= 7) { M.set(X(0), y, 6, K.STOP); M.set(X(0), y, 7, K.STOP); }
    if (d <= 7) M.set(X(0), y, 1, K.KIT);
    if (y - cy === 5) M.set(X(0), y, 2, K.CROMO);                                                                                        // uno scarico solo, a destra
  }
  for (let xr = 3; xr <= 36; xr++) for (const y of ay(8)) if (M.get(X(xr), y, 5) === K.CORPO) M.set(X(xr), y, 5, K.ACC);                   // fascia sul fianco
  for (let xr = 11; xr <= 28; xr++) for (const y of ay(8)) { M.set(X(xr), y, 1, K.KIT); M.set(X(xr), y, 2, K.KIT); }
  for (const y of ay(8)) M.set(X(24), y, 9, K.CORPO); for (const y of ay(9)) M.set(X(24), y, 9, K.NERO);
  // codina e alettone basso
  for (const y of ay(4)) for (let z = 10; z <= 11; z++) M.set(X(1), y, z, K.CARB);
  for (let y = 1; y <= M.NY - 2; y++) for (let xr = -1; xr <= 3; xr++) M.set(X(xr), y, 12, xr === 3 ? K.CARB : K.CORPO);
  for (const y of [1, M.NY - 2]) for (let xr = -1; xr <= 3; xr++) for (let z = 10; z <= 12; z++) M.set(X(xr), y, z, K.ACC);
  for (let y = 3; y <= M.NY - 4; y++) if (M.get(X(10), y, 12) === K.CORPO) M.set(X(10), y, 12, K.GIUNTO);
}
function ruota(M) {   // una ruota: battistrada scuro, cerchio colorato sulle due facce
  const r = M.NZ / 2, cx = (M.NX - 1) / 2;
  for (let z = 0; z < M.NZ; z++) for (let x = 0; x < M.NX; x++) {
    const d = Math.hypot((x - cx) * (M.NZ / M.NX), z - r + 0.5); if (d > r) continue;
    for (let y = 0; y < M.NY; y++) M.set(x, y, z, (y === 0 || y === M.NY - 1) && d <= r * 0.62 ? (d <= r * 0.2 ? K.NERO : K.CERCHIO) : K.GOMMA);
  }
}
// i colori della carrozzeria: [nome, vernice, accento]
const COLORI = [['BIANCO', '#e8eaee', '#e0483c'], ['GRIGIO', '#5d6470', '#ffd23f'], ['BLU', '#2f6fd8', '#f2f2f2'], ['ROSSO', '#d83a34', '#f2f2f2'], ['GIALLO', '#f2c230', '#22242a'],
  ['VIOLA', '#8a4fd8', '#58e0c0'], ['VERDE', '#3fae5a', '#f2f2f2'], ['NERO', '#2a2c33', '#ff5fa8'], ['ARANCIO', '#f07a28', '#22242a'], ['CELESTE', '#6fc7e8', '#e0483c']];
const FUMI = [['BIANCO', '#eeeeee'], ['ROSA', '#ff8ac4'], ['AZZURRO', '#7fd0ff'], ['VERDE', '#8fe07a'], ['VIOLA', '#c59bff'], ['GIALLO', '#ffe066'], ['ROSSO', '#ff7a6a']];
const MODELLI = {};
function modelloAuto(tipo, col) {
  const key = tipo + ':' + col; if (MODELLI[key]) return MODELLI[key];
  const [, vern, acc] = COLORI[col], pal = [];
  pal[K.CORPO] = [...hex(vern), 1.08, 0.74]; pal[K.KIT] = [44, 46, 52, 1.0, 0.8]; pal[K.VETRO] = [56, 78, 108, 1.25, 0.62]; pal[K.GOMMA] = [30, 31, 35, 1.1, 0.85];
  pal[K.CERCHIO] = [...hex(acc), 1.0, 0.95]; pal[K.FARO] = [255, 226, 110, 1, 1]; pal[K.GIUNTO] = [...hex(vern), 0.84, 0.7]; pal[K.STOP] = [240, 48, 44, 1, 0.95]; pal[K.ACC] = [...hex(acc), 1.05, 0.8];
  pal[K.NERO] = [22, 23, 27, 1, 0.9]; pal[K.CARB] = [50, 52, 60, 1.08, 0.72]; pal[K.CROMO] = [200, 205, 214, 1, 0.9]; pal[K.RADIO] = [150, 158, 170, 1, 0.9];
  const m = tipo === 0
    ? { corpo: pila(52, 24, 15, autoGT, pal), ruota: pila(7, 3, 7, ruota, pal), ruote: [[-1.35, -0.85, 0], [-1.35, 0.85, 0], [1.35, -0.85, 1], [1.35, 0.85, 1]] }
    : { corpo: pila(46, 21, 13, autoFuretto, pal), ruota: pila(6, 3, 6, ruota, pal), ruote: [[-1.25, -0.72, 0], [-1.25, 0.72, 0], [1.25, -0.72, 1], [1.25, 0.72, 1]] };
  return MODELLI[key] = m;
}
// ---------- audio (da sys_core.js) ----------
let actx = null, master = null, noiseBuf = null, muted = false, volLevel = 2;   // volume: 0 spento, 1 medio, 2 alto
const VOLS = [0, 0.8, 1.6];
try { const v = localStorage.getItem('px_vol'); volLevel = v !== null ? clamp(parseInt(v, 10) || 0, 0, 2) : (localStorage.getItem('px_muted') === '1' ? 0 : 2); } catch (e) {}
muted = volLevel === 0;
// su iPhone "playback" fa suonare i giochi anche con il tasto silenzioso; da spento non interrompe la musica
function audioSession() { try { if (navigator.audioSession) navigator.audioSession.type = muted ? 'ambient' : 'playback'; } catch (e) {} }
function setVolume(l) {
  volLevel = l; muted = l === 0;
  if (master) master.gain.setTargetAtTime(VOLS[l], actx.currentTime, 0.02);
  audioSession();
  try { localStorage.setItem('px_vol', String(l)); } catch (e) {}
}
// I telefoni accendono l'audio solo dentro un gesto completo (dito che si stacca, tap, tasto):
// audioUnlock viene chiamata a ogni tocco finché il suono non è attivo davvero.
function audioUnlock() {
  if (!actx) {
    try {
      actx = new (window.AudioContext || window.webkitAudioContext)();
      const comp = actx.createDynamicsCompressor();
      comp.threshold.value = -14; comp.knee.value = 10; comp.ratio.value = 8; comp.attack.value = 0.003; comp.release.value = 0.12;
      master = actx.createGain(); master.gain.value = VOLS[volLevel];
      master.connect(comp); comp.connect(actx.destination);
      noiseBuf = actx.createBuffer(1, Math.floor(actx.sampleRate * 0.8), actx.sampleRate);
      const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      audioSession();
    } catch (e) { actx = null; }
  }
  if (actx && actx.state !== 'running') {
    actx.resume().catch(() => {});
    try { const s = actx.createBufferSource(); s.buffer = actx.createBuffer(1, 1, 22050); s.connect(actx.destination); s.start(0); } catch (e) {}
  }
}
const aok = () => !muted && actx && actx.state === 'running';
function tone(f, dur, type = 'square', vol = 0.035, to = null, delay = 0) {
  if (!aok()) return;
  const t = actx.currentTime + delay, o = actx.createOscillator(), g = actx.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur);
  g.gain.setValueAtTime(vol, t); g.gain.setValueAtTime(vol, t + dur * 0.85); g.gain.linearRampToValueAtTime(0.0001, t + dur);
  o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + 0.02);
}
function noise(dur, vol) {
  if (!aok()) return;
  const t = actx.currentTime, s = actx.createBufferSource(), f = actx.createBiquadFilter(), g = actx.createGain();
  s.buffer = noiseBuf; f.type = 'lowpass'; f.frequency.setValueAtTime(2500, t); f.frequency.exponentialRampToValueAtTime(200, t + dur);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(f); f.connect(g); g.connect(master); s.start(t); s.stop(t + Math.min(dur, 0.78) + 0.02);
}
const seq = (n, d, gap, vol = 0.04) => n.forEach((f, i) => tone(f, d, 'square', vol, null, i * gap));
function soffio(freq, dur, vol, tipo) {   // rumore filtrato: sfiati, colpi
  if (!aok() || !noiseBuf) return;
  const t = actx.currentTime, s = actx.createBufferSource(), f = actx.createBiquadFilter(), g = actx.createGain();
  s.buffer = noiseBuf; f.type = tipo || 'bandpass'; f.frequency.setValueAtTime(freq, t); f.frequency.exponentialRampToValueAtTime(freq * 0.5, t + dur);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); s.connect(f); f.connect(g); g.connect(master); s.start(t); s.stop(t + dur + 0.02);
}
const suoni = {   // (i volumi sono tarati sul rombo del motore, che ora è più forte di una volta)
  menu() { tone(1318, 0.03, 'square', 0.05); },
  via() { seq([784, 1046, 1318], 0.07, 0.07, 0.06); },
  cono() { tone(520, 0.05, 'triangle', 0.1, 240); noise(0.05, 0.08); },
  botta(v) { noise(0.2, Math.min(0.55, 0.14 + v * 0.035)); tone(84, 0.14, 'triangle', Math.min(0.3, 0.14 + v * 0.012), 44); },
  // il rilascio: lo sfiato del turbo (se c'è) e due o tre scoppiettii allo scarico
  sfiato(turbo) { if (turbo) { soffio(3200, 0.26, 0.1, 'bandpass'); tone(1900, 0.16, 'sine', 0.02, 800); }
    for (let k = 0, n = 2 + Math.floor(Math.random() * 2); k < n; k++) { const d = 0.05 + k * (0.07 + Math.random() * 0.06); tone(150 - k * 18, 0.035, 'square', 0.07, 70, d); if (actx && noiseBuf && aok()) setTimeout(() => soffio(700, 0.05, 0.12, 'lowpass'), d * 1000); } },
  bonus(m) { tone(620 + m * 80, 0.07, 'square', 0.06); tone(930 + m * 120, 0.1, 'square', 0.055, null, 0.07); },
  incasso(tot) { seq(tot >= 3500 ? [784, 988, 1175, 1568] : [784, 1175], 0.06, 0.06, 0.06); },
  perso() { tone(300, 0.22, 'sawtooth', 0.07, 110); },
  tuffo(grande) { soffio(900, grande ? 0.55 : 0.3, grande ? 0.3 : 0.16, 'lowpass'); tone(170, 0.2, 'sine', grande ? 0.14 : 0.08, 55); },
  conta(v) { tone(v ? 1318 : 659, v ? 0.35 : 0.12, 'square', 0.07); },
  fine(m) { seq(m >= 2 ? [784, 988, 1175, 1568, 1976] : m >= 0 ? [784, 988, 1175, 1568] : [523, 659, 784], 0.1, 0.1, 0.07); }
};
const SB = {};
function sbuffo(col) {   // una nuvoletta morbida, tinta
  if (SB[col]) return SB[col];
  const n = 64, c = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d'), [r, v, b] = hex(col), gr = g.createRadialGradient(n * 0.46, n * 0.44, n * 0.05, n / 2, n / 2, n / 2), k = 'rgba(' + r + ',' + v + ',' + b + ',';
  gr.addColorStop(0, k + '1)'); gr.addColorStop(0.55, k + '0.72)'); gr.addColorStop(1, k + '0)'); g.fillStyle = gr; g.fillRect(0, 0, n, n); return SB[col] = c;
}
return { F57, txt, kFit, hex, mix, AUTO, passoAuto, pila, K, COLORI, FUMI, modelloAuto, sbuffo, suoni, soffio, tone, noise, seq,
  audioUnlock, setVolume, get actx() { return actx; }, get master() { return master; }, get noiseBuf() { return noiseBuf; }, aok: () => typeof aok === 'function' ? aok() : !!actx, clamp, lerp, sstep, angd, rng };
})();
