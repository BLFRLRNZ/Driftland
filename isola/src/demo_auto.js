// ===================== L'AUTO: guida, modelli a fette (per la vista di scorta in 2D), suoni =====================
// Nati in Pixel Drift 2.45 (src/g_drift.js e src/sys_core.js del repository Pixel-Box); da Driftland in poi la guida (passoAuto) è cambiata:
// l'auto tiene in curva e la derapata si cerca col freno a mano (vedi «COME SI GUIDA» più sotto).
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
// Le due auto. Misure in metri e secondi.
//  massa: chili (conta negli urti) · spinta: accelerazione massima (limite di trazione) · pot: potenza per chilo (oltre una certa velocità la spinta cala) · cx: resistenza dell'aria
//  grip: tenuta di lato delle gomme · picco: angolo oltre il quale le gomme scivolano · scivola: quanta tenuta resta quando scivolano · gasGrip: quanta ne resta col gas giù
//  gasDer: spinta in più a ruote che slittano
//  raggio: raggio minimo di sterzata · k0: quanta della tenuta usa lo sterzo a fondo quando l'auto è in presa (sotto 1: il muso non gira mai più di quanto le gomme reggono)
//  kGas, kMano: quanto il muso può girare oltre la tenuta quando il retrotreno è partito, col gas a fondo e col freno a mano
//  giroMax: giri del muso al massimo (rad/s) · tau: prontezza della rotazione · ang: angolo di derapata che l'auto tiene da sola (a bassa e ad alta velocità)
//  allinea: quanto in fretta il muso torna sulla corsa quando il retrotreno riprende · mezzaL, mezzaW: ingombro per gli urti
//  LA GUIDA IN PRESA (tutto quel che segue vale a retrotreno a posto e gomme sotto il picco: in derapata non cambia niente)
//  presa, presaAlta: quanto tengono di più le gomme che lavorano rispetto a quelle che scivolano, fino a 60 km/h e oltre i 190 · pronta: quanto in fretta il muso si mette all'angolo che serve alla curva
//  tauPresa: prontezza della rotazione in presa · strisciata: quanto frenano le gomme sterzate (in curva stretta si perde velocità) · cerchio: quanta spinta si perde quando le gomme lavorano tutte di lato
//  frenoGiro: quanto si gira di meno frenando a fondo
// COME SI GUIDA. In presa l'auto segue lo sterzo fin dove le gomme tengono: a sterzo tutto girato fa la curva più stretta possibile a quella velocità, senza scomporsi
// (se si arriva troppo forte allarga: si frena o si alza il piede). Lo sterzo è pronto: il muso entra subito, e l'auto in curva stretta perde velocità da sola,
// così tenendo lo sterzo girato la curva si stringe; alzando il piede si stringe di più, frenando ancora di più (si entra in curva frenando). La derapata si cerca: il freno a mano fa partire il retrotreno; da lì gas e sterzo la tengono,
// e a ogni posizione della leva corrisponde il suo angolo (leva a metà = poco angolo, veloce e larga; leva in fondo = tanto angolo, e l'auto rallenta e stringe).
// Si chiude alzando il piede, raddrizzando lo sterzo o controsterzando.
const AUTO = [
  { nome: 'KAMINARI GT', sotto: 'COUPÉ BITURBO: PESANTE E POTENTE', voti: [5, 2, 4], massa: 1480,
    spinta: 6.6, pot: 150, cx: 0.0012, rotol: 0.25, motore: 1.3, freno: 10.5, retro: 4, vRetro: 9, grip: 10.5, picco: 0.13, scivola: 0.86, gasGrip: 0.87, gasDer: 1.0, manoGrip: 0.5, manoFreno: 3.2,
    raggio: 5.4, k0: 0.92, kGas: 2.3, kMano: 2.6, giroMax: 2.3, tau: 0.15, angBasso: 1.2, angAlto: 0.96, allinea: 2.6, mezzaL: 2.3, mezzaW: 0.98, voce: [46, 150, 'sawtooth'], turbo: 1,
    presa: 1.55, presaAlta: 1.2, pronta: 7, tauPresa: 0.1, strisciata: 0.34, cerchio: 0.8, frenoGiro: 0.2 },
  { nome: 'FURETTO', sotto: 'LEGGERA E NERVOSA: GIRA IN UN FAZZOLETTO', voti: [3, 5, 5], massa: 1040,
    spinta: 5.3, pot: 88, cx: 0.00118, rotol: 0.25, motore: 1.1, freno: 10.5, retro: 4, vRetro: 9, grip: 10.0, picco: 0.14, scivola: 0.88, gasGrip: 0.87, gasDer: 1.15, manoGrip: 0.5, manoFreno: 3.0,
    raggio: 4.6, k0: 0.93, kGas: 2.0, kMano: 2.8, giroMax: 2.8, tau: 0.1, angBasso: 1.3, angAlto: 1.08, allinea: 3.0, mezzaL: 2.0, mezzaW: 0.86, voce: [68, 215, 'square'], turbo: 0,
    presa: 1.65, presaAlta: 1.25, pronta: 9, tauPresa: 0.08, strisciata: 0.32, cerchio: 0.75, frenoGiro: 0.2 }
];
const DER0 = 0.15, DER1 = 0.3;   // angoli di traverso (rad) tra i quali il gas «tiene» la derapata: sotto il primo l'auto è in presa
// Un passo dell'auto. c: { x, y, vx, vy, a, w, der, scossa } (a: direzione del muso, cresce girando a destra) · inp: { st, gas, freno, mano } · mu: tenuta del fondo (1 asfalto)
// c.der: quanto il retrotreno è partito (0 in presa, 1 del tutto) · c.scossa: dopo una botta, per un momento il muso gira per conto suo
// Ritorna l'angolo di derapata: quanto la corsa è spostata rispetto al muso (negativo quando il muso punta a destra della corsa).
function passoAuto(c, P, inp, mu, dt, erba) {
  const ca = Math.cos(c.a), sa = Math.sin(c.a);
  const u = c.vx * ca + c.vy * sa, w = -c.vx * sa + c.vy * ca, sp = Math.hypot(c.vx, c.vy);   // velocità in avanti e di lato (verso destra)
  const beta = sp > 0.8 ? Math.atan2(w, Math.abs(u) + 0.4) : 0;
  const gG = P.grip * mu;
  // il retrotreno: parte col freno a mano (in velocità); col gas e con lo sterzo resta fuori finché l'auto è di traverso; senza gas riprende in un quarto di secondo
  let der = c.der || 0;
  const as = Math.abs(inp.st), vuole = Math.max(inp.mano ? sstep(2, 5, sp) : 0, u > 1 ? inp.gas * sstep(DER0, DER1, Math.abs(beta)) * sstep(0.15, 0.4, as) : 0);   // a leva quasi dritta il gas non la tiene più
  if (vuole > der) der += (vuole - der) * (1 - Math.exp(-dt / 0.05));
  else der = Math.max(vuole, der - dt * (inp.gas ? (1 - sstep(0.3, 0.6, as)) / 0.45 : 4));   // col gas e più di mezzo sterzo non riprende: così il cambio di direzione passa da una parte all'altra
  c.der = der;
  // le gomme, di lato: fino all'angolo di picco tengono sempre di più, oltre scivolano
  const x = w / (P.picco * Math.max(sp, 6)), ax = Math.abs(x);
  const T = ax <= 1 ? Math.sin(ax * Math.PI / 2) : P.scivola + (1 - P.scivola) * Math.exp(-(ax - 1) * (ax - 1) / 2.2);
  // in presa (retrotreno a posto, gomme sotto il picco, niente freno a mano) le gomme tengono di più: è la differenza tra una gomma che lavora e una che scivola
  const inPresa = (1 - der) * (1 - sstep(0.9, 1.4, ax)) * (inp.mano ? 0 : 1), kp = 1 + (lerp(P.presa || 1, P.presaAlta || 1, sstep(17, 53, sp)) - 1) * inPresa, cg = (1 - P.gasGrip) * inp.gas;
  const aLat = -Math.sign(x) * gG * kp * T * (inp.mano ? P.manoGrip : 1) * (1 - cg * Math.min(1, ax));
  const uso = Math.min(1, T) * inPresa, uso2 = uso * uso;   // quanta della tenuta di lato si sta usando (in presa)
  // in avanti: motore, aria, freni
  let aLon = -(P.cx * u * Math.abs(u)) - (Math.abs(u) > 0.3 ? P.rotol * Math.sign(u) : 0) - (erba ? erba * Math.max(-1, Math.min(1, u / 8)) : 0);   // erba e sabbia frenano di più quanto più si va forte (da fermi se ne esce)
  if (Math.abs(u) > 0.3) aLon -= Math.sign(u) * (P.strisciata || 0) * gG * uso2;   // le gomme sterzate frenano: tenendo lo sterzo girato l'auto rallenta e la curva si stringe
  if (inp.freno > 0) aLon -= u > 0.6 ? inp.freno * P.freno * mu : (u > -P.vRetro ? inp.freno * P.retro : 0);
  else if (inp.gas > 0) aLon += inp.gas * Math.min(P.spinta * mu, P.pot / Math.max(Math.abs(u), 3)) * (1 + (P.gasDer - 1) * sstep(0.8, 1.6, ax)) * (1 - (P.cerchio || 0) * uso2);   // (le gomme che lavorano tutte di lato non hanno più niente per spingere)
  else aLon -= Math.max(-1, Math.min(1, u)) * P.motore;
  let axw = ca * aLon - sa * aLat, ayw = sa * aLon + ca * aLat;
  if (inp.mano && sp > 0.2) { const k = P.manoFreno * mu / sp; axw -= c.vx * k; ayw -= c.vy * k; }   // ruote dietro bloccate: frena lungo la corsa
  c.vx += axw * dt; c.vy += ayw * dt;
  if (!inp.gas && !inp.freno && Math.hypot(c.vx, c.vy) < 0.25) { c.vx = 0; c.vy = 0; }
  // il muso: quanto in fretta può girare. In presa, quanto le gomme riescono a far girare la corsa (col gas un po' meno; frenando forte meno ancora)
  const s = inp.st;
  let wMax = Math.min(Math.abs(u) / P.raggio, P.k0 * (1 - cg) * (1 - (P.frenoGiro === undefined ? 0.3 : P.frenoGiro) * inp.freno) * gG * kp / Math.max(sp, 1));
  if (u > -1 && der > 0) {   // a retrotreno partito il muso gira più in fretta di quanto la corsa possa seguirlo: col freno a mano, o col gas
    const forza = Math.max(inp.mano ? 1 : 0, inp.gas), wSl = Math.min(P.giroMax, (inp.mano ? P.kMano : P.kGas) * gG / Math.max(sp, 5));
    if (wSl > wMax) wMax += (wSl - wMax) * forza * der;
  }
  let wT = s * wMax * (u < -0.5 ? -1 : 1); const wChiesto = wT;
  if (sp > 1 && !inp.mano) {
    // l'auto tiene da sola un angolo massimo: più sterzo non la fa girare su se stessa (col freno a mano tirato sì)
    const oV = (c.vx * ayw - c.vy * axw) / (sp * sp), lim = lerp(P.angBasso, P.angAlto, sstep(5, 15, sp));
    if (s * beta < 0) {   // sterzo dalla parte della derapata: più è di traverso meno gira ancora, così ogni posizione della leva ha il suo angolo
      const r = Math.min(1, Math.abs(beta) / lim), tieni = sstep(0.8, 1, r);
      wT = wT * (1 - 0.55 * Math.pow(r, 1.3)) * (1 - tieni) + oV * tieni;
    }
    const fuori = beta - Math.max(-lim, Math.min(lim, beta)); if (fuori) wT += 4 * fuori;
    // quando il retrotreno riprende, il muso torna da solo sulla corsa (oltre il piccolo angolo che le gomme usano in presa)
    const ecc = beta - Math.max(-P.picco, Math.min(P.picco, beta)); if (ecc && u > 0) wT += P.allinea * ecc * (1 - der);
    // la prontezza dello sterzo: il muso si mette subito all'angolo che serve alle gomme per fare la curva chiesta (e torna dritto appena si raddrizza),
    // invece di arrivarci piano piano girando al passo della curva. Vale in presa e ad angoli piccoli: in derapata il muso lo comandano gas e sterzo, come prima.
    if (P.pronta && u > 2) { const T0 = Math.abs(wChiesto) * sp / Math.max(1e-6, gG * kp); let axV = Math.asin(Math.min(0.985, T0)) * 2 / Math.PI; axV = Math.asin(Math.min(0.985, T0 / (1 - cg * axV))) * 2 / Math.PI;
      const bV = -Math.sign(wChiesto) * Math.atan2(axV * P.picco * Math.max(sp, 6), Math.abs(u) + 0.4), err = Math.max(-P.picco, Math.min(P.picco, beta - bV));
      wT += P.pronta * err * (1 - der) * sstep(2, 6, u) * (1 - sstep(1.0, 1.6, Math.abs(beta) / P.picco)); }
  }
  const sc = c.scossa || 0; if (sc > 0) c.scossa = Math.max(0, sc - dt * 2.2);
  c.w += (wT - c.w) * (1 - Math.exp(-dt / (lerp(P.tauPresa || P.tau, P.tau, der) * (1 + 6 * sc))));
  c.a += c.w * dt;
  c.x += c.vx * dt; c.y += c.vy * dt;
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
