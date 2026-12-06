// ===================== DEMO: un giro sull'Isola del Traverso =====================
// La mappa (mappa.js + isola.js) con l'auto di Pixel Drift (demo_auto.js), per provarla sul telefono.
// Comandi: leva a sinistra (sterzo proporzionale; tirata indietro frena e fa retromarcia), a destra GAS, MANO (freno a mano) e FRENO.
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
const opt = Object.assign({ auto: 0, colori: [0, 4], vernice: [0, 6], visuale: 0, fumo: 0, gasAuto: 0, suoni: 1, qualita: 1 }, LS('isola_opt', {}));
const V2C = [0, 1, 1, 7, 3, 8, 4, 6, 2, 5, 9];
// le scelte fatte nel garage (modello, vernice, alettone, cerchi): si leggono quando garage e gioco stanno sullo stesso sito
let GAR = LS('drift3d_garage', null) || { modello: 0, colori: [4, 8], ala: [1, 1], cerchi: [0, 1] }; const pezzoGar = (nome, serie) => GAR && Array.isArray(GAR[nome]) && GAR[nome][opt.auto] != null ? GAR[nome][opt.auto] : serie;
if (GAR) { if (GAR.modello === 0 || GAR.modello === 1) opt.auto = GAR.modello; if (Array.isArray(GAR.colori)) opt.vernice = [GAR.colori[0] || 0, GAR.colori[1] || 0]; }   // la vernice nuova e il colore più vicino dell'auto vecchia (che resta di scorta)
const scoperti = new Set(LS('isola_scoperti', []));
const G = { punti: 0, best: 0, rotti: 0, der: { on: false, p: 0, m: 1, lato: 0, fine: 0, dur: 0 }, zonaT: 0, sfioraT: 0, tempo: 0 };
let fumo = [], scosse = 0, msg = null, banner = null, luogo = null, pausa = false, sicuro = null, inAcqua = 0, inMovimento = [];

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
const dita = new Map();   // dito → tasto che sta premendo
// A in basso a destra (gas, o freno a mano col gas automatico), B alla sua sinistra (freno a mano), C sopra, tra i due (freno)
const tasti = () => { const r = Math.min(W, H) * 0.115, m = Math.min(W, H) * 0.05; return { A: { x: W - m - r, y: H - m - r * 1.05, r }, B: { x: W - m - r * 3.1, y: H - m - r * 0.55, r: r * 0.86 }, C: { x: W - m - r * 2.2, y: H - m - r * 2.75, r: r * 0.8 } }; };
function suTasto(x, y) { const T = tasti(); let best = null, bd = 1.35; for (const k of ['A', 'B', 'C']) { const t = T[k], d = Math.hypot(x - t.x, y - t.y) / t.r; if (d < bd) { bd = d; best = k; } } return best; }   // il tasto più vicino (le zone si toccano)
function aggiornaTasti() { BTN.a = false; BTN.b = false; BTN.c = false; for (const v of dita.values()) { if (v === 'A') BTN.a = true; if (v === 'B') BTN.b = true; if (v === 'C') BTN.c = true; } }
cv.addEventListener('pointerdown', e => {
  PD.audioUnlock(); e.preventDefault();
  const x = e.clientX * dpr, y = e.clientY * dpr;
  if (pausa) return;
  if (Math.hypot(x - minimappa().x, y - minimappa().y) < minimappa().r) { apriCarta(); return; }
  const t = suTasto(x, y);
  if (t) { dita.set(e.pointerId, t); aggiornaTasti(); }
  else if (x < W * 0.55 && !STICK.on) { STICK.on = true; STICK.id = e.pointerId; STICK.ox = x; STICK.oy = y; STICK.x = 0; STICK.y = 0; }
  try { cv.setPointerCapture(e.pointerId); } catch (err) {}
}, { passive: false });
cv.addEventListener('pointermove', e => {
  const x = e.clientX * dpr, y = e.clientY * dpr;
  if (STICK.on && e.pointerId === STICK.id) { const R = Math.min(W, H) * 0.14; let dx = (x - STICK.ox) / R, dy = (y - STICK.oy) / R; const l = Math.hypot(dx, dy); if (l > 1) { STICK.ox += (dx / l) * (l - 1) * R; STICK.oy += (dy / l) * (l - 1) * R; dx /= l; dy /= l; } STICK.x = dx; STICK.y = dy; }
  else if (dita.has(e.pointerId)) { const t = suTasto(x, y); if (t && t !== dita.get(e.pointerId)) { dita.set(e.pointerId, t); aggiornaTasti(); } }
});
const lascia = e => { if (STICK.on && e.pointerId === STICK.id) { STICK.on = false; STICK.x = STICK.y = 0; } if (dita.delete(e.pointerId)) aggiornaTasti(); };
cv.addEventListener('pointerup', lascia); cv.addEventListener('pointercancel', lascia);
const KEY = { ArrowLeft: 'sx', ArrowRight: 'dx', ArrowUp: 'su', ArrowDown: 'giu', KeyX: 'a', KeyZ: 'b', Space: 'b', KeyC: 'c' };
addEventListener('keydown', e => { PD.audioUnlock(); if (KEY[e.code]) { BTN[KEY[e.code]] = true; e.preventDefault(); } else if (e.code === 'KeyM') { if (document.getElementById('carta').hidden) apriCarta(); else chiudiCarta(); } else if (e.code === 'Escape' || e.code === 'Enter') { if (pausa) chiudiTutto(); else apriMenu(); } });
addEventListener('keyup', e => { if (KEY[e.code]) BTN[KEY[e.code]] = false; });
document.addEventListener('visibilitychange', () => { if (document.hidden && !pausa) apriMenu(); });

function comandi(dt) {
  if (window.__pilota) { const r = window.__pilota(car, M); car.st = clamp(r.st, -1, 1); car.gas = r.gas ? 1 : 0; car.freno = r.freno ? 1 : 0; car.mano = r.mano ? 1 : 0; return; }
  const an = STICK.on, tgt = an ? clamp(STICK.x / 0.92, -1, 1) : (BTN.dx ? 1 : 0) - (BTN.sx ? 1 : 0);
  const rate = an ? 16 : (tgt === 0 || tgt * car.st < 0) ? 9 : 5.5;
  car.st += clamp(tgt - car.st, -rate * dt, rate * dt);
  const giu = (an && STICK.y > 0.72 && Math.abs(STICK.x) < 0.6) || BTN.giu || BTN.c;   // si frena col tasto FRENO (anche sterzando) o tirando indietro la leva
  car.mano = (opt.gasAuto ? BTN.a || BTN.b : BTN.b) ? 1 : 0;
  car.freno = giu ? 1 : 0;
  car.gas = giu ? 0 : opt.gasAuto ? (car.mano ? 0 : 1) : (BTN.a || BTN.su) ? 1 : 0;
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

// ---------- urti ----------
function contatto(px, py, nx, ny, prof, molla) {   // come in Pixel Drift: l'auto esce, perde la velocità verso l'ostacolo, striscia e ruota un po'
  car.x += nx * prof; car.y += ny * prof;
  const rx = px - car.x, ry = py - car.y, vn = (car.vx - car.w * ry) * nx + (car.vy + car.w * rx) * ny;
  if (vn >= 0) return 0;
  const k2 = 2.4, rn = rx * ny - ry * nx, j = -(1 + molla) * vn / (1 + rn * rn / k2);
  car.vx += j * nx; car.vy += j * ny; car.w += j * rn / k2 * 0.5;
  const tx = -ny, ty = nx, vt = car.vx * tx + car.vy * ty, jt = clamp(-vt * 0.22, -0.3 * j, 0.3 * j); car.vx += jt * tx; car.vy += jt * ty;
  return -vn;
}
const ORLO = [[1, 1], [1, -1], [-1, 1], [-1, -1], [1, 0], [-1, 0], [0, 1], [0, -1], [0.5, 1], [0.5, -1], [-0.5, 1], [-0.5, -1]];
const VIC = [];
function urti() {
  const P = car.P; let colpo = 0, cx = 0, cy = 0;
  for (let it = 0; it < 3; it++) {
    const ca = Math.cos(car.a), sa = Math.sin(car.a); let peggio = 0, bx = 0, by = 0, bnx = 0, bny = 0;
    for (const [fx, fy] of ORLO) {
      const lx = fx * P.mezzaL, ly = fy * P.mezzaW, px = car.x + ca * lx - sa * ly, py = car.y + sa * lx + ca * ly, mv = MAPPA.muroVicino(M, px, py);
      if (!mv || mv.d >= 0) continue;
      let pr = -mv.d, nx = mv.nx, ny = mv.ny;
      if ((car.x - mv.px) * nx + (car.y - mv.py) * ny < 0) { nx = -nx; ny = -ny; pr = mv.d + 0.8; }
      if (pr > peggio) { peggio = pr; bx = px; by = py; bnx = nx; bny = ny; }
    }
    if (!peggio) break;
    const v = contatto(bx, by, bnx, bny, peggio, 0.22); if (v > colpo) { colpo = v; cx = bx; cy = by; }
  }
  // le cose della mappa: volano, si spostano, si abbattono, o fermano l'auto
  const ca = Math.cos(car.a), sa = Math.sin(car.a);
  MAPPA.coseVicine(M, car.x, car.y, 4.5, VIC);
  for (const o of VIC) {
    if (o.come === 'nessuno' || o.giu) continue;
    const cerchi = o.t === 'auto' ? [[Math.cos(o.a) * 1.35, Math.sin(o.a) * 1.35], [-Math.cos(o.a) * 1.35, -Math.sin(o.a) * 1.35]] : [[0, 0]];
    for (const [ex0, ey0] of cerchi) {
      const dx = o.x + ex0 - car.x, dy = o.y + ey0 - car.y, lx = dx * ca + dy * sa, ly = -dx * sa + dy * ca, r = o.r;
      const qx = clamp(lx, -P.mezzaL, P.mezzaL), qy = clamp(ly, -P.mezzaW, P.mezzaW), ex = lx - qx, ey = ly - qy, d = Math.hypot(ex, ey);
      if (d >= r) continue;
      let nx, ny; if (d > 1e-4) { nx = -(ex * ca - ey * sa) / d; ny = -(ex * sa + ey * ca) / d; } else { const m = Math.hypot(dx, dy) || 1; nx = -dx / m; ny = -dy / m; }
      const px = car.x + ca * qx - sa * qy, py = car.y + sa * qx + ca * qy, vn = -(car.vx * nx + car.vy * ny);   // velocità contro la cosa
      if (o.come === 'vola') {
        if (!(o.volo > 0) && car.sp > 0.6) { o.vx = car.vx * 1.15 + (Math.random() - 0.5) * 3; o.vy = car.vy * 1.15 + (Math.random() - 0.5) * 3; o.volo = 0.5; o.gira = (Math.random() - 0.5) * 16; muovi(o); rotto(o, 1); PD.suoni.cono(); }
        continue;
      }
      if (o.come === 'abbatti' && vn > 3.5 && !o.C.alto) { o.come = 'vola'; o.vx = car.vx * 1.1; o.vy = car.vy * 1.1; o.volo = 0.6; o.gira = (Math.random() - 0.5) * 12; muovi(o); rotto(o, 3); PD.suoni.botta(2);
        for (let q = 0; q < 14; q++) nuvola(o.x, o.y, (Math.random() - 0.5) * 3, (Math.random() - 0.5) * 3, '#bfe6ff', 0.8, 0.9 + Math.random() * 0.6, 2.4, 0.3); continue; }
      if (o.come === 'abbatti' && vn > 3.5) { o.giu = true; o.giuA = Math.atan2(car.vy, car.vx) + (Math.random() - 0.5) * 0.6; car.vx *= 0.9; car.vy *= 0.9; rotto(o, 3); scosse = Math.max(scosse, 0.1); PD.suoni.botta(3); continue; }
      if (o.come === 'spinge') {
        const mo = o.m || 100, mc = 1250, rvn = (o.vx - car.vx) * -nx + (o.vy - car.vy) * -ny;   // >0 se si avvicinano
        o.x -= nx * (r - d) * 0.8; o.y -= ny * (r - d) * 0.8; car.x += nx * (r - d) * 0.2; car.y += ny * (r - d) * 0.2;
        if (rvn < 0) { const j = -(1 + 0.25) * rvn / (1 / mc + 1 / mo); o.vx -= j / mo * nx; o.vy -= j / mo * ny; car.vx += j / mc * nx; car.vy += j / mc * ny; if (j / mo > 2) { muovi(o); if (!o.toccata) rotto(o, o.t === 'auto' ? 5 : 2); o.toccata = true; } if (-rvn > 4) { o.gira = (Math.random() - 0.5) * (o.t === 'auto' ? 2 : 6); PD.suoni.botta(Math.min(6, -rvn * 0.4)); } }
        continue;
      }
      const v = contatto(px, py, nx, ny, r - d, 0.3); if (v > colpo) { colpo = v; cx = px; cy = py; }
    }
  }
  if (colpo > 0.8) { car.colpo = Math.max(car.colpo || 0, colpo); car.colpoX = cx; car.colpoY = cy; }
}
function muovi(o) { if (!o.inMoto && M.cose.includes(o)) { o.inMoto = true; inMovimento.push(o); } }
function rotto(o, p) { G.rotti += p; }
function coseInMoto(dt) {
  for (let i = inMovimento.length - 1; i >= 0; i--) {
    const o = inMovimento[i];
    o.x += o.vx * dt; o.y += o.vy * dt; o.a += (o.gira || 0) * dt; if (o.volo > 0) o.volo -= dt;
    const att = o.come === 'vola' ? 7 : o.t === 'auto' ? 6 : 4.5, v = Math.hypot(o.vx, o.vy), k = Math.max(0, v - att * dt) / (v || 1); o.vx *= k; o.vy *= k; o.gira = (o.gira || 0) * Math.max(0, 1 - 2 * dt);
    const mv = MAPPA.muroVicino(M, o.x, o.y), rr = o.r * 0.8; if (mv && mv.d < rr) { const vn = o.vx * mv.nx + o.vy * mv.ny; o.x += mv.nx * (rr - mv.d); o.y += mv.ny * (rr - mv.d); if (vn < 0) { o.vx -= 1.5 * vn * mv.nx; o.vy -= 1.5 * vn * mv.ny; } }
    MAPPA.spostaCosa(M, o);
    if (v < 0.25 && !(o.volo > 0)) { o.vx = o.vy = 0; o.gira = 0; o.inMoto = false; inMovimento.splice(i, 1); }
  }
}

// ---------- fumo, segni, botte ----------
function nuvola(x, y, vx, vy, col, a, vita, cresce, r0) { if (fumo.length > 170) fumo.shift(); fumo.push({ x, y, vx, vy, r: r0 || 0.3 + Math.random() * 0.2, cresce: cresce || 1.5 + Math.random() * 1.3, l: 0, max: vita || 0.7 + Math.random() * 0.6, a: a || 0.45, col }); }
function dici(t, col, grande) { msg = { t, col: col || '#ffffff', l: 0, grande }; }

// ---------- un passo ----------
// ---------- il traffico: qualche auto che gira per le strade intorno (e che si può travolgere) ----------
const TRAF = []; let trafN = 0;
const daTraffico = R => (R.tipo === 'viale' || R.tipo === 'litoranea' || R.tipo === 'passo' || (R.tipo === 'strada' && R.fondo === 'asfalto')) && R.Ln.L > 60 && !R.chiusa;
const corsia = R => R.tipo === 'viale' ? 2.0 : R.hw * 0.5;
function vicinoSu(R, x, y) { const p = R.Ln.p; let b = 1e18, bi = 0; for (let i = 0; i < p.length; i++) { const d = (p[i][0] - x) ** 2 + (p[i][1] - y) ** 2; if (d < b) { b = d; bi = i; } } return { s: R.Ln.s[bi], d: Math.sqrt(b) }; }
function nodi(R) {   // gli incroci di una strada: dove sono lungo la strada, con chi (se l'altra è buona per il traffico) e se hanno il semaforo
  if (R._nodi) return R._nodi; const out = [];
  for (const X of M.incroci) { if (X.a !== R && X.b !== R) continue; const altra = X.a === R ? X.b : X.a, q = vicinoSu(R, X.x, X.y); if (q.d > 12) continue;
    out.push({ s: q.s, altra: daTraffico(altra) ? altra : null, s2: vicinoSu(altra, X.x, X.y).s, luci: !!(X.urb && X.r >= 6), r: X.r }); }
  return R._nodi = out;
}
// il semaforo per chi viaggia nella direzione h: 2 verde, 1 giallo, 0 rosso. Il verde va a turno alle strade nord-sud e a quelle est-ovest (ogni 8 secondi).
const semaforoPer = h => { const tq = (G.tempo + (Math.abs(Math.cos(h)) > Math.abs(Math.sin(h)) ? 8 : 0)) % 16; return tq < 6.5 ? 2 : tq < 8 ? 1 : 0; };
function posaTraffico(T) { const P = MAPPA.puntoA(T.R.Ln, T.s), d = T.dir * corsia(T.R); return [P.x - Math.sin(P.h) * d, P.y + Math.cos(P.h) * d, T.dir > 0 ? P.h : P.h + Math.PI]; }
function nasceAuto() {
  const buone = M.strade.filter(daTraffico); if (!buone.length) return;
  for (let prova = 0; prova < 10; prova++) { const R = buone[Math.floor(Math.random() * buone.length)], T = { R, s: 15 + Math.random() * (R.Ln.L - 30), dir: Math.random() < 0.5 ? 1 : -1, v: 0, vmax: 8.5 + Math.random() * 4.5, curva: null }, [x, y, a] = posaTraffico(T), dist = Math.hypot(x - car.x, y - car.y);
    if (dist < 110 || dist > 280 || TRAF.some(o => Math.hypot(o.x - x, o.y - y) < 30) || MAPPA.coseVicine(M, x, y, 3.2, []).length) continue;
    const C = MAPPA.COSE.auto, o = { t: 'auto', x, y, a, vx: 0, vy: 0, w: 0, x0: x, y0: y, a0: a, C, r: C.r, come: C.come, m: C.m, k: Math.floor(Math.random() * 48), id: 900000 + (trafN++), T }; T.v = T.vmax;
    M.cose.push(o); TRAF.push(o); MAPPA.rifaiGrigliaCose(M); return; }
}
function traffico(dt) {
  if (!M || !car || window.__noTraffico) return;
  if (TRAF.length < 16 && Math.random() < dt * 2.5) nasceAuto();
  let tolte = false;
  for (let i = TRAF.length - 1; i >= 0; i--) { const o = TRAF[i], T = o.T;
    if (o.inMoto || o.come !== 'spinge') { o.T = null; TRAF.splice(i, 1); continue; }   // l'hanno presa: da qui è un rottame come gli altri
    if (Math.hypot(o.x - car.x, o.y - car.y) > 330) { const k = M.cose.indexOf(o); if (k >= 0) M.cose.splice(k, 1); TRAF.splice(i, 1); tolte = true; continue; }
    // rallenta se davanti ha l'auto di chi gioca o un'altra del traffico
    let vt = T.vmax; const ca = Math.cos(o.a), sa = Math.sin(o.a);
    for (let j = -1; j < TRAF.length; j++) { const q = j < 0 ? car : TRAF[j]; if (q === o) continue; const dx = q.x - o.x, dy = q.y - o.y, f = dx * ca + dy * sa, l = -dx * sa + dy * ca; if (f > 0 && f < 11 && Math.abs(l) < 1.7) { vt = 0; break; } }
    // col rosso (o col giallo) si ferma prima dell'incrocio
    if (!T.curva && semaforoPer(o.a) < 2) for (const n of nodi(T.R)) { if (!n.luci) continue; const gap = (n.s - T.s) * T.dir; if (gap > n.r + 3.5 && gap < n.r + 21) vt = Math.min(vt, clamp((gap - n.r - 6.0) * 1.3, 0, T.vmax)); }   // ferma con il muso alla linea d'arresto
    T.v += clamp(vt - T.v, -14 * dt, 4 * dt);
    let tx, ty, ta;
    if (T.curva) {   // sta svoltando: segue una curva dalla sua corsia a quella della strada nuova
      const c = T.curva; c.u += T.v * dt / c.L; const u = Math.min(1, c.u), q0 = (1 - u) * (1 - u), q1 = 2 * u * (1 - u), q2 = u * u;
      tx = q0 * c.p0[0] + q1 * c.p1[0] + q2 * c.p2[0]; ty = q0 * c.p0[1] + q1 * c.p1[1] + q2 * c.p2[1];
      ta = Math.atan2((1 - u) * (c.p1[1] - c.p0[1]) + u * (c.p2[1] - c.p1[1]), (1 - u) * (c.p1[0] - c.p0[0]) + u * (c.p2[0] - c.p1[0])); if (c.u >= 1) T.curva = null;
    } else {
      const s0 = T.s; T.s += T.dir * T.v * dt;
      // agli incroci ogni tanto svolta (decide otto metri prima); in fondo alla strada prende quella che incrocia, o torna indietro
      const L = T.R.Ln.L, fine = T.s < 3 || T.s > L - 3; let preso = null;
      for (const n of nodi(T.R)) { if (!n.altra) continue; const sIn = n.s - T.dir * 8; if (fine ? Math.abs(n.s - T.s) < 16 : ((s0 - sIn) * (T.s - sIn) <= 0 && (n.s - T.s) * T.dir > 0 && Math.random() < 0.3)) { preso = n; break; } }
      let girata = false;
      if (preso) { const L2 = preso.altra.Ln.L; let dir = Math.random() < 0.5 ? 1 : -1; if (preso.s2 + dir * 30 < 0 || preso.s2 + dir * 30 > L2) dir = -dir;
        if (preso.s2 + dir * 30 >= 0 && preso.s2 + dir * 30 <= L2) { const p0 = posaTraffico(T); T.R = preso.altra; T.dir = dir; T.s = preso.s2 + dir * 9; const p2 = posaTraffico(T);
          // il punto di mezzo della curva: dove si incontrano le due corsie (se sono quasi parallele, a metà strada)
          const c0 = Math.cos(p0[2]), s0b = Math.sin(p0[2]), c2 = Math.cos(p2[2]), s2b = Math.sin(p2[2]), det = c0 * s2b - s0b * c2, tt = Math.abs(det) > 0.25 ? ((p2[0] - p0[0]) * s2b - (p2[1] - p0[1]) * c2) / det : -1;
          const p1 = tt > 0.5 && tt < 30 ? [p0[0] + c0 * tt, p0[1] + s0b * tt] : [(p0[0] + p2[0]) / 2, (p0[1] + p2[1]) / 2];
          T.curva = { p0, p1, p2, u: 0, L: Math.max(4, Math.hypot(p1[0] - p0[0], p1[1] - p0[1]) + Math.hypot(p2[0] - p1[0], p2[1] - p1[1])) }; girata = true; } }
      if (!girata && fine) { T.dir = -T.dir; T.s = clamp(T.s, 4, L - 4); }
      [tx, ty, ta] = T.curva ? [T.curva.p0[0], T.curva.p0[1], T.curva.p0[2]] : posaTraffico(T);
    }
    const k = 1 - Math.exp(-dt * 6); o.x += (tx - o.x) * k; o.y += (ty - o.y) * k; o.a += MAPPA.angd(ta - o.a) * k; MAPPA.spostaCosa(M, o);
  }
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
function passo(dt) {
  traffico(dt); base();
  time += dt; G.tempo += dt;
  if (dritta < 3 && dritta >= 0 && time > 5 && car.sp > 9 && !msg && !window.__pilota) { dici('MANO + STERZO: PARTE LA DERAPATA', '#ffd23f'); salva('isola_dritte', dritta + 1); dritta = -1; }
  if (msg && (msg.l += dt) > 1.6) msg = null;
  if (banner && (banner.l += dt) > 3) banner = null;
  const P = car.P, m = car.m;
  comandi(dt); car.gasFinto = car.gas; car.colpo = 0;
  let acqua = 0;
  for (let sub = 0; sub < 2; sub++) {
    const ca = Math.cos(car.a), sa = Math.sin(car.a); let mu = 0, fuori = 0, zona = 0, attr = 0; acqua = 0;
    for (let k = 0; k < 4; k++) { const [lx, ly] = m.ruote[k], f = MAPPA.fondoIn(M, car.x + ca * lx - sa * ly, car.y + sa * lx + ca * ly); mu += MAPPA.MU[f]; attr += MAPPA.FRENA[f]; if (f === 0 || f === 3 || f === 6) fuori++; if (f === 6) acqua++; if (f === 5 && k < 2) zona++; }
    car.fuori = fuori; car.zona = zona;
    car.beta = PD.passoAuto(car, P, car, mu / 4, dt / 2, attr / 4);
    urti();
  }
  coseInMoto(dt);
  const ca = Math.cos(car.a), sa = Math.sin(car.a), wl = -car.vx * sa + car.vy * ca;
  car.u = car.vx * ca + car.vy * sa; car.sp = Math.hypot(car.vx, car.vy);
  let slip = sstep(0.75, 1.5, Math.abs(wl) / (P.picco * Math.max(car.sp, 6)));
  if (car.mano && car.sp > 2) slip = Math.max(slip, 0.75);
  if (car.gas && car.u > -1 && car.sp < 6 && P.spinta > 6) slip = Math.max(slip, 0.6 * (1 - car.sp / 6));
  car.slip = slip;
  // il cambio: sei marce, ognuna arriva al regime massimo alla sua velocità; si sale poco prima del massimo e si scala quando i giri cadono.
  // car.rpm: i giri come frazione del regime massimo (il suono li traduce in giri veri del motore di quell'auto)
  const MARCE = [0, 9, 16, 24, 33, 43, 60], au = Math.abs(car.u); let mg = car.marcia || 1;
  while (mg < 6 && au > MARCE[mg] * 0.985) mg++;
  while (mg > 1 && au < MARCE[mg - 1] * 0.78) mg--;
  let giri = au / MARCE[mg];
  if (car.gasFinto && mg === 1 && giri < 0.4) giri = 0.4;                                          // in partenza la frizione slitta
  if (car.gasFinto && slip > 0.4) giri = Math.max(giri, 0.95 + 0.04 * Math.sin(time * 33));        // ruote che slittano: il motore va su, fino al limitatore
  car.limite = car.gasFinto && slip > 0.4 && car.rpm > 0.9 ? 1 : 0;
  if (mg !== car.marcia) { if (car.marcia && mg > car.marcia && car.gasFinto && mot) mot.m.cambio(); car.marcia = mg; }
  car.rpm += (clamp(giri, 0.115, 1) - car.rpm) * Math.min(1, dt * (giri > car.rpm ? (car.gasFinto ? 9 : 6) : 7));
  car.stride = car.sp > 8 ? sstep(0.55, 0.8, Math.abs(wl) / (P.picco * Math.max(car.sp, 6))) : 0;   // in presa, al limite, le gomme fischiano piano
  if (car.gasPrima && !car.gasFinto && car.rpm > 0.72 && time - (car.sfiatoT || -9) > 1.3) { car.sfiatoT = time; PD.suoni.sfiato(P.turbo);   // al rilascio, su di giri: sfiato e scoppiettii (non a raffica)
    for (let k = 0; k < 2; k++) nuvola(car.x - ca * (P.mezzaL + 0.2), car.y - sa * (P.mezzaL + 0.2), car.vx * 0.9 - ca * 2, car.vy * 0.9 - sa * 2, k ? '#ffd76a' : '#ff9a3c', 0.95, 0.1 + k * 0.04, 1.2, 0.16 + k * 0.08); }
  car.gasPrima = car.gasFinto;
  const der = sstep(0.1, 0.35, Math.abs(car.beta)), sv = clamp(lerp(car.st * 0.5, car.beta * 0.85 + car.st * 0.22, der), -0.72, 0.72);
  car.sterzoVis += (sv - car.sterzoVis) * Math.min(1, dt * 14);
  // segni delle gomme e fumo (o terra, o spruzzi d'acqua)
  let suTerra = 0;
  for (let k = 0; k < 4; k++) {
    const [lx, ly, dav] = m.ruote[k], wx = car.x + ca * lx - sa * ly, wy = car.y + sa * lx + ca * ly, f = dav ? (Math.abs(car.beta) > 0.45 ? slip * 0.6 : 0) + (car.freno && car.u > 6 ? 0.5 : 0) : slip, p = car.prec[k];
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
  for (const p of fumo) { p.l += dt; p.x += p.vx * dt; p.y += p.vy * dt; const k = Math.max(0, 1 - 1.6 * dt); p.vx *= k; p.vy *= k; p.r += p.cresce * dt; }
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
    const Mt = mot.m.Mt; mot.m.suona(Math.max(Mt.minimo, car.rpm * Mt.rosso), car.gasFinto ? 1 : 0, car.limite || 0, VOL_MOTORE);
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
    MONDO.disegna({ car, camA: cam.a, fumo, dt: pausa ? 0 : dt, auto: opt.auto, vernice: opt.vernice[opt.auto], ala: pezzoGar('ala', 1), cerchi: pezzoGar('cerchi', -1), visuale: opt.visuale, t: G.tempo, tutto: !!window.__tutto, spia: !!window.__spia });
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
  for (const [kk2, lab, on] of [['A', opt.gasAuto ? 'MANO' : 'GAS', BTN.a], ['B', 'MANO', BTN.b], ['C', 'FRENO', BTN.c]]) { const t = T[kk2];
    c.globalAlpha = on ? 0.5 : 0.22; c.fillStyle = on ? '#ffd23f' : '#0c0f16'; c.beginPath(); c.arc(t.x, t.y, t.r, 0, 7); c.fill();
    c.globalAlpha = on ? 0.95 : 0.6; c.strokeStyle = '#ffffff'; c.lineWidth = q * 0.4; c.stroke(); c.globalAlpha = on ? 1 : 0.88; scr(lab, t.x, t.y + t.r * 0.125, t.r * 0.36, '#ffffff', 1, 800, 0.04); c.globalAlpha = 1; }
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
  voce('GAS: ' + (opt.gasAuto ? 'AUTOMATICO' : 'TASTO A'), () => { opt.gasAuto = 1 - opt.gasAuto; salva('isola_opt', opt); apriMenu(); });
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
window.__demo = { get M() { return M; }, get car() { return car; }, get G() { return G; }, cam, metti, saltaA, passo: n => { for (let i = 0; i < n; i++) passo(1 / 60); }, disegna, apriCarta, apriMenu, chiudiTutto, opt, get mondo() { return MONDO; }, get fumo() { return fumo; }, get traffico() { return TRAF; }, get inGarage() { return inGarage; }, get mot() { return mot; }, get gom() { return gom; }, get garage() { return garage; }, entraInGarage };
avvia();
})();
