// ===================== DEMO: un giro sull'Isola del Traverso =====================
// La mappa (mappa.js + isola.js) con l'auto di Pixel Drift (demo_auto.js), per provarla sul telefono.
// Comandi: a sinistra la leva dello sterzo (proporzionale); a destra la leva del gas (in su accelera, in giù frena e da fermi fa retromarcia) e il tasto MANO (freno a mano).
// Dal menu si può tornare ai tasti (GAS, FRENO) o al gas automatico.
// Sul computer: frecce (giù frena), X gas, Z o spazio freno a mano, C freno, M carta, Esc menu.
(() => {
'use strict';
const { PXM } = MAPPA, { clamp, lerp, sstep, angd, txt, kFit } = PD;
const cv = document.getElementById('cv'), c = cv.getContext('2d');
let W = 0, H = 0, dpr = 1, scalaQ = 1, M = null, car = null, CARTA = null, time = 0;
const cam = { x: 0, y: 0, a: 0, z: 2 };
const LS = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k) || 'null'); return v === null ? d : v; } catch (e) { return d; } };
const salva = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
let MONDO = null, tempoDis = 0, scala3 = 1; const GLC = document.getElementById('gl');
const opt = Object.assign({ auto: 0, colori: [0, 4], vernice: [0, 6], visuale: 0, fumo: 0, gasAuto: 0, comando: 0, suoni: 1, qualita: 1 }, LS('isola_opt', {}));   // comando: come si dà il gas (0 la leva, 1 i tasti, 2 da solo)
const V2C = [0, 1, 1, 7, 3, 8, 4, 6, 2, 5, 9];
// le scelte fatte nel garage (modello, vernice, alettone, cerchi): si leggono quando garage e gioco stanno sullo stesso sito
let GAR = LS('drift3d_garage', null) || { modello: 0, colori: [4, 8], ala: [1, 1], cerchi: [0, 1] }; const pezzoGar = (nome, serie) => GAR && Array.isArray(GAR[nome]) && GAR[nome][opt.auto] != null ? GAR[nome][opt.auto] : serie;
if (GAR) { if (GAR.modello === 0 || GAR.modello === 1) opt.auto = GAR.modello; if (Array.isArray(GAR.colori)) opt.vernice = [GAR.colori[0] || 0, GAR.colori[1] || 0]; }   // la vernice nuova e il colore più vicino dell'auto vecchia (che resta di scorta)
const scoperti = new Set(LS('isola_scoperti', []));
const G = { punti: 0, best: 0, rotti: 0, der: { on: false, p: 0, m: 1, lato: 0, fine: 0, dur: 0 }, zonaT: 0, sfioraT: 0, tempo: 0 };
let fumo = [], scosse = 0, msg = null, banner = null, luogo = null, pausa = false, sicuro = null, inAcqua = 0;

// ---------- misure dello schermo ----------
function misura() {
  // al massimo circa 2,4 milioni di punti (sul telefono a tutto schermo resta nitido, e la scheda grafica respira)
  dpr = Math.min(window.devicePixelRatio || 1, 3, Math.sqrt(2.4e6 / Math.max(1, innerWidth * innerHeight))) * (opt.qualita ? 1 : 0.6) * scalaQ;
  const w = Math.max(16, Math.round(innerWidth * dpr)), h = Math.max(16, Math.round(innerHeight * dpr));
  if (w !== W || h !== H) { W = cv.width = w; H = cv.height = h; }
}
addEventListener('resize', misura);
const zBase = () => Math.max(1.0, Math.min(W / 440, H / 600));
const u = () => Math.max(1, Math.round(Math.min(W, H) / 230));   // un punto del carattere, in punti veri

// ---------- comandi ----------
const BTN = { su: false, giu: false, sx: false, dx: false, a: false, b: false, c: false };
const STICK = { on: false, id: -1, ox: 0, oy: 0, x: 0, y: 0 };
const LEVA = { on: false, id: -1, v: 0, mano: false };   // la leva del gas: v da -1 (tutta indietro) a 1 (tutta avanti)
const conLeva = () => !opt.comando;
// la guida della leva: sta a destra, in verticale; il dito la prende ovunque nella sua fascia. cy: il centro (folle), hc: mezza corsa
const leva = () => { const r = Math.min(W, H) * 0.115, m = Math.min(W, H) * 0.05; return { x: W - m - r * 0.95, cy: H - m - r * 2.05, hc: r * 1.7, r }; };
const valoreLeva = y => { const Lv = leva(), v = clamp((Lv.cy - y) / Lv.hc, -1, 1), z = 0.1; return Math.abs(v) < z ? 0 : Math.sign(v) * Math.min(1, (Math.abs(v) - z) / (0.88 - z)); };   // un po' di folle al centro; a fondo corsa prima del bordo
const suLeva = (x, y) => { const Lv = leva(); return conLeva() && Math.abs(x - Lv.x) < Lv.r * 1.5 && y > Lv.cy - Lv.hc - Lv.r * 1.3; };
const dita = new Map();   // dito → tasto che sta premendo
// A in basso a destra (gas, o freno a mano col gas automatico), B alla sua sinistra (freno a mano), C sopra, tra i due (freno)
// (con la leva resta solo B, il freno a mano, alla sua sinistra)
const tasti = () => { const r = Math.min(W, H) * 0.115, m = Math.min(W, H) * 0.05; return conLeva() ? { B: { x: W - m - r * 3.25, y: H - m - r * 0.95, r: r * 0.95 } } : { A: { x: W - m - r, y: H - m - r * 1.05, r }, B: { x: W - m - r * 3.1, y: H - m - r * 0.55, r: r * 0.86 }, C: { x: W - m - r * 2.2, y: H - m - r * 2.75, r: r * 0.8 } }; };
function suTasto(x, y) { const T = tasti(); let best = null, bd = 1.35; for (const k in T) { const t = T[k], d = Math.hypot(x - t.x, y - t.y) / t.r; if (d < bd) { bd = d; best = k; } } return best; }   // il tasto più vicino (le zone si toccano)
function aggiornaTasti() { BTN.a = false; BTN.b = false; BTN.c = false; for (const v of dita.values()) { if (v === 'A') BTN.a = true; if (v === 'B') BTN.b = true; if (v === 'C') BTN.c = true; } }
cv.addEventListener('pointerdown', e => {
  PD.audioUnlock(); e.preventDefault();
  const x = e.clientX * dpr, y = e.clientY * dpr;
  if (pausa) return;
  if (Math.hypot(x - minimappa().x, y - minimappa().y) < minimappa().r) { apriCarta(); return; }
  const t = suTasto(x, y);
  if (t) { dita.set(e.pointerId, t); aggiornaTasti(); }
  else if (suLeva(x, y) && !LEVA.on) { LEVA.on = true; LEVA.id = e.pointerId; LEVA.mano = false; LEVA.v = valoreLeva(y); }
  else if (x < W * 0.55 && !STICK.on) { STICK.on = true; STICK.id = e.pointerId; STICK.ox = x; STICK.oy = y; STICK.x = 0; STICK.y = 0; }
  try { cv.setPointerCapture(e.pointerId); } catch (err) {}
}, { passive: false });
cv.addEventListener('pointermove', e => {
  const x = e.clientX * dpr, y = e.clientY * dpr;
  if (STICK.on && e.pointerId === STICK.id) { const R = Math.min(W, H) * 0.14; let dx = (x - STICK.ox) / R, dy = (y - STICK.oy) / R; const l = Math.hypot(dx, dy); if (l > 1) { STICK.ox += (dx / l) * (l - 1) * R; STICK.oy += (dy / l) * (l - 1) * R; dx /= l; dy /= l; } STICK.x = dx; STICK.y = dy; }
  else if (LEVA.on && e.pointerId === LEVA.id) {   // il pollice sulla leva; se scivola di lato sul tasto MANO tira il freno a mano (e la leva torna al centro), poi può tornare sulla leva
    if (!suLeva(x, y) && suTasto(x, y) === 'B') { LEVA.mano = true; LEVA.v = 0; } else { LEVA.mano = false; LEVA.v = valoreLeva(y); } }
  else if (dita.has(e.pointerId)) { const t = suTasto(x, y);
    if (!t && suLeva(x, y) && !LEVA.on) { dita.delete(e.pointerId); aggiornaTasti(); LEVA.on = true; LEVA.id = e.pointerId; LEVA.mano = false; LEVA.v = valoreLeva(y); }   // dal tasto MANO alla leva, senza staccare il dito
    else if (t && t !== dita.get(e.pointerId)) { dita.set(e.pointerId, t); aggiornaTasti(); } }
});
const lascia = e => { if (STICK.on && e.pointerId === STICK.id) { STICK.on = false; STICK.x = STICK.y = 0; } if (LEVA.on && e.pointerId === LEVA.id) { LEVA.on = false; LEVA.v = 0; LEVA.mano = false; } if (dita.delete(e.pointerId)) aggiornaTasti(); };
cv.addEventListener('pointerup', lascia); cv.addEventListener('pointercancel', lascia);
const KEY = { ArrowLeft: 'sx', ArrowRight: 'dx', ArrowUp: 'su', ArrowDown: 'giu', KeyX: 'a', KeyZ: 'b', Space: 'b', KeyC: 'c' };
addEventListener('keydown', e => { PD.audioUnlock(); if (KEY[e.code]) { BTN[KEY[e.code]] = true; e.preventDefault(); } else if (e.code === 'KeyM') { if (document.getElementById('carta').hidden) apriCarta(); else chiudiCarta(); } else if (e.code === 'Escape' || e.code === 'Enter') { if (pausa) chiudiTutto(); else apriMenu(); } });
addEventListener('keyup', e => { if (KEY[e.code]) BTN[KEY[e.code]] = false; });
document.addEventListener('visibilitychange', () => { if (document.hidden && !pausa) apriMenu(); });

function comandi(dt) {
  if (window.__pilota) { const r = window.__pilota(car, M); car.st = clamp(r.st, -1, 1); car.gas = clamp(+r.gas || 0, 0, 1); car.freno = clamp(+r.freno || 0, 0, 1); car.mano = r.mano ? 1 : 0; return; }
  const an = STICK.on, tgt = an ? clamp(STICK.x / 0.92, -1, 1) : (BTN.dx ? 1 : 0) - (BTN.sx ? 1 : 0);
  const rate = an ? 16 : (tgt === 0 || tgt * car.st < 0) ? 9 : 5.5;
  car.st += clamp(tgt - car.st, -rate * dt, rate * dt);
  let gas, freno;
  if (conLeva()) {   // la leva: avanti il gas, indietro il freno (e da fermi la retromarcia: ci pensa passoAuto). Dalla tastiera, le frecce e i tasti di prima
    const v = BTN.su || BTN.a ? 1 : BTN.giu || BTN.c ? -1 : LEVA.on ? LEVA.v : 0; gas = Math.max(0, v); freno = Math.max(0, -v); car.mano = BTN.b || (LEVA.on && LEVA.mano) ? 1 : 0;
  } else {
    const giu = (an && STICK.y > 0.72 && Math.abs(STICK.x) < 0.6) || BTN.giu || BTN.c;   // coi tasti si frena col tasto FRENO (anche sterzando) o tirando indietro la leva dello sterzo
    car.mano = (opt.comando === 2 ? BTN.a || BTN.b : BTN.b) ? 1 : 0; freno = giu ? 1 : 0; gas = giu ? 0 : opt.comando === 2 ? (car.mano ? 0 : 1) : (BTN.a || BTN.su) ? 1 : 0;
    gas *= 1 - 0.25 * Math.abs(car.st);   // (un tasto non si può dosare: in curva il gas cala un po' da solo, se no a ogni svolta la coda partirebbe; ne resta abbastanza per tenere un traverso partito col freno a mano)
  }
  car.gas += clamp(gas - car.gas, -14 * dt, 10 * dt); car.freno += clamp(freno - car.freno, -14 * dt, 12 * dt);   // (un attimo per salire e scendere: niente strappi)
}

// ---------- l'auto ----------
function metti(x, y, a) {
  const P = PD.AUTO[opt.auto];
  let m = PD.modelloAuto(opt.auto, opt.colori[opt.auto]); if (MONDO) m = Object.assign({}, m, { ruote: MONDO.ruote(opt.auto, pezzoGar('ala', 1), pezzoGar('cerchi', -1)) });   // le ruote stanno dove le ha l'auto nuova: i segni a terra partono da lì
  car = { P, m, x, y, vx: 0, vy: 0, a, w: 0, beta: 0, st: 0, gas: 0, freno: 0, mano: 0, sp: 0, u: 0, slip: 0, fuori: 0, zona: 0, fuoriT: 0,
    der: 0, scossa: 0, sterzoVis: 0, rpm: 0.15, marcia: 0, muroD: 9, prec: [null, null, null, null], accF: 0, gasPrima: 0, colpo: 0, gasFinto: 0, disegna: disegnaAuto };
  cam.x = x; cam.y = y; cam.a = a; cam.z = zBase() * 1.18; sicuro = { x, y, a }; inAcqua = 0;
}
function cambiaAuto() { const s = car; metti(s.x, s.y, s.a); car.vx = s.vx; car.vy = s.vy; }
function disegnaAuto(c, V, sx, sy) {
  const m = car.m, rot = car.a + V.phi, zz = V.zz, co = Math.cos(rot), si = Math.sin(rot), phi = V.phi;
  const ox = zz * (Math.cos(phi) * 4 - Math.sin(phi) * 6), oy = zz * (Math.sin(phi) * 4 + Math.cos(phi) * 6);
  c.globalAlpha = 0.3; c.setTransform(co * zz, si * zz, -si * zz, co * zz, sx + ox, sy + oy); c.drawImage(m.corpo.ombra, -m.corpo.NX / 2, -m.corpo.NY / 2); c.globalAlpha = 1;
  for (const [lx, ly, dav] of m.ruote) MAPPA.pilaSu(c, m.ruota, sx + (co * lx - si * ly) * PXM * zz, sy + (si * lx + co * ly) * PXM * zz, rot + (dav ? car.sterzoVis : 0), zz);
  MAPPA.pilaSu(c, m.corpo, sx, sy, rot, zz);
}

// ---------- urti e fisica delle cose: il file fisica.js, incluso qui dentro (usa M, car, G, fumo, scosse, time, nuvola) ----------
/*@fisica.js@*/

// ---------- fumo, segni, botte ----------
function nuvola(x, y, vx, vy, col, a, vita, cresce, r0) { if (fumo.length > 170) fumo.shift(); fumo.push({ x, y, vx, vy, r: r0 || 0.3 + Math.random() * 0.2, cresce: cresce || 1.5 + Math.random() * 1.3, l: 0, max: vita || 0.7 + Math.random() * 0.6, a: a || 0.45, col }); }
function dici(t, col, grande) { msg = { t, col: col || '#ffffff', l: 0, grande }; }

// ---------- un passo ----------
// ---------- il traffico: le auto degli altri, che girano per le strade tenendo la destra (e che si possono travolgere) ----------
// Ogni auto sta su una strada (R), a s metri dal suo inizio, in un verso (dir: +1 o -1), nella corsia di destra. Prima di ogni incrocio decide dove andare
// (dritto, oppure sull'altra strada, da una parte o dall'altra) e ci va con una curva vera, dalla sua corsia a quella nuova, rallentando.
// Le strade ad anello (la circonvallazione, la litoranea) non finiscono mai; le rotonde si girano in un verso solo; dove una strada continua in un'altra, si prosegue.
// In fondo a una strada senza uscita si fa un'inversione a U, larga quanto la strada. Non si va mai all'indietro e non ci si gira mai sul posto.
const TRAF = [], TRAF_MAX = 18, LISTA_T = []; let trafN = 0;
const daTraffico = R => (R.tipo === 'viale' || R.tipo === 'litoranea' || R.tipo === 'passo' || R.tipo === 'rotonda' || (R.tipo === 'strada' && R.fondo !== 'pave') || (R.tipo === 'servizio' && R.chiusa && R.Ln.L < 300)) && R.Ln.L > 40;
// il punto di una strada più vicino a (x, y): a quanti metri dall'inizio, e quanto dista (si guarda lungo i tratti, non solo ai punti: le strade dritte ne hanno pochi)
function vicinoSu(R, x, y) { const Ln = R.Ln, p = Ln.p, n = p.length, ult = Ln.chiuso ? n : n - 1; let b = 1e18, bs = 0;
  for (let i = 0; i < ult; i++) { const a = p[i], c = p[(i + 1) % n], dx = c[0] - a[0], dy = c[1] - a[1], l2 = dx * dx + dy * dy, t = l2 > 0 ? clamp(((x - a[0]) * dx + (y - a[1]) * dy) / l2, 0, 1) : 0, d = (x - a[0] - dx * t) ** 2 + (y - a[1] - dy * t) ** 2; if (d < b) { b = d; bs = Ln.s[i] + t * Math.sqrt(l2); } }
  return { s: bs, d: Math.sqrt(b) }; }
// la rete: di ogni strada buona i suoi nodi (gli incroci con altre strade buone) in ordine, il verso delle rotonde, le strade che la continuano
function rete() {
  if (M._rete) return M._rete; const buone = M.strade.filter(daTraffico), si = new Set(buone), nodi = [];
  for (const R of buone) { R._tn = []; R._unico = 0; R._tc = R.tipo === 'viale' ? 2.0 : R.hw * 0.5;   // _tc: quanto sta a destra della mezzeria
    if (R.chiusa && R.Ln.L < 400) { const p = R.Ln.p; let a2 = 0; for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length]; a2 += a[0] * b[1] - b[0] * a[1]; }
      R._unico = a2 > 0 ? -1 : 1; R._tc = Math.min(0.9, R.hw * 0.18); } }   // una rotonda: sulla carta (y in giù) l'area positiva dice che la linea gira in senso orario, e in rotonda si va all'incontrario
  for (const X of M.incroci) { if (!si.has(X.a) || !si.has(X.b)) continue; const qa = vicinoSu(X.a, X.x, X.y), qb = vicinoSu(X.b, X.x, X.y); if (qa.d > 14 || qb.d > 14) continue;
    const N = { x: X.x, y: X.y, r: X.r, luci: !!(X.urb && X.r >= 6 && X.a.tipo !== 'rotonda' && X.b.tipo !== 'rotonda'), g: null, dentro: new Map() };   // (i semafori stanno dove li mette la mappa: agli incroci grandi di città, non in rotonda)
    N.g = N; nodi.push(N); X.a._tn.push({ s: qa.s, altra: X.b, s2: qb.s, N }); X.b._tn.push({ s: qb.s, altra: X.a, s2: qa.s, N }); }
  // gli incroci a due passi l'uno dall'altro (due strade che arrivano sfalsate sulla stessa, o tre strade nello stesso punto) per le precedenze sono un incrocio solo: g è il capofila
  for (let i = 0; i < nodi.length; i++) for (let j = i + 1; j < nodi.length; j++) { const a = nodi[i].g, b = nodi[j].g; if (a !== b && Math.hypot(nodi[i].x - nodi[j].x, nodi[i].y - nodi[j].y) < 24) for (const N of nodi) if (N.g === b) N.g = a; }
  for (const R of buone) { R._tn.sort((a, b) => a.s - b.s);
    for (const fine of [0, 1]) { const id = R['segue' + fine]; R['_poi' + fine] = null; if (id === undefined || R.chiusa) continue; const Q = M.strade.find(q => q.id === id); if (!Q || !si.has(Q) || Q.chiusa) continue;
      const p = fine ? R.Ln.p[R.Ln.p.length - 1] : R.Ln.p[0], q = vicinoSu(Q, p[0], p[1]), inizio = q.s < Q.Ln.L / 2; R['_poi' + fine] = { Q, s: inizio ? 0 : Q.Ln.L, dir: inizio ? 1 : -1 }; } }
  // dove una strada finisce a un incrocio e un'altra la continua dall'altra parte (il corso che diventa la via al mare, attraversando la circonvallazione):
  // la continuazione vale nei due sensi, e l'incrocio è lo stesso per tutte e due (con le sue precedenze, i suoi semafori, le sue svolte)
  for (const R of buone) for (const fine of [0, 1]) { const P = R['_poi' + fine]; if (!P) continue; const f2 = P.dir > 0 ? 0 : 1; if (!P.Q['_poi' + f2]) P.Q['_poi' + f2] = { Q: R, s: fine ? R.Ln.L : 0, dir: fine ? -1 : 1 }; }
  for (const R of buone) for (const fine of [0, 1]) { const P = R['_poi' + fine]; if (!P) continue;
    for (const m of P.Q._tn.slice()) if (Math.abs(m.s - P.s) <= 16 && m.altra !== R && !R._tn.some(q => q.N === m.N)) R._tn.push({ s: fine ? R.Ln.L : 0, altra: m.altra, s2: m.s2, N: m.N }); }
  for (const R of buone) R._tn.sort((a, b) => a.s - b.s);
  return M._rete = buone;
}
// il semaforo per chi viaggia nella direzione h: 2 verde, 1 giallo, 0 rosso. Il verde va a turno alle strade nord-sud e a quelle est-ovest (ogni 8 secondi).
const semaforoPer = h => { const tq = (G.tempo + (Math.abs(Math.cos(h)) > Math.abs(Math.sin(h)) ? 8 : 0)) % 16; return tq < 6.5 ? 2 : tq < 8 ? 1 : 0; };
const normS = (R, s) => R.chiusa ? ((s % R.Ln.L) + R.Ln.L) % R.Ln.L : clamp(s, 0, R.Ln.L);
// dove sta e dove guarda un'auto sulla sua corsia (la direzione è presa un metro e mezzo prima e dopo, così nelle curve non va a scatti)
function posaTraffico(T) { const R = T.R, P = MAPPA.puntoA(R.Ln, normS(R, T.s)), a = MAPPA.puntoA(R.Ln, normS(R, T.s - 1.5)), b = MAPPA.puntoA(R.Ln, normS(R, T.s + 1.5)), lungo = Math.hypot(b.x - a.x, b.y - a.y) > 0.6, h = lungo ? Math.atan2(b.y - a.y, b.x - a.x) : P.h, d = T.dir * R._tc;
  return [P.x - Math.sin(h) * d, P.y + Math.cos(h) * d, T.dir > 0 ? h : h + Math.PI]; }
// un percorso libero (una svolta, un'inversione): una fila di punti da seguire a passo d'uomo o poco più
function nuovaVia(pts, v, N) { const c = [0]; for (let i = 1; i < pts.length; i++) c.push(c[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1])); return { p: pts, c, L: c[c.length - 1], u: 0, v, N: N || null }; }
function posaVia(V) { const u = clamp(V.u, 0, V.L), np = V.p.length; let i = 1; while (i < np - 1 && V.c[i] < u) i++;
  const a = V.p[i - 1], b = V.p[i], t = clamp((u - V.c[i - 1]) / Math.max(1e-6, V.c[i] - V.c[i - 1]), 0, 1), dir = k => Math.atan2(V.p[k][1] - V.p[k - 1][1], V.p[k][0] - V.p[k - 1][0]), h0 = dir(i), hp = i > 1 ? dir(i - 1) : h0, hn = i < np - 1 ? dir(i + 1) : h0;
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, t < 0.5 ? h0 + MAPPA.angd(hp - h0) * (0.5 - t) : h0 + MAPPA.angd(hn - h0) * (t - 0.5)]; }
// il punto del proprio cammino f metri più avanti (lungo la curva che si sta facendo, e poi lungo la corsia): serve a vedere chi c'è davanti anche in curva
const CAMM = Array.from({ length: 11 }, () => [0, 0]);
function cammino(T, f, out) { const R = T.R; let s = T.s + T.dir * f;
  if (T.via) { const V = T.via, u = V.u + f; if (u <= V.L) { const P = posaVia({ p: V.p, c: V.c, L: V.L, u }); out[0] = P[0]; out[1] = P[1]; return; }
    if (V.s1 === undefined) { const ult = V.p[V.p.length - 1]; V.s1 = vicinoSu(R, ult[0], ult[1]).s; } s = V.s1 + T.dir * (u - V.L); }
  const P = MAPPA.puntoA(R.Ln, normS(R, s)), d = T.dir * R._tc; out[0] = P.x - Math.sin(P.h) * d; out[1] = P.y + Math.cos(P.h) * d; }
// il prossimo nodo nel verso di marcia, e quanto manca
function nodoAvanti(T) { const R = T.R, L = R.Ln.L; let best = null, bg = 1e9; for (const n of R._tn) { let g = (n.s - T.s) * T.dir; if (R.chiusa) g = ((g % L) + L) % L; if (g > 0.01 && g < bg) { bg = g; best = n; } } return [best, bg]; }
// da qui in avanti la strada non porta più da nessuna parte?
const cieco = (R, s, d) => { if (R.chiusa || R['_poi' + (d > 0 ? 1 : 0)]) return false; for (const n of R._tn) if ((n.s - s) * d > 16) return false; return true; };
// dove si può andare da un nodo: dritto (se la strada continua, o se un'altra la continua di là dall'incrocio) o sull'altra strada, nei versi che ha; le strade senza uscita si scelgono di rado
function scelte(T, n) { const R = T.R, L = R.Ln.L, out = [], hIn = MAPPA.puntoA(R.Ln, normS(R, n.s - T.dir * 6)).h + (T.dir > 0 ? 0 : Math.PI), dq = clamp(n.N.r + 2.5, 7.5, 12), A = posaTraffico({ R, s: n.s - T.dir * dq, dir: T.dir });
  const prova = (Q, d, s2, w) => {   // si può andare sulla strada Q, nel verso d, dal suo punto s2?
    const hOut = MAPPA.puntoA(Q.Ln, normS(Q, s2 + d * 8)).h + (d > 0 ? 0 : Math.PI), dh = Math.abs(MAPPA.angd(hOut - hIn)); if (dh > 2.2) return;   // niente svolte a forcella (dove due strade si affiancano): sarebbero mezze inversioni
    const B = posaTraffico({ R: Q, s: s2 + d * dq, dir: d }); if ((B[0] - A[0]) * Math.cos(A[2]) + (B[1] - A[1]) * Math.sin(A[2]) < 2.5 || Math.hypot(B[0] - A[0], B[1] - A[1]) < Math.max(4.5, 6.6 * Math.sin(dh / 2))) return;   // né quelle dove l'arrivo starebbe di fianco o dietro alla partenza, o troppo vicino per una curva larga almeno tre metri
    const senza = cieco(Q, s2, d); if (senza && !Q.chiusa && (d > 0 ? Q.Ln.L - s2 : s2) < 45) return;   // né in un moncone senza uscita di pochi metri (ci sarebbe subito da tornare indietro)
    out.push({ R: Q, dir: d, s: s2, w: w * (senza ? 0.15 : 1) }); };
  const poi = R['_poi' + (T.dir > 0 ? 1 : 0)], wd = R.tipo === 'viale' || R.tipo === 'litoranea' ? 3 : 2;
  const resto = R.chiusa ? 1e9 : (T.dir > 0 ? L - n.s : n.s), senzaR = resto > 14 && cieco(R, n.s, T.dir);
  if (resto > 14) { if (!(senzaR && resto < 45)) out.push({ R, dir: T.dir, s: n.s, w: wd * (senzaR ? 0.15 : 1) }); }
  else if (poi) prova(poi.Q, poi.dir, poi.s, wd);   // la strada finisce qui, ma un'altra la continua: «dritto» è quella
  const Q = n.altra, L2 = Q.Ln.L; for (const d of [1, -1]) { if (Q._unico && d !== Q._unico) continue;
    if (!Q.chiusa && (d > 0 ? L2 - n.s2 : n.s2) < 14) { const p2 = Q['_poi' + (d > 0 ? 1 : 0)]; if (p2 && p2.Q !== R) prova(p2.Q, p2.dir, p2.s, 1); continue; }   // (da quella parte l'altra strada finisce qui: si entra in quella che la continua, se c'è)
    prova(Q, d, n.s2, Q.tipo === 'passo' ? 0.6 : 1); }
  return out; }
const pesca = op => { let tot = 0; for (const o of op) tot += o.w; let r = Math.random() * tot; for (const o of op) { r -= o.w; if (r <= 0) return o; } return op.length ? op[op.length - 1] : null; };
// una curva dalla propria corsia a quella di un'altra strada (R2, nel verso dir2, al punto s2): la si percorre tanto più piano quanto più è stretta
function curvaVerso(T, R2, dir2, s2, N) { const p0 = posaTraffico(T); T.R = R2; T.dir = dir2; T.s = normS(R2, s2);
  const p2 = posaTraffico(T), d = Math.hypot(p2[0] - p0[0], p2[1] - p0[1]), k = d * 0.4, c1 = [p0[0] + Math.cos(p0[2]) * k, p0[1] + Math.sin(p0[2]) * k], c2 = [p2[0] - Math.cos(p2[2]) * k, p2[1] - Math.sin(p2[2]) * k], pts = [];
  for (let i = 0; i <= 16; i++) { const u = i / 16, a = (1 - u) ** 3, b = 3 * u * (1 - u) ** 2, c = 3 * u * u * (1 - u), e = u ** 3; pts.push([a * p0[0] + b * c1[0] + c * c2[0] + e * p2[0], a * p0[1] + b * c1[1] + c * c2[1] + e * p2[1]]); }
  let kmax = 0.02; for (let i = 1; i < pts.length - 1; i++) { const a = pts[i - 1], b = pts[i], c = pts[i + 1], l = (Math.hypot(b[0] - a[0], b[1] - a[1]) + Math.hypot(c[0] - b[0], c[1] - b[1])) / 2; if (l > 1e-3) kmax = Math.max(kmax, Math.abs(MAPPA.angd(Math.atan2(c[1] - b[1], c[0] - b[0]) - Math.atan2(b[1] - a[1], b[0] - a[0]))) / l); }
  T.via = nuovaVia(pts, clamp(1.25 / kmax, 2.4, 9.5), N); T.piano = null; }
// la svolta a un incrocio: comincia qualche metro prima del centro e finisce qualche metro dopo, sulla strada nuova
function svolta(T, v, n) { curvaVerso(T, v.R, v.dir, v.s + v.dir * clamp(n.N.r + 2.5, 7.5, 12), n.N); }
// l'inversione a U in fondo a una strada senza uscita: si allarga a destra, gira in tondo per tutta la larghezza della strada, rientra nella corsia opposta
const raggioU = R => (Math.min(R.hw - 1.0, R._tc + 1.7) + Math.min(R.hw - 1.0, R._tc + 1.2)) / 2;
function inversione(T) { const qui = posaTraffico(T), R = T.R, c = R._tc, w1 = Math.min(R.hw - 1.0, c + 1.7), ce = Math.min(R.hw - 1.0, c + 1.2), rho = (w1 + ce) / 2, sP = T.dir > 0 ? Math.min(T.s + 7, R.Ln.L - rho - 0.6) : Math.max(T.s - 7, rho + 0.6), D = clamp((sP - T.s) * T.dir, 1.5, 7),   // (il giro resta tutto dentro la strada, anche se si arriva già vicini al fondo)
    P = MAPPA.puntoA(R.Ln, normS(R, sP)), h = T.dir > 0 ? P.h : P.h + Math.PI, e = [Math.cos(h), Math.sin(h)], dx = [-e[1], e[0]], pts = [],
    Q = (f, l) => [P.x + e[0] * f + dx[0] * l, P.y + e[1] * f + dx[1] * l];
  for (let i = 0; i <= 6; i++) { const u = i / 6, q = u * u * (3 - 2 * u); pts.push(Q(-D + D * u, c + (w1 - c) * q)); }
  for (let i = 1; i <= 12; i++) { const f = i / 12 * Math.PI; pts.push(Q(rho * Math.sin(f), w1 - rho + rho * Math.cos(f))); }
  for (let i = 1; i <= 6; i++) { const u = i / 6, q = u * u * (3 - 2 * u); pts.push(Q(-7 * u, -ce + (ce - c) * q)); }
  pts[0] = [qui[0], qui[1]];   // si parte proprio da dove si è (la strada può piegare un po')
  T.dir = -T.dir; T.via = nuovaVia(pts, 3.2, null); T.piano = null; }
function nasceAuto(buone) {
  let tot = 0; for (const R of buone) tot += R.Ln.L; if (!tot) return;
  for (let prova = 0; prova < 10; prova++) { let r = Math.random() * tot, R = buone[0]; for (const q of buone) { r -= q.Ln.L; if (r <= 0) { R = q; break; } }
    const L = R.Ln.L, T = { R, s: R.chiusa ? Math.random() * L : 18 + Math.random() * Math.max(1, L - 36), dir: R._unico || (Math.random() < 0.5 ? 1 : -1), v: 0, vmax: 8.5 + Math.random() * 4.5, via: null, piano: null, fermo: 0 };
    if (R._tn.some(n => Math.abs(n.s - T.s) < 16)) continue;
    if (!R._unico && cieco(R, T.s, T.dir) && !cieco(R, T.s, -T.dir) && Math.random() < 0.8) T.dir = -T.dir;   // sulle strade senza uscita di solito nasce già voltata verso l'uscita (le inversioni restano rare)
    const [x, y] = posaTraffico(T), dist = Math.hypot(x - car.x, y - car.y), davanti = Math.abs(MAPPA.angd(Math.atan2(y - car.y, x - car.x) - cam.a)) < 1.0;
    // nasce dove non la si vede comparire: lontano se è davanti a chi guarda, più vicino se è di fianco o alle spalle
    if (dist < (davanti ? 185 : 85) || dist > 290 || TRAF.some(o => Math.hypot(o.x - x, o.y - y) < 30) || MAPPA.coseVicine(M, x, y, 3.4, []).length) continue;
    mettiTraffico(T, Math.floor(Math.random() * 72)); return; }
}
function mettiTraffico(T, k) { const [x, y, a] = posaTraffico(T), C = MAPPA.COSE.auto, o = { t: 'auto', x, y, a, vx: 0, vy: 0, w: 0, x0: x, y0: y, a0: a, C, r: C.r, come: C.come, m: C.m, k, id: 900000 + (trafN++), T }; T.v = T.vmax * 0.8;
  M.cose.push(o); TRAF.push(o); MAPPA.rifaiGrigliaCose(M); return o; }
const ROTTAMI = [];   // le auto del traffico prese a botte
// quanto ingombra un ostacolo visto lungo la strada (direzione h): mezza larghezza e mezza lunghezza
function ingombro(q, h) { let L = 0, W = 0; if (q === car) { L = 4.5; W = 1.9; } else if (q.t === 'auto') { const S = MAPPA.AUTO_STILI[MAPPA.stileAuto(q.k || 0)]; L = S.L; W = S.W; } else { const r = (MAPPA.COSE[q.t] || {}).r || 0.8; return [r, r]; }
  const c = Math.abs(Math.cos(q.a - h)), sn = Math.abs(Math.sin(q.a - h)); return [c * W / 2 + sn * L / 2, c * L / 2 + sn * W / 2]; }
// girare attorno a un ostacolo fermo nella propria corsia: se di fianco c'è il posto e dall'altra parte non arriva nessuno ci si allarga, lo si passa piano e si rientra.
// Mai dentro un incrocio, mai se in mezzo c'è dell'altro: allora si aspetta. → true se la manovra è partita
function aggira(T, o, q) { const R = T.R, Ln = R.Ln, L = Ln.L, giu = T.dir, vo = vicinoSu(R, q.x, q.y), Po = MAPPA.puntoA(Ln, vo.s), latO = -(q.x - Po.x) * Math.sin(Po.h) + (q.y - Po.y) * Math.cos(Po.h);
  const giro = g => { if (R.chiusa) { g = ((g % L) + L) % L; if (g > L - 10) g -= L; } return g; };   // (sulle strade ad anello le distanze girano)
  const io = T.via ? vicinoSu(R, o.x, o.y) : null, s0 = io ? io.s : T.s, P0 = io ? MAPPA.puntoA(Ln, s0) : null, mio = giu * R._tc, latIo = io ? -(o.x - P0.x) * Math.sin(P0.h) + (o.y - P0.y) * Math.cos(P0.h) : mio;   // (di solito si è in corsia; se si è agli ultimi metri di una svolta, si parte da dove si è)
  const dO = giro((vo.s - s0) * giu); if (dO < 4 || dO > 19) return false;
  const [mezL, mezA] = ingombro(q, Po.h), serve = mezL + 1.35, lim = R.hw - 1.05, Lo = Math.min(dO - mezA - 2.6, 8), t1 = dO + mezA + 3.3; if (Lo < 3) return false;
  const sm = u => u * u * u * (10 - 15 * u + 6 * u * u), lati = [latO - serve, latO + serve].filter(l => Math.abs(l) <= lim).sort((a, b) => Math.abs(a - mio) + (giu * a < giu * mio ? 0.01 : 0) - Math.abs(b - mio) - (giu * b < giu * mio ? 0.01 : 0));   // (a pari scarto meglio dalla propria parte che contromano)
  for (const latB of lati) { const sposta = Math.max(Math.abs(latB - mio), Math.abs(latB - latIo)); if (sposta < 0.3 || Lo < sposta * 1.5) continue; const Lr = clamp(sposta * 2.6, 5, 9), tot = t1 + Lr;
    if (!R.chiusa && (giu > 0 ? L - s0 : s0) < tot + 3) continue;
    // gli incroci: quelli appena passati non contano; se ce n'è uno davanti, dentro la manovra, lo si impegna tutto per sé (se è sgombro: se no si aspetta); due incroci diversi di fila, niente
    let N1 = null, no = false; for (const n of R._tn) { const g = giro((n.s - s0) * giu); if (g <= 0.01 || g >= tot + 13) continue; if (!N1) N1 = n.N.g; else if (n.N.g !== N1) { no = true; break; } }
    if (N1 && !no) for (const [z, e] of N1.dentro) if (z !== o && z.T && e.fino >= G.tempo) { no = true; break; }
    if (no) continue;
    const lat = t => t < Lo ? latIo + (latB - latIo) * sm(t / Lo) : t < t1 ? latB : mio + (latB - mio) * (1 - sm((t - t1) / Lr)), pts = [];
    for (let t = 0; t < tot + 0.25; t += 0.5) { const tt = Math.min(t, tot), P = MAPPA.puntoA(Ln, normS(R, s0 + giu * tt)), l = lat(tt); pts.push([P.x - Math.sin(P.h) * l, P.y + Math.cos(P.h) * l]); }
    const vicino = (z, r2) => pts.some(p => (z.x - p[0]) ** 2 + (z.y - p[1]) ** 2 < r2), contromano = giu * latB < 1.2; let via = true;
    for (const z of TRAF) { if (z === o) continue; const Tz = z.T; if ((Tz.via && Math.hypot(z.x - o.x, z.y - o.y) < 40) || vicino(z, 6.5)) { via = false; break; }
      if (contromano && Tz.R === R && Tz.dir !== giu) { const g = giro((Tz.s - s0) * giu); if (g > -9 && g < tot + 60) { via = false; break; } } }   // dall'altra parte non deve arrivare nessuno
    if (!via || (q !== car && vicino(car, 9))) continue;
    const m = pts[pts.length >> 1]; for (const z of MAPPA.coseVicine(M, m[0], m[1], tot / 2 + 6, LISTA_T)) { if (z === o || z === q || z.T || z.come === 'nessuno' || z.come === 'vola' || (z.come === 'spinge' && (z.m || 0) < 100)) continue;
      const rz = (z.t === 'auto' ? 2.5 : (MAPPA.COSE[z.t] || {}).r || 0.6) + 1.2; if (vicino(z, rz * rz)) { via = false; break; } }
    if (!via) continue;
    pts[0] = [o.x, o.y]; T.s = s0; if (N1) N1.dentro.set(o, { fino: G.tempo + 0.35, R, dir: giu, gira: true });
    T.via = nuovaVia(pts, clamp(1.25 * Lo * Lo / (5.8 * Math.abs(latB - latIo) + 1e-6), 2.2, 4.2), N1); T.via.s1 = normS(R, s0 + giu * tot); T.via.giro = true;
    T.via.tratti = [Lo + 0.5, 4.2, t1 - 0.5, clamp(1.25 * Lr * Lr / (5.8 * Math.abs(latB - mio) + 1e-6), 2.2, 4.2)]; return true; }   // (piano nello scarto, un po' più svelti di fianco all'ostacolo e nel rientro, che è più dolce)
  return false; }
function traffico(dt) {
  if (!M || !car || window.__noTraffico) return; const buone = rete();
  if (TRAF.length < TRAF_MAX && Math.random() < dt * 2.5) nasceAuto(buone);
  let tolte = false;
  for (let i = TRAF.length - 1; i >= 0; i--) { const o = TRAF[i], T = o.T;
    if (o.inMoto || o.come !== 'spinge') { o.T = null; TRAF.splice(i, 1); if (o.come === 'spinge') ROTTAMI.push(o); continue; }   // l'hanno presa: da qui è un rottame come gli altri
    const lontana = Math.hypot(o.x - car.x, o.y - car.y);
    if (lontana > 330 || (T.fermo > 9 && lontana > 75)) { const k = M.cose.indexOf(o); if (k >= 0) M.cose.splice(k, 1); TRAF.splice(i, 1); tolte = true; continue; }   // troppo lontana, oppure bloccata da un pezzo dove nessuno la vede
    const R = T.R; let vt = T.vmax * (R.tipo === 'litoranea' ? 1.25 : R.tipo === 'passo' ? 0.85 : 1), rosso = false;
    if (T.via) { const V = T.via, q = V.tratti; vt = !q || V.u < q[0] ? V.v : V.u < q[2] ? q[1] : q[3]; }
    else {
      const [n, gap] = nodoAvanti(T), dIn = n ? clamp(n.N.r + 2.5, 7.5, 12) : 9, allaFine = R.chiusa ? 1e9 : (T.dir > 0 ? R.Ln.L - T.s : T.s);
      // decide per tempo che cosa fare al prossimo incrocio
      if (n && gap < 34 && (!T.piano || T.piano.n !== n)) { let op = scelte(T, n); const gia = n.N.g.dentro.get(o);
        if (gap < dIn - 1.5 || (gia && gia.fino >= G.tempo)) { const dritto = op.filter(q => q.R === R); if (dritto.length) op = dritto; }   // (un incrocio spuntato troppo vicino, o il secondo pezzo di un incrocio doppio in cui si è già dentro: si tira dritto)
        T.piano = { n, v: pesca(op) }; }
      const P = T.piano && T.piano.n === n ? T.piano : null, gira = !!(P && P.v && P.v.R !== R);
      // dove la strada piega (guardando una dozzina di metri avanti) si rallenta; e prima di una svolta
      { const h0 = MAPPA.puntoA(R.Ln, normS(R, T.s)).h, h1 = MAPPA.puntoA(R.Ln, normS(R, T.s + T.dir * 13)).h; vt = Math.min(vt, Math.max(5.5, T.vmax * (1.05 - Math.abs(MAPPA.angd(h1 - h0)) * 1.1))); }
      if (gira) vt = Math.min(vt, 5.5 + Math.max(0, gap - dIn) * 0.45);
      // col rosso (o col giallo) ci si ferma col muso alla linea d'arresto
      if (n && n.N.luci && semaforoPer(o.a) < 2 && gap > n.N.r + 3.5 && gap < n.N.r + 21) { vt = Math.min(vt, clamp((gap - n.N.r - 6.0) * 1.3, 0, T.vmax)); rosso = true; }
      // la precedenza: all'incrocio entra chi arriva per primo; chi arriva dopo entra solo se non taglia la strada a nessuno di quelli che ci sono già
      // (stessa strada, tutti dritti), se no aspetta fuori che sia sgombro. Chi è entrato resta segnato finché non è uscito: nessuno si ferma in mezzo.
      let dentro = false;
      if (n && gap < dIn + 17 && !rosso && !(T.impedita && T.fermo > 2.5)) { const D = n.N.g.dentro; /* (chi è fermo da un po' dietro a un rottame non tiene impegnato l'incrocio) */ let mio = D.get(o), libero = true, primo = true; if (mio && mio.fino < G.tempo) { D.delete(o); mio = undefined; }
        // (ci si segna solo quando si è i primi della propria fila: chi ha un'altra auto davanti, prima dell'incrocio, le sta dietro e basta)
        if (!mio) for (const q of TRAF) { const Tq = q.T; if (q === o || Tq.R !== R || Tq.dir !== T.dir || Tq.via) continue; let dg = (Tq.s - T.s) * T.dir; if (R.chiusa) dg = ((dg % R.Ln.L) + R.Ln.L) % R.Ln.L; if (dg > 0 && dg < gap) { primo = false; break; } }
        if (primo) {
          for (const [q, e] of D) { if (q === o) continue; if (e.fino < G.tempo || !q.T) { D.delete(q); continue; } if (e.R !== R || e.gira || (gira && e.dir !== T.dir)) libero = false; }   // (chi va dritto nel mio stesso verso mi sta davanti: non gli taglio la strada nemmeno svoltando)
          if (mio || libero) { if (!mio) D.set(o, mio = { fino: 0, R, dir: T.dir, gira }); mio.fino = G.tempo + 0.35; mio.gira = mio.gira || gira; dentro = true; }
          else vt = Math.min(vt, clamp((gap - dIn - 3) * 1.2, 0, T.vmax)); } }
      // in fondo a una strada aperta: si continua nella strada che la prosegue, oppure si inverte
      if (!R.chiusa && (!n || gap > allaFine + 1 || (P && !P.v))) { const poi = R['_poi' + (T.dir > 0 ? 1 : 0)];
        if (!poi) { const rho = raggioU(R); vt = Math.min(vt, 3.2 + Math.max(0, allaFine - 8.6 - rho) * 0.5); if (allaFine <= 8.6 + rho) inversione(T); }
        else if (allaFine <= 6) curvaVerso(T, poi.Q, poi.dir, poi.s + poi.dir * 6, null); }   // la strada continua in un'altra (magari piegando un po'): la si imbocca con una curva dolce
      // la svolta decisa comincia qualche metro prima del centro dell'incrocio
      if (!T.via && T.R === R && gira && gap <= dIn && dentro) svolta(T, P.v, n);
    }
    // chi c'è davanti sul proprio cammino (visto anche in curva e mentre si svolta): l'auto di chi gioca o un'altra del traffico (ci si accoda); poi un rottame o un cassonetto in mezzo (ci si ferma)
    const ca = Math.cos(o.a), sa = Math.sin(o.a), luiFermo = Math.hypot(car.vx, car.vy) < 1; let cosa = null;
    for (let k = 0; k < CAMM.length; k++) cammino(T, 2.5 + k * 1.5, CAMM[k]);
    for (let j = -1; j < TRAF.length; j++) { const q = j < 0 ? car : TRAF[j]; if (q === o || Math.abs(q.x - o.x) > 22 || Math.abs(q.y - o.y) > 22 || (T.ignora === q && T.ignoraFino > G.tempo)) continue;
      let b = 4.0, f = -1; for (let k = 0; k < CAMM.length; k++) { const d2 = (q.x - CAMM[k][0]) ** 2 + (q.y - CAMM[k][1]) ** 2; if (d2 < b) { b = d2; f = 2.5 + k * 1.5; } } if (f < 0) continue;   // (a meno di due metri dal cammino: le corsie di senso opposto stanno più in là)
      const vq = j < 0 ? car.vx * ca + car.vy * sa : q.T.v * Math.cos(q.a - o.a), lim = Math.max(0, (f - (j < 0 && luiFermo ? 10.5 : 7.2)) * 0.9 + Math.max(0, vq) * 0.9); if (lim < vt) { vt = lim; cosa = q; } }   // (dietro a chi gioca, se è fermo, ci si tiene un po' più indietro: c'è lo spazio per girargli attorno)
    T.blocco = vt < 0.5 && cosa && cosa.T ? cosa : null;
    // due auto ferme da un pezzo l'una per colpa dell'altra (non dovrebbe capitare, ma non devono restare lì per sempre): passa quella nata prima
    if (T.blocco && T.fermo > 4) { const Tq = T.blocco.T; if (Tq && Tq.blocco === o && Tq.fermo > 4 && o.id < T.blocco.id) { T.ignora = T.blocco; T.ignoraFino = G.tempo + 5; } }
    for (const q of MAPPA.coseVicine(M, CAMM[4][0], CAMM[4][1], 11, LISTA_T)) { if (q === o || q.T || q.come !== 'spinge' || (q.m || 0) < 100) continue;   // (anche questi lungo il cammino: in un'inversione il muso guarda i vasi dell'altro marciapiede, ma l'auto non ci va)
      let b = 1.55 * 1.55, f = -1; for (let k = 0; k < CAMM.length; k++) { const d2 = (q.x - CAMM[k][0]) ** 2 + (q.y - CAMM[k][1]) ** 2; if (d2 < b) { b = d2; f = 2.5 + k * 1.5; } } if (f < 0 || f > 17) continue; const lim = Math.max(0, (f - 11) * 0.9); if (lim < vt) { vt = lim; cosa = q; } }
    T.v = Math.max(0, T.v + clamp(vt - T.v, -9 * dt, 3.2 * dt)); T.fermo = T.v < 0.4 && !rosso ? T.fermo + dt : 0;
    // fermi dietro a una cosa che non si muoverà (un rottame, un cassonetto in mezzo, l'auto ferma di chi gioca): dopo un momento, se si può, le si gira attorno
    T.impedita = vt < 0.5 && !!cosa && !cosa.T;
    if (vt < 0.5 && cosa && !cosa.T && T.fermo > 1.6 && (T.riprova || 0) <= G.tempo && (cosa === car ? luiFermo : !cosa.inMoto)
      && (!T.via || (!T.via.giro && T.via.L - T.via.u < 6 && Math.abs(MAPPA.angd(o.a - posaTraffico(T)[2])) < 0.4))) { T.riprova = G.tempo + 0.7; aggira(T, o, cosa); }
    // avanti: lungo il percorso libero, oppure lungo la corsia
    let tx, ty, ta;
    if (T.via) { const V = T.via; V.u += T.v * dt; if (V.N && !(T.impedita && T.fermo > 2.5)) { const e = V.N.g.dentro.get(o); if (e) e.fino = G.tempo + 0.35; }
      if (V.u >= V.L) { const ult = V.p[V.p.length - 1]; T.s = normS(T.R, vicinoSu(T.R, ult[0], ult[1]).s + T.dir * (V.u - V.L)); T.via = null; [tx, ty, ta] = posaTraffico(T); } else [tx, ty, ta] = posaVia(V); }   // finita la curva: si riparte dal punto della strada dove si è arrivati
    else { T.s += T.dir * T.v * dt; if (T.R.chiusa) T.s = normS(T.R, T.s); [tx, ty, ta] = posaTraffico(T); }
    o.x = tx; o.y = ty; o.a += MAPPA.angd(ta - o.a) * (1 - Math.exp(-dt * 12)); MAPPA.spostaCosa(M, o);
    o.vx = Math.cos(o.a) * T.v; o.vy = Math.sin(o.a) * T.v; o.w = 0;   // la sua velocità, per gli urti
  }
  // i rottami del traffico restano dove sono finiti finché chi gioca è nei paraggi; lontano dagli occhi passa il carro attrezzi (se no, alla lunga, la città si riempie e non si gira più)
  for (let i = ROTTAMI.length - 1; i >= 0; i--) { const o = ROTTAMI[i]; if (o.come !== 'spinge') { ROTTAMI.splice(i, 1); continue; }
    if (!o.inMoto && Math.hypot(o.x - car.x, o.y - car.y) > (ROTTAMI.length > 30 ? 150 : 240)) { const k = M.cose.indexOf(o); if (k >= 0) M.cose.splice(k, 1); ROTTAMI.splice(i, 1); tolte = true; } }
  if (tolte) MAPPA.rifaiGrigliaCose(M);
}
// ---------- la base: ci si ferma davanti alla serranda e si entra nel garage (che sta dentro il gioco) ----------
let garage = null, inGarage = false, baseArmata = true, baseVista = false;
function entraInGarage() {
  if (inGarage || !AUTO3D.garage) return; inGarage = true; pausa = true; PD.setVolume(0);
  const ospite = document.getElementById('garage'); ospite.hidden = false;
  if (!garage) garage = AUTO3D.garage(ospite, { esci: esciDalGarage }); else garage.apri();
}
function esciDalGarage(st) {   // si torna in strada con l'auto montata: sul piazzale, col muso verso la via
  GAR = st; opt.auto = st.modello; try { ROMBO.prepara(opt.auto); } catch (e) {}
  opt.vernice = st.colori.slice(); opt.colori[opt.auto] = V2C[opt.vernice[opt.auto]] || 0; salva('isola_opt', opt);
  document.getElementById('garage').hidden = true; garage.chiudi(); inGarage = false; pausa = false; PD.setVolume(opt.suoni ? 2 : 0);
  const b = M.base; metti(b.fuori[0], b.fuori[1], b.fuori[2]); baseArmata = false; fumo = []; msg = null; ultimo = performance.now();
}
function base() {
  const b = M.base; if (!b || !MONDO || inGarage) return; const d = Math.hypot(car.x - b.zona[0], car.y - b.zona[1]);
  if (!baseArmata) { if (d > 9) baseArmata = true; return; }   // appena usciti: prima ci si allontana, poi la serranda torna a funzionare
  if (d < 26 && !baseVista) { baseVista = true; dici('FERMATI DAVANTI ALLA SERRANDA PER ENTRARE', '#ffd23f'); } else if (d > 40) baseVista = false;
  if (d < 3.4 && car.sp < 2.2) entraInGarage();
}
let dritta = LS('isola_dritte', 0);   // le prime volte si ricorda come si derapa
let coda = LS('isola_coda2', 0), codaFino = 0;   // e, quando la coda parte per il troppo gas, come si tiene il traverso e come si rientra
function passo(dt) {
  traffico(dt); base();
  time += dt; G.tempo += dt;
  if (dritta < 3 && dritta >= 0 && time > 5 && car.sp > 9 && !msg && !window.__pilota) { dici('MANO + STERZO: PARTE LA DERAPATA', '#ffd23f'); salva('isola_dritte', dritta + 1); dritta = -1; }
  if (coda < 3 && !window.__pilota && !msg && G.tempo > codaFino && car.sp > 5 && car.gas > 0.8 && !car.mano && Math.abs(car.beta) > 0.4) { dici(coda === 1 ? 'LO STERZO DECIDE L\'ANGOLO, IL GAS LO TIENE' : 'DI TRAVERSO: MENO GAS E RIENTRA', '#ffd23f'); salva('isola_coda2', ++coda); codaFino = G.tempo + 30; }
  if (msg && (msg.l += dt) > 1.6) msg = null;
  if (banner && (banner.l += dt) > 3) banner = null;
  const P = car.P, m = car.m;
  comandi(dt); car.gasFinto = car.gas > 0.1 ? car.gas : 0; car.colpo = 0;
  let acqua = 0;
  for (let sub = 0; sub < 2; sub++) {
    const ca = Math.cos(car.a), sa = Math.sin(car.a); let mu = 0, fuori = 0, zona = 0, attr = 0; acqua = 0;
    for (let k = 0; k < 4; k++) { const [lx, ly] = m.ruote[k], f = MAPPA.fondoIn(M, car.x + ca * lx - sa * ly, car.y + sa * lx + ca * ly); mu += MAPPA.MU[f]; attr += MAPPA.FRENA[f]; if (f === 0 || f === 3 || f === 6) fuori++; if (f === 6) acqua++; if (f === 5 && k < 2) zona++; }
    car.fuori = fuori; car.zona = zona;
    car.beta = PD.passoAuto(car, P, car, mu / 4, dt / 2, attr / 4);
    urti();
  }
  passoCose(dt);
  const ca = Math.cos(car.a), sa = Math.sin(car.a), wl = -car.vx * sa + car.vy * ca;
  car.u = car.vx * ca + car.vy * sa; car.sp = Math.hypot(car.vx, car.vy);
  // quanto fumano le gomme dietro: di traverso oltre il loro limite, fatte slittare dal motore, o bloccate dal freno a mano
  const slitta = !car.mano && car.gas > 0.5 && (car.pattina || 0) > 0.3;
  let slip = Math.max(sstep(1.15, 2.4, car.scivD || 0), slitta && car.sp > 1 ? 0.35 + 0.6 * ((car.pattina - 0.3) / 0.7) : 0);
  if (car.mano && car.sp > 2) slip = Math.max(slip, 0.75);
  if (car.gas > 0.85 && car.u > -1 && car.sp < 6 && P.spinta > 6) slip = Math.max(slip, 0.6 * (1 - car.sp / 6));
  car.slip = slip;
  // il cambio: sei marce, ognuna arriva al regime massimo alla sua velocità; si sale poco prima del massimo e si scala quando i giri cadono.
  // car.rpm: i giri come frazione del regime massimo (il suono li traduce in giri veri del motore di quell'auto)
  const MARCE = [0, 9, 16, 24, 33, 43, 60], au = Math.abs(car.u); let mg = car.marcia || 1;
  while (mg < 6 && au > MARCE[mg] * 0.985) mg++;
  while (mg > 1 && au < MARCE[mg - 1] * 0.78) mg--;
  let giri = au / MARCE[mg];
  if (car.gasFinto && mg === 1 && giri < 0.4) giri = 0.4;                                          // in partenza la frizione slitta
  const aVuoto = (slitta && (car.pattina > 0.6 || slip > 0.5)) || (car.gas > 0.85 && car.sp < 6 && P.spinta > 6 && slip > 0.3);
  if (aVuoto) giri = Math.max(giri, 0.95 + 0.04 * Math.sin(time * 33));        // ruote che slittano: il motore va su, fino al limitatore
  car.limite = aVuoto && car.rpm > 0.9 ? 1 : 0;
  if (mg !== car.marcia) { if (car.marcia && mg > car.marcia && car.gasFinto && mot) mot.m.cambio(); car.marcia = mg; }
  car.rpm += (clamp(giri, 0.115, 1) - car.rpm) * Math.min(1, dt * (giri > car.rpm ? (car.gasFinto ? 9 : 6) : 7));
  car.stride = car.sp > 8 ? sstep(0.62, 1.0, Math.max(car.scivA || 0, car.scivD || 0)) : 0;   // vicino al limite le gomme fischiano piano
  if (car.gasPrima && !car.gasFinto && car.rpm > 0.72 && time - (car.sfiatoT || -9) > 1.3) { car.sfiatoT = time; PD.suoni.sfiato(P.turbo);   // al rilascio, su di giri: sfiato e scoppiettii (non a raffica)
    for (let k = 0; k < 2; k++) nuvola(car.x - ca * (P.mezzaL + 0.2), car.y - sa * (P.mezzaL + 0.2), car.vx * 0.9 - ca * 2, car.vy * 0.9 - sa * 2, k ? '#ffd76a' : '#ff9a3c', 0.95, 0.1 + k * 0.04, 1.2, 0.16 + k * 0.08); }
  car.gasPrima = car.gasFinto;
  const sv = clamp(car.dst || 0, -0.8, 0.8);   // le ruote davanti si vedono girate di quanto lo sono davvero
  car.sterzoVis += (sv - car.sterzoVis) * Math.min(1, dt * 14);
  // il peso dell'auto, a vista: la carrozzeria si corica in curva, si siede in accelerazione e affonda il muso in frenata (le accelerazioni vere dell'ultimo passo, un po' addolcite)
  { const pv = car.velPrima || [car.vx, car.vy], ax = (car.vx - pv[0]) / dt, ay = (car.vy - pv[1]) / dt, aLon = clamp(ax * ca + ay * sa, -20, 20), aLat = clamp(-ax * sa + ay * ca, -20, 20); car.velPrima = [car.vx, car.vy];
    car.rollio = (car.rollio || 0) + (clamp(aLat * 0.0052, -0.085, 0.085) - (car.rollio || 0)) * Math.min(1, dt * 7);
    car.becco = (car.becco || 0) + (clamp(-aLon * 0.0034, -0.026, 0.04) - (car.becco || 0)) * Math.min(1, dt * 6); }
  // segni delle gomme e fumo (o terra, o spruzzi d'acqua)
  let suTerra = 0;
  for (let k = 0; k < 4; k++) {
    const [lx, ly, dav] = m.ruote[k], wx = car.x + ca * lx - sa * ly, wy = car.y + sa * lx + ca * ly, f = dav ? (Math.abs(car.beta) > 0.45 ? slip * 0.6 : 0) + (car.freno > 0.85 && car.u > 6 ? 0.5 : 0) + (car.sp > 10 ? 0.45 * sstep(1.5, 2.6, car.scivA || 0) : 0) : slip, p = car.prec[k];
    const su = MAPPA.fondoIn(M, wx, wy), terra = su === 0 || su === 3 || su === 4, bagnato = su === 6; if (terra) suTerra++;
    if (!bagnato && (f > 0.22 || (terra && car.sp > 3)) && p && Math.hypot(wx - p[0], wy - p[1]) < 3) MAPPA.segna(M, p[0], p[1], wx, wy, terra ? 0.3 + f * 0.5 : f * 0.9, terra);
    car.prec[k] = [wx, wy];
    if (!dav) {
      if ((terra || bagnato) && car.sp > 4) car.accF += dt * car.sp * 0.5; else car.accF += dt * slip * (5 + Math.min(car.sp, 30) * 0.9);
      if (car.accF >= 1) { car.accF -= 1; const col = bagnato ? '#d8f0ff' : terra ? (su === 3 ? '#d9c79a' : su === 4 ? '#a88a62' : '#8a7447') : PD.FUMI[opt.fumo][1];
        nuvola(wx + (Math.random() - 0.5) * 0.4, wy + (Math.random() - 0.5) * 0.4, car.vx * 0.18 + (Math.random() - 0.5) * 1.4, car.vy * 0.18 + (Math.random() - 0.5) * 1.4, col, terra || bagnato ? 0.5 : 0.3 + slip * 0.25); }
    }
  }
  car.suTerra = suTerra / 4;
  for (const p of fumo) { p.l += dt; p.x += p.vx * dt; p.y += p.vy * dt; const k = Math.max(0, 1 - 1.6 * dt); p.vx *= k; p.vy *= k; p.r += p.cresce * dt;
    if (p.vz !== undefined) { p.z += p.vz * dt; p.vz -= 13 * dt; if (p.z < 0.06) { p.z = 0.06; p.vz = 0; } } }   // scintille, schizzi, lettere: salgono e ricadono
  if (fumo.length && fumo[0].l >= fumo[0].max) fumo = fumo.filter(p => p.l < p.max);
  if (car.colpo > 1.2) {
    const forte = car.colpo > 5; PD.suoni.botta(car.colpo); scosse = Math.max(scosse, forte ? 0.3 : 0.12);
    for (let k = 0; k < (forte ? 8 : 3); k++) nuvola(car.colpoX, car.colpoY, (Math.random() - 0.5) * 9, (Math.random() - 0.5) * 9, '#ffd76a', 1, 0.16 + Math.random() * 0.12, 0.3, 0.1);
    if (forte) perdi('BOTTA!');
  }
  const mv = MAPPA.muroVicino(M, car.x - ca * P.mezzaL * 0.8, car.y - sa * P.mezzaL * 0.8); car.muroD = mv ? Math.max(0, mv.d - P.mezzaW * 0.6) : 9;
  // in mare: dopo un po' si riparte dall'ultimo posto sicuro
  if (acqua >= 3) { inAcqua += dt; if (inAcqua > 1.4) { dici('SPLASH! SI RIPARTE', '#7fd0ff', true); metti(sicuro.x, sicuro.y, sicuro.a); return; } } else inAcqua = 0;
  if (car.fuori === 0 && car.sp < 25 && Math.abs(car.beta) < 0.3 && (G.tempo % 1 < dt)) sicuro = { x: car.x, y: car.y, a: car.a };
  // la telecamera, come in Pixel Drift
  let versoA = cam.a, presa = 0;
  if (car.u > 0 && car.sp > 8.5) { versoA = Math.atan2(car.vy, car.vx); presa = 0.5 + 3.9 * sstep(8.5, 14, car.sp); }
  else if (Math.abs(car.w) < 0.6 && car.u >= -0.3) { versoA = car.a; presa = 1.5; }
  cam.a += clamp(angd(versoA - cam.a) * (1 - Math.exp(-dt * presa)), -2.3 * dt, 2.3 * dt);
  const av = Math.min(1, car.sp / 30) * 7, k = 1 - Math.exp(-dt * 9);
  cam.x += (car.x + Math.cos(cam.a) * av - cam.x) * k; cam.y += (car.y + Math.sin(cam.a) * av - cam.y) * k;
  cam.z += (zBase() * lerp(1.18, 0.8, sstep(3, 34, car.sp)) - cam.z) * (1 - Math.exp(-dt * 2.2));
  if (scosse > 0) scosse -= dt;
  punteggio(dt);
  // il luogo in cui si è: il più piccolo che contiene l'auto
  if (Math.floor(time * 4) !== Math.floor((time - dt) * 4)) {
    let best = null; for (const l of M.luoghi) { if (car.x < l.bb[0] || car.x > l.bb[2] || car.y < l.bb[1] || car.y > l.bb[3] || !MAPPA.dentro(car.x, car.y, l.p)) continue; if (!best || (l.liv || 0) > (best.liv || 0)) best = l; }
    if (best !== luogo) { luogo = best;
      if (best) { const nuovo = !scoperti.has(best.nome); banner = { t: best.nome, l: 0, liv: best.liv || 0, nuovo };
        if (nuovo) { scoperti.add(best.nome); salva('isola_scoperti', [...scoperti]); PD.suoni.incasso(1200); } } }
  }
  motore();
}

// ---------- punti (come in Pixel Drift, senza tempo né giri) ----------
function incassa() { const D = G.der; if (D.p <= 0) return; const tot = Math.round(D.p * D.m); G.punti += tot; G.best = Math.max(G.best, tot); if (tot >= 60) { dici((tot >= 8000 ? 'MOSTRUOSA! ' : tot >= 3500 ? 'GRANDE! ' : tot >= 1200 ? 'BELLA! ' : '') + '+' + tot, '#ffd23f', tot >= 3500); PD.suoni.incasso(tot); } D.p = 0; D.m = 1; D.dur = 0; D.fine = 0; D.on = false; D.lato = 0; }
function perdi(perche) { const D = G.der; if (D.p > 40) { dici(perche + ' PERSI ' + Math.round(D.p * D.m), '#ff7a6a'); PD.suoni.perso(); } D.p = 0; D.m = 1; D.dur = 0; D.fine = 0; D.on = false; D.lato = 0; }
function punteggio(dt) {
  const D = G.der, ang = Math.abs(car.beta), P = car.P;
  const der = car.fuori < 2 && car.u > 1 && ((ang > 0.19 && car.sp > 6) || (ang > 0.3 && Math.abs(car.w) > 1.1 && car.sp > 2.5));
  if (der) {
    const lato = car.beta < 0 ? -1 : 1, su = () => { D.m = Math.min(9, D.m + 1); PD.suoni.bonus(D.m); };
    if (D.p > 0 && D.lato && lato !== D.lato && ang > 0.26) { su(); dici('CAMBIO! x' + D.m, '#7fd0ff'); }
    if (ang > 0.26 || !D.lato) D.lato = lato;
    D.on = true; D.fine = 1.2;
    let rate = 11 * (Math.max(0, car.sp - 3) * Math.min(ang, 1.05) + (car.sp < 9 ? 2.6 * Math.abs(car.w) : 0));
    if (car.muroD < 2) { rate *= 1 + (1 - car.muroD / 2) * 1.2; G.sfioraT = 0.4; }
    if (car.zona) { rate *= 2; G.zonaT = 0.4; }
    D.p += rate * dt; D.dur += dt;
    const fx = car.x + Math.cos(car.a) * P.mezzaL, fy = car.y + Math.sin(car.a) * P.mezzaL;
    for (const q of M.corde) if (G.tempo - q.t > 8 && Math.abs(q.x - fx) < 4 && Math.abs(q.y - fy) < 4 && Math.hypot(q.x - fx, q.y - fy) < 3.3) { q.t = G.tempo; D.p += 300; su(); dici('CORDA! x' + D.m, '#8fe07a'); }
    for (const b of M.bersagli) if (G.tempo - b.t > 6 && Math.abs(b.x - car.x) < 8 && Math.hypot(b.x - car.x, b.y - car.y) < b.r + 0.8) { b.t = G.tempo; D.p += 400; su(); dici('BERSAGLIO! x' + D.m, '#8fe07a'); }
  } else { D.on = false; if (D.p > 0) { D.fine -= dt; if (D.fine <= 0) incassa(); } }
  if (G.zonaT > 0) G.zonaT -= dt; if (G.sfioraT > 0) G.sfioraT -= dt;
  if (D.p > 0) { if (car.fuori >= 3) { car.fuoriT += dt; if (car.fuoriT > 0.3) perdi('FUORI STRADA!'); } else car.fuoriT = 0; if (car.u < -3 && car.sp > 4) perdi('TESTACODA!'); }
}

// ---------- suoni: il motore (ROMBO, in suono.js), le gomme, la terra sotto le ruote ----------
let mot = null, gom = null;
function motore() {
  const vuole = !pausa && opt.suoni && PD.aok() && car, actx = PD.actx;
  if (vuole && actx && PD.noiseBuf) {
    if (!mot || mot.i !== opt.auto) { if (mot) mot.m.spegni(); mot = { i: opt.auto, m: ROMBO.collega(actx, PD.master, opt.auto) }; }
    if (!gom) {   // lo stridio delle gomme: rumore in due bande strette; la terra: rumore basso
      const s = actx.createBufferSource(), f1 = actx.createBiquadFilter(), f2 = actx.createBiquadFilter(), g2 = actx.createGain(), g = actx.createGain(), ft = actx.createBiquadFilter(), gt = actx.createGain();
      s.buffer = PD.noiseBuf; s.loop = true; f1.type = 'bandpass'; f1.frequency.value = 1000; f1.Q.value = 4.5; f2.type = 'bandpass'; f2.frequency.value = 1500; f2.Q.value = 7; g2.gain.value = 0.55; g.gain.value = 0;
      s.connect(f1); f1.connect(g); s.connect(f2); f2.connect(g2); g2.connect(g); g.connect(PD.master);
      ft.type = 'lowpass'; ft.frequency.value = 420; ft.Q.value = 0.7; gt.gain.value = 0; s.connect(ft); ft.connect(gt); gt.connect(PD.master); s.start(); gom = { f1, f2, g, ft, gt };
    }
  }
  if (!mot || !actx) return;
  const t = actx.currentTime;
  if (vuole) {
    const Mt = mot.m.Mt; mot.m.suona(Math.max(Mt.minimo, car.rpm * Mt.rosso), clamp(car.gasFinto * 1.15, 0, 1), car.limite || 0, VOL_MOTORE);
    if (gom) { const liv = car.fuori >= 2 ? 0 : Math.max(car.slip, 0.3 * (car.stride || 0)) * Math.min(1, car.sp / 8), fr = 900 + Math.min(car.sp, 34) * 17;
      gom.g.gain.setTargetAtTime(0.9 * liv, t, 0.05); gom.f1.frequency.setTargetAtTime(fr, t, 0.08); gom.f2.frequency.setTargetAtTime(fr * 1.52, t, 0.08);
      gom.gt.gain.setTargetAtTime(0.5 * (car.suTerra || 0) * Math.min(1, car.sp / 18), t, 0.08); gom.ft.frequency.setTargetAtTime(260 + Math.min(car.sp, 30) * 14, t, 0.1); }
  } else { mot.m.zitto(); if (gom) { gom.g.gain.setTargetAtTime(0, t, 0.04); gom.gt.gain.setTargetAtTime(0, t, 0.04); } }
}
const VOL_MOTORE = 0.34;

// ---------- disegno ----------
function minimappa() { const r = Math.round(Math.min(W, H) * 0.13); return { x: Math.round(r * 0.25) + r, y: Math.round(r * 0.25) + r + (window.__alto || 0) * dpr, r }; }
function disegna() {
  misura();
  if (MONDO) {   // il mondo in 3D, visto da dietro l'auto; sopra, su questa tela, solo le scritte e i tasti
    const ora = performance.now(), dt = Math.min(0.1, (ora - (tempoDis || ora)) / 1000); tempoDis = ora;
    const sc = Math.min(1, Math.sqrt(1.7e6 / (W * H))) * scala3, gw = Math.max(16, Math.round(W * sc)), gh = Math.max(16, Math.round(H * sc)); if (GLC.width !== gw || GLC.height !== gh) { GLC.width = gw; GLC.height = gh; }
    MONDO.disegna({ car, camA: cam.a, fumo, dt: pausa ? 0 : dt, auto: opt.auto, vernice: opt.vernice[opt.auto], ala: pezzoGar('ala', 1), cerchi: pezzoGar('cerchi', -1), visuale: opt.visuale, t: G.tempo, tutto: !!window.__tutto, spia: !!window.__spia, guarda: window.__guarda || null });
    c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, W, H); hud({ phi: -cam.a - Math.PI / 2 }); return;
  }
  const ay = H * (H > W ? 0.63 : 0.6), sk = scosse > 0 ? Math.min(1, scosse / 0.3) * cam.z * 3 : 0;
  const V = MAPPA.vista(cam, W, H, W / 2 + (Math.random() - 0.5) * sk, ay + (Math.random() - 0.5) * sk, 2.2);
  const sp = Math.hypot(car.vx, car.vy) || 1; MAPPA.disegnaTerra(M, c, V, [car.vx / sp, car.vy / sp]);
  MAPPA.disegnaCose(M, c, V, [car]);
  MAPPA.disegnaAlti(M, c, V);
  // fumo, polvere, scintille
  c.setTransform(1, 0, 0, 1, 0, 0);
  for (const p of fumo) { const r = p.r * PXM * V.zz, q = p.l / p.max; c.globalAlpha = p.a * (1 - q * q); c.drawImage(PD.sbuffo(p.col), V.X(p.x, p.y) - r, V.Y(p.x, p.y) - r - p.l * 9 * V.zz, r * 2, r * 2); }
  c.globalAlpha = 1;
  hud(V);
}
const FONTE = 'system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif';
// una scritta: (x, y) è la linea di base; al: 0 da sinistra, 1 centrata, 2 da destra; sp: spazio tra le lettere (in parti del corpo)
function scr(s, x, y, px, col, al = 0, peso = 800, sp = 0) {
  s = String(s); c.font = peso + ' ' + px.toFixed(1) + 'px ' + FONTE; c.textAlign = al === 1 ? 'center' : al === 2 ? 'right' : 'left'; c.textBaseline = 'alphabetic'; c.letterSpacing = (px * sp).toFixed(1) + 'px';
  const o = Math.max(1, px * 0.055); c.fillStyle = 'rgba(0,0,0,0.5)'; c.fillText(s, x + o * 0.5, y + o); c.fillStyle = col; c.fillText(s, x, y); c.letterSpacing = '0px'; c.textAlign = 'left';
}
function largo(s, px, peso = 800) { c.font = peso + ' ' + px.toFixed(1) + 'px ' + FONTE; return c.measureText(String(s)).width; }
const entra = (s, px, maxW, peso = 800) => Math.min(px, px * maxW / Math.max(1, largo(s, px, peso)));
function hud(V) {
  const q = Math.min(W, H) / 100, m = Math.round(q * 3), top = (window.__alto || 0) * dpr;   // q: un centesimo del lato corto dello schermo
  c.setTransform(1, 0, 0, 1, 0, 0); c.imageSmoothingEnabled = true;
  // la minimappa: gira come lo schermo, l'auto al centro
  const mm = minimappa();
  if (CARTA) {
    c.save(); c.beginPath(); c.arc(mm.x, mm.y, mm.r, 0, 7); c.clip(); c.fillStyle = '#2f6c98'; c.fillRect(mm.x - mm.r, mm.y - mm.r, mm.r * 2, mm.r * 2);
    const raggio = 260, sc = mm.r / raggio, phi = V.phi;
    c.setTransform(sc * Math.cos(phi), sc * Math.sin(phi), -sc * Math.sin(phi), sc * Math.cos(phi), mm.x, mm.y); c.translate(-car.x, -car.y); c.scale(1 / CARTA.ppm, 1 / CARTA.ppm);
    c.imageSmoothingEnabled = true; c.drawImage(CARTA.cv, 0, 0); c.restore();
    c.setTransform(1, 0, 0, 1, 0, 0); c.strokeStyle = 'rgba(8,10,16,0.5)'; c.lineWidth = q * 1.2; c.beginPath(); c.arc(mm.x, mm.y, mm.r + q * 0.35, 0, 7); c.stroke(); c.strokeStyle = 'rgba(255,255,255,0.92)'; c.lineWidth = q * 0.35; c.beginPath(); c.arc(mm.x, mm.y, mm.r, 0, 7); c.stroke();
    // l'auto
    const a = car.a + V.phi; c.save(); c.translate(mm.x, mm.y); c.rotate(a); c.fillStyle = '#ffd23f'; c.strokeStyle = 'rgba(0,0,0,0.75)'; c.lineWidth = q * 0.35; c.lineJoin = 'round'; c.beginPath(); c.moveTo(q * 2.5, 0); c.lineTo(-q * 1.8, -q * 1.7); c.lineTo(-q * 0.9, 0); c.lineTo(-q * 1.8, q * 1.7); c.closePath(); c.fill(); c.stroke(); c.restore();
    // la base, segnata in giallo (sul bordo, se è lontana)
    if (M.base) { const dx = M.base.x - car.x, dy = M.base.y - car.y, sc2 = mm.r / 260; let bx = (dx * Math.cos(V.phi) - dy * Math.sin(V.phi)) * sc2, by = (dx * Math.sin(V.phi) + dy * Math.cos(V.phi)) * sc2; const dl = Math.hypot(bx, by), lim = mm.r - q * 1.8; if (dl > lim) { bx *= lim / dl; by *= lim / dl; }
      c.fillStyle = '#ffd23f'; c.strokeStyle = 'rgba(0,0,0,0.8)'; c.lineWidth = q * 0.3; c.beginPath(); c.roundRect(mm.x + bx - q * 1.5, mm.y + by - q * 1.5, q * 3, q * 3, q * 0.7); c.fill(); c.stroke(); scr('G', mm.x + bx, mm.y + by + q * 0.92, q * 2.5, '#14161c', 1, 800); }
    // il nord
    const nx = mm.x + Math.cos(-Math.PI / 2 + V.phi) * (mm.r - q * 2.6), ny = mm.y + Math.sin(-Math.PI / 2 + V.phi) * (mm.r - q * 2.6); scr('N', nx, ny + q * 1.0, q * 2.8, '#ffffff', 1, 800);
  }
  // velocità e luoghi scoperti, sotto la minimappa
  const vel = String(Math.round(car.sp * 3.6)), yv = mm.y + mm.r + q * 7.4, wv = largo(vel, q * 5.6), wu = largo(' km/h', q * 2.5, 700), x0 = mm.x - (wv + wu) / 2;
  scr(vel, x0, yv, q * 5.6, '#ffffff', 0, 800); scr(' km/h', x0 + wv, yv, q * 2.5, '#d5dbe6', 0, 700);
  scr(car.u < -0.5 ? 'R' : (car.marcia || 1) + 'ª', mm.x + mm.r, yv, q * 3.4, car.limite ? '#ff7a4a' : '#ffd23f', 2, 800);   // la marcia (arancione sul limitatore)
  scr('LUOGHI ' + scoperti.size + '/' + M.luoghi.length, mm.x, yv + q * 3.9, q * 2.3, '#8fe07a', 1, 700, 0.06);
  // punti e distruzione, sotto i tasti CARTA e MENU
  const sotto = top + 54 * dpr;
  scr('PUNTI', W - m, sotto + q * 2.6, q * 2.3, '#c9d6ee', 2, 700, 0.06); scr(G.punti, W - m, sotto + q * 8.4, q * 5.8, '#ffffff', 2, 800);
  scr('DISTRUZIONE', W - m, sotto + q * 12.6, q * 2.3, '#c9d6ee', 2, 700, 0.06); scr(G.rotti, W - m, sotto + q * 18.4, q * 5.8, '#ffab3d', 2, 800);
  // la derapata in corso
  const D = G.der;
  if (D.p >= 25) { const y = Math.round(H * 0.16) + top, col = ['#ffffff', '#ffe680', '#ffd23f', '#ffab3d', '#ff7a4a', '#ff5fa8'][Math.min(5, D.m - 1)], s = '+' + Math.round(D.p) + (D.m > 1 ? '  ×' + D.m : ''), px = entra(s, q * 9, W * 0.8);
    scr(s, W / 2, y + px * 0.72, px, col, 1, 800);
    const lab = G.zonaT > 0 && G.sfioraT > 0 ? 'ZONA E MURO!  ×4' : G.zonaT > 0 ? 'ZONA!  ×2' : G.sfioraT > 0 ? 'VICINO AL MURO!' : ''; if (lab) scr(lab, W / 2, y + px * 0.72 + q * 4.4, q * 3, '#ffd23f', 1, 800, 0.04); }
  if (msg) { const px = entra(msg.t, msg.grande ? q * 9 : q * 6, W * 0.9), a = msg.l < 1.2 ? 1 : 1 - (msg.l - 1.2) / 0.4; c.globalAlpha = Math.max(0, a); scr(msg.t, W / 2, H * 0.27 + top + px * 0.72, px, msg.col, 1, 800); c.globalAlpha = 1; }
  // il nome del luogo
  if (banner) { const a = banner.l < 0.3 ? banner.l / 0.3 : banner.l > 2.4 ? Math.max(0, 1 - (banner.l - 2.4) / 0.6) : 1, px = entra(banner.t, banner.liv >= 2 ? q * 6 : q * 8.5, W * 0.78, 800), y = H * 0.34 + top, wd = largo(banner.t, px) + px * 1.4, hh = px * 1.5;
    c.globalAlpha = a; c.fillStyle = 'rgba(8,10,16,0.5)'; c.beginPath(); c.roundRect(W / 2 - wd / 2, y, wd, hh, px * 0.3); c.fill(); scr(banner.t, W / 2, y + hh / 2 + px * 0.355, px, banner.liv >= 2 ? '#ffe680' : '#ffffff', 1, 800, 0.02);
    if (banner.nuovo) scr('NUOVO LUOGO  ·  ' + scoperti.size + '/' + M.luoghi.length, W / 2, y + hh + q * 4.2, q * 2.8, '#8fe07a', 1, 700, 0.05);
    c.globalAlpha = 1; }
  // i tasti e la leva
  const T = tasti();
  for (const [kk2, lab, on] of [['A', opt.comando === 2 ? 'MANO' : 'GAS', BTN.a], ['B', 'MANO', BTN.b || (LEVA.on && LEVA.mano)], ['C', 'FRENO', BTN.c]]) { const t = T[kk2]; if (!t) continue;
    c.globalAlpha = on ? 0.5 : 0.22; c.fillStyle = on ? '#ffd23f' : '#0c0f16'; c.beginPath(); c.arc(t.x, t.y, t.r, 0, 7); c.fill();
    c.globalAlpha = on ? 0.95 : 0.6; c.strokeStyle = '#ffffff'; c.lineWidth = q * 0.4; c.stroke(); c.globalAlpha = on ? 1 : 0.88; scr(lab, t.x, t.y + t.r * 0.125, t.r * 0.36, '#ffffff', 1, 800, 0.04); c.globalAlpha = 1; }
  if (conLeva()) {   // la leva del gas: la guida, le due metà (in su il gas, in giù freno e retromarcia), il pomello dov'è la leva adesso
    const Lv = leva(), lw = Lv.r * 0.5, v = LEVA.on ? (LEVA.mano ? 0 : LEVA.v) : (BTN.su || BTN.a ? 1 : BTN.giu || BTN.c ? -1 : 0), ky = Lv.cy - clamp(v, -1, 1) * Lv.hc * 0.88, su = Lv.cy - Lv.hc, giu = Lv.cy + Lv.hc;
    c.globalAlpha = 0.26; c.fillStyle = '#0c0f16'; c.beginPath(); c.roundRect(Lv.x - lw, su - lw, lw * 2, Lv.hc * 2 + lw * 2, lw); c.fill();
    c.globalAlpha = 0.6; c.strokeStyle = '#ffffff'; c.lineWidth = q * 0.4; c.stroke();
    if (v > 0) { c.globalAlpha = 0.5; c.fillStyle = '#7fe08a'; c.beginPath(); c.roundRect(Lv.x - lw * 0.55, ky, lw * 1.1, Lv.cy - ky, lw * 0.4); c.fill(); }
    else if (v < 0) { c.globalAlpha = 0.5; c.fillStyle = car.u < 0.6 ? '#ffd23f' : '#ff7a6a'; c.beginPath(); c.roundRect(Lv.x - lw * 0.55, Lv.cy, lw * 1.1, ky - Lv.cy, lw * 0.4); c.fill(); }
    c.globalAlpha = 0.75; c.fillStyle = '#ffffff'; c.fillRect(Lv.x - lw * 1.25, Lv.cy - q * 0.25, lw * 2.5, q * 0.5);   // la tacca del folle
    c.globalAlpha = 0.85; scr('GAS', Lv.x, su - lw * 0.15, Lv.r * 0.27, '#ffffff', 1, 800, 0.04); scr(car.u < 0.6 && v < 0 ? 'RETRO' : 'FRENO', Lv.x, giu + lw * 0.62, Lv.r * 0.25, '#ffffff', 1, 800, 0.04);
    c.globalAlpha = LEVA.on ? 0.95 : 0.7; c.fillStyle = LEVA.on ? '#ffd23f' : '#e8e6e0'; c.beginPath(); c.arc(Lv.x, ky, Lv.r * 0.62, 0, 7); c.fill(); c.globalAlpha = 0.9; c.strokeStyle = '#10131a'; c.lineWidth = q * 0.5; c.stroke();
    c.strokeStyle = '#10131a'; c.lineWidth = q * 0.45; for (const dy of [-0.2, 0, 0.2]) { c.beginPath(); c.moveTo(Lv.x - Lv.r * 0.3, ky + dy * Lv.r); c.lineTo(Lv.x + Lv.r * 0.3, ky + dy * Lv.r); c.stroke(); }
    c.globalAlpha = 1;
    if (time < 11 && !window.__pilota && !LEVA.on) { c.globalAlpha = 0.85 * (1 - Math.max(0, time - 9) / 2); const px = entra('giù freno e retro', q * 4.2, W * 0.3); scr('Leva: su gas', Lv.x - Lv.r * 1.4, Lv.cy - Lv.hc * 0.55, px, '#ffffff', 2, 800); scr('giù freno e retro', Lv.x - Lv.r * 1.4, Lv.cy - Lv.hc * 0.55 + px * 1.25, px, '#ffffff', 2, 800); c.globalAlpha = 1; }
  }
  if (STICK.on) { const R = Math.min(W, H) * 0.14; c.globalAlpha = 0.25; c.fillStyle = '#e8e6e0'; c.beginPath(); c.arc(STICK.ox, STICK.oy, R, 0, 7); c.fill(); c.globalAlpha = 0.6; c.beginPath(); c.arc(STICK.ox + STICK.x * R, STICK.oy + STICK.y * R, R * 0.42, 0, 7); c.fill(); c.globalAlpha = 1; }
  else if (time < 9 && !window.__pilota) { c.globalAlpha = 0.8 * (1 - Math.max(0, time - 7) / 2); const px = entra('per sterzare', q * 4.6, W * 0.4); scr('Trascina qui', W * 0.25, H * 0.8, px, '#ffffff', 1, 800); scr('per sterzare', W * 0.25, H * 0.8 + px * 1.25, px, '#ffffff', 1, 800); c.globalAlpha = 1; }
}

// ---------- la carta grande ----------
function apriCarta() {
  if (!CARTA) return; pausa = true; const el = document.getElementById('carta'); el.hidden = false;
  const k = document.getElementById('kcarta'), r = el.getBoundingClientRect(), d = Math.min(window.devicePixelRatio || 1, 2), lato = Math.min(r.width, r.height - 60);
  k.width = Math.round(lato * d); k.height = Math.round(lato * d); k.style.width = lato + 'px'; k.style.height = lato + 'px';
  const g = k.getContext('2d'), s = k.width / M.W;
  g.imageSmoothingEnabled = true; g.drawImage(CARTA.cv, 0, 0, k.width, k.height);
  const kk = Math.max(1, Math.round(k.width / 520));
  const presi = [], scrivi = (l, kz, col) => { const wd = (l.nome.length * 6 - 1) * kz, ht = 7 * kz, cx = clamp((l.bb[0] + l.bb[2]) / 2 * s, wd / 2 + 4, k.width - wd / 2 - 4), cy = clamp((l.bb[1] + l.bb[3]) / 2 * s, ht, k.height - ht);
    const r = [cx - wd / 2 - kz * 2, cy - ht / 2 - kz * 2, cx + wd / 2 + kz * 2, cy + ht / 2 + kz * 2]; if (presi.some(q => r[0] < q[2] && r[2] > q[0] && r[1] < q[3] && r[3] > q[1])) return false; presi.push(r); txt(g, l.nome, cx, cy - ht / 2, kz, col, 1, 1); return true; };
  for (const l of M.luoghi) if ((l.liv || 0) === 1) if (!scrivi(l, kk * 2, '#ffffff')) scrivi(l, kk, '#ffffff');
  for (const l of M.luoghi) if ((l.liv || 0) >= 2) { if (scoperti.has(l.nome)) scrivi(l, kk, '#ffe680'); else scrivi(Object.assign({}, l, { nome: '?' }), kk * 2, '#ffd23f'); }
  document.getElementById('titoloCarta').textContent = 'LUOGHI SCOPERTI ' + scoperti.size + '/' + M.luoghi.length + ' · TOCCA PER ANDARCI';
  const x = car.x * s, y = car.y * s; g.save(); g.translate(x, y); g.rotate(car.a); g.fillStyle = '#ff3b30'; g.strokeStyle = '#ffffff'; g.lineWidth = kk; g.beginPath(); g.moveTo(kk * 9, 0); g.lineTo(-kk * 6, -kk * 6); g.lineTo(-kk * 3, 0); g.lineTo(-kk * 6, kk * 6); g.closePath(); g.fill(); g.stroke(); g.restore();
  k.dataset.s = s / d;
}
function chiudiCarta() { document.getElementById('carta').hidden = true; pausa = !document.getElementById('menu').hidden; ultimo = performance.now(); }
function saltaA(x, y) {   // si va al punto di strada più vicino, nel verso della strada
  let best = 1e9, bp = null;
  for (const R of M.strade) { const p = R.Ln.p; for (let i = 0; i < p.length; i += 2) { const d = (p[i][0] - x) ** 2 + (p[i][1] - y) ** 2; if (d < best) { best = d; bp = { x: p[i][0], y: p[i][1], a: R.Ln.h[i] }; } } }
  if (bp) { metti(bp.x, bp.y, bp.a); fumo = []; }
}
document.getElementById('kcarta').addEventListener('click', e => { const k = e.currentTarget, r = k.getBoundingClientRect(), s = parseFloat(k.dataset.s); saltaA((e.clientX - r.left) / s, (e.clientY - r.top) / s); chiudiTutto(); });

// ---------- il menu ----------
function apriMenu() {
  pausa = true; const el = document.getElementById('menu'); el.hidden = false;
  const v = document.getElementById('voci'); v.innerHTML = '';
  const voce = (t, f) => { const b = document.createElement('button'); b.textContent = t; b.onclick = () => { PD.audioUnlock(); f(); }; v.appendChild(b); return b; };
  voce('RIPRENDI', chiudiTutto);
  if (MONDO && M.base) voce('VAI ALLA BASE (IL GARAGE)', () => { const p = M.partenze.find(q => q.nome === 'LA BASE'); if (p) { metti(p.x, p.y, p.a); fumo = []; } chiudiTutto(); });
  if (!(MONDO && M.base)) voce('AUTO: ' + PD.AUTO[opt.auto].nome, () => { opt.auto = 1 - opt.auto; salva('isola_opt', opt); cambiaAuto(); apriMenu(); });
  if (!(MONDO && M.base)) voce('COLORE: ' + AUTO3D.VERNICI[opt.vernice[opt.auto]][0].toUpperCase(), () => { opt.vernice[opt.auto] = (opt.vernice[opt.auto] + 1) % AUTO3D.VERNICI.length; opt.colori[opt.auto] = V2C[opt.vernice[opt.auto]]; salva('isola_opt', opt); cambiaAuto(); apriMenu(); });
  if (MONDO) voce('VISUALE: ' + MONDO.VISUALI[opt.visuale % MONDO.VISUALI.length].nome, () => { opt.visuale = (opt.visuale + 1) % MONDO.VISUALI.length; salva('isola_opt', opt); apriMenu(); });
  voce('FUMO: ' + PD.FUMI[opt.fumo][0], () => { opt.fumo = (opt.fumo + 1) % PD.FUMI.length; salva('isola_opt', opt); apriMenu(); });
  voce('GAS: ' + ['LEVA', 'TASTI', 'AUTOMATICO'][opt.comando || 0], () => { opt.comando = ((opt.comando || 0) + 1) % 3; LEVA.on = false; LEVA.v = 0; dita.clear(); aggiornaTasti(); salva('isola_opt', opt); apriMenu(); });
  voce('SUONI: ' + (opt.suoni ? 'SI' : 'NO'), () => { opt.suoni = 1 - opt.suoni; PD.setVolume(opt.suoni ? 2 : 0); salva('isola_opt', opt); apriMenu(); });
  voce('DISEGNO: ' + (opt.qualita ? 'NITIDO' : 'LEGGERO'), () => { opt.qualita = 1 - opt.qualita; salva('isola_opt', opt); apriMenu(); });
  voce('CARTA E SALTI', () => { el.hidden = true; apriCarta(); });
  const t = document.createElement('div'); t.className = 'sotto'; t.textContent = 'VAI SUBITO A:'; v.appendChild(t);
  for (const p of M.partenze) voce(p.nome, () => { metti(p.x, p.y, p.a); fumo = []; chiudiTutto(); });
}
function chiudiTutto() { document.getElementById('menu').hidden = true; document.getElementById('carta').hidden = true; pausa = false; ultimo = performance.now(); }
document.getElementById('bmenu').onclick = () => { PD.audioUnlock(); apriMenu(); };
document.getElementById('bcarta').onclick = () => { PD.audioUnlock(); apriCarta(); };
document.getElementById('chiudiCarta').onclick = chiudiTutto;

// ---------- il ciclo ----------
let ultimo = performance.now(), acc = 0, lenti = 0, contati = 0;
function ciclo(t) {
  requestAnimationFrame(ciclo);
  if (window.__fermo || inGarage) { ultimo = t; return; }
  let dt = (t - ultimo) / 1000; ultimo = t; if (dt > 0.1) dt = 0.1;
  if (!pausa) { acc += dt; while (acc >= 1 / 60) { passo(1 / 60); acc -= 1 / 60; } } else motore();   // in pausa il motore tace
  const t0 = performance.now(); disegna(); const td = performance.now() - t0;
  // se il telefono fatica, si disegna con meno punti
  contati++; if (dt > 0.024) lenti++; if (contati >= 120) { if (lenti > 60) { if (MONDO) scala3 = Math.max(0.55, scala3 - 0.15); else if (scalaQ > 0.6) scalaQ = Math.max(0.6, scalaQ - 0.2); } contati = 0; lenti = 0; }
  window.__ms = td;
}

// ---------- avvio ----------
function avvia() {
  const st = document.getElementById('avvio');
  setTimeout(() => {
    const t0 = performance.now();
    M = creaIsola(); window.__mossi = MAPPA.sistemaPali(M);
    try { ROMBO.prepara(opt.auto); } catch (e) { console.warn('il rombo non si prepara: ' + e.message); }   // i cicli del motore si calcolano qui, mentre si aspetta
    const t1 = performance.now();
    try { MONDO = AUTO3D.mondo(M, GLC); } catch (e) { console.warn('il 3D non parte: ' + e.message); MONDO = null; }
    if (!MONDO) GLC.style.display = 'none';
    const t2 = performance.now();
    const cvC = MAPPA.carta(M, 0.5); CARTA = { cv: cvC, ppm: 0.5 };
    if (M.isola && M.isola.prepara) M.isola.prepara();
    window.__tempi = { mondo: Math.round(t1 - t0), mondo3d: Math.round(t2 - t1), carta: Math.round(performance.now() - t2), info: MONDO && MONDO.info };
    metti(M.partenza.x, M.partenza.y, M.partenza.a);
    if (opt.suoni === 0) PD.setVolume(0);
    misura(); st.hidden = true; banner = { t: "L'ISOLA DEL TRAVERSO", l: 0, liv: 0 };
    requestAnimationFrame(t => { ultimo = t; requestAnimationFrame(ciclo); });
  }, 30);
}
window.__demo = { nasci: (ri, sq, dir, k = 0) => { rete(); const R = M.strade[ri]; return mettiTraffico({ R, s: sq, dir: R._unico || dir, v: 0, vmax: 11, via: null, piano: null, fermo: 0 }, k); }, get M() { return M; }, get car() { return car; }, get G() { return G; }, cam, metti, saltaA, passo: n => { for (let i = 0; i < n; i++) passo(1 / 60); }, disegna, apriCarta, apriMenu, chiudiTutto, opt, get mondo() { return MONDO; }, get fumo() { return fumo; }, get traffico() { return TRAF; }, get inGarage() { return inGarage; }, get mot() { return mot; }, get gom() { return gom; }, get garage() { return garage; }, entraInGarage };
avvia();
})();
