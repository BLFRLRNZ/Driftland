// ===================== MAPPA · il mondo da esplorare di Pixel Drift =====================
// Visto dall'alto come in Pixel Drift: 10 punti per metro, la mappa gira sotto l'auto. Misure in metri, x verso est, y verso sud.
// Tre strati:
//  - la TERRA: fondi, strade, segni, ombre. È fatta di "opere" vettoriali che si dipingono in riquadri di 512 punti solo quando
//    servono (attorno all'auto), e in una maschera dei fondi (due caselle e mezza per metro) che dice su cosa poggiano le ruote;
//  - i MURI: segmenti cercati in una griglia a caselle (come in Pixel Drift); alcuni si vedono, bassi e a strati (guardrail, new jersey...);
//  - le cose ALTE: edifici, alberi, lampioni, gru. Si vedono in prospettiva, da una telecamera sopra l'auto: i muri si aprono verso
//    i bordi dello schermo, così l'auto non è mai coperta. Le cose piccole (coni, barili, auto in sosta) sono pile di fette come in Pixel Drift.
const MAPPA = (() => {
'use strict';
const PXM = 10, TS = 256, RQ = 2, TM = TS / PXM, GM = 2.5, NM = Math.round(TM * GM);   // RQ: punti del disegno per punto della mappa (il terreno è dipinto a definizione doppia, e sfumato)
//   // punti per metro; lato del riquadro (punti, metri); caselle della maschera per metro e per riquadro
const MAXR = 84, BD = 8;   // BD: punti di bordo attorno a ogni riquadro (così in 3D, da lontano, non si vedono le giunture)                                                                  // riquadri tenuti in memoria al massimo

// ---------- numeri ----------
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const sstep = (a, b, x) => { x = (x - a) / (b - a); x = x < 0 ? 0 : x > 1 ? 1 : x; return x * x * (3 - 2 * x); };
const angd = a => { a = (a + Math.PI) % (Math.PI * 2); if (a < 0) a += Math.PI * 2; return a - Math.PI; };
function rng(seed) { let a = seed >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function hash(x, y, s) { let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(s | 0, 1274126177) | 0; h = Math.imul(h ^ h >>> 13, 1103515245); h ^= h >>> 16; return (h >>> 0) / 4294967296; }
function rumore(x, y, s) { const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  return lerp(lerp(hash(xi, yi, s), hash(xi + 1, yi, s), u), lerp(hash(xi, yi + 1, s), hash(xi + 1, yi + 1, s), u), v); }
function fbm(x, y, s, o = 4) { let a = 0, f = 1, w = 0.5, t = 0; for (let i = 0; i < o; i++) { a += rumore(x * f, y * f, s + i * 17) * w; t += w; f *= 2.03; w *= 0.5; } return a / t; }
const hex = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const OMBRE = {};
function tono(h, k) {   // un colore schiarito (k > 1) o scurito (k < 1)
  const key = h + k.toFixed(2); let s = OMBRE[key]; if (s) return s;
  const c = hex(h); return OMBRE[key] = 'rgb(' + c.map(v => Math.round(clamp(v * k, 0, 255))).join(',') + ')';
}
function mescola(a, b, t) { const A = hex(a), B = hex(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join(''); }

// ---------- geometria ----------
const mixp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
// Catmull-Rom centripeta: una linea morbida che passa per i punti dati (senza riccioli), campionata ogni `passo` metri circa
function liscia(pts, chiuso, passo = 2) {
  const n = pts.length; if (n < 3 && !chiuso) return ricampiona(pts, passo, false);
  const P = i => {
    if (chiuso) return pts[((i % n) + n) % n];
    if (i < 0) return [2 * pts[0][0] - pts[1][0], 2 * pts[0][1] - pts[1][1]];
    if (i >= n) return [2 * pts[n - 1][0] - pts[n - 2][0], 2 * pts[n - 1][1] - pts[n - 2][1]];
    return pts[i];
  };
  const out = [], segs = chiuso ? n : n - 1;
  for (let i = 0; i < segs; i++) {
    const p0 = P(i - 1), p1 = P(i), p2 = P(i + 1), p3 = P(i + 2);
    const t1 = Math.sqrt(Math.hypot(p1[0] - p0[0], p1[1] - p0[1])) + 1e-6, t2 = t1 + Math.sqrt(Math.hypot(p2[0] - p1[0], p2[1] - p1[1])) + 1e-6, t3 = t2 + Math.sqrt(Math.hypot(p3[0] - p2[0], p3[1] - p2[1])) + 1e-6;
    const L = Math.hypot(p2[0] - p1[0], p2[1] - p1[1]), m = Math.max(1, Math.ceil(L / passo));
    for (let k = 0; k < m; k++) {
      const t = t1 + (t2 - t1) * k / m;
      const A1 = mixp(p0, p1, t / t1), A2 = mixp(p1, p2, (t - t1) / (t2 - t1)), A3 = mixp(p2, p3, (t - t2) / (t3 - t2));
      out.push(mixp(mixp(A1, A2, t / t2), mixp(A2, A3, (t - t1) / (t3 - t1)), (t - t1) / (t2 - t1)));
    }
  }
  if (!chiuso) out.push([pts[n - 1][0], pts[n - 1][1]]);
  return ricampiona(out, passo, chiuso);
}
function ricampiona(p, passo, chiuso) {   // punti a distanza costante lungo una linea
  const q = chiuso ? p.concat([p[0]]) : p, out = [[q[0][0], q[0][1]]]; let acc = 0;
  for (let i = 1; i < q.length; i++) {
    let ax = q[i - 1][0], ay = q[i - 1][1]; const bx = q[i][0], by = q[i][1]; let L = Math.hypot(bx - ax, by - ay);
    while (L > 1e-9 && acc + L >= passo) { const t = (passo - acc) / L; ax += (bx - ax) * t; ay += (by - ay) * t; out.push([ax, ay]); L = Math.hypot(bx - ax, by - ay); acc = 0; }
    acc += L;
  }
  if (!chiuso) { const l = q[q.length - 1], u = out[out.length - 1]; if (Math.hypot(l[0] - u[0], l[1] - u[1]) > passo * 0.35) out.push([l[0], l[1]]); else out[out.length - 1] = [l[0], l[1]]; }
  else if (out.length > 2 && Math.hypot(out[0][0] - out[out.length - 1][0], out[0][1] - out[out.length - 1][1]) < passo * 0.5) out.pop();
  return out;
}
// "tartaruga": dritti ['d', metri] e curve ['c', raggio, gradi] (gradi > 0: a destra), come le piste di Pixel Drift
function tartaruga(x, y, h, segs, passo = 1) {
  const out = [[x, y]];
  for (const sg of segs) {
    if (sg[0] === 'd') { const n = Math.max(1, Math.round(sg[1] / passo)), dl = sg[1] / n; for (let i = 0; i < n; i++) { x += Math.cos(h) * dl; y += Math.sin(h) * dl; out.push([x, y]); } }
    else { const R = sg[1], ang = sg[2] * Math.PI / 180, len = Math.abs(ang) * R, n = Math.max(1, Math.round(len / passo)), da = ang / n;
      for (let i = 0; i < n; i++) { const hm = h + da / 2, ch = 2 * R * Math.sin(Math.abs(da) / 2); x += Math.cos(hm) * ch; y += Math.sin(hm) * ch; h += da; out.push([x, y]); } }
  }
  out.fine = { x, y, h }; return out;
}
function linea(p, chiuso) {   // una linea con lunghezze progressive e direzioni
  const n = p.length, s = new Float64Array(n), h = new Float64Array(n);
  for (let i = 1; i < n; i++) s[i] = s[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]);
  const L = chiuso ? s[n - 1] + Math.hypot(p[0][0] - p[n - 1][0], p[0][1] - p[n - 1][1]) : s[n - 1];
  for (let i = 0; i < n; i++) { const a = chiuso ? p[(i - 1 + n) % n] : p[Math.max(0, i - 1)], b = chiuso ? p[(i + 1) % n] : p[Math.min(n - 1, i + 1)]; h[i] = Math.atan2(b[1] - a[1], b[0] - a[0]); }
  return { p, n, chiuso, s, h, L };
}
function puntoA(Ln, s) {   // il punto a distanza s dall'inizio (con la direzione)
  const { p, n, chiuso } = Ln; if (chiuso) { s %= Ln.L; if (s < 0) s += Ln.L; } else s = clamp(s, 0, Ln.L);
  let lo = 0, hi = n - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (Ln.s[m] <= s) lo = m; else hi = m; }
  if (chiuso && s >= Ln.s[n - 1]) { lo = n - 1; }
  const a = p[lo], b = chiuso ? p[(lo + 1) % n] : p[Math.min(n - 1, lo + 1)], s0 = Ln.s[lo], s1 = lo + 1 < n ? Ln.s[lo + 1] : Ln.L, t = s1 > s0 ? (s - s0) / (s1 - s0) : 0;
  return { x: a[0] + (b[0] - a[0]) * t, y: a[1] + (b[1] - a[1]) * t, h: Math.atan2(b[1] - a[1], b[0] - a[0]) || Ln.h[lo] };
}
function scosta(Ln, d, i0 = 0, i1 = Ln.n - 1) {   // la linea spostata di lato di d metri (a destra se d > 0); d può essere una funzione dell'indice
  const out = []; for (let i = i0; i <= i1; i++) { const q = Ln.p[i], h = Ln.h[i], dd = typeof d === 'function' ? d(i) : d; out.push([q[0] - Math.sin(h) * dd, q[1] + Math.cos(h) * dd]); } return out;
}
function pezzo(Ln, s0, s1, passo = 1.5) {   // il pezzo di linea tra s0 e s1
  const out = []; if (s1 - s0 < 0.2) return out; const n = Math.max(1, Math.ceil((s1 - s0) / passo));
  for (let i = 0; i <= n; i++) { const q = puntoA(Ln, s0 + (s1 - s0) * i / n); out.push([q.x, q.y]); } return out;
}
const areaS = p => { let a = 0; for (let i = 0, n = p.length; i < n; i++) { const q = p[i], r = p[(i + 1) % n]; a += q[0] * r[1] - r[0] * q[1]; } return a / 2; };
const orario = p => areaS(p) < 0 ? p.slice().reverse() : p;   // in giro "orario" sullo schermo (y in giù): la normale esterna di a→b è (dy, -dx)
function dentro(x, y, p) { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const a = p[i], b = p[j]; if ((a[1] > y) !== (b[1] > y) && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; }
function scatola(p, m = 0) { let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const q of p) { if (q[0] < x0) x0 = q[0]; if (q[0] > x1) x1 = q[0]; if (q[1] < y0) y0 = q[1]; if (q[1] > y1) y1 = q[1]; } return [x0 - m, y0 - m, x1 + m, y1 + m]; }
function rett(cx, cy, l, w, a = 0) {   // un rettangolo lungo l (nella direzione a) e largo w, attorno al centro
  const c = Math.cos(a), s = Math.sin(a), hl = l / 2, hw = w / 2;
  return [[cx - c * hl + s * hw, cy - s * hl - c * hw], [cx + c * hl + s * hw, cy + s * hl - c * hw], [cx + c * hl - s * hw, cy + s * hl + c * hw], [cx - c * hl - s * hw, cy - s * hl + c * hw]];
}
function tondo(cx, cy, r, n = 24, a0 = 0, ry = r) { const out = []; for (let i = 0; i < n; i++) { const t = a0 + i / n * Math.PI * 2; out.push([cx + Math.cos(t) * r, cy + Math.sin(t) * ry]); } return out; }
function arrotondato(x0, y0, x1, y1, r, n = 5) {
  r = Math.min(r, (x1 - x0) / 2, (y1 - y0) / 2); const a = [], arco = (cx, cy, t0) => { for (let i = 0; i <= n; i++) { const t = t0 + i / n * Math.PI / 2; a.push([cx + Math.cos(t) * r, cy + Math.sin(t) * r]); } };
  if (r <= 0.01) return [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
  arco(x1 - r, y0 + r, -Math.PI / 2); arco(x1 - r, y1 - r, 0); arco(x0 + r, y1 - r, Math.PI / 2); arco(x0 + r, y0 + r, Math.PI); return a;
}
function rettAngoli(x0, y0, x1, y1, r, n = 6) {   // un rettangolo con i quattro angoli arrotondati a raggi diversi: r = [NO, NE, SE, SO]
  const a = [], arco = (cx, cy, rr, t0) => { if (rr <= 0.01) { a.push([cx, cy]); return; } for (let i = 0; i <= n; i++) { const t = t0 + i / n * Math.PI / 2; a.push([cx + Math.cos(t) * rr, cy + Math.sin(t) * rr]); } };
  const [r0, r1, r2, r3] = r.map(v => Math.min(v, (x1 - x0) / 2, (y1 - y0) / 2));
  arco(x1 - r1, y0 + r1, r1, -Math.PI / 2); arco(x1 - r2, y1 - r2, r2, 0); arco(x0 + r3, y1 - r3, r3, Math.PI / 2); arco(x0 + r0, y0 + r0, r0, Math.PI); return a;
}
function distSeg(px, py, ax, ay, bx, by) { const dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy || 1e-9; let t = ((px - ax) * dx + (py - ay) * dy) / l2; t = t < 0 ? 0 : t > 1 ? 1 : t; return Math.hypot(px - ax - dx * t, py - ay - dy * t); }
function incrocio(a, b, c, d) {   // dove si tagliano i segmenti ab e cd (t lungo ab, u lungo cd), o null
  const r1 = b[0] - a[0], r2 = b[1] - a[1], s1 = d[0] - c[0], s2 = d[1] - c[1], den = r1 * s2 - r2 * s1; if (Math.abs(den) < 1e-9) return null;
  const t = ((c[0] - a[0]) * s2 - (c[1] - a[1]) * s1) / den, u = ((c[0] - a[0]) * r2 - (c[1] - a[1]) * r1) / den;
  return t >= 0 && t <= 1 && u >= 0 && u <= 1 ? { t, u, x: a[0] + r1 * t, y: a[1] + r2 * t } : null;
}
const via = (pts, chiuso) => { const p = new Path2D(); pts.forEach((q, i) => i ? p.lineTo(q[0], q[1]) : p.moveTo(q[0], q[1])); if (chiuso) p.closePath(); return p; };
// Il contorno di una fascia larga larg attorno a una linea, come poligono da riempire.
// (Chrome non dipinge le fasce a trama con giunture tonde quando la loro mezzeria cade fuori dalla tela: col poligono pieno non succede.)
function contorno(p, larg, chiuso, cap) {
  const hw = larg / 2, n = p.length, pp = new Path2D(); if (n < 2) return pp;
  const lato = sg => { const out = [];
    for (let i = 0; i < n; i++) {
      const a = chiuso ? p[(i - 1 + n) % n] : i > 0 ? p[i - 1] : null, b = p[i], c = chiuso ? p[(i + 1) % n] : i < n - 1 ? p[i + 1] : null;
      let n1 = null, n2 = null;
      if (a) { const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1; n1 = [-dy / l, dx / l]; }
      if (c) { const dx = c[0] - b[0], dy = c[1] - b[1], l = Math.hypot(dx, dy) || 1; n2 = [-dy / l, dx / l]; }
      if (!n1) n1 = n2; if (!n2) n2 = n1;
      let mx = n1[0] + n2[0], my = n1[1] + n2[1], ml = Math.hypot(mx, my); if (ml < 1e-6) { mx = n1[0]; my = n1[1]; ml = 1; }
      mx /= ml; my /= ml; const k = Math.min(2.5, 1 / Math.max(0.3, mx * n1[0] + my * n1[1]));
      out.push([b[0] + mx * hw * k * sg, b[1] + my * hw * k * sg]);
    }
    return out; };
  const R = lato(1), L = lato(-1);
  if (chiuso) { for (const ring of [R, L]) { ring.forEach((q, i) => i ? pp.lineTo(q[0], q[1]) : pp.moveTo(q[0], q[1])); pp.closePath(); } return pp; }
  const h0 = Math.atan2(p[1][1] - p[0][1], p[1][0] - p[0][0]), h1 = Math.atan2(p[n - 1][1] - p[n - 2][1], p[n - 1][0] - p[n - 2][0]);
  L.forEach((q, i) => i ? pp.lineTo(q[0], q[1]) : pp.moveTo(q[0], q[1]));
  if (cap === 'round') pp.arc(p[n - 1][0], p[n - 1][1], hw, h1 - Math.PI / 2, h1 + Math.PI / 2, false);
  for (let i = n - 1; i >= 0; i--) pp.lineTo(R[i][0], R[i][1]);
  if (cap === 'round') pp.arc(p[0][0], p[0][1], hw, h0 + Math.PI / 2, h0 + Math.PI * 1.5, false);
  pp.closePath(); return pp;
}
const tela = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };

// ---------- le trame dei fondi: morbide, a 20 punti per metro (12,8 m di lato, e si ripetono senza giunture) ----------
let T = null;
function trame() {
  if (T) return T;
  const N = 256, PPM = 20;
  const rumP = (x, y, P, s) => { const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf), h = (i, j) => hash(((i % P) + P) % P, ((j % P) + P) % P, s);
    return lerp(lerp(h(xi, yi), h(xi + 1, yi), u), lerp(h(xi, yi + 1), h(xi + 1, yi + 1), u), v); };
  // base: il colore, macchie larghe (mac), grana fine (grana); poi «sopra» ci disegna a mano libera, in metri
  const fai = (seme, base, mac, grana, sopra, n = N) => {
    const c = tela(n, n), g = c.getContext('2d'), d = g.createImageData(n, n), B = hex(base), r = rng(seme);
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const k = 1 + mac * ((rumP(x / n * 4, y / n * 4, 4, seme) - 0.5) * 1.3 + (rumP(x / n * 11, y / n * 11, 11, seme + 7) - 0.5) * 0.7) + grana * (r() - 0.5) * 2, o = (y * n + x) * 4;
      d.data[o] = clamp(B[0] * k, 0, 255); d.data[o + 1] = clamp(B[1] * k, 0, 255); d.data[o + 2] = clamp(B[2] * k, 0, 255); d.data[o + 3] = 255;
    }
    g.putImageData(d, 0, 0); if (sopra) { g.scale(PPM, PPM); sopra(g, r, n / PPM); } c.ppm = PPM; return c;
  };
  const righe = (col, passo, larg, vert) => (g, r, L) => { g.fillStyle = col; for (let q = 0; q < L; q += passo) { if (vert !== 1) g.fillRect(0, q, L, larg); if (vert !== 0) g.fillRect(q, 0, larg, L); } };
  const sassi = (col, quanti, r0, r1) => (g, r, L) => { g.fillStyle = col; for (let i = 0; i < quanti; i++) { g.beginPath(); g.arc(r() * L, r() * L, r0 + r() * (r1 - r0), 0, 7); g.fill(); } };
  const fili = (scuro, chiaro, quanti) => (g, r, L) => { g.lineWidth = 0.035; g.lineCap = 'round'; for (let i = 0; i < quanti; i++) { const x = r() * L, y = r() * L, a = -1.2 + r() * 0.9, l = 0.07 + r() * 0.13; g.strokeStyle = i % 2 ? scuro : chiaro; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); } };
  const onde = (col, quante) => (g, r, L) => { g.strokeStyle = col; g.lineWidth = 0.07; g.lineCap = 'round'; for (let i = 0; i < quante; i++) { const x = r() * L, y = r() * L, l = 0.5 + r() * 1.2; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + l / 2, y - 0.12, x + l, y); g.stroke(); } };
  T = {
    asfalto: fai(11, '#3c3e45', 0.07, 0.07, sassi('rgba(255,255,255,0.05)', 500, 0.012, 0.03)),
    asfaltoV: fai(12, '#46484f', 0.11, 0.08, sassi('rgba(255,255,255,0.06)', 500, 0.012, 0.035)),
    cemento: fai(13, '#7f8289', 0.06, 0.04, righe('rgba(0,0,0,0.10)', 3.2, 0.03)),
    piazzale: fai(14, '#6d7077', 0.08, 0.05),
    marciapiede: fai(15, '#a9a59c', 0.05, 0.04, righe('rgba(60,56,50,0.22)', 0.8, 0.025)),
    pave: fai(16, '#7d7264', 0.05, 0.03, (g, r, L) => { for (let y = 0, k = 0; y < L; y += 0.4, k++) for (let x = (k % 2) * 0.2 - 0.4; x < L; x += 0.4) { g.fillStyle = tono('#9c8f7c', 0.86 + r() * 0.26); g.beginPath(); g.roundRect(x + 0.03, y + 0.03, 0.34, 0.34, 0.09); g.fill(); } }),
    mattonelle: fai(17, '#c3b196', 0.04, 0.03, (g, r, L) => { for (let y = 0, j = 0; y < L; y += 0.8, j++) for (let x = 0, i = 0; x < L; x += 0.8, i++) { g.fillStyle = (i + j) % 2 ? 'rgba(255,244,220,0.10)' : 'rgba(90,60,30,0.10)'; g.fillRect(x, y, 0.8, 0.8); } righe('rgba(90,70,50,0.28)', 0.8, 0.025)(g, r, L); }),
    erba: fai(18, '#548d3f', 0.075, 0.05, fili('rgba(20,60,10,0.16)', 'rgba(190,230,120,0.13)', 5200)), prato: fai(19, '#5c9c45', 0.06, 0.04, fili('rgba(20,70,10,0.13)', 'rgba(200,240,130,0.12)', 4200)),
    erbaSecca: fai(20, '#8d9a55', 0.09, 0.06, fili('rgba(70,60,10,0.15)', 'rgba(240,235,150,0.13)', 4600)),
    sabbia: fai(21, '#e0cb93', 0.06, 0.04, onde('rgba(160,130,80,0.10)', 60)),
    sterrato: fai(22, '#9a7b55', 0.14, 0.08, sassi('rgba(60,40,20,0.14)', 260, 0.02, 0.06)),
    ghiaia: fai(23, '#9b968c', 0.08, 0.12, sassi('rgba(255,255,255,0.10)', 400, 0.015, 0.04)),
    roccia: fai(24, '#8b8578', 0.22, 0.08, sassi('rgba(40,36,30,0.12)', 120, 0.04, 0.16)),
    mare: fai(25, '#2a6f9e', 0.10, 0.02, onde('rgba(190,225,245,0.16)', 46)),
    acquaBassa: fai(26, '#3f9cbf', 0.09, 0.02, onde('rgba(215,240,250,0.22)', 60)),
    lago: fai(27, '#3a7f94', 0.09, 0.02, onde('rgba(200,230,240,0.12)', 30)),
    legno: fai(28, '#9c7550', 0.08, 0.05, (g, r, L) => { for (let y = 0; y < L; y += 0.2) { g.fillStyle = 'rgba(255,230,190,' + (r() * 0.10).toFixed(3) + ')'; g.fillRect(0, y, L, 0.2); g.fillStyle = 'rgba(60,36,18,0.45)'; g.fillRect(0, y + 0.18, L, 0.02); g.fillRect(r() * L, y, 0.02, 0.2); } }),
    bosco: fai(29, '#2f5f2c', 0.10, 0.04, (g, r, L) => { for (let i = 0; i < 90; i++) { const x = r() * L, y = r() * L, rr = 0.6 + r() * 1.0, col = ['#2f6a2e', '#3a7a35', '#2a5c2a', '#447f3a'][i % 4];
      for (const [dx, dy] of [[0, 0], [L, 0], [0, L], [L, L], [-L, 0], [0, -L], [-L, -L], [L, -L], [-L, L]]) { g.fillStyle = 'rgba(12,30,14,0.45)'; g.beginPath(); g.arc(x + dx + 0.25, y + dy + 0.38, rr, 0, 7); g.fill();
        const gr = g.createRadialGradient(x + dx - rr * 0.3, y + dy - rr * 0.35, rr * 0.1, x + dx, y + dy, rr); gr.addColorStop(0, tono(col, 1.28)); gr.addColorStop(1, tono(col, 0.82)); g.fillStyle = gr; g.beginPath(); g.arc(x + dx, y + dy, rr, 0, 7); g.fill(); } } }),
    campo: fai(30, '#4f9a3f', 0.06, 0.05, (g, r, L) => { g.fillStyle = 'rgba(255,255,255,0.07)'; for (let y = 0; y < L; y += 6.4) g.fillRect(0, y, L, 3.2); }),
    grano: fai(31, '#d6b45a', 0.08, 0.07, righe('rgba(150,110,40,0.20)', 0.8, 0.12, 0)),
    vigna: fai(32, '#8f7250', 0.08, 0.06, (g, r, L) => { for (let y = 0.6; y < L; y += 1.6) { g.fillStyle = 'rgba(20,40,10,0.30)'; g.fillRect(0, y + 0.3, L, 0.5); for (let x = 0; x < L; x += 0.35) { g.fillStyle = ['#3f7a2e', '#4c8c36', '#346a28'][Math.floor(r() * 3)]; g.beginPath(); g.arc(x + r() * 0.1, y + 0.2 + r() * 0.1, 0.24 + r() * 0.08, 0, 7); g.fill(); } } }),
    arato: fai(33, '#7a5c3e', 0.08, 0.07, righe('rgba(160,120,80,0.28)', 0.4, 0.2, 0)),
    lastre: fai(34, '#a39a8a', 0.05, 0.03, (g, r, L) => { for (let y = 0, k = 0; y < L; y += 0.64, k++) for (let x = (k % 2) * 0.64 - 1.28; x < L; x += 1.28) { g.fillStyle = tono('#b3aa99', 0.9 + r() * 0.2); g.fillRect(x + 0.02, y + 0.02, 1.24, 0.6); } }),
    basolato: fai(35, '#aca493', 0.04, 0.03, (g, r, L) => { for (let y = 0, k = 0; y < L; y += 0.8, k++) for (let x = (k % 2) * 0.4 - 0.8; x < L; x += 0.8) { g.fillStyle = tono('#c8c0ae', 0.92 + r() * 0.16); g.fillRect(x + 0.02, y + 0.02, 0.76, 0.76); } }),
    // tetti
    tegole: fai(40, '#b55d3e', 0.08, 0.05, (g, r, L) => { righe('rgba(90,36,22,0.42)', 0.32, 0.05, 0)(g, r, L); g.fillStyle = 'rgba(255,200,170,0.10)'; for (let y = 0, k = 0; y < L; y += 0.32, k++) for (let x = (k % 2) * 0.2; x < L; x += 0.4) g.fillRect(x, y, 0.03, 0.27); }),
    lamiera: fai(41, '#9aa3ab', 0.04, 0.02, (g, r, L) => { for (let x = 0; x < L; x += 0.32) { g.fillStyle = 'rgba(255,255,255,0.20)'; g.fillRect(x, 0, 0.09, L); g.fillStyle = 'rgba(30,40,50,0.20)'; g.fillRect(x + 0.2, 0, 0.09, L); } }),
    ghiaiaTetto: fai(42, '#a19d94', 0.06, 0.10), guaina: fai(43, '#5e6168', 0.08, 0.05),
    pannelli: fai(44, '#2a3d63', 0.02, 0.01, (g, r, L) => { for (let y = 0; y < L; y += 0.64) for (let x = 0; x < L; x += 0.8) { g.fillStyle = '#3b5384'; g.fillRect(x + 0.03, y + 0.03, 0.74, 0.58); g.fillStyle = 'rgba(160,190,240,0.35)'; g.fillRect(x + 0.03, y + 0.03, 0.74, 0.1); } }),
    containerTop: fai(45, '#888888', 0.03, 0.02, (g, r, L) => { for (let x = 0; x < L; x += 0.32) { g.fillStyle = 'rgba(255,255,255,0.18)'; g.fillRect(x, 0, 0.1, L); g.fillStyle = 'rgba(0,0,0,0.18)'; g.fillRect(x + 0.2, 0, 0.1, L); } })
  };
  return T;
}
const PAT = {};
function pat(nome, ang = 0, scala = 1) {   // la trama come riempimento, alla sua misura vera (e girata di ang)
  const key = nome + ':' + ang.toFixed(3) + ':' + scala; if (PAT[key]) return PAT[key];
  const p = document.createElement('canvas').getContext('2d').createPattern(trame()[nome], 'repeat');
  const kk = scala / (trame()[nome].ppm || PXM), c = Math.cos(ang) * kk, s = Math.sin(ang) * kk; p.setTransform(new DOMMatrix([c, s, -s, c, 0, 0])); return PAT[key] = p;
}

// ---------- i fondi ----------
// codici della maschera (gli stessi di Pixel Drift, più tre): 0 erba, 1 asfalto, 2 cordolo, 3 sabbia, 4 sterrato, 5 zona a punti, 6 acqua, 7 marciapiede o pietra
const FONDI = ['ERBA', 'ASFALTO', 'CORDOLO', 'SABBIA', 'STERRATO', 'ZONA', 'ACQUA', 'MARCIAPIEDE'];
const MCOL = ['#000000', '#ff0000', '#ffff00', '#00ff00', '#00ffff', '#ff00ff', '#0000ff', '#ffffff'];
// stile: [trama o colore, codice del fondo, colore sulla carta]
const STILI = {
  mare: ['mare', 6, '#2f6c98'], acquaBassa: ['acquaBassa', 6, '#3e8cb4'], lago: ['lago', 6, '#3a7f94'],
  erba: ['erba', 0, '#5c9447'], prato: ['prato', 0, '#66a34f'], erbaSecca: ['erbaSecca', 0, '#8d9a58'], campo: ['campo', 0, '#55a043'], bosco: ['bosco', 0, '#2f5f2c'],
  grano: ['grano', 0, '#d2b45e'], vigna: ['vigna', 4, '#7c7a48'], arato: ['arato', 4, '#86684a'],
  sabbia: ['sabbia', 3, '#e3cf98'], sterrato: ['sterrato', 4, '#a08360'], ghiaia: ['ghiaia', 4, '#a29d92'], roccia: ['roccia', 4, '#8e887b'],
  asfalto: ['asfalto', 1, '#5b5e66'], asfaltoV: ['asfaltoV', 1, '#62656c'], cemento: ['cemento', 1, '#8a8d93'], piazzale: ['piazzale', 1, '#7a7d84'],
  pave: ['pave', 7, '#9a8e7c'], lastre: ['lastre', 7, '#b0a797'], basolato: ['basolato', 7, '#c2baa9'], marciapiede: ['marciapiede', 7, '#aaa69d'], mattonelle: ['mattonelle', 7, '#c4b294'], legno: ['legno', 7, '#9c7550'],
  cordolo: ['#d8443c', 2, '#d8443c'], bordo: ['#c8c4ba', 7, '#b8b4aa'], muro: ['#55524c', 7, '#55524c']
};
const SPEC = { erba: 2.4, sabbia: 5, sterrato: 0.6, acqua: 12 };   // quanto frenano i fondi molli (oltre alla tenuta)
const MU = [0.55, 1, 0.96, 0.42, 0.72, 1, 0.3, 0.97];               // tenuta dei fondi (1 asfalto), per codice
const FRENA = [2.4, 0, 0, 5, 0.7, 0, 12, 0];                         // quanto frenano, per codice (come "erba" in Pixel Drift)
function stile(g, m, nome, ang) {   // prepara il riempimento: m 0 il disegno, 1 la maschera, 2 la carta
  const s = STILI[nome] || [nome, 1, nome];
  if (m === 1) return MCOL[s[1]];
  if (m === 2) return s[2];
  return s[0][0] === '#' ? s[0] : pat(s[0], ang || 0);
}

// ---------- modelli a fette (come in Pixel Drift) ----------
// Un modello è una pila di fette orizzontali, una ogni 10 cm. pal: per ogni colore [r, g, b, luce sopra, luce di fianco].
const QF = 3;   // le fette nascono a 10 cm per punto; poi sono ingrandite QF volte e ammorbidite, così non si vedono i quadretti
function fettaLiscia(cv) {
  const w = cv.width + 2, h = cv.height + 2, a = tela(w, h); a.getContext('2d').drawImage(cv, 1, 1);
  const o = tela(w * QF, h * QF), g = o.getContext('2d'); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.drawImage(a, 0, 0, w * QF, h * QF);
  const d = g.getImageData(0, 0, w * QF, h * QF), p = d.data;
  for (let i = 3; i < p.length; i += 4) { const al = p[i]; if (al > 0 && al < 255) p[i] = clamp((al - 127.5) * 2.4 + 127.5, 0, 255); }
  g.putImageData(d, 0, 0); return o;
}
function pila(NX, NY, NZ, riempi, pal, passo) {
  const v = new Uint8Array(NX * NY * NZ), I = (x, y, z) => (z * NY + y) * NX + x;
  const M = { NX, NY, NZ,
    set(x, y, z, c) { x = Math.round(x); y = Math.round(y); if (x >= 0 && x < NX && y >= 0 && y < NY && z >= 0 && z < NZ) v[I(x, y, z)] = c; },
    get(x, y, z) { return x >= 0 && x < NX && y >= 0 && y < NY && z >= 0 && z < NZ ? v[I(x, y, z)] : 0; },
    box(x0, x1, y0, y1, z0, z1, c) { for (let z = z0; z <= z1; z++) for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) M.set(x, y, z, c); },
    disco(z, r, c, cx = (NX - 1) / 2, cy = (NY - 1) / 2) { for (let y = 0; y < NY; y++) for (let x = 0; x < NX; x++) if (Math.hypot(x - cx, y - cy) <= r) M.set(x, y, z, c); } };
  riempi(M);
  const fette = [], ombra = tela(NX, NY), og = ombra.getContext('2d'), od = og.createImageData(NX, NY);
  for (let z = 0; z < NZ; z++) {
    let pieno = false; const cv = tela(NX, NY), g = cv.getContext('2d'), d = g.createImageData(NX, NY);
    for (let y = 0; y < NY; y++) for (let x = 0; x < NX; x++) {
      const c = v[I(x, y, z)]; if (!c) continue; pieno = true;
      const p = pal[c] || [255, 0, 255], sopra = z === NZ - 1 || !v[I(x, y, z + 1)], k = (sopra ? p[3] || 1.06 : p[4] || 0.74) * (0.82 + 0.18 * z / Math.max(1, NZ - 1)), o = (y * NX + x) * 4;
      d.data[o] = Math.min(255, p[0] * k); d.data[o + 1] = Math.min(255, p[1] * k); d.data[o + 2] = Math.min(255, p[2] * k); d.data[o + 3] = 255; od.data[o + 3] = 255;
    }
    g.putImageData(d, 0, 0); fette.push(pieno ? fettaLiscia(cv) : null);
  }
  og.putImageData(od, 0, 0);
  return { NX, NY, NZ, fette, ombra, passo: passo || 1, liscio: 1, v, pal };   // v e pal: i cubetti e i loro colori, per farne una figura in 3D
}
const pal = (...cols) => [null, ...cols.map(c => typeof c === 'string' ? [...hex(c), 1.05, 0.78] : c)];
// le auto degli altri: lunghezza, larghezza e altezza (metri) delle sei sagome, e i dodici colori; il numero k di un'auto dice sagoma e colore
const AUTO_STILI = [{ nome: 'berlina', L: 4.5, W: 1.8, H: 1.44 }, { nome: 'utilitaria', L: 3.9, W: 1.74, H: 1.48 }, { nome: 'furgone', L: 4.9, W: 1.92, H: 2.0 }, { nome: 'pick-up', L: 5.15, W: 1.9, H: 1.76 }, { nome: 'familiare', L: 4.6, W: 1.86, H: 1.68 }, { nome: 'coupé', L: 4.35, W: 1.84, H: 1.28 }];
const AUTO_COL = ['#e8eaee', '#5d6470', '#2f6fd8', '#d83a34', '#f2c230', '#3fae5a', '#2a2c33', '#8a4fd8', '#f07a28', '#6fc7e8', '#a8a8a0', '#7a2a2a'];
const stileAuto = k => { const tot = AUTO_STILI.length * AUTO_COL.length; k = ((k | 0) % tot + tot) % tot; return Math.floor(k / AUTO_COL.length); };
let MOD = null;
const modelloDi = (O, o) => { if (o.t === 'auto') return O.autoM(o.k || 0); const m = O[o.t]; return Array.isArray(m) ? m[((o.k || 0) % m.length + m.length) % m.length] : m; };   // il modello di una cosa (quelle con più varianti scelgono con k)
function modelli() {   // tutti i modelli delle cose della mappa, fatti una volta sola
  if (MOD) return MOD;
  MOD = {};
  MOD.cono = pila(7, 7, 8, M => { M.box(0, 6, 0, 6, 0, 0, 1); for (const [x, y] of [[0, 0], [6, 0], [0, 6], [6, 6]]) M.set(x, y, 0, 0); for (let z = 1; z < 8; z++) M.disco(z, z < 3 ? 2.3 : z < 6 ? 1.5 : 0.6, z === 3 || z === 4 ? 2 : 1, 3, 3); }, [null, [240, 110, 30, 1.05, 0.8], [240, 240, 235, 1, 0.85]]);
  MOD.gomme = pila(9, 9, 7, M => { for (let z = 0; z < 7; z++) M.disco(z, 4.2, z % 2 ? 2 : 1, 4, 4); M.disco(6, 1.6, 0, 4, 4); }, [null, [28, 29, 33, 1.5, 0.9], [46, 48, 55, 1.5, 0.9]]);
  MOD.barile = pila(8, 8, 9, M => { for (let z = 0; z < 9; z++) M.disco(z, 3.6, z >= 3 && z <= 5 ? 2 : 1, 3.5, 3.5); }, [null, [216, 68, 60, 1.05, 0.8], [236, 236, 232, 1, 0.85]]);
  MOD.bidone = pila(8, 8, 9, M => { for (let z = 0; z < 9; z++) M.disco(z, 3.6, z === 8 ? 2 : 1, 3.5, 3.5); }, [null, [52, 98, 160, 1.05, 0.8], [40, 70, 120, 1.1, 0.8]]);
  MOD.idrante = pila(5, 5, 8, M => { for (let z = 0; z < 6; z++) M.disco(z, z < 1 ? 2.2 : 1.4, 1, 2, 2); M.disco(6, 1, 1, 2, 2); M.set(0, 2, 4, 2); M.set(4, 2, 4, 2); M.set(2, 2, 7, 1); }, pal('#d23b32', '#e8e4da'));
  MOD.cestino = pila(5, 5, 9, M => { for (let z = 0; z < 9; z++) M.disco(z, 2.2, z === 8 ? 2 : 1, 2, 2); }, pal('#4d6b3c', '#2a2c30'));
  MOD.panchina = pila(16, 6, 5, M => { M.box(1, 14, 1, 4, 3, 3, 1); M.box(1, 14, 0, 0, 4, 4, 1); for (const x of [2, 13]) M.box(x, x, 1, 4, 0, 2, 2); }, pal('#a8733f', '#3b3e44'));
  MOD.cassa = pila(9, 9, 8, M => { M.box(0, 8, 0, 8, 0, 7, 1); for (let z = 0; z < 8; z++) for (const [x, y] of [[0, 0], [8, 0], [0, 8], [8, 8]]) M.set(x, y, z, 2); M.box(0, 8, 0, 8, 7, 7, 1); for (let i = 1; i < 8; i++) { M.set(i, i, 7, 2); M.set(i, 8 - i, 7, 2); } }, pal('#b88a52', '#8a6238'));
  MOD.bancale = pila(12, 10, 2, M => { M.box(0, 11, 0, 9, 0, 1, 1); for (const y of [2, 5, 8]) M.box(0, 11, y, y, 1, 1, 2); }, pal('#a8825a', '#c8a274'));
  MOD.transenna = pila(20, 4, 9, M => { for (let x = 0; x < 20; x++) { M.set(x, 1, 7, x % 6 < 3 ? 1 : 2); M.set(x, 1, 8, x % 6 < 3 ? 1 : 2); M.set(x, 1, 4, x % 6 < 3 ? 1 : 2); } for (const x of [1, 18]) { for (let z = 0; z < 9; z++) M.set(x, 1, z, 3); M.box(x - 1, x + 1, 0, 3, 0, 0, 3); } }, pal('#e8e4da', '#d63a32', '#55585e'));
  MOD.newjersey = pila(20, 6, 8, M => { for (let z = 0; z < 8; z++) { const w = z < 2 ? 3 : z < 4 ? 2 : 1; for (let x = 0; x < 20; x++) for (let y = 3 - w; y <= 2 + w; y++) M.set(x, y, z, x % 10 < 5 ? 1 : 2); } }, pal('#e8e6e0', '#d6463c'));
  // cose da città: i tavolini e le sedie dei bar, le biciclette, la cassetta della posta, le fioriere e i vasi
  MOD.tavolino = pila(9, 9, 8, M => { M.disco(0, 2.2, 1, 4, 4); for (let z = 1; z < 7; z++) M.disco(z, 0.7, 1, 4, 4); M.disco(7, 4.3, 2, 4, 4); }, pal('#3b3e44', '#ece8de'));
  MOD.sedia = pila(5, 5, 9, M => { M.box(0, 4, 0, 4, 4, 4, 1); for (const [x, y] of [[0, 0], [4, 0], [0, 4], [4, 4]]) M.box(x, x, y, y, 0, 3, 2); M.box(0, 0, 0, 4, 5, 8, 1); }, pal('#c9503a', '#3b3e44'));
  MOD.bici = pila(17, 3, 10, M => { for (const cx of [3.5, 13.5]) for (let a = 0; a < 40; a++) M.set(cx + Math.cos(a * 0.157) * 3.2, 1, 3.5 + Math.sin(a * 0.157) * 3.2, 2); for (let t = 0; t <= 10; t++) { M.set(3.5 + t * 0.5, 1, 3.5 + t * 0.35, 1); M.set(8.5 + t * 0.5, 1, 7 - t * 0.35, 1); M.set(6 + t * 0.55, 1, 7, 1); } M.box(5, 7, 0, 2, 8, 8, 3); M.box(11, 12, 0, 2, 9, 9, 3); }, pal('#2f7fd0', '#25272c', '#1b1c1f'));
  MOD.posta = pila(5, 5, 12, M => { for (let z = 0; z < 11; z++) M.disco(z, z === 0 ? 2.3 : 1.8, z === 8 ? 2 : 1, 2, 2); M.disco(11, 2.3, 1, 2, 2); }, pal('#c8362e', '#2a2c30'));
  MOD.fioriera = pila(15, 6, 6, M => { const r = rng(44); M.box(0, 14, 0, 5, 0, 3, 1); for (let y = 0; y < 6; y++) for (let x = 0; x < 15; x++) { M.set(x, y, 4, 2); if (r() < 0.55) M.set(x, y, 5, r() < 0.4 ? 3 : r() < 0.7 ? 4 : 2); } }, pal('#b9b2a4', '#4f9a3f', '#e8483c', '#f4d84a'));
  MOD.vaso = pila(8, 8, 10, M => { for (let z = 0; z < 4; z++) M.disco(z, 2.2 + z * 0.3, 1, 3.5, 3.5); for (let z = 4; z < 10; z++) M.disco(z, [3.4, 3.9, 3.9, 3.5, 2.8, 1.8][z - 4], 2, 3.5, 3.5); }, pal('#b5653e', '#3f8a3a'));
  MOD.dissuasore = pila(4, 4, 9, M => { for (let z = 0; z < 9; z++) M.disco(z, 1.6, z === 7 ? 2 : 1, 1.5, 1.5); }, pal('#3d4048', '#e8c33a'));
  MOD.ombrellone = [['#e8483c', '#f4f0e6'], ['#2f7fd8', '#f4f0e6'], ['#f2c230', '#f4f0e6'], ['#3fae5a', '#f4f0e6'], ['#f07a28', '#2f7fd8']].map(([a, b]) => pila(25, 25, 22, M => {
    for (let z = 0; z < 18; z++) M.set(12, 12, z, 3);
    for (let z = 17; z < 22; z++) { const r = 12 - (z - 17) * 2.4; for (let y = 0; y < 25; y++) for (let x = 0; x < 25; x++) { const d = Math.hypot(x - 12, y - 12); if (d <= r && d >= r - 3.2) M.set(x, y, z, Math.floor((Math.atan2(y - 12, x - 12) + 4) / 0.5236) % 2 ? 1 : 2); } } }, pal(a, b, '#8a8a8a'), 1));
  MOD.lettino = pila(19, 7, 4, M => { M.box(0, 18, 0, 6, 2, 2, 1); M.box(0, 5, 0, 6, 3, 3, 1); for (const x of [1, 17]) for (const y of [0, 6]) M.box(x, x, y, y, 0, 1, 2); for (let x = 0; x < 19; x += 2) M.set(x, 3, 2, 3); }, pal('#f4f0e6', '#9a9a9a', '#5fb0e0'));
  MOD.masso = [0, 1, 2].map(k => pila(14, 14, 9, M => { const r = rng(70 + k); for (let z = 0; z < 9; z++) for (let y = 0; y < 14; y++) for (let x = 0; x < 14; x++) if (Math.hypot(x - 6.5, (y - 6.5) * 1.2) <= 6.4 * Math.sqrt(1 - Math.pow(z / 9, 1.6)) - r() * 1.1) M.set(x, y, z, z > 5 ? 2 : 1); }, pal('#8a8478', '#a09a8d'), 1));
  MOD.cassonetto = pila(18, 11, 13, M => { M.box(0, 17, 0, 10, 1, 11, 1); M.box(0, 17, 0, 10, 12, 12, 2); for (const x of [1, 16]) for (const y of [1, 9]) M.set(x, y, 0, 3); }, pal('#3f7d4e', '#2f5f3a', '#222222'));
  // la bancarella del mercato: banco con la merce, quattro pali e il tendone a righe (vola via intera, e ruzzola)
  MOD.bancarella = [['#e8483c', '#f4f0e6'], ['#2f7fd8', '#f4f0e6'], ['#f2c230', '#f4f0e6'], ['#3fae5a', '#f4f0e6'], ['#f07a28', '#f4f0e6']].map(([a, b], q) => pila(26, 16, 23, M => {
    M.box(2, 23, 3, 12, 7, 8, 3); for (const x of [2, 22]) for (const y of [3, 11]) M.box(x, x + 1, y, y + 1, 0, 6, 4);
    for (let i = 0; i < 5; i++) { M.box(3 + i * 4, 5 + i * 4, 4, 7, 9, 10, 5 + (i + q) % 3); M.box(3 + i * 4, 5 + i * 4, 8, 11, 9, 9, 5 + (i + q + 1) % 3); }
    for (const x of [0, 24]) for (const y of [0, 14]) M.box(x, x + 1, y, y + 1, 0, 19, 4);
    for (let x = 0; x < 26; x++) { const c = Math.floor(x / 3) % 2 ? 1 : 2; M.box(x, x, 0, 15, 20, 21, c); M.box(x, x, 0, 1, 17, 19, c); }
  }, pal(a, b, '#b88a52', '#5d636b', '#e05a2b', '#7fc24a', '#f2d23a')));
  // un pezzo di steccato di legno, per i campi
  MOD.steccato = [['#b08a5a', '#8a6238'], ['#f4f1e8', '#dcd8cc']].map(([a, b]) => pila(20, 2, 10, M => { M.box(0, 19, 0, 0, 3, 4, 1); M.box(0, 19, 0, 0, 7, 8, 1); for (const x of [1, 5, 9, 10, 14, 18]) M.box(x, x, 0, 1, 0, 9, 2); }, pal(a, b)));   // di legno, o bianco davanti alle villette
  // le cose dei giardini: la griglia, il tavolo con le panche, la piscinetta, l'altalena, la cuccia, lo stendino, il tappeto elastico, i bidoni con le ruote, la cassetta delle lettere
  MOD.griglia = pila(7, 7, 10, M => { for (const [x, y] of [[1, 1], [5, 1], [3, 5]]) M.box(x, x, y, y, 0, 4, 1); M.disco(5, 3.2, 1, 3, 3); M.disco(6, 3.4, 2, 3, 3); M.disco(7, 3, 2, 3, 3); M.disco(8, 2, 2, 3, 3); M.set(3, 3, 9, 1); }, pal('#2a2c30', '#b8322a'));
  MOD.tavolo = pila(18, 16, 8, M => { M.box(0, 17, 5, 10, 6, 7, 1); M.box(0, 17, 1, 3, 3, 4, 1); M.box(0, 17, 12, 14, 3, 4, 1); for (const x of [2, 15]) { M.box(x, x, 2, 13, 2, 2, 2); M.box(x, x, 6, 9, 0, 5, 2); M.box(x, x, 2, 2, 0, 2, 2); M.box(x, x, 13, 13, 0, 2, 2); } }, pal('#a8733f', '#7a5230'));
  MOD.piscinetta = pila(22, 22, 4, M => { for (let z = 0; z < 4; z++) M.disco(z, 10.6, 1, 10.5, 10.5); M.disco(3, 9, 2, 10.5, 10.5); M.disco(2, 9, 2, 10.5, 10.5); }, pal('#e86aa8', '#7fd0ee'));
  MOD.altalena = pila(22, 10, 22, M => { for (const x of [1, 20]) for (let z = 0; z < 21; z++) { const d = Math.round(4.5 * (1 - z / 20)); M.set(x, 4 - d + 0, z, 1); M.set(x, 5 + d, z, 1); } M.box(1, 20, 4, 5, 20, 21, 1); for (const x of [6, 15]) { for (let z = 6; z < 20; z++) { M.set(x - 1, 4, z, 2); M.set(x + 1, 4, z, 2); } M.box(x - 2, x + 2, 3, 5, 5, 5, 3); } }, pal('#d8443c', '#2a2c30', '#f2c230'));
  MOD.cuccia = pila(10, 12, 10, M => { M.box(1, 8, 1, 10, 0, 5, 1); M.box(3, 6, 0, 1, 0, 3, 3); for (let z = 6; z < 10; z++) { const d = z - 6; M.box(d, 9 - d, 0, 11, z, z, 2); } }, pal('#b8322a', '#3a3d44', '#1d1a16'));
  MOD.stendino = pila(16, 8, 11, M => { for (const x of [1, 14]) for (let z = 0; z < 10; z++) { M.set(x, Math.round(z * 0.7), z, 1); M.set(x, 7 - Math.round(z * 0.7), z, 1); } M.box(0, 15, 0, 7, 10, 10, 1); for (let k = 0; k < 4; k++) M.box(1 + k * 4, 3 + k * 4, 1 + (k % 2) * 4, 1 + (k % 2) * 4, 5 + (k % 3), 9, 2 + k); }, pal('#cfd3d8', '#e8483c', '#2f7fd8', '#f2c230', '#f4f0e6'));
  MOD.trampolino = pila(24, 24, 7, M => { for (const [x, y] of [[4, 4], [19, 4], [4, 19], [19, 19]]) M.box(x, x, y, y, 0, 4, 3); M.disco(5, 11.6, 1, 11.5, 11.5); M.disco(5, 9.4, 2, 11.5, 11.5); }, pal('#2f6fd8', '#1d1f24', '#8a8e96'));
  MOD.pattumiera = ['#3f7d4e', '#5a6470', '#2f6fb8'].map(c => pila(6, 7, 11, M => { M.box(0, 5, 1, 6, 1, 8, 1); M.box(0, 5, 0, 6, 9, 9, 2); M.box(0, 0, 0, 0, 0, 1, 2); M.box(5, 5, 0, 0, 0, 1, 2); }, pal(c, '#2a2c30')));
  MOD.cassetta = ['#2f6fd8', '#c8362e', '#3a3d44'].map(c => pila(3, 6, 12, M => { M.box(1, 1, 2, 3, 0, 8, 1); M.box(0, 2, 0, 5, 9, 11, 2); M.set(1, 0, 12 - 1, 3); }, pal('#8a6238', c, '#f2c230')));
  // davanti ai negozi: il cavalletto col menù, l'espositore delle cartoline e dei giornali, lo stender coi vestiti, la botte dell'enoteca
  MOD.cavalletto = [['#2a2c30', '#f4f1e8', '#b8322a'], ['#7a5230', '#23262b', '#f4f1e8'], ['#b8322a', '#f4f1e8', '#2a2c30'], ['#1f5c46', '#f2e9c8', '#1f5c46']].map(([a, b, c]) => pila(6, 7, 10, M => { for (let z = 0; z < 10; z++) { const d = Math.round(3 * (1 - z / 9)); for (const y of [3 - d, 3 + d]) { M.box(0, 5, y, y, z, z, z > 1 && z < 9 ? 2 : 1); M.set(0, y, z, 1); M.set(5, y, z, 1); if (z === 4 || z === 6) M.box(1, 3 + (z === 4 ? 1 : 0), y, y, z, z, 3); } } }, pal(a, b, c)));
  MOD.espositore = [['#3b3e44', '#f4f1e8', '#e8483c', '#2f7fd8', '#f2c230'], ['#3b3e44', '#e9e6de', '#c9c6be', '#9aa0a8', '#f4f1e8']].map(c => pila(5, 5, 16, M => { M.box(2, 2, 2, 2, 0, 15, 1); M.disco(0, 2.2, 1, 2, 2); for (let z = 4; z < 15; z += 2) for (const [x, y, k] of [[0, 2, 2], [4, 2, 3], [2, 0, 4], [2, 4, 5], [1, 1, 3], [3, 3, 2], [1, 3, 5], [3, 1, 4]]) M.box(x, x, y, y, z, z + 1, 2 + (k + z) % 4); }, pal(...c)));
  MOD.stender = [['#e8483c', '#2f7fd8', '#f4f0e6', '#f2c230'], ['#2a2c30', '#8a5a9a', '#3fae5a', '#f07a28'], ['#f4f0e6', '#e8a0b8', '#9ad0e8', '#2a2c30']].map(c => pila(15, 5, 15, M => { for (const x of [0, 14]) { M.box(x, x, 2, 2, 0, 14, 1); M.box(x, x, 0, 4, 0, 0, 1); } M.box(0, 14, 2, 2, 14, 14, 1); for (let x = 1; x < 14; x++) { const k = Math.floor((x - 1) / 2) % 4, giu = 4 + (k * 2) % 5; M.box(x, x, 1, 3, giu, 12, 2 + k); M.set(x, 2, 13, 1); } }, pal('#9aa0a8', ...c)));
  MOD.botte = pila(9, 9, 10, M => { const R = [3.2, 3.7, 4.1, 4.3, 4.3, 4.3, 4.1, 3.7, 3.2, 3.2]; for (let z = 0; z < 10; z++) M.disco(z, R[z], z === 1 || z === 7 ? 2 : z === 9 ? 3 : 1, 4, 4); }, pal('#9a6a3a', '#3b3e44', '#c49a62'));
  MOD.cassaFrutta = pila(6, 4, 3, M => { M.box(0, 5, 0, 3, 0, 2, 1); M.box(1, 4, 1, 2, 2, 2, 2); }, pal('#b88a52', '#e05a2b'));
  MOD.balla = pila(13, 13, 12, M => { for (let z = 0; z < 12; z++) for (let y = 0; y < 13; y++) for (let x = 0; x < 13; x++) { const d = Math.hypot(x - 6, z - 5.5); if (d <= 6 && y > 0 && y < 12) M.set(x, y, z, d > 5 ? 1 : (y === 1 || y === 11) ? 2 : 1); } }, pal('#d9b860', '#b8963c'), 1);
  MOD.boa = pila(7, 7, 6, M => { for (let z = 0; z < 6; z++) M.disco(z, z < 4 ? 3.2 : 2, z < 3 ? 1 : 2, 3, 3); }, pal('#e8483c', '#f4f0e6'));
  // le auto degli altri (in sosta e nel traffico): sei sagome, dodici colori. Il MUSO guarda verso le x che crescono (la direzione di marcia).
  // (questi cubetti servono alla mappa disegnata in piano; nel mondo 3D le auto sono costruite a facce da auto_npc.js, con le stesse misure: AUTO_STILI)
  const SAGOME = [   // disegnate col muso a sinistra, poi girate
    { NX: 45, NY: 18, prof: x => x < 9 ? 7 : x < 14 ? 10 : x < 30 ? 12 : x < 34 ? 9 : 7, cab: [12, 31] },        // berlina
    { NX: 39, NY: 17, prof: x => x < 7 ? 7 : x < 11 ? 10 : x < 34 ? 12 : 8, cab: [9, 34] },                        // utilitaria
    { NX: 49, NY: 19, prof: x => x < 6 ? 8 : 18, cab: [3, 44], furgone: true },                                     // furgone
    { NX: 51, NY: 19, prof: x => x < 9 ? 8 : x < 22 ? 14 : 9, cab: [9, 21], pickup: true },                         // pick-up
    { NX: 46, NY: 19, prof: x => x < 9 ? 8 : x < 13 ? 11 : x < 42 ? 14 : 9, cab: [11, 42] },                        // familiare alta
    { NX: 43, NY: 18, prof: x => x < 12 ? 6 : x < 17 ? 9 : x < 29 ? 10 : x < 36 ? 8 : 7, cab: [15, 34] }            // coupé
  ];
  const COL = AUTO_COL;
  MOD.auto = []; MOD.autoM = k => { const tot = SAGOME.length * COL.length; k = ((k | 0) % tot + tot) % tot; if (MOD.auto[k]) return MOD.auto[k];
    const s = Math.floor(k / COL.length), c = k % COL.length, S = SAGOME[s];
    return MOD.auto[k] = (pila(S.NX, S.NY, 19, M => {
      const cy = (S.NY - 1) / 2;
      for (let x = 1; x < S.NX - 1; x++) { const top = S.prof(x), X = S.NX - 1 - x; for (let z = 2; z <= top; z++) for (let y = 0; y < S.NY; y++) {
        const d = Math.abs(y - cy), alto = z > 8, hw = alto ? cy - 1.5 : cy - (x < 3 || x > S.NX - 4 ? 1 : 0);
        if (d > hw) continue; let k = 1;
        if (alto && x >= S.cab[0] && x <= S.cab[1] && !S.furgone) k = (z < top || d > hw - 1.5) && !(x === S.cab[0] + 1 || x === S.cab[1] - 1) ? 2 : 1;
        if (S.furgone && z > 9 && z < 14 && x < 9) k = 2;
        if (S.pickup && x >= 24 && z > 6 && d < hw - 1) continue;
        M.set(X, y, z, k);
      } }
      for (const ax of [Math.round(S.NX * 0.2), Math.round(S.NX * 0.8)]) for (const y of [0, S.NY - 1]) for (let dx = -3; dx <= 3; dx++) for (let z = 0; z <= 5; z++) if (Math.hypot(dx, z - 2.5) <= 3) M.set(ax + dx, y, z, 3);
      for (let y = 2; y < S.NY - 2; y++) { M.set(S.NX - 2, y, 5, Math.abs(y - cy) > cy - 4 ? 4 : 3); M.set(1, y, 6, Math.abs(y - cy) > cy - 4 ? 5 : 3); }   // i fari gialli davanti, i fanali rossi dietro
    }, [null, [...hex(COL[c]), 1.08, 0.74], [56, 78, 108, 1.25, 0.62], [30, 31, 35, 1.1, 0.85], [255, 226, 110, 1, 1], [220, 48, 44, 1, 0.95]]));
  };
  MOD.nAutoColori = COL.length;
  // chiome degli alberi (le fette si alzano in prospettiva), palme, pini, cespugli
  const chioma = (R, seme, cols, prof) => pila(R * 2 + 1, R * 2 + 1, prof.length, M => { const r = rng(seme);
    for (let z = 0; z < prof.length; z++) for (let y = 0; y < M.NY; y++) for (let x = 0; x < M.NX; x++) if (Math.hypot(x - R, y - R) <= R * prof[z] - (r() < 0.22 ? 1.4 : 0)) M.set(x, y, z, z > prof.length * 0.66 ? 3 : z > prof.length * 0.33 ? 2 : 1); },
    [null, [...hex(cols[0]), 1, 0.9], [...hex(cols[1]), 1, 0.9], [...hex(cols[2]), 1, 0.92]], 1);
  MOD.alberi = [chioma(22, 1, ['#2f6a2e', '#3d8034', '#58a046'], [0.55, 0.8, 0.95, 1, 0.97, 0.88, 0.72, 0.5, 0.28]),
    chioma(28, 2, ['#2c6230', '#397a38', '#4f9442'], [0.5, 0.78, 0.94, 1, 0.98, 0.9, 0.76, 0.56, 0.3]),
    chioma(17, 3, ['#3a742f', '#4c8f3a', '#6aac4e'], [0.6, 0.85, 1, 0.96, 0.85, 0.66, 0.4]),
    chioma(20, 4, ['#6a8a2e', '#86a63a', '#a6c050'], [0.55, 0.85, 1, 0.95, 0.8, 0.55, 0.3]),
    chioma(15, 5, ['#5e7a5a', '#768f6e', '#93a888'], [0.7, 0.95, 1, 0.9, 0.7, 0.45])];   // 4: ulivo
  MOD.pini = [0, 1].map(k => pila(31, 31, 12, M => { const r = rng(30 + k); for (let z = 0; z < 12; z++) { const R = 15 * (1 - z / 12) + 1; for (let y = 0; y < 31; y++) for (let x = 0; x < 31; x++) { const d = Math.hypot(x - 15, y - 15); if (d <= R - (r() < 0.25 ? 1.5 : 0) && (z % 3 !== 2 || d < R - 3)) M.set(x, y, z, z > 7 ? 3 : z > 3 ? 2 : 1); } } },
    [null, [30, 76, 46, 1, 0.9], [38, 92, 54, 1, 0.9], [52, 112, 64, 1, 0.92]], 1));
  MOD.palma = pila(41, 41, 6, M => { const fr = 9; for (let i = 0; i < fr; i++) { const a = i / fr * Math.PI * 2 + 0.2; for (let t = 0; t <= 19; t++) { const x = 20 + Math.cos(a) * t, y = 20 + Math.sin(a) * t, z = Math.round(4 - Math.pow(t / 19, 2) * 4 + (t < 5 ? t * 0.3 : 0)); M.set(x, y, clamp(z, 0, 5), t > 15 ? 3 : 2); const w = t < 4 || t > 17 ? 0 : 1.6; M.set(x - Math.sin(a) * w, y + Math.cos(a) * w, clamp(z, 0, 5), 2); M.set(x + Math.sin(a) * w, y - Math.cos(a) * w, clamp(z, 0, 5), 3); } } M.disco(5, 2.2, 1, 20, 20); },
    [null, [120, 92, 50, 1, 0.9], [62, 140, 62, 1.05, 0.9], [92, 168, 72, 1.05, 0.9]], 1);
  MOD.cesp = [0, 1].map(k => pila(13, 13, 5, M => { const r = rng(9 + k); for (let z = 0; z < 5; z++) for (let y = 0; y < 13; y++) for (let x = 0; x < 13; x++) if (Math.hypot(x - 6, y - 6) <= [6, 5.6, 4.6, 3.2, 1.8][z] - (r() < 0.2 ? 1 : 0)) M.set(x, y, z, z > 2 ? 2 : 1); },
    [null, [44, 112, 50, 1, 0.9], [66, 142, 60, 1, 0.92]], 2));
  MOD.fiori = pila(13, 13, 4, M => { const r = rng(12); for (let z = 0; z < 4; z++) for (let y = 0; y < 13; y++) for (let x = 0; x < 13; x++) if (Math.hypot(x - 6, y - 6) <= [6, 5.4, 4.4, 3][z]) M.set(x, y, z, z === 3 || r() < 0.3 ? (r() < 0.5 ? 2 : 3) : 1); }, pal('#4f9a3f', '#e8483c', '#f4d84a'), 2);
  return MOD;
}
// Che cosa sono le cose della mappa. r: raggio per gli urti · come: 'vola' (leggera, vola via), 'spinge' (pesante: si sposta), 'fisso' (non si muove),
// 'abbatti' (sta su finché non la prendi forte), 'nessuno' (si passa attraverso) · m: massa in kg · alto: si disegna in prospettiva
const COSE = {
  cono: { r: 0.32, come: 'vola', m: 4 }, barile: { r: 0.42, come: 'spinge', m: 60 }, bidone: { r: 0.42, come: 'spinge', m: 50 }, gomme: { r: 0.45, come: 'spinge', m: 90 },
  idrante: { r: 0.22, come: 'abbatti', m: 40 }, cestino: { r: 0.24, come: 'vola', m: 8 }, panchina: { r: 0.6, come: 'vola', m: 30 }, cassa: { r: 0.48, come: 'vola', m: 15 },
  bancale: { r: 0.55, come: 'vola', m: 12 }, transenna: { r: 0.7, come: 'vola', m: 10 }, newjersey: { r: 0.9, come: 'spinge', m: 400 }, dissuasore: { r: 0.18, come: 'fisso' },
  ombrellone: { r: 0.3, come: 'vola', m: 5 }, lettino: { r: 0.55, come: 'vola', m: 8 }, masso: { r: 0.62, come: 'fisso' }, cassonetto: { r: 0.85, come: 'spinge', m: 300 },
  cassaFrutta: { r: 0.3, come: 'vola', m: 3 }, boa: { r: 0.3, come: 'nessuno' }, balla: { r: 0.62, come: 'spinge', m: 250 }, auto: { r: 0.95, come: 'spinge', m: 1100, lungo: 1.35 },
  albero: { r: 0.45, come: 'fisso', alto: true }, pino: { r: 0.4, come: 'fisso', alto: true }, palma: { r: 0.3, come: 'fisso', alto: true },
  cesp: { r: 0, come: 'nessuno' }, fiori: { r: 0, come: 'nessuno' },
  tavolino: { r: 0.42, come: 'vola', m: 9 }, sedia: { r: 0.26, come: 'vola', m: 4 }, bici: { r: 0.5, come: 'vola', m: 12 }, posta: { r: 0.22, come: 'abbatti', m: 50 }, fioriera: { r: 0.6, come: 'spinge', m: 160 }, vaso: { r: 0.36, come: 'vola', m: 14 },
  bancarella: { r: 1.05, come: 'vola', m: 45 }, steccato: { r: 0.9, come: 'vola', m: 14 },
  cavalletto: { r: 0.32, come: 'vola', m: 5 }, espositore: { r: 0.28, come: 'vola', m: 8 }, stender: { r: 0.6, come: 'vola', m: 9 }, botte: { r: 0.44, come: 'spinge', m: 70 },
  griglia: { r: 0.35, come: 'vola', m: 9 }, tavolo: { r: 0.9, come: 'vola', m: 28 }, piscinetta: { r: 1.1, come: 'vola', m: 6 }, altalena: { r: 1.1, come: 'vola', m: 22 }, cuccia: { r: 0.6, come: 'vola', m: 18 }, stendino: { r: 0.7, come: 'vola', m: 5 }, trampolino: { r: 1.2, come: 'vola', m: 20 }, pattumiera: { r: 0.35, come: 'vola', m: 9 }, cassetta: { r: 0.2, come: 'vola', m: 4 }, lanterna: { r: 0.1, come: 'abbatti', m: 30, alto: true, palo: true },
  stop: { r: 0.1, come: 'abbatti', m: 20, alto: true, palo: true },
  lampione: { r: 0.14, come: 'abbatti', m: 120, alto: true, palo: true }, semaforo: { r: 0.14, come: 'abbatti', m: 120, alto: true, palo: true },
  cartello: { r: 0.1, come: 'abbatti', m: 20, alto: true, palo: true }, bandiera: { r: 0.12, come: 'fisso', alto: true, palo: true }, manica: { r: 0.12, come: 'fisso', alto: true, palo: true }
};

// ---------- i muri bassi che si vedono ----------
// colore della base (sulla mappa), del fianco e della cima (disegnati sopra, a strati), spessore e altezza in punti (10 cm)
const MURI = {
  nj: { base: '#6f737a', fianco: '#8a8e96', top: '#e6e6e0', tratti: '#d8443c', larg: 8, alt: 8 },
  gomme: { base: '#17181c', fianco: '#24252a', top: '#3a3c44', tratti: '#e6e6e0', larg: 8, alt: 7 },
  guard: { base: '#5d636b', fianco: '#8b9199', top: '#cfd4db', larg: 5, alt: 7 },
  muretto: { base: '#6f6a60', fianco: '#a39c8e', top: '#cfc7b6', larg: 6, alt: 9 },
  pietra: { base: '#5f5a52', fianco: '#8c857a', top: '#aaa294', larg: 7, alt: 8, tratti: '#77705f' },
  ringhiera: { base: '#3c3f45', fianco: '#55585f', top: '#7c8088', larg: 1.5, alt: 10 },
  rete: { base: '#4a4f55', fianco: 'rgba(120,128,136,0.55)', top: '#8b9299', larg: 1.2, alt: 18 },
  siepe: { base: '#2b5a2a', fianco: '#3a7535', top: '#5a9a48', larg: 9, alt: 11 },
  molo: { base: '#55585e', fianco: '#8a8d93', top: '#b7bac0', tratti: '#e8c33a', larg: 9, alt: 6 },
  scoglio: { base: '#5a554c', fianco: '#7a7468', top: '#9c9586', larg: 16, alt: 9 },
  invisibile: null
};

// ---------- la costruzione del mondo ----------
// def(B): la funzione che descrive il mondo, usando i comandi di B. W: lato del mondo in metri.
function nuovoMondo(W, def) {
  const NT = Math.ceil(W / TM);
  const M = { W, NT, ops: [], strade: [], edifici: [], alti: [], muri: [], muriDis: [], cose: [], zone: [], corde: [], bersagli: [], luoghi: [], scritte: [], partenze: [],
    partenza: { x: W / 2, y: W / 2, a: 0 }, cache: new Map(), masc: new Map(), segni: new Map(), tick: 0, fatti: 0, ombraSole: [0.3, 0.44] };
  const OCC = new Uint8Array(W * W);   // un metro per casella: 1 strada, 2 edificio, 4 acqua, 8 cosa o albero, 16 riservato, 32 bosco o roccia
  const op = (z, b, f) => { M.ops.push({ z, b, f, i: M.ops.length }); };
  const occPoli = (p, flag) => {   // riempie un poligono nella griglia di occupazione (a righe)
    const b = scatola(p), y0 = clamp(Math.floor(b[1]), 0, W - 1), y1 = clamp(Math.ceil(b[3]), 0, W - 1);
    for (let y = y0; y <= y1; y++) { const yc = y + 0.5, xs = [];
      for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const a = p[i], c = p[j]; if ((a[1] > yc) !== (c[1] > yc)) xs.push(a[0] + (c[0] - a[0]) * (yc - a[1]) / (c[1] - a[1])); }
      xs.sort((a, b) => a - b);
      for (let k = 0; k + 1 < xs.length; k += 2) { const xa = clamp(Math.round(xs[k]), 0, W), xb = clamp(Math.round(xs[k + 1]), 0, W); for (let x = xa; x < xb; x++) OCC[y * W + x] |= flag; } }
  };
  const occDisco = (cx, cy, r, flag) => { const x0 = clamp(Math.floor(cx - r), 0, W - 1), x1 = clamp(Math.ceil(cx + r), 0, W - 1), y0 = clamp(Math.floor(cy - r), 0, W - 1), y1 = clamp(Math.ceil(cy + r), 0, W - 1);
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if ((x + 0.5 - cx) ** 2 + (y + 0.5 - cy) ** 2 <= r * r) OCC[y * W + x] |= flag; };
  const occLinea = (p, r, flag) => { for (let i = 0; i < p.length; i++) { occDisco(p[i][0], p[i][1], r, flag); if (i) { const a = p[i - 1], b = p[i], d = Math.hypot(b[0] - a[0], b[1] - a[1]); for (let t = 0.8; t < d; t += 0.8) occDisco(a[0] + (b[0] - a[0]) * t / d, a[1] + (b[1] - a[1]) * t / d, r, flag); } } };
  const libero = (p, mask) => {   // nessuna casella del poligono (o del cerchio [x, y, r]) ha uno dei segni dati?
    if (p.length === 3 && typeof p[0] === 'number') { const [cx, cy, r] = p, x0 = Math.floor(cx - r), x1 = Math.ceil(cx + r), y0 = Math.floor(cy - r), y1 = Math.ceil(cy + r);
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { if (x < 0 || y < 0 || x >= W || y >= W) return false; if ((x + 0.5 - cx) ** 2 + (y + 0.5 - cy) ** 2 <= r * r && (OCC[y * W + x] & mask)) return false; } return true; }
    const b = scatola(p); for (let y = Math.floor(b[1]); y <= Math.ceil(b[3]); y++) for (let x = Math.floor(b[0]); x <= Math.ceil(b[2]); x++) {
      if (x < 0 || y < 0 || x >= W || y >= W) return false; if ((OCC[y * W + x] & mask) && dentro(x + 0.5, y + 0.5, p)) return false; }
    return true;
  };

  const B = {
    W, M, OCC, rng, liscia, ricampiona, tartaruga, linea, puntoA, scosta, pezzo, rett, tondo, arrotondato, rettAngoli, dentro, contorno, stile, scatola, orario, areaS, fbm, rumore, hash, clamp, lerp, angd, mescola, tono, distSeg,
    occPoli, occDisco, occLinea, libero,
    occ: (x, y) => x < 0 || y < 0 || x >= W || y >= W ? 255 : OCC[Math.floor(y) * W + Math.floor(x)],
    op,
    // un'area piena di un fondo
    poli(p, st, z = 3, ang) { const pp = via(p, true), b = scatola(p, 0.5); op(z, b, (g, m) => { g.fillStyle = stile(g, m, st, ang); g.fill(pp); }); },
    // una fascia lungo una linea (larga larg metri)
    fascia(p, larg, st, z = 4, chiuso = false, cap = 'round', ang) { const pp = contorno(p, larg, chiuso, cap), b = scatola(p, larg / 2 + 0.5);
      op(z, b, (g, m) => { g.fillStyle = stile(g, m, st, ang); g.fill(pp, chiuso ? 'evenodd' : 'nonzero'); }); },
    cerchio(x, y, r, st, z = 3) { op(z, [x - r - 0.5, y - r - 0.5, x + r + 0.5, y + r + 0.5], (g, m) => { g.fillStyle = stile(g, m, st); g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }); },
    // un disegno che sta solo sulla mappa che si vede (righe, macchie, ombre); fc, se c'è, lo disegna anche sulla carta
    segno(z, b, f, fc) { op(z, b, (g, m) => { if (m === 0) f(g); else if (m === 2 && fc) fc(g); }); },
    // un'opera completa: f(g, m) disegna anche la maschera
    opera(z, b, f) { op(z, b, f); },
    muro(p, tipo = 'invisibile', chiuso = false) {
      const n = p.length; for (let i = 0; i < (chiuso ? n : n - 1); i++) { const a = p[i], b = p[(i + 1) % n]; if (Math.hypot(b[0] - a[0], b[1] - a[1]) > 0.01) M.muri.push({ ax: a[0], ay: a[1], bx: b[0], by: b[1], tipo }); }
      const S = MURI[tipo]; if (!S) return;
      M.muriDis.push({ p: chiuso ? p.concat([p[0]]) : p, tipo });
      const pp = via(p, chiuso), bb = scatola(p, 2);
      op(9, bb, (g, m) => { if (m === 1) return; g.lineJoin = 'round'; g.lineCap = 'round';
        if (m === 2) { g.strokeStyle = S.base; g.lineWidth = Math.max(1.5, S.larg / PXM); g.stroke(pp); return; }
        g.save(); g.translate(0.4, 0.55); g.strokeStyle = 'rgba(0,0,0,0.28)'; g.lineWidth = S.larg / PXM + 0.4; g.stroke(pp); g.restore(); g.strokeStyle = S.base; g.lineWidth = S.larg / PXM; g.stroke(pp); });
    },
    cosa(t, x, y, extra) {
      const C = COSE[t]; if (!C) throw new Error('cosa sconosciuta: ' + t);
      const o = Object.assign({ t, x, y, a: 0, vx: 0, vy: 0, w: 0, x0: x, y0: y, a0: 0, C }, extra); o.a0 = o.a; o.r = o.r || C.r; o.come = C.come; o.m = C.m || 0;
      if (C.alto) M.alti.push(o); else M.cose.push(o);
      if (C.come !== 'nessuno' && o.r > 0) occDisco(x, y, Math.max(0.6, o.r + 0.3), 8);
      // l'ombra delle chiome sulla mappa
      if (t === 'albero' || t === 'pino' || t === 'palma') { const r = o.raggio || (o.s || 1) * (t === 'palma' ? 1.9 : t === 'pino' ? 1.5 : [2.2, 2.8, 1.7, 2.0, 1.45][o.k || 0]), [ox, oy] = M.ombraSole, h = o.h || (t === 'palma' ? 7 : t === 'pino' ? 6 : 5);
        op(9.5, [x - r - 1, y - r - 1, x + r + h * 0.7 + 1, y + r + h * 0.9 + 1], (g, m) => { if (m) return; g.fillStyle = 'rgba(10,30,10,0.26)'; g.beginPath(); g.ellipse(x + ox * h * 0.8, y + oy * h * 0.8, r * 1.05, r * 0.95, 0, 0, 7); g.fill(); g.fillStyle = 'rgba(10,30,10,0.18)'; g.beginPath(); g.ellipse(x + ox * h * 0.4, y + oy * h * 0.4, r * 0.4, r * 0.4, 0, 0, 7); g.fill(); }); }
      if (t === 'auto') op(9.5, [x - 3, y - 3, x + 3, y + 3], (g, m) => { if (m) return; g.save(); g.translate(x + 0.35, y + 0.45); g.rotate(o.a); g.fillStyle = 'rgba(0,0,0,0.3)'; g.fillRect(-2.25, -1, 4.5, 2); g.restore(); });
      return o;
    },
    // un edificio: un poligono di base (in metri), alto h; parti in più (tetti, torrette...) con B.parte
    edificio(p, h, st, extra) {
      p = orario(p.map(q => [q[0], q[1]]));
      const e = Object.assign({ parti: [], bb: scatola(p), cx: 0, cy: 0 }, extra); e.cx = (e.bb[0] + e.bb[2]) / 2; e.cy = (e.bb[1] + e.bb[3]) / 2;
      B.parte(e, p, 0, h, st, extra && extra.tetto);
      if (!(extra && extra.senzaMuri)) B.muro(p, 'invisibile', true);
      occPoli(p, 2);
      // l'ombra sul terreno
      if (!(extra && extra.senzaOmbra)) B.ombra(p, 0, h);
      M.edifici.push(e); return e;
    },
    parte(e, p, z0, z1, st, tetto) {   // un prisma (o una parte sospesa, se z0 > 0) dell'edificio
      p = orario(p.map(q => [q[0], q[1]]));
      const n = p.length, lati = [];
      for (let i = 0; i < n; i++) { const a = p[i], b = p[(i + 1) % n], dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1e-6; lati.push({ ax: a[0], ay: a[1], bx: b[0], by: b[1], nx: dy / L, ny: -dx / L, L }); }
      const P = { p, z0, z1, st: Object.assign({}, st), tetto: tetto || st.tetto || 'piano', lati, bb: scatola(p) };
      // le finestre: colonne lungo ogni lato, piani in altezza
      const F = P.st.fin;
      if (F && F !== 'nessuna') {
        const passo = P.st.passoF || (F === 'casa' ? 3.4 : F === 'nastro' ? 6 : F === 'vetrata' ? 1.6 : 3), larg = P.st.largF || (F === 'casa' ? 1.2 : F === 'nastro' ? 4.6 : 1.4);
        for (const l of lati) { l.col = []; const k = Math.floor((l.L - 1) / passo); if (k < 1 || F === 'vetrata') continue; const m0 = (l.L - k * passo) / 2;
          for (let i = 0; i < k; i++) { const c = m0 + (i + 0.5) * passo; l.col.push([(c - larg / 2) / l.L, (c + larg / 2) / l.L]); } }
        const piano = P.st.piano || 3.2, primo = P.st.primo !== undefined ? P.st.primo : z0 + (F === 'casa' ? 0.9 : 1), alto = P.st.altoF || (F === 'nastro' ? 1.4 : F === 'casa' ? 1.3 : 1.6);
        P.piani = []; if (F === 'nastro') P.piani.push([z1 - 2.6, z1 - 2.6 + alto]); else for (let z = primo; z + alto <= z1 - 0.4; z += piano) P.piani.push([z, z + alto]);
      }
      e.parti.push(P); if (z0 <= 0.01 && e.parti.length > 1 && !(st.senzaMuri)) B.muro(p, 'invisibile', true);
      return P;
    },
    ombra(p, z0, z1, alfa = 0.24) {   // l'ombra di un prisma sul terreno, col sole a nord-ovest
      const [ox, oy] = M.ombraSole, sx = ox * z1, sy = oy * z1, s0x = ox * z0, s0y = oy * z0, n = p.length, pp = new Path2D();
      for (let i = 0; i < n; i++) { const a = p[i], b = p[(i + 1) % n]; const q = [[a[0] + s0x, a[1] + s0y], [b[0] + s0x, b[1] + s0y], [b[0] + sx, b[1] + sy], [a[0] + sx, a[1] + sy]]; if (areaS(q) < 0) q.reverse(); q.forEach((v, j) => j ? pp.lineTo(v[0], v[1]) : pp.moveTo(v[0], v[1])); pp.closePath(); }
      const top = p.map(v => [v[0] + sx, v[1] + sy]); orario(top).forEach((v, j) => j ? pp.lineTo(v[0], v[1]) : pp.moveTo(v[0], v[1])); pp.closePath();
      if (z0 > 0.01) { const bot = p.map(v => [v[0] + s0x, v[1] + s0y]); orario(bot).forEach((v, j) => j ? pp.lineTo(v[0], v[1]) : pp.moveTo(v[0], v[1])); pp.closePath(); }
      const b = scatola(p.concat(p.map(v => [v[0] + sx, v[1] + sy])), 1);
      op(9.6, b, (g, m) => { if (m === 0) { g.fillStyle = 'rgba(14,18,30,' + alfa + ')'; g.fill(pp, 'nonzero'); } });
    },
    zona(p) { M.zone.push(p); const pp = via(p, true); op(7.5, scatola(p, 1), (g, m) => { if (m === 1) { g.fillStyle = MCOL[5]; g.fill(pp); return; } if (m === 2) return; g.fillStyle = 'rgba(255,210,63,0.17)'; g.fill(pp); g.strokeStyle = 'rgba(255,214,80,0.85)'; g.lineWidth = 0.22; g.setLineDash([1.6, 1.1]); g.stroke(pp); g.setLineDash([]); }); },
    corda(x, y) { M.corde.push({ x, y, t: -9 }); B.cosa('cono', x, y); op(7.5, [x - 4, y - 4, x + 4, y + 4], (g, m) => { if (m) return; g.strokeStyle = 'rgba(255,214,80,0.8)'; g.lineWidth = 0.2; g.setLineDash([0.9, 0.7]); g.beginPath(); g.arc(x, y, 3.2, 0, 7); g.stroke(); g.setLineDash([]); }); },
    bersaglio(x, y, r) { M.bersagli.push({ x, y, r, t: -9 }); op(7.5, [x - r - 1, y - r - 1, x + r + 1, y + r + 1], (g, m) => { if (m) return; g.strokeStyle = 'rgba(255,214,80,0.85)'; g.lineWidth = 0.3; g.beginPath(); g.arc(x, y, r, 0, 7); g.stroke(); g.lineWidth = 0.18; g.beginPath(); g.arc(x, y, r * 0.55, 0, 7); g.stroke(); g.fillStyle = 'rgba(255,214,80,0.85)'; g.beginPath(); g.arc(x, y, 0.5, 0, 7); g.fill(); }); },
    luogo(nome, p, extra) { const l = Object.assign({ nome, p, bb: scatola(p) }, extra); M.luoghi.push(l); return l; },
    scritta(t, x, y, liv = 1) { M.scritte.push({ t, x, y, liv }); },
    partenzaIn(nome, x, y, a) { M.partenze.push({ nome, x, y, a }); }
  };
  B.strada = o => strada(B, M, o);
  const dopo = []; B.dopo = f => dopo.push(f);   // cose da fare dopo aver chiuso le strade (quando si sanno gli incroci)
  B.liberi = (R, s0, s1) => intervalliLiberi(R, s0, s1);
  B.botteghe = r => botteghe(B, M, r); B.versoStrada = (x, y, nx, ny, rc) => versoStrada(M, x, y, nx, ny, rc);
  def(B);
  chiudiStrade(B, M);
  for (const f of dopo) f();
  // le opere in ogni riquadro, in ordine di strato
  M.opsRiq = Array.from({ length: NT * NT }, () => []);
  for (const o of M.ops) { const tx0 = clamp(Math.floor(o.b[0] / TM), 0, NT - 1), tx1 = clamp(Math.floor(o.b[2] / TM), 0, NT - 1), ty0 = clamp(Math.floor(o.b[1] / TM), 0, NT - 1), ty1 = clamp(Math.floor(o.b[3] / TM), 0, NT - 1);
    for (let ty = ty0; ty <= ty1; ty++) for (let tx = tx0; tx <= tx1; tx++) M.opsRiq[ty * NT + tx].push(o); }
  for (const l of M.opsRiq) l.sort((a, b) => a.z - b.z || a.i - b.i);
  // i muri in una griglia a caselle di 8 metri
  const CG = 8, gn = Math.ceil(W / CG); M.CG = CG; M.gn = gn; M.griglia = new Array(gn * gn);
  M.muri.forEach((s, i) => { s.dx = s.bx - s.ax; s.dy = s.by - s.ay; s.l2 = s.dx * s.dx + s.dy * s.dy || 1e-9;
    const cx0 = clamp(Math.floor((Math.min(s.ax, s.bx) - 4.5) / CG), 0, gn - 1), cx1 = clamp(Math.floor((Math.max(s.ax, s.bx) + 4.5) / CG), 0, gn - 1), cy0 = clamp(Math.floor((Math.min(s.ay, s.by) - 4.5) / CG), 0, gn - 1), cy1 = clamp(Math.floor((Math.max(s.ay, s.by) + 4.5) / CG), 0, gn - 1);
    for (let cy = cy0; cy <= cy1; cy++) for (let cx = cx0; cx <= cx1; cx++) (M.griglia[cy * gn + cx] = M.griglia[cy * gn + cx] || []).push(i); });
  // i muri che si vedono, a pezzi di 64 metri (si disegnano solo quelli vicini)
  const CD = 64, dn = Math.ceil(W / CD); M.CD = CD; M.dn = dn; M.disMuri = new Map();
  for (const w of M.muriDis) for (let i = 0; i + 1 < w.p.length; i++) { const a = w.p[i], b = w.p[i + 1], k = clamp(Math.floor((a[1] + b[1]) / 2 / CD), 0, dn - 1) * dn + clamp(Math.floor((a[0] + b[0]) / 2 / CD), 0, dn - 1);
    let ch = M.disMuri.get(k); if (!ch) M.disMuri.set(k, ch = {}); const pp = ch[w.tipo] || (ch[w.tipo] = new Path2D()); pp.moveTo(a[0] * PXM, a[1] * PXM); pp.lineTo(b[0] * PXM, b[1] * PXM); }
  // cose, alberi ed edifici in griglie, per trovare in fretta quelli vicini
  const CO = 16, on = Math.ceil(W / CO); M.CO = CO; M.on = on;
  M.cose.forEach((o, i) => { o.id = i; }); M.grigliaCose = null; rifaiGrigliaCose(M);
  const CA = 32, an = Math.ceil(W / CA); M.CA = CA; M.an = an; M.grigliaAlti = Array.from({ length: an * an }, () => []);
  M.alti.forEach(o => { M.grigliaAlti[clamp(Math.floor(o.y / CA), 0, an - 1) * an + clamp(Math.floor(o.x / CA), 0, an - 1)].push(o); });
  const CE = 64, en = Math.ceil(W / CE); M.CE = CE; M.en = en; M.grigliaEd = Array.from({ length: en * en }, () => []);
  M.edifici.forEach((e, i) => { e.id = i; for (const P of e.parti) { const b = P.bb; e.bb = [Math.min(e.bb[0], b[0]), Math.min(e.bb[1], b[1]), Math.max(e.bb[2], b[2]), Math.max(e.bb[3], b[3])]; }
    for (let cy = clamp(Math.floor(e.bb[1] / CE), 0, en - 1); cy <= clamp(Math.floor(e.bb[3] / CE), 0, en - 1); cy++) for (let cx = clamp(Math.floor(e.bb[0] / CE), 0, en - 1); cx <= clamp(Math.floor(e.bb[2] / CE), 0, en - 1); cx++) M.grigliaEd[cy * en + cx].push(e); });
  M.OCC = OCC;
  return M;
}
function rifaiGrigliaCose(M) {   // le cose si spostano: la griglia si rifà quando serve (è veloce)
  const on = M.on, CO = M.CO, g = M.grigliaCose || (M.grigliaCose = Array.from({ length: on * on }, () => []));
  for (const l of g) l.length = 0;
  for (const o of M.cose) { o.cel = clamp(Math.floor(o.y / CO), 0, on - 1) * on + clamp(Math.floor(o.x / CO), 0, on - 1); g[o.cel].push(o); }
}
function spostaCosa(M, o) { const c = clamp(Math.floor(o.y / M.CO), 0, M.on - 1) * M.on + clamp(Math.floor(o.x / M.CO), 0, M.on - 1); if (c === o.cel) return; const l = M.grigliaCose[o.cel], i = l.indexOf(o); if (i >= 0) l.splice(i, 1); M.grigliaCose[c].push(o); o.cel = c; }
function coseVicine(M, x, y, r, out = []) {
  out.length = 0; const CO = M.CO, on = M.on;
  for (let cy = clamp(Math.floor((y - r) / CO), 0, on - 1); cy <= clamp(Math.floor((y + r) / CO), 0, on - 1); cy++) for (let cx = clamp(Math.floor((x - r) / CO), 0, on - 1); cx <= clamp(Math.floor((x + r) / CO), 0, on - 1); cx++)
    for (const o of M.grigliaCose[cy * on + cx]) if ((o.x - x) ** 2 + (o.y - y) ** 2 <= (r + o.r) ** 2) out.push(o);
  for (const o of altiVicini(M, x, y, r)) if (o.r > 0 && !o.giu) out.push(o);
  return out;
}
const AV = [];
function altiVicini(M, x, y, r) { AV.length = 0; const CA = M.CA, an = M.an;
  for (let cy = clamp(Math.floor((y - r) / CA), 0, an - 1); cy <= clamp(Math.floor((y + r) / CA), 0, an - 1); cy++) for (let cx = clamp(Math.floor((x - r) / CA), 0, an - 1); cx <= clamp(Math.floor((x + r) / CA), 0, an - 1); cx++)
    for (const o of M.grigliaAlti[cy * an + cx]) if ((o.x - x) ** 2 + (o.y - y) ** 2 <= (r + o.r) ** 2) AV.push(o);
  return AV; }

// ---------- le strade ----------
// o: { p (punti già fitti) oppure via (punti da lisciare) oppure tart: [x, y, h, segmenti]; chiusa; tipo; larg; marc (marciapiede per lato);
//      fondo ('asfalto', 'asfaltoV', 'pave', 'sterrato'...); righe ('tratteggio', 'continua', 'doppia', 'corsie', 'nessuna'); bordi (righe ai lati);
//      guard: [sinistra, destra] (guardrail, 'guard' o un altro tipo di muro); spalla (banchina di ghiaia, metri); nome; alberi; lampioni }
const TIPI_STRADA = {
  strada: { larg: 9, marc: 2.8, righe: 'tratteggio', fondo: 'asfalto' },
  viale: { larg: 15, marc: 3.5, righe: 'corsie', fondo: 'asfalto' },
  litoranea: { larg: 10, marc: 0, righe: 'tratteggio', bordi: true, spalla: 1.6, fondo: 'asfalto' },
  passo: { larg: 8, marc: 0, righe: 'continua', bordi: true, spalla: 1.2, fondo: 'asfaltoV' },
  vicolo: { larg: 6.5, marc: 0, righe: 'scolo', fondo: 'lastre', orlo: 0.9 },
  sterrato: { larg: 6, marc: 0, righe: 'nessuna', fondo: 'sterrato', molle: true },
  servizio: { larg: 8, marc: 0, righe: 'nessuna', fondo: 'asfaltoV', spalla: 1 },
  rotonda: { larg: 11, marc: 3, righe: 'nessuna', fondo: 'asfalto' }
};
function strada(B, M, o) {
  const T0 = TIPI_STRADA[o.tipo || 'strada']; o = Object.assign({}, T0, o);
  let p = o.p ? o.p.map(q => [q[0], q[1]]) : o.via ? liscia(o.via, !!o.chiusa, 1.5) : o.tart ? tartaruga(o.tart[0], o.tart[1], o.tart[2], o.tart[3], 1.5) : null;
  if (!o.p && !o.via) p = ricampiona(p, 1.5, !!o.chiusa);
  const R = Object.assign(o, { Ln: linea(p, !!o.chiusa), tagli: [], strisce: [], stop: [], id: M.strade.length });
  R.hw = R.larg / 2;
  B.occLinea(p, R.hw + (R.marc || 0) + 0.5, 1);
  M.strade.push(R); return R;
}
// Dopo aver messo tutte le strade: si trovano gli incroci (dove una strada finisce su un'altra, o dove due si tagliano), si tolgono le righe lì,
// si mettono le strisce pedonali, e si disegnano le strade a strati: marciapiedi, cordoli, asfalto, righe, segni.
function chiudiStrade(B, M) {
  const S = M.strade, CS = 24, sn = Math.ceil(M.W / CS), grid = new Map();
  const add = (k, v) => { let l = grid.get(k); if (!l) grid.set(k, l = []); l.push(v); };
  S.forEach(R => { const p = R.Ln.p, n = p.length; for (let i = 0; i < (R.chiusa ? n : n - 1); i++) { const a = p[i], b = p[(i + 1) % n];
    const cx0 = Math.floor(Math.min(a[0], b[0]) / CS), cx1 = Math.floor(Math.max(a[0], b[0]) / CS), cy0 = Math.floor(Math.min(a[1], b[1]) / CS), cy1 = Math.floor(Math.max(a[1], b[1]) / CS);
    for (let cy = cy0; cy <= cy1; cy++) for (let cx = cx0; cx <= cx1; cx++) add(cy * sn + cx, [R.id, i]); } });
  const vicino = (R, x, y) => {   // il punto della strada R più vicino a (x, y): distanza e lunghezza progressiva
    const p = R.Ln.p, n = p.length; let best = 1e9, bs = 0;
    for (let i = 0; i < (R.chiusa ? n : n - 1); i++) { const a = p[i], b = p[(i + 1) % n], dx = b[0] - a[0], dy = b[1] - a[1], l2 = dx * dx + dy * dy || 1e-9; let t = ((x - a[0]) * dx + (y - a[1]) * dy) / l2; t = clamp(t, 0, 1);
      const d = Math.hypot(x - a[0] - dx * t, y - a[1] - dy * t); if (d < best) { best = d; bs = R.Ln.s[i] + t * Math.sqrt(l2); } }
    return { d: best, s: bs };
  };
  M.incroci = [];
  // 1) le strade che finiscono su un'altra
  for (const R of S) { if (R.chiusa) continue;
    for (const fine of [0, 1]) {
      const q = fine ? R.Ln.p[R.Ln.n - 1] : R.Ln.p[0], cand = new Set();
      for (let cy = Math.floor((q[1] - 20) / CS); cy <= Math.floor((q[1] + 20) / CS); cy++) for (let cx = Math.floor((q[0] - 20) / CS); cx <= Math.floor((q[0] + 20) / CS); cx++) for (const [id] of grid.get(cy * sn + cx) || []) if (id !== R.id) cand.add(id);
      let bestR = null, bestV = null;
      for (const id of cand) { const Q = S[id], v = vicino(Q, q[0], q[1]); if (v.d < Q.hw + 1.2 && (!bestV || v.d < bestV.d)) { bestR = Q; bestV = v; } }
      if (!bestR) continue;
      const Q = bestR, hq = puntoA(Q.Ln, bestV.s).h, hr = fine ? R.Ln.h[R.Ln.n - 1] : R.Ln.h[0];
      const sullaFine = !Q.chiusa && (bestV.s < 4 || bestV.s > Q.Ln.L - 4);
      if (sullaFine && Math.abs(Math.sin(hq - hr)) < 0.5) { R['segue' + fine] = Q.id; continue; }   // una strada che continua nell'altra: niente incrocio
      const tR = Q.hw + (Q.marc || 0) * 0.3 + 2.2, tQ = R.hw + 2.6;
      R.tagli.push(fine ? [R.Ln.L - tR - 2, R.Ln.L + 1] : [-1, tR + 2]);
      if (R.marc && Q.marc) { R.strisce.push(fine ? R.Ln.L - tR + 0.5 : tR - 0.5); R.stop.push(fine ? [R.Ln.L - tR + 0.5, 1] : [tR - 0.5, -1]); }
      Q.tagli.push([bestV.s - tQ, bestV.s + tQ]);
      M.incroci.push({ x: q[0], y: q[1], r: Math.max(R.hw, Q.hw) * 0.8 + 1.4, a: R, b: Q, urb: !!(R.marc && Q.marc) });
    }
  }
  // 2) le strade che si tagliano
  const visti = new Set();
  for (const [k, l] of grid) for (let i = 0; i < l.length; i++) for (let j = i + 1; j < l.length; j++) {
    const [ra, ia] = l[i], [rb, ib] = l[j]; if (ra === rb) continue;
    const A = S[ra], Bq = S[rb], pa = A.Ln.p, pb = Bq.Ln.p, X = incrocio(pa[ia], pa[(ia + 1) % pa.length], pb[ib], pb[(ib + 1) % pb.length]); if (!X) continue;
    const key = Math.min(ra, rb) + ':' + Math.max(ra, rb) + ':' + Math.round(X.x / 6) + ':' + Math.round(X.y / 6); if (visti.has(key)) continue; visti.add(key);
    const sa = A.Ln.s[ia] + X.t * Math.hypot(pa[(ia + 1) % pa.length][0] - pa[ia][0], pa[(ia + 1) % pa.length][1] - pa[ia][1]), sb = Bq.Ln.s[ib] + X.u * Math.hypot(pb[(ib + 1) % pb.length][0] - pb[ib][0], pb[(ib + 1) % pb.length][1] - pb[ib][1]);
    if ((!A.chiusa && (sa < 3 || sa > A.Ln.L - 3)) || (!Bq.chiusa && (sb < 3 || sb > Bq.Ln.L - 3))) continue;   // già preso come fine su strada
    const ang = Math.abs(Math.sin(puntoA(A.Ln, sa).h - puntoA(Bq.Ln, sb).h)) || 0.3, ta = (Bq.hw + (Bq.marc || 0) * 0.3) / ang + 2.2, tb = (A.hw + (A.marc || 0) * 0.3) / ang + 2.2;
    A.tagli.push([sa - ta - 1.5, sa + ta + 1.5]); Bq.tagli.push([sb - tb - 1.5, sb + tb + 1.5]);
    if (A.marc && Bq.marc) { A.strisce.push(sa - ta + 0.6, sa + ta - 0.6); Bq.strisce.push(sb - tb + 0.6, sb + tb - 0.6); A.stop.push([sa - ta + 0.6, 1], [sa + ta - 0.6, -1]); Bq.stop.push([sb - tb + 0.6, 1], [sb + tb - 0.6, -1]); }
    M.incroci.push({ x: X.x, y: X.y, r: Math.max(A.hw, Bq.hw) * 0.8 + 1.4, a: A, b: Bq, urb: !!(A.marc && Bq.marc) });
  }
  // 3) il disegno, a strati
  for (const R of S) disegnaStrada(B, M, R);
  for (const X of M.incroci) {   // gli angoli degli incroci, arrotondati
    const f = X.a.fondo === X.b.fondo ? X.a.fondo : 'asfalto', r = X.r;
    if (X.urb) B.opera(5, [X.x - r - 1, X.y - r - 1, X.x + r + 1, X.y + r + 1], (g, m) => { g.strokeStyle = stile(g, m, 'bordo'); g.lineWidth = 0.5; g.beginPath(); g.arc(X.x, X.y, r + 0.2, 0, 7); g.stroke(); });
    if (X.a.marc || X.b.marc) B.cerchio(X.x, X.y, r, f, 6);
  }
}
// Quanto dista una strada dal punto (x, y), guardando nel verso (nx, ny): [fino al bordo del marciapiede, fino alla carreggiata]; 99 se lì davanti non ce n'è.
// (le strade si campionano ogni due metri, una volta sola: va chiamata quando sono tutte al loro posto)
function versoStrada(M, x, y, nx, ny, rc = 1) {
  let G = M.gStr; if (!G) { G = M.gStr = new Map(); for (const R of M.strade) { if (R.hw < 2.2) continue; for (let s = 0; s <= R.Ln.L; s += 2) { const q = puntoA(R.Ln, s), k = Math.floor(q.x / 24) + ',' + Math.floor(q.y / 24); let l = G.get(k); if (!l) G.set(k, l = []); l.push(q.x, q.y, R.hw, R.marc || 0); } } }
  let d = 99, dc = 99; const gx = Math.floor(x / 24), gy = Math.floor(y / 24);
  for (let j = gy - rc; j <= gy + rc; j++) for (let i = gx - rc; i <= gx + rc; i++) { const l = G.get(i + ',' + j); if (!l) continue;
    for (let q = 0; q < l.length; q += 4) { const dx = l[q] - x, dy = l[q + 1] - y, av = dx * nx + dy * ny; if (av <= 0) continue; const D = Math.hypot(dx, dy); if (av < D * 0.6) continue; if (D - l[q + 2] < dc) { dc = D - l[q + 2]; d = dc - l[q + 3]; } } }
  return [d, dc]; }
// il lato di una parte di edificio che guarda meglio verso un punto
function latoVerso(P, pt) { let b = -2, k = -1; P.lati.forEach((l, i) => { const dx = pt[0] - (l.ax + l.bx) / 2, dy = pt[1] - (l.ay + l.by) / 2, c = (dx * l.nx + dy * l.ny) / (Math.hypot(dx, dy) || 1); if (c > b) { b = c; k = i; } }); return k; }
// Le botteghe: al piano terra dei palazzi coi negozi, sui lati che danno sulla strada, una fila di negozi (l.neg). Ognuno ha il suo nome (per l'insegna), la sua tenda,
// e davanti la sua roba: i tavolini del bar, le cassette del fruttivendolo, i vasi del fiorista, le bici, i vestiti... tutta roba che vola via.
const NEGOZI = [['BAR', 'bar'], ['CAFFÈ', 'bar'], ['PIZZERIA', 'tavoli'], ['GELATERIA', 'bar'], ['FARMACIA', ''], ['TABACCHI', ''], ['PANIFICIO', 'vasi'], ['MACELLERIA', ''], ['FRUTTA E VERDURA', 'frutta'], ['PESCHERIA', 'casse'], ['LIBRERIA', 'espositore'], ['FERRAMENTA', 'attrezzi'],
  ['FIORISTA', 'fiori'], ['OTTICA', ''], ['BARBIERE', ''], ['PARRUCCHIERE', ''], ['EDICOLA', 'espositore'], ['ALIMENTARI', 'frutta'], ['TRATTORIA', 'tavoli'], ['OSTERIA', 'tavoli'], ['RISTORANTE', 'tavoli'], ['PASTICCERIA', 'bar'], ['ENOTECA', 'botti'], ['MODA', 'stender'],
  ['SCARPE', 'stender'], ['GIOCATTOLI', ''], ['BICICLETTE', 'bici'], ['MOTO', 'bici'], ['RICAMBI', 'gomme'], ['LAVANDERIA', ''], ['BANCA', ''], ['POSTA', 'posta'], ['HOTEL', 'vasi'], ['CINEMA', 'cavalletto'], ['PALESTRA', ''], ['MERCATINO', 'casse'],
  ['OFFICINA', 'gomme'], ['GOMMISTA', 'gomme'], ['NOLEGGIO', 'bici'], ['PIADINERIA', 'bar'], ['ROSTICCERIA', ''], ['PUB', 'tavoli'], ['FOTO', 'cavalletto'], ['TELEFONI', ''], ['MUSICA', 'cavalletto'], ['DISCHI', 'casse'], ['ANTIQUARIO', 'casse'], ['GIOIELLI', ''],
  ['OROLOGI', ''], ['ERBORISTERIA', 'vasi'], ['SARTORIA', 'stender'], ['CALZOLAIO', ''], ['CARTOLERIA', 'espositore'], ['PROFUMERIA', 'vasi'], ['FORNO', ''], ['LATTERIA', ''], ['SALUMERIA', ''], ['VINI', 'botti'], ['TÈ E CAFFÈ', 'bar'], ['GALLERIA', 'cavalletto']];
function botteghe(B, M, r) {
  const ultimi = [], tra = (a, b) => a + (b - a) * r(); let quante = 0;
  for (const e of M.edifici) for (const P of e.parti) { const st = P.st; if (!st.negozi || P.z0 > 0.1 || P.z1 - P.z0 <= 3.4) continue;
    const fronte = st.fronte ? latoVerso(P, st.fronte) : -1;
    P.lati.forEach((l, i) => { if (!(l.L > 5)) return; const vs = versoStrada(M, (l.ax + l.bx) / 2 + l.nx * 0.5, (l.ay + l.by) / 2 + l.ny * 0.5, l.nx, l.ny);
      if (!(vs[0] + 0.5 < 10) && i !== fronte) return;
      const nu = Math.max(1, Math.round(l.L / 6.8)), wb = l.L / nu, tx = (l.bx - l.ax) / l.L, ty = (l.by - l.ay) / l.L, ang = Math.atan2(ty, tx), libero = i === fronte && vs[1] > 20 ? 6 : vs[1] + 0.5;   // libero: quanto spazio c'è dal muro alla carreggiata
      const at = (s, o) => [l.ax + tx * s + l.nx * o, l.ay + ty * s + l.ny * o]; l.neg = [];
      const scelta = st.botteghe ? st.botteghe.map(t => NEGOZI.findIndex(q => q[0] === t)).filter(k => k >= 0) : null;   // (i chioschi e i bar della spiaggia scelgono tra pochi mestieri)
      for (let q = 0; q < nu; q++) { let k, giri = 0; do k = scelta && scelta.length ? scelta[Math.floor(r() * scelta.length)] : Math.floor(r() * NEGOZI.length); while (ultimi.includes(k) && giri++ < 30); ultimi.push(k); if (ultimi.length > 14) ultimi.shift();
        const s0 = q * wb + 0.5, s1 = (q + 1) * wb - 0.5, lungo = s1 - s0, tipo = NEGOZI[k][1], pv = lungo > 3.2 ? s0 + 1.25 : s0;   // pv: dove comincia la vetrina (dopo la porta)
        const N = { k, s0, s1, tenda: r() < 0.66 ? Math.floor(r() * 7) : -1, sp: 1.25 + r() * 0.6, righe: r() < 0.62, bandiera: r() < 0.3 ? Math.floor(r() * 12) : -1, st: Math.floor(r() * 5), porta: Math.floor(r() * 6), seme: Math.floor(r() * 32) };
        l.neg.push(N); quante++;
        // davanti: solo se lo spazio non è già preso da altro, e mai sulla carreggiata
        const zona = [at(s0 - 0.4, 0.25), at(s1 + 0.4, 0.25), at(s1 + 0.4, Math.min(2.3, libero - 0.3)), at(s0 - 0.4, Math.min(2.3, libero - 0.3))];
        if (libero < 1.3 || !B.libero(zona, 8)) continue;
        const posa = (t, s, o, extra) => { const C = COSE[t], rg = Math.max(0.2, C.r || 0.25); if (o + rg > libero - 0.45 || o < rg + 0.05) return false; const c = at(s, o); if (B.occ(c[0], c[1]) & 2) return false; B.cosa(t, c[0], c[1], extra); return true; };
        if (tipo === 'bar' || tipo === 'tavoli') { const o = libero >= 3.4 ? 1.35 : 0.85, nt = Math.min(tipo === 'bar' ? 2 : 3, Math.floor((s1 - pv) / 2.1)); let messi = 0;
          for (let t = 0; t < nt; t++) { const s = pv + 1.0 + t * 2.1; if (posa('tavolino', s, o, { a: ang })) { messi++; for (const sg of [-1, 1]) posa('sedia', s + sg * 0.72, o, { a: ang + (sg > 0 ? Math.PI : 0) }); } }
          if (messi && libero >= 3.4) { N.tenda = -1; for (let t = 0; t < messi; t += 2) posa('ombrellone', pv + 1.0 + t * 2.1 + (t + 1 < messi ? 1.05 : 0.55), o + (t + 1 < messi ? 0.1 : 0.75), { k: N.seme % 5 }); }
          if (tipo === 'tavoli' && r() < 0.7) posa('cavalletto', s0 + 0.5, Math.min(1.5, libero - 1), { a: ang + tra(-0.3, 0.3), k: Math.floor(r() * 4) }); }
        else if (tipo === 'frutta') { N.sp = 1.0; for (let s = pv + 0.45; s < s1 - 0.3; s += 0.72) if (r() < 0.85) posa('cassaFrutta', s, 0.5, { a: ang + tra(-0.15, 0.15) }); for (let s = pv + 0.8; s < s1 - 0.5; s += 0.72) if (r() < 0.4) posa('cassaFrutta', s, 1.1, { a: ang + tra(-0.15, 0.15) }); }
        else if (tipo === 'casse') { posa('cassa', pv + 0.7, 0.7, { a: ang + tra(-0.3, 0.3) }); posa('cassaFrutta', pv + 1.8, 0.5, { a: ang }); if (r() < 0.5) posa('cassa', pv + 2.9, 0.7, { a: ang + tra(-0.3, 0.3) }); }
        else if (tipo === 'fiori') { N.sp = 1.0; let j = 0; for (let s = pv + 0.45; s < s1 - 0.3; s += 0.8, j++) posa(j % 3 === 2 ? 'vaso' : 'fiori', s, 0.55, { k: Math.floor(r() * 2), a: r() * 6 }); posa('vaso', s0 - 0.3, 0.5); }
        else if (tipo === 'espositore') { posa('espositore', pv + 0.6, 0.6, { a: ang, k: Math.floor(r() * 2) }); if (lungo > 4.5 && r() < 0.6) posa('espositore', s1 - 0.6, 0.6, { a: ang, k: Math.floor(r() * 2) }); }
        else if (tipo === 'attrezzi') { posa('bancale', pv + 0.8, 0.8, { a: ang + tra(-0.2, 0.2) }); posa(r() < 0.5 ? 'cassa' : 'barile', pv + 2.2, 0.7, { a: r() * 3 }); }
        else if (tipo === 'gomme') { posa('gomme', pv + 0.7, 0.7); if (r() < 0.6) posa('gomme', pv + 1.8, 0.7); }
        else if (tipo === 'bici') { for (let t = 0, nb = 2 + Math.floor(r() * 2); t < nb; t++) posa('bici', pv + 0.6 + t * 0.75, 1.0, { a: ang + Math.PI / 2 + tra(-0.2, 0.2) }); }
        else if (tipo === 'stender') { posa('stender', pv + 1.0, 0.75, { a: ang, k: Math.floor(r() * 3) }); if (lungo > 4.6 && r() < 0.5) posa('stender', pv + 2.8, 0.75, { a: ang, k: Math.floor(r() * 3) }); }
        else if (tipo === 'botti') { posa('botte', pv + 0.7, 0.75); if (r() < 0.7) posa('botte', s1 - 0.6, 0.75); }
        else if (tipo === 'vasi') { posa('vaso', s0 - 0.25, 0.5); posa('vaso', s0 + 1.25, 0.5); }
        else if (tipo === 'posta') posa('posta', s0 + 1.5, 0.5, { a: ang });
        else if (tipo === 'cavalletto') posa('cavalletto', pv + 0.8, Math.min(1.4, libero - 1), { a: ang + tra(-0.3, 0.3), k: Math.floor(r() * 4) });
        else { const k2 = r(); if (k2 < 0.3) posa('vaso', s0 - 0.25, 0.5); else if (k2 < 0.5) posa('cavalletto', pv + 0.8, Math.min(1.3, libero - 1), { a: ang + tra(-0.3, 0.3), k: Math.floor(r() * 4) }); else if (k2 < 0.6) posa('cestino', s1 + 0.2, 0.45); }
      } }); }
  return quante; }
function intervalliLiberi(R, s0 = 0, s1 = R.Ln.L) {   // i pezzi di strada senza incroci, tra s0 e s1
  const t = R.tagli.map(a => [Math.max(s0, a[0]), Math.min(s1, a[1])]).filter(a => a[1] > a[0]).sort((a, b) => a[0] - b[0]), out = []; let c = s0;
  for (const [a, b] of t) { if (a > c) out.push([c, a]); c = Math.max(c, b); }
  if (c < s1) out.push([c, s1]); return out;
}
function disegnaStrada(B, M, R) {
  const Ln = R.Ln, p = Ln.p, ch = !!R.chiusa, w = R.larg, b = scatola(p, w / 2 + (R.marc || R.orlo || 0) + (R.spalla || 0) + 1), pp = via(p, ch), cap = ch ? 'butt' : R.cap || 'butt', fr = ch ? 'evenodd' : 'nonzero';
  // banchina o marciapiede, cordolo, asfalto (le fasce a trama sono poligoni pieni, vedi contorno)
  if (R.spalla) { const cs = contorno(p, w + 2 * R.spalla, ch, cap); B.opera(4, b, (g, m) => { g.fillStyle = stile(g, m, R.fondo === 'sterrato' ? 'erbaSecca' : 'ghiaia'); g.fill(cs, fr); }); }
  if (R.orlo) { const co = contorno(p, w + 2 * R.orlo, ch, cap); B.opera(4, b, (g, m) => { g.fillStyle = stile(g, m, 'basolato'); g.fill(co, fr); }); }
  if (R.marc) { const cm = contorno(p, w + 2 * R.marc, ch, cap); B.opera(4, b, (g, m) => { g.fillStyle = stile(g, m, R.marciapiede || 'marciapiede'); g.fill(cm, fr); }); }
  if (R.marc) { const cc = contorno(p, w + 0.5, ch, cap); B.opera(5, b, (g, m) => { g.fillStyle = stile(g, m, 'bordo'); g.fill(cc, fr); }); }
  if (R.molle) { const cl = contorno(p, w + 1.4, ch, 'round'); B.opera(5.5, b, (g, m) => { if (m) return; g.fillStyle = 'rgba(120,96,60,0.45)'; g.fill(cl, fr); }); }
  const ca = contorno(p, w, ch, R.molle ? 'round' : cap);
  B.opera(6, b, (g, m) => { g.fillStyle = stile(g, m, R.fondo); g.fill(ca, fr); });
  const liberi = intervalliLiberi(R), tr = [];
  const tratto = (d, dash, larg, col) => { for (const [a, c] of liberi) { if (c - a < 3) continue; const q = []; const n = Math.max(1, Math.ceil((c - a) / 1.5)); for (let i = 0; i <= n; i++) { const P = puntoA(Ln, a + (c - a) * i / n); q.push([P.x - Math.sin(P.h) * d, P.y + Math.cos(P.h) * d]); } tr.push({ p: via(q, false), dash, larg, col }); } };
  const BIANCO = '#e6e6de', GIALLO = '#e8c33a';
  if (R.righe === 'tratteggio') tratto(0, [3, 4.5], 0.15, BIANCO);
  else if (R.righe === 'continua') tratto(0, null, 0.15, BIANCO);
  else if (R.righe === 'doppia') { tratto(-0.18, null, 0.13, BIANCO); tratto(0.18, null, 0.13, BIANCO); }
  else if (R.righe === 'corsie') { tratto(-0.2, null, 0.14, BIANCO); tratto(0.2, null, 0.14, BIANCO); const c = w / 4; tratto(-c, [3, 6], 0.14, BIANCO); tratto(c, [3, 6], 0.14, BIANCO); }
  else if (R.righe === 'gialla') tratto(0, null, 0.2, GIALLO);
  else if (R.righe === 'scolo') { tratto(0, null, 0.34, 'rgba(74,66,56,0.42)'); tratto(-(w / 2 - 0.12), null, 0.2, 'rgba(74,66,56,0.3)'); tratto(w / 2 - 0.12, null, 0.2, 'rgba(74,66,56,0.3)'); }
  if (R.bordi) { tratto(-(w / 2 - 0.35), null, 0.14, BIANCO); tratto(w / 2 - 0.35, null, 0.14, BIANCO); }
  // strisce pedonali
  const zebre = R.strisce.filter(s => s > 2 && s < Ln.L - 2).map(s => { const P = puntoA(Ln, s), n = Math.floor(w / 1); const q = []; for (let i = 0; i < n; i++) { const d = -w / 2 + 0.5 + i * w / n + 0.2; q.push([P.x - Math.sin(P.h) * d, P.y + Math.cos(P.h) * d]); } return { P, q }; });
  const arresti = R.righe === 'nessuna' || R.righe === 'scolo' ? [] : R.stop.filter(q => q[0] > 4.5 && q[0] < Ln.L - 4.5).map(([s, dir]) => { const P = puntoA(Ln, s - dir * 2.2), d0 = dir * 0.2, d1 = dir * (w / 2 - 0.3); return [P.x - Math.sin(P.h) * d0, P.y + Math.cos(P.h) * d0, P.x - Math.sin(P.h) * d1, P.y + Math.cos(P.h) * d1]; });
  // sui viali a più corsie, le frecce a terra prima dell'incrocio
  const frecce = R.righe === 'corsie' ? R.stop.filter(q => q[0] > 16 && q[0] < Ln.L - 16).flatMap(([s, dir]) => [w / 8, w * 3 / 8].map(dd => { const P = puntoA(Ln, s - dir * 9.5), d = dir * dd; return [P.x - Math.sin(P.h) * d, P.y + Math.cos(P.h) * d, dir > 0 ? P.h : P.h + Math.PI]; })) : [];
  if (tr.length || zebre.length) B.segno(7, b, g => {
    g.fillStyle = '#e6e6de'; for (const [x, y, h] of frecce) { g.save(); g.translate(x, y); g.rotate(h); g.beginPath(); g.moveTo(-1.7, -0.1); g.lineTo(0.5, -0.1); g.lineTo(0.5, -0.4); g.lineTo(1.7, 0); g.lineTo(0.5, 0.4); g.lineTo(0.5, 0.1); g.lineTo(-1.7, 0.1); g.closePath(); g.fill(); g.restore(); }
    g.lineJoin = 'round'; g.lineCap = 'butt';
    g.strokeStyle = '#e6e6de'; g.lineWidth = 0.42; g.beginPath(); for (const q of arresti) { g.moveTo(q[0], q[1]); g.lineTo(q[2], q[3]); } g.stroke();
    for (const t of tr) { g.strokeStyle = t.col; g.lineWidth = t.larg; if (t.dash) g.setLineDash(t.dash); g.stroke(t.p); if (t.dash) g.setLineDash([]); }
    g.fillStyle = '#e6e6de';
    for (const z of zebre) { const c = Math.cos(z.P.h), s = Math.sin(z.P.h); for (const [x, y] of z.q) { g.save(); g.translate(x, y); g.rotate(z.P.h); g.fillRect(-1.5, -0.3, 3, 0.55); g.restore(); } }
  });
  // segni del tempo: toppe, tombini, crepe (solo sull'asfalto)
  if (R.fondo === 'asfalto' || R.fondo === 'asfaltoV') {
    const r = rng(1000 + R.id * 7), macchie = [];
    for (let s = 6 + r() * 20; s < Ln.L - 4; s += 14 + r() * 26) { const P = puntoA(Ln, s), d = (r() - 0.5) * (w - 2), k = r(); macchie.push({ x: P.x - Math.sin(P.h) * d, y: P.y + Math.cos(P.h) * d, h: P.h, k, l: 1.5 + r() * 3, ww: 0.8 + r() * 1.6 }); }
    B.segno(8, b, g => { for (const q of macchie) { g.save(); g.translate(q.x, q.y); g.rotate(q.h);
      if (q.k < 0.3) { g.fillStyle = 'rgba(20,20,24,0.18)'; g.fillRect(-q.l / 2, -q.ww / 2, q.l, q.ww); }
      else if (q.k < 0.5) { g.fillStyle = '#2b2c31'; g.beginPath(); g.arc(0, 0, 0.36, 0, 7); g.fill(); g.strokeStyle = '#55575e'; g.lineWidth = 0.08; g.stroke(); g.beginPath(); g.moveTo(-0.25, 0); g.lineTo(0.25, 0); g.moveTo(0, -0.25); g.lineTo(0, 0.25); g.stroke(); }
      else if (q.k < 0.7) { g.strokeStyle = 'rgba(18,18,22,0.35)'; g.lineWidth = 0.08; g.beginPath(); g.moveTo(-q.l / 2, 0); g.lineTo(-q.l / 6, q.ww * 0.2); g.lineTo(q.l / 6, -q.ww * 0.15); g.lineTo(q.l / 2, q.ww * 0.1); g.stroke(); }
      else if (q.k < 0.8) { g.fillStyle = 'rgba(10,10,14,0.14)'; g.beginPath(); g.ellipse(0, 0, q.l * 0.3, q.ww * 0.35, 0.3, 0, 7); g.fill(); }
      g.restore(); } });
  }
  // guardrail o altri muri ai lati, interrotti agli incroci e ovunque finirebbero sulla carreggiata di un'altra strada (i bivi stretti)
  if (R.guard) { const altre = (M.strade || []).filter(Q => Q !== R).map(Q => { let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const q of Q.Ln.p) { x0 = Math.min(x0, q[0]); y0 = Math.min(y0, q[1]); x1 = Math.max(x1, q[0]); y1 = Math.max(y1, q[1]); } return { Q, x0, y0, x1, y1, m: Q.hw + 1.8 }; });
    const suAltra = (x, y) => { for (const A of altre) { if (x < A.x0 - A.m || x > A.x1 + A.m || y < A.y0 - A.m || y > A.y1 + A.m) continue; const pp = A.Q.Ln.p, m2 = A.m * A.m;
      for (let i = 0; i + 1 < pp.length; i++) { const ax = pp[i][0], ay = pp[i][1], dx = pp[i + 1][0] - ax, dy = pp[i + 1][1] - ay, t = clamp(((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1), 0, 1); if ((x - ax - dx * t) ** 2 + (y - ay - dy * t) ** 2 < m2) return true; } } return false; };
    for (const lato of [0, 1]) { const tipo = R.guard[lato]; if (!tipo) continue; const d = (lato ? 1 : -1) * (w / 2 + (R.spalla || 0) * 0.6 + 0.5);
      for (const [a, c] of liberi) { if (c - a < 4) continue; let q = []; const n = Math.max(1, Math.ceil((c - a - 2) / 2));
        for (let i = 0; i <= n; i++) { const P = puntoA(Ln, a + 1 + (c - a - 2) * i / n), x = P.x - Math.sin(P.h) * d, y = P.y + Math.cos(P.h) * d; if (suAltra(x, y)) { if (q.length > 1) B.muro(q, tipo); q = []; } else q.push([x, y]); }
        if (q.length > 1) B.muro(q, tipo); } } }
  // carta: la strada come una riga chiara
  B.opera(6.5, b, (g, m) => { if (m !== 2) return; g.strokeStyle = R.fondo === 'sterrato' ? '#b5966c' : R.fondo === 'pave' ? '#c9b89a' : R.larg >= 14 ? '#f3f1ea' : '#dcd9d0'; g.lineWidth = Math.max(R.larg, 5); g.lineJoin = 'round'; g.lineCap = 'round'; g.stroke(pp); });
}

// ---------- che cosa c'è sotto le ruote ----------
let MC = null, MG = null;
function maschera(M, tx, ty) {
  const key = ty * M.NT + tx; let m = M.masc.get(key); if (m) return m;
  if (!MC) { MC = tela(NM, NM); MG = MC.getContext('2d', { willReadFrequently: true }); }
  MG.setTransform(1, 0, 0, 1, 0, 0); MG.fillStyle = MCOL[6]; MG.fillRect(0, 0, NM, NM);
  MG.setTransform(GM, 0, 0, GM, -tx * TM * GM, -ty * TM * GM);
  for (const o of M.opsRiq[key]) o.f(MG, 1);
  const d = MG.getImageData(0, 0, NM, NM).data; m = new Uint8Array(NM * NM);
  for (let i = 0; i < NM * NM; i++) m[i] = (d[i * 4] > 127 ? 1 : 0) | (d[i * 4 + 1] > 127 ? 2 : 0) | (d[i * 4 + 2] > 127 ? 4 : 0);
  // dai tre bit al codice del fondo: r=asfalto, r+g=cordolo, g=sabbia, g+b=sterrato, r+b=zona, b=acqua, r+g+b=marciapiede, nero=erba
  const BIT = [0, 1, 3, 2, 6, 5, 4, 7]; for (let i = 0; i < m.length; i++) m[i] = BIT[m[i]];
  M.masc.set(key, m); return m;
}
function fondoIn(M, x, y) {
  if (x < 0 || y < 0 || x >= M.W || y >= M.W) return 6;
  const tx = Math.floor(x / TM), ty = Math.floor(y / TM), m = maschera(M, tx, ty);
  return m[clamp(Math.floor((y - ty * TM) * GM), 0, NM - 1) * NM + clamp(Math.floor((x - tx * TM) * GM), 0, NM - 1)];
}
const MV = { d: 0, nx: 0, ny: 0, px: 0, py: 0, s: null };
function muroVicino(M, x, y) {   // il muro più vicino a un punto (entro 4 metri circa): distanza dalla sua superficie e direzione dal muro al punto
  const lista = M.griglia[clamp(Math.floor(y / M.CG), 0, M.gn - 1) * M.gn + clamp(Math.floor(x / M.CG), 0, M.gn - 1)]; if (!lista) return null;
  let best = 1e9, bx = 0, by = 0, bs = null;
  for (let q = 0; q < lista.length; q++) { const s = M.muri[lista[q]]; let t = ((x - s.ax) * s.dx + (y - s.ay) * s.dy) / s.l2; t = t < 0 ? 0 : t > 1 ? 1 : t; const px = s.ax + s.dx * t, py = s.ay + s.dy * t, d = (x - px) * (x - px) + (y - py) * (y - py); if (d < best) { best = d; bx = px; by = py; bs = s; } }
  if (best > 1e8) return null;
  const d = Math.sqrt(best) || 1e-6; MV.d = d - 0.4; MV.nx = (x - bx) / d; MV.ny = (y - by) / d; MV.px = bx; MV.py = by; MV.s = bs; return MV;
}
// I pali finiti sulla strada (i semafori agli incroci larghi, qualche lampione) si spostano sul marciapiede o sul prato più vicino:
// i semafori lungo la diagonale dell'incrocio, gli altri verso il punto libero più vicino.
function sistemaPali(M) {
  const duro = (x, y) => { const f = fondoIn(M, x, y); return f === 1 || f === 2 || f === 5; }; let mossi = 0;
  for (const o of M.alti) { if (!o.C || !o.C.palo || !duro(o.x, o.y)) continue;
    const a0 = (o.a || 0) - Math.PI, dirs = o.t === 'semaforo' ? [[Math.cos(a0), Math.sin(a0)]] : Array.from({ length: 12 }, (_, k) => [Math.cos(k * Math.PI / 6), Math.sin(k * Math.PI / 6)]); let best = null;
    for (const [dx, dy] of dirs) for (let t = 0.3; t <= 10; t += 0.3) { if (best && t >= best[2]) break; const x = o.x + dx * t, y = o.y + dy * t; if (duro(x, y)) continue;
      const lon = !duro(x + dx * 0.7, y + dy * 0.7) && fondoIn(M, x + dx * 0.7, y + dy * 0.7) !== 6 ? 0.7 : 0.15; best = [x + dx * lon, y + dy * lon, t]; break; }
    if (!best && o.t === 'semaforo') for (let k = 0; k < 16; k++) { const dx = Math.cos(k * Math.PI / 8), dy = Math.sin(k * Math.PI / 8); for (let t = 0.3; t <= 14; t += 0.3) { if (best && t >= best[2]) break; const x = o.x + dx * t, y = o.y + dy * t; if (duro(x, y)) continue; best = [x + dx * 0.5, y + dy * 0.5, t]; break; } }
    if (best) { o.x = o.x0 = best[0]; o.y = o.y0 = best[1]; mossi++; } }
  const CA = M.CA, an = M.an; M.grigliaAlti = Array.from({ length: an * an }, () => []); M.alti.forEach(o => { M.grigliaAlti[clamp(Math.floor(o.y / CA), 0, an - 1) * an + clamp(Math.floor(o.x / CA), 0, an - 1)].push(o); });
  return mossi;
}
function luogoIn(M, x, y) { for (const l of M.luoghi) if (x >= l.bb[0] && x <= l.bb[2] && y >= l.bb[1] && y <= l.bb[3] && dentro(x, y, l.p)) return l; return null; }

// ---------- i riquadri della mappa ----------
function riquadro(M, tx, ty) {
  const key = ty * M.NT + tx; let t = M.cache.get(key);
  if (t) { t.uso = M.tick; return t; }
  const cv = tela(TS * RQ + 2 * BD, TS * RQ + 2 * BD), g = cv.getContext('2d');
  g.setTransform(PXM * RQ, 0, 0, PXM * RQ, BD - tx * TS * RQ, BD - ty * TS * RQ);
  for (const o of M.opsRiq[key]) o.f(g, 0);
  t = { cv, g, px: tx * TS, py: ty * TS, uso: M.tick, key };
  const sg = M.segni.get(key); if (sg) for (const s of sg) tiraSegno(t, s);
  M.cache.set(key, t); M.fatti++;
  if (M.cache.size > (M.maxR || MAXR)) {   // si butta il riquadro usato meno di recente
    let vk = -1, vu = 1e18; for (const [k, r] of M.cache) if (r.uso < vu && r !== t) { vu = r.uso; vk = k; }
    const r = M.cache.get(vk); if (r) { if (r.libera) r.libera(); r.cv.width = r.cv.height = 0; M.cache.delete(vk); }
  }
  return t;
}
// Un pezzo quadrato di terreno (da x0, y0, di lato metri), dipinto su una tela di px punti con m metri di margine tutto intorno: serve al 3D per il terreno lontano.
function dipingi(M, x0, y0, lato, px, m = 0) {
  const cv = tela(px, px), g = cv.getContext('2d'), k = px / (lato + 2 * m), NT = M.NT, ax = x0 - m, ay = y0 - m, bx = x0 + lato + m, by = y0 + lato + m;
  const tx0 = clamp(Math.floor(ax / TM), 0, NT - 1), tx1 = clamp(Math.floor(bx / TM), 0, NT - 1), ty0 = clamp(Math.floor(ay / TM), 0, NT - 1), ty1 = clamp(Math.floor(by / TM), 0, NT - 1);
  let ops;
  if ((tx1 - tx0 + 1) * (ty1 - ty0 + 1) > 600) ops = M.ops.slice();
  else { const visti = new Set(); ops = []; for (let ty = ty0; ty <= ty1; ty++) for (let tx = tx0; tx <= tx1; tx++) for (const o of M.opsRiq[ty * NT + tx]) if (!visti.has(o.i)) { visti.add(o.i); ops.push(o); } }
  ops.sort((a, b) => a.z - b.z || a.i - b.i);
  g.fillStyle = '#2a6f9e'; g.fillRect(0, 0, px, px); g.setTransform(k, 0, 0, k, -ax * k, -ay * k);
  for (const o of ops) if (o.b[2] >= ax && o.b[0] <= bx && o.b[3] >= ay && o.b[1] <= by) o.f(g, 0);
  return cv;
}
// i segni delle gomme: si dipingono sui riquadri caricati, e si ricordano (gli ultimi) per quando un riquadro si ridisegna
const NERI = [0.1, 0.16, 0.22, 0.3, 0.38].map(a => 'rgba(13,13,17,' + a + ')'), TERRA = [0.12, 0.2, 0.28, 0.36, 0.44].map(a => 'rgba(74,54,30,' + a + ')');
function tiraSegno(t, s) { const g = t.g; t.sporco = true; g.setTransform(RQ, 0, 0, RQ, BD - t.px * RQ, BD - t.py * RQ); g.strokeStyle = s[5] ? TERRA[s[4]] : NERI[s[4]]; g.lineWidth = s[5] ? 3.2 : 2.6; g.lineCap = 'round'; g.beginPath(); g.moveTo(s[0], s[1]); g.lineTo(s[2], s[3]); g.stroke(); }
function segna(M, x0, y0, x1, y1, forza, sterro) {
  const s = [x0 * PXM, y0 * PXM, x1 * PXM, y1 * PXM, clamp(Math.floor(forza * 5), 0, 4), sterro ? 1 : 0];
  const lo = Math.min(s[0], s[2]) - 3, hi = Math.max(s[0], s[2]) + 3, lo2 = Math.min(s[1], s[3]) - 3, hi2 = Math.max(s[1], s[3]) + 3;
  for (let ty = Math.floor(lo2 / TS); ty <= Math.floor(hi2 / TS); ty++) for (let tx = Math.floor(lo / TS); tx <= Math.floor(hi / TS); tx++) {
    if (tx < 0 || ty < 0 || tx >= M.NT || ty >= M.NT) continue; const key = ty * M.NT + tx;
    let l = M.segni.get(key); if (!l) M.segni.set(key, l = []); l.push(s); if (l.length > 1500) l.splice(0, 300);
    const t = M.cache.get(key); if (t) tiraSegno(t, s);
  }
}

// ---------- la vista ----------
// cam: { x, y, a, z } come in Pixel Drift (a: dove guarda l'auto; z: punti dello schermo per punto della mappa).
// ax, ay: il punto dello schermo sotto la telecamera. prosp: quanto si aprono gli edifici (più alto, meno si aprono).
function vista(cam, w, h, ax, ay, prosp = 1.5) {
  const zz = cam.z, phi = -cam.a - Math.PI / 2, co = Math.cos(phi), si = Math.sin(phi);
  const cx = cam.x * PXM, cy = cam.y * PXM, e = ax - zz * (co * cx - si * cy), f = ay - zz * (si * cx + co * cy);
  const s = zz * PXM, H = prosp * Math.max(w, h) / s;   // altezza della telecamera, in metri
  const R = Math.hypot(Math.max(ax, w - ax), Math.max(ay, h - ay)) / s + 3;   // il cerchio di mappa che contiene lo schermo
  return { zz, phi, co, si, e, f, ax, ay, w, h, s, H, R, cx: cam.x, cy: cam.y,
    X: (x, y) => s * (co * x - si * y) + e, Y: (x, y) => s * (si * x + co * y) + f };
}
function preparaRiquadri(M, V, budget = 1, avanti = null) {
  // Prima i riquadri che toccano lo schermo (tutti, subito); poi, al massimo `budget` per volta, quelli appena fuori,
  // cominciando da quelli verso cui si va (avanti: [vx, vy]); e la maschera dei fondi dove le ruote stanno per arrivare.
  const fuori = [], tx0 = Math.floor((V.cx - V.R - TM) / TM), tx1 = Math.floor((V.cx + V.R + TM) / TM), ty0 = Math.floor((V.cy - V.R - TM) / TM), ty1 = Math.floor((V.cy + V.R + TM) / TM);
  for (let ty = Math.max(0, ty0); ty <= Math.min(M.NT - 1, ty1); ty++) for (let tx = Math.max(0, tx0); tx <= Math.min(M.NT - 1, tx1); tx++) {
    const key = ty * M.NT + tx; if (M.cache.has(key)) continue;
    const qx = clamp(V.cx, tx * TM, (tx + 1) * TM), qy = clamp(V.cy, ty * TM, (ty + 1) * TM), d = Math.hypot(qx - V.cx, qy - V.cy);
    if (d <= V.R) riquadro(M, tx, ty);
    else if (d <= V.R + TM) fuori.push({ tx, ty, d: d - (avanti ? ((tx + 0.5) * TM - V.cx) * avanti[0] + ((ty + 0.5) * TM - V.cy) * avanti[1] : 0) });
  }
  if (fuori.length && budget > 0) { fuori.sort((a, b) => a.d - b.d); for (let i = 0; i < Math.min(budget, fuori.length); i++) riquadro(M, fuori[i].tx, fuori[i].ty); }
  if (avanti) { const x = V.cx + avanti[0] * 25, y = V.cy + avanti[1] * 25, tx = Math.floor(x / TM), ty = Math.floor(y / TM); if (tx >= 0 && ty >= 0 && tx < M.NT && ty < M.NT) maschera(M, tx, ty); }
  return !fuori.length;
}
function disegnaTerra(M, c, V, avanti) {
  M.tick++;
  const { zz, co, si, e, f } = V, cx = V.cx * PXM, cy = V.cy * PXM, R = V.R * PXM;
  c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = '#2a6f9e'; c.fillRect(0, 0, V.w, V.h);
  c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'medium';
  c.setTransform(zz * co, zz * si, -zz * si, zz * co, e, f);
  preparaRiquadri(M, V, 2, avanti);
  for (let ty = Math.max(0, Math.floor((cy - R) / TS)); ty <= Math.min(M.NT - 1, Math.floor((cy + R) / TS)); ty++)
    for (let tx = Math.max(0, Math.floor((cx - R) / TS)); tx <= Math.min(M.NT - 1, Math.floor((cx + R) / TS)); tx++) {
      const t = M.cache.get(ty * M.NT + tx); if (!t) continue; t.uso = M.tick; c.drawImage(t.cv, t.px - BD / RQ, t.py - BD / RQ, TS + 2 * BD / RQ, TS + 2 * BD / RQ);
    }
  // i muri bassi, alzati a strati (come in Pixel Drift)
  c.lineJoin = 'round'; c.lineCap = 'round';
  const CD = M.CD, dn = M.dn;
  for (let ky = Math.max(0, Math.floor((V.cy - V.R) / CD)); ky <= Math.min(dn - 1, Math.floor((V.cy + V.R) / CD)); ky++)
    for (let kx = Math.max(0, Math.floor((V.cx - V.R) / CD)); kx <= Math.min(dn - 1, Math.floor((V.cx + V.R) / CD)); kx++) {
      const ch = M.disMuri.get(ky * dn + kx); if (!ch) continue;
      for (const tipo in ch) { const S = MURI[tipo], p = ch[tipo]; c.lineWidth = S.larg; c.strokeStyle = S.fianco;
        for (let k = 2; k < S.alt; k += 2) { c.setTransform(zz * co, zz * si, -zz * si, zz * co, e, f - k * zz); c.stroke(p); }
        c.setTransform(zz * co, zz * si, -zz * si, zz * co, e, f - S.alt * zz); c.strokeStyle = S.top; c.stroke(p);
        if (S.tratti) { c.lineCap = 'butt'; c.strokeStyle = S.tratti; if (tipo === 'gomme') { c.setLineDash([3, 9]); c.lineWidth = 3; } else c.setLineDash([20, 20]); c.stroke(p); c.setLineDash([]); c.lineCap = 'round'; }
      }
    }
  c.setTransform(1, 0, 0, 1, 0, 0);
}
// le cose piccole e quelle che porta il gioco (l'auto...), dalla più lontana alla più vicina, come pile di fette
function pilaSu(c, m, sx, sy, rot, zz, alza = 0) {
  const co = Math.cos(rot) * zz, si = Math.sin(rot) * zz, hx = m.NX / 2, hy = m.NY / 2, st = zz * m.passo;
  const b = m.liscio ? 1 : 0;   // le fette ammorbidite hanno un punto di margine tutto intorno
  for (let z = 0; z < m.NZ; z++) { const f = m.fette[z]; if (!f) continue; c.setTransform(co, si, -si, co, sx, sy - z * st - alza); c.drawImage(f, -hx - b, -hy - b, m.NX + 2 * b, m.NY + 2 * b); }
}
const LISTA = [];
function disegnaCose(M, c, V, extra) {
  const O = modelli(), zz = V.zz, lista = LISTA; lista.length = 0;
  const Rm = V.R + 3, CO = M.CO, on = M.on;
  for (let cy = clamp(Math.floor((V.cy - Rm) / CO), 0, on - 1); cy <= clamp(Math.floor((V.cy + Rm) / CO), 0, on - 1); cy++)
    for (let cx = clamp(Math.floor((V.cx - Rm) / CO), 0, on - 1); cx <= clamp(Math.floor((V.cx + Rm) / CO), 0, on - 1); cx++)
      for (const o of M.grigliaCose[cy * on + cx]) { const dx = o.x - V.cx, dy = o.y - V.cy; if (dx * dx + dy * dy > Rm * Rm) continue; o.sx = V.X(o.x, o.y); o.sy = V.Y(o.x, o.y); lista.push(o); }
  if (extra) for (const o of extra) { o.sx = V.X(o.x, o.y); o.sy = V.Y(o.x, o.y); lista.push(o); }
  lista.sort((a, b) => a.sy - b.sy);
  c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'medium';
  for (const o of lista) {
    if (o.disegna) { o.disegna(c, V, o.sx, o.sy); continue; }
    const m = modelloDi(O, o);
    if (!m) continue;
    pilaSu(c, m, o.sx, o.sy, o.a + V.phi + (o.t === 'auto' ? 0 : 0), zz, o.z > 0 ? o.z * 6 * zz : 0);
  }
  c.setTransform(1, 0, 0, 1, 0, 0);
}

// ---------- le cose alte, in prospettiva ----------
const LUCE = [-0.6, -0.8];   // da dove viene la luce (nord-ovest)
function disegnaAlti(M, c, V) {
  const O = modelli(), { ax, ay, H } = V, vis = [];
  const Rm = V.R + 6, CE = M.CE, en = M.en, visti = new Set();
  for (let cy = clamp(Math.floor((V.cy - Rm) / CE), 0, en - 1); cy <= clamp(Math.floor((V.cy + Rm) / CE), 0, en - 1); cy++)
    for (let cx = clamp(Math.floor((V.cx - Rm) / CE), 0, en - 1); cx <= clamp(Math.floor((V.cx + Rm) / CE), 0, en - 1); cx++)
      for (const e of M.grigliaEd[cy * en + cx]) { if (visti.has(e.id)) continue; visti.add(e.id);
        const qx = clamp(V.cx, e.bb[0], e.bb[2]), qy = clamp(V.cy, e.bb[1], e.bb[3]), d = Math.hypot(qx - V.cx, qy - V.cy); if (d > Rm) continue; vis.push({ e, d }); }
  const CA = M.CA, an = M.an;
  for (let cy = clamp(Math.floor((V.cy - Rm) / CA), 0, an - 1); cy <= clamp(Math.floor((V.cy + Rm) / CA), 0, an - 1); cy++)
    for (let cx = clamp(Math.floor((V.cx - Rm) / CA), 0, an - 1); cx <= clamp(Math.floor((V.cx + Rm) / CA), 0, an - 1); cx++)
      for (const o of M.grigliaAlti[cy * an + cx]) { const d = Math.hypot(o.x - V.cx, o.y - V.cy); if (d > Rm) continue; vis.push({ o, d: d - 0.5 }); }
  vis.sort((a, b) => b.d - a.d);
  for (const v of vis) { if (v.e) disegnaEdificio(c, V, v.e); else disegnaAlto(c, V, v.o, O); }
  c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1;
}
const PR = { x: 0, y: 0 };
function proietta(V, x, y, z) { const sx = V.X(x, y), sy = V.Y(x, y), k = V.H / Math.max(V.H - z, 0.5); PR.x = V.ax + (sx - V.ax) * k; PR.y = V.ay + (sy - V.ay) * k; return PR; }
function pianoA(c, V, z) {   // il disegno sul piano all'altezza z: da metri a schermo
  const k = V.H / Math.max(V.H - z, 0.5), s = V.s * k;
  c.setTransform(s * V.co, s * V.si, -s * V.si, s * V.co, k * V.e + (1 - k) * V.ax, k * V.f + (1 - k) * V.ay);
  return k;
}
function luce(nx, ny) { return 0.72 + 0.34 * Math.max(0, nx * LUCE[0] + ny * LUCE[1]); }   // i muri che guardano a nord-ovest sono al sole
function disegnaEdificio(c, V, e) {
  for (const P of e.parti) disegnaParte(c, V, P, e);
}
const SB = [], SBy = [];
function disegnaParte(c, V, P, e) {
  const { ax, ay } = V, st = P.st, n = P.p.length, H = V.H;
  if (P.z1 >= H - 1) return;
  const k0 = H / (H - P.z0), k1 = H / (H - P.z1);
  for (let i = 0; i < n; i++) { SB[i] = V.X(P.p[i][0], P.p[i][1]); SBy[i] = V.Y(P.p[i][0], P.p[i][1]); }
  // i muri che guardano verso la telecamera, dal più lontano
  const vis = [];
  for (let i = 0; i < n; i++) { const l = P.lati[i]; if ((V.cx - l.ax) * l.nx + (V.cy - l.ay) * l.ny > 0.01) vis.push(i); }
  if (vis.length > 1) vis.sort((a, b) => { const la = P.lati[a], lb = P.lati[b]; return distSeg(V.cx, V.cy, lb.ax, lb.ay, lb.bx, lb.by) - distSeg(V.cx, V.cy, la.ax, la.ay, la.bx, la.by); });
  c.setTransform(1, 0, 0, 1, 0, 0);
  const col = st.muro || '#cccccc';
  for (const i of vis) {
    const j = (i + 1) % n, l = P.lati[i];
    const ax0 = ax + (SB[i] - ax) * k0, ay0 = ay + (SBy[i] - ay) * k0, bx0 = ax + (SB[j] - ax) * k0, by0 = ay + (SBy[j] - ay) * k0;
    const ax1 = ax + (SB[i] - ax) * k1, ay1 = ay + (SBy[i] - ay) * k1, bx1 = ax + (SB[j] - ax) * k1, by1 = ay + (SBy[j] - ay) * k1;
    const lu = luce(l.nx, l.ny);
    c.fillStyle = tono(col, lu); c.beginPath(); c.moveTo(ax0, ay0); c.lineTo(bx0, by0); c.lineTo(bx1, by1); c.lineTo(ax1, ay1); c.closePath(); c.fill();
    const lungo = Math.hypot(bx0 - ax0, by0 - ay0) + Math.hypot(bx1 - ax1, by1 - ay1);
    if (lungo < 6) continue;
    // zoccolo scuro e cornicione chiaro
    const zz0 = P.z0, zb = Math.min(P.z1, zz0 + (st.zoccolo || 0.7)), kb = H / (H - zb);
    if (!st.nudo) { c.fillStyle = tono(col, lu * 0.78); c.beginPath(); c.moveTo(ax0, ay0); c.lineTo(bx0, by0); c.lineTo(ax + (SB[j] - ax) * kb, ay + (SBy[j] - ay) * kb); c.lineTo(ax + (SB[i] - ax) * kb, ay + (SBy[i] - ay) * kb); c.closePath(); c.fill(); }
    // finestre
    if (P.piani && lungo > 14) {
      const F = st.fin;
      if (F === 'vetrata') {
        c.fillStyle = tono(st.vetro || '#4f7594', lu * 0.95); c.beginPath(); const zv0 = zz0 + 0.8, kv0 = H / (H - zv0), kv1 = H / (H - (P.z1 - 0.6));
        c.moveTo(ax + (SB[i] - ax) * kv0, ay + (SBy[i] - ay) * kv0); c.lineTo(ax + (SB[j] - ax) * kv0, ay + (SBy[j] - ay) * kv0); c.lineTo(ax + (SB[j] - ax) * kv1, ay + (SBy[j] - ay) * kv1); c.lineTo(ax + (SB[i] - ax) * kv1, ay + (SBy[i] - ay) * kv1); c.closePath(); c.fill();
        c.strokeStyle = tono(col, lu * 1.05); c.lineWidth = Math.max(1, V.s * 0.12); c.beginPath();
        for (let z = zv0 + 3.4; z < P.z1 - 0.8; z += 3.4) { const k = H / (H - z); c.moveTo(ax + (SB[i] - ax) * k, ay + (SBy[i] - ay) * k); c.lineTo(ax + (SB[j] - ax) * k, ay + (SBy[j] - ay) * k); }
        const nm = Math.floor(l.L / (st.passoF || 1.8)); for (let q = 1; q < nm; q++) { const u = q / nm, bx = SB[i] + (SB[j] - SB[i]) * u, by = SBy[i] + (SBy[j] - SBy[i]) * u; c.moveTo(ax + (bx - ax) * kv0, ay + (by - ay) * kv0); c.lineTo(ax + (bx - ax) * kv1, ay + (by - ay) * kv1); }
        c.stroke();
      } else if (l.col && l.col.length) {
        c.fillStyle = tono(st.vetro || '#3f5168', lu); c.beginPath();
        const pers = F === 'persiane', sp = [];
        for (const [za, zb2] of P.piani) { const ka = H / (H - za), kb2 = H / (H - zb2);
          for (const [u0, u1] of l.col) { const x0 = SB[i] + (SB[j] - SB[i]) * u0, y0 = SBy[i] + (SBy[j] - SBy[i]) * u0, x1 = SB[i] + (SB[j] - SB[i]) * u1, y1 = SBy[i] + (SBy[j] - SBy[i]) * u1;
            c.moveTo(ax + (x0 - ax) * ka, ay + (y0 - ay) * ka); c.lineTo(ax + (x1 - ax) * ka, ay + (y1 - ay) * ka); c.lineTo(ax + (x1 - ax) * kb2, ay + (y1 - ay) * kb2); c.lineTo(ax + (x0 - ax) * kb2, ay + (y0 - ay) * kb2); c.closePath();
            if (pers) sp.push([x0, y0, x1, y1, ka, kb2]); } }
        c.fill();
        if (pers) { c.fillStyle = tono(st.persiane || '#4c7a4a', lu); c.beginPath(); for (const [x0, y0, x1, y1, ka, kb2] of sp) { const dx = (x1 - x0) * 0.42, dy = (y1 - y0) * 0.42;
          for (const [px, py] of [[x0 - dx, y0 - dy], [x1, y1]]) { c.moveTo(ax + (px - ax) * ka, ay + (py - ay) * ka); c.lineTo(ax + (px + dx - ax) * ka, ay + (py + dy - ay) * ka); c.lineTo(ax + (px + dx - ax) * kb2, ay + (py + dy - ay) * kb2); c.lineTo(ax + (px - ax) * kb2, ay + (py - ay) * kb2); c.closePath(); } } c.fill(); }
      }
      if (st.negozi && P.z0 < 0.1 && lungo > 20) {   // vetrine e tende al piano terra
        const kn0 = H / (H - 0.4), kn1 = H / (H - 2.8); c.fillStyle = tono('#2f3a48', lu); c.beginPath();
        for (const [u0, u1] of l.col || []) { const x0 = SB[i] + (SB[j] - SB[i]) * u0, y0 = SBy[i] + (SBy[j] - SBy[i]) * u0, x1 = SB[i] + (SB[j] - SB[i]) * u1, y1 = SBy[i] + (SBy[j] - SBy[i]) * u1;
          c.moveTo(ax + (x0 - ax) * kn0, ay + (y0 - ay) * kn0); c.lineTo(ax + (x1 - ax) * kn0, ay + (y1 - ay) * kn0); c.lineTo(ax + (x1 - ax) * kn1, ay + (y1 - ay) * kn1); c.lineTo(ax + (x0 - ax) * kn1, ay + (y0 - ay) * kn1); c.closePath(); }
        c.fill();
      }
    }
  }
  // il tetto
  const t = P.tetto;
  if (t === 'falde' || t === 'capanna') { tettoFalde(c, V, P, t === 'capanna'); return; }
  if (t === 'cupola') { cupola(c, V, P); return; }
  if (t === 'volta') { volta(c, V, P); return; }
  const k = pianoA(c, V, P.z1), pp = new Path2D(); P.p.forEach((q, i) => i ? pp.lineTo(q[0], q[1]) : pp.moveTo(q[0], q[1])); pp.closePath();
  c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'medium';
  const tt = st.trama;
  c.fillStyle = tt ? pat(tt, st.angTrama || 0) : (st.coltetto || tono(col, 0.92)); c.fill(pp);
  if (st.coltetto && tt) { c.fillStyle = st.coltetto; c.globalAlpha = st.velo || 0.35; c.fill(pp); c.globalAlpha = 1; }
  if (!st.senzaBordo && P.z1 > 2) { c.strokeStyle = st.bordo || tono(col, 1.08); c.lineWidth = st.bordoL || 0.45; c.lineJoin = 'miter'; c.stroke(pp); }
  if (P.dettagli) P.dettagli(c, V, k);
}
function tettoFalde(c, V, P, capanna) {   // tetto a quattro falde (o a capanna) su una pianta rettangolare: il lato 0→1 è il lato lungo
  const q = P.p, st = P.st, z1 = P.z1, w = Math.hypot(q[2][0] - q[1][0], q[2][1] - q[1][1]), L = Math.hypot(q[1][0] - q[0][0], q[1][1] - q[0][1]);
  const zr = z1 + w * (st.pendenza || 0.36), ux = (q[1][0] - q[0][0]) / L, uy = (q[1][1] - q[0][1]) / L, mx = (q[0][0] + q[3][0]) / 2, my = (q[0][1] + q[3][1]) / 2;
  const rin = capanna ? 0 : Math.min(w / 2, L / 2 - 0.3), r0 = [mx + ux * rin, my + uy * rin], r1 = [mx + ux * (L - rin), my + uy * (L - rin)];
  const pt = (x, y, z) => { const p = proietta(V, x, y, z); return [p.x, p.y]; };
  const Q = q.map(v => pt(v[0], v[1], z1)), R0 = pt(r0[0], r0[1], zr), R1 = pt(r1[0], r1[1], zr);
  const col = st.coltegole || '#b55d3e', facce = [];
  const nl = (a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1; return [dy / l, -dx / l]; };
  facce.push({ v: [Q[0], Q[1], R1, R0], n: nl(q[0], q[1]), a: [q[0], q[1]], r: [r1, r0] });
  facce.push({ v: [Q[2], Q[3], R0, R1], n: nl(q[2], q[3]), a: [q[2], q[3]], r: [r0, r1] });
  if (!capanna) { facce.push({ v: [Q[1], Q[2], R1], n: nl(q[1], q[2]) }); facce.push({ v: [Q[3], Q[0], R0], n: nl(q[3], q[0]) }); }
  c.setTransform(1, 0, 0, 1, 0, 0);
  if (capanna) for (const [a, b, r] of [[1, 2, R1], [3, 0, R0]]) {   // le punte dei muri alle due teste
    const l = P.lati[a]; if ((V.cx - l.ax) * l.nx + (V.cy - l.ay) * l.ny <= 0) continue;
    c.fillStyle = tono(st.muro, luce(l.nx, l.ny)); c.beginPath(); c.moveTo(Q[a][0], Q[a][1]); c.lineTo(Q[b][0], Q[b][1]); c.lineTo(r[0], r[1]); c.closePath(); c.fill(); }
  for (const F of facce) {
    const lu = 0.8 + 0.32 * Math.max(0, F.n[0] * LUCE[0] + F.n[1] * LUCE[1]);
    c.fillStyle = tono(col, lu); c.beginPath(); F.v.forEach((v, i) => i ? c.lineTo(v[0], v[1]) : c.moveTo(v[0], v[1])); c.closePath(); c.fill();
    if (F.a && V.s > 9) {   // le file di coppi
      c.strokeStyle = tono(col, lu * 0.8); c.lineWidth = Math.max(1, V.s * 0.06); c.beginPath();
      for (let t = 0.2; t < 0.95; t += 0.2) { const A = pt(lerp(F.a[0][0], F.r[1][0], t), lerp(F.a[0][1], F.r[1][1], t), lerp(z1, zr, t)), Bp = pt(lerp(F.a[1][0], F.r[0][0], t), lerp(F.a[1][1], F.r[0][1], t), lerp(z1, zr, t)); c.moveTo(A[0], A[1]); c.lineTo(Bp[0], Bp[1]); }
      c.stroke();
    }
  }
  c.strokeStyle = tono(col, 1.18); c.lineWidth = Math.max(1, V.s * 0.12); c.beginPath(); c.moveTo(R0[0], R0[1]); c.lineTo(R1[0], R1[1]);
  if (!capanna) for (const [a, r] of [[0, R0], [1, R1], [2, R1], [3, R0]]) { c.moveTo(Q[a][0], Q[a][1]); c.lineTo(r[0], r[1]); }
  c.stroke();
}
function cupola(c, V, P) {   // una cupola: anelli sempre più piccoli e più alti
  const st = P.st, b = P.bb, cx = (b[0] + b[2]) / 2, cy = (b[1] + b[3]) / 2, r = (b[2] - b[0]) / 2, N = 7, col = st.colcupola || '#8fa8b8';
  for (let i = 0; i <= N; i++) { const th = i / N * Math.PI / 2, rr = r * Math.cos(th) + 0.01, z = P.z1 + r * Math.sin(th) * (st.alta || 0.9);
    pianoA(c, V, z); const lu = 0.82 + 0.3 * i / N;
    c.fillStyle = tono(col, lu); c.beginPath(); c.arc(cx, cy, rr, 0, 7); c.fill();
    if (i < N) { c.fillStyle = tono(col, lu * 1.12); c.beginPath(); c.arc(cx + LUCE[0] * rr * 0.35, cy + LUCE[1] * rr * 0.35, rr * 0.55, 0, 7); c.fill(); }
    if (i === 0 && st.costoloni) { c.strokeStyle = tono(col, 0.7); c.lineWidth = 0.25; c.beginPath(); for (let a = 0; a < 8; a++) { c.moveTo(cx, cy); c.lineTo(cx + Math.cos(a * Math.PI / 4) * rr, cy + Math.sin(a * Math.PI / 4) * rr); } c.stroke(); }
  }
  if (st.lanterna) { const z = P.z1 + r * (st.alta || 0.9); pianoA(c, V, z + 1.5); c.fillStyle = '#e8e2d4'; c.beginPath(); c.arc(cx, cy, r * 0.18, 0, 7); c.fill(); pianoA(c, V, z + 3); c.fillStyle = '#c9a850'; c.beginPath(); c.arc(cx, cy, r * 0.08, 0, 7); c.fill(); }
}
function volta(c, V, P) {   // un tetto a botte (hangar), sul rettangolo: lato 0→1 lungo
  const q = P.p, st = P.st, N = 8, rise = (st.alzata || 0.4) * Math.hypot(q[3][0] - q[0][0], q[3][1] - q[0][1]), col = st.coltetto || '#9aa3ab';
  const pt = (x, y, z) => { const p = proietta(V, x, y, z); return [p.x, p.y]; };
  const nl = (a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1; return [dy / l, -dx / l]; };
  const n0 = nl(q[3], q[0]);
  c.setTransform(1, 0, 0, 1, 0, 0);
  // le due testate (semicerchi verticali)
  for (const [a, b] of [[1, 2], [3, 0]]) { const l = P.lati[a]; if ((V.cx - l.ax) * l.nx + (V.cy - l.ay) * l.ny <= 0) continue;
    c.fillStyle = tono(st.muro, luce(l.nx, l.ny)); c.beginPath(); for (let i = 0; i <= N; i++) { const t = i / N, x = lerp(q[a][0], q[b][0], t), y = lerp(q[a][1], q[b][1], t), p = pt(x, y, P.z1 + rise * Math.sin(Math.PI * t)); i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]); } c.closePath(); c.fill(); }
  for (let i = 0; i < N; i++) {
    const t0 = i / N, t1 = (i + 1) / N, z0 = P.z1 + rise * Math.sin(Math.PI * t0), z1 = P.z1 + rise * Math.sin(Math.PI * t1);
    const A = pt(lerp(q[0][0], q[3][0], t0), lerp(q[0][1], q[3][1], t0), z0), Bp = pt(lerp(q[1][0], q[2][0], t0), lerp(q[1][1], q[2][1], t0), z0), Cp = pt(lerp(q[1][0], q[2][0], t1), lerp(q[1][1], q[2][1], t1), z1), D = pt(lerp(q[0][0], q[3][0], t1), lerp(q[0][1], q[3][1], t1), z1);
    const pend = Math.cos(Math.PI * (t0 + t1) / 2), lu = 0.84 + 0.26 * Math.max(0, -pend * (n0[0] * LUCE[0] + n0[1] * LUCE[1])) + (1 - Math.abs(pend)) * 0.1;
    c.fillStyle = tono(col, lu); c.beginPath(); c.moveTo(A[0], A[1]); c.lineTo(Bp[0], Bp[1]); c.lineTo(Cp[0], Cp[1]); c.lineTo(D[0], D[1]); c.closePath(); c.fill();
    c.strokeStyle = tono(col, lu * 0.86); c.lineWidth = 1; c.stroke();
  }
}
function disegnaAlto(c, V, o, O) {   // alberi, palme, pini (fette in prospettiva) e pali
  const C = o.C;
  if (C.palo) { disegnaPalo(c, V, o); return; }
  const m = o.t === 'albero' ? O.alberi[o.k || 0] : o.t === 'pino' ? O.pini[o.k || 0] : O.palma;
  const h = o.h || (o.t === 'palma' ? 7 : o.t === 'pino' ? 6.5 : 5.5), base = o.t === 'palma' ? h - 0.6 : o.t === 'pino' ? 1.2 : h * 0.35, dz = (h - base) / m.NZ * (o.t === 'palma' ? 1.2 : 1);
  const sc = (o.s || 1) * V.s / PXM, rot = (o.a || 0) + V.phi, sx = V.X(o.x, o.y), sy = V.Y(o.x, o.y);
  // il tronco
  if (o.t !== 'pino' || true) { const p0 = proietta(V, o.x, o.y, 0), x0 = p0.x, y0 = p0.y, p1 = proietta(V, o.x, o.y, base + dz), x1 = p1.x, y1 = p1.y;
    c.setTransform(1, 0, 0, 1, 0, 0); c.strokeStyle = o.t === 'palma' ? '#8a6a44' : '#5e4630'; c.lineWidth = Math.max(1.5, V.s * (o.t === 'palma' ? 0.32 : 0.4)); c.lineCap = 'round'; c.beginPath(); c.moveTo(x0, y0);
    if (o.t === 'palma') { const pm = proietta(V, o.x + 0.4, o.y - 0.2, base * 0.5); c.quadraticCurveTo(pm.x, pm.y, x1, y1); } else c.lineTo(x1, y1); c.stroke(); }
  if (o.t !== 'palma') {   // la chioma: dischi morbidi uno sull'altro, sempre più piccoli salendo (a cupola l'albero, a punta il pino)
    const pino = o.t === 'pino', R0 = m.NX / 2 / PXM * (o.s || 1) * (pino ? 0.92 : 1.0), P = pino ? [1, 0.8, 0.6, 0.4, 0.22] : [0.86, 1, 0.94, 0.74, 0.46], sp = chioma((pino ? ['#2c6a3c', '#27603a', '#33743f'] : ['#3f8f3a', '#4c9c40', '#378236', '#5aa646'])[(o.k || 0) % (pino ? 3 : 4)], pino);
    for (let i = 0; i < 5; i++) { const z = base + (h - base) * (pino ? i / 4.4 : i / 5), k = V.H / (V.H - z), r = R0 * P[i] * V.s * k;
      c.setTransform(1, 0, 0, 1, V.ax + (sx - V.ax) * k, V.ay + (sy - V.ay) * k); c.globalAlpha = i ? 0.96 : 1; c.drawImage(sp, -r, -r, r * 2, r * 2); }
    c.globalAlpha = 1; return;
  }
  const co = Math.cos(rot), si = Math.sin(rot), hx = m.NX / 2, hy = m.NY / 2;
  for (let z = 0; z < m.NZ; z++) { const f = m.fette[z]; if (!f) continue; const k = V.H / (V.H - (base + z * dz)), s = sc * k;
    c.setTransform(co * s, si * s, -si * s, co * s, V.ax + (sx - V.ax) * k, V.ay + (sy - V.ay) * k); c.drawImage(f, -hx - 1, -hy - 1, m.NX + 2, m.NY + 2); }
}
// un disco di chioma: verde con la luce da nord-ovest, il bordo frastagliato e qualche ciuffo più chiaro
const CHIOME = {};
function chioma(col, pino) {
  const key = col + (pino ? 'p' : ''); if (CHIOME[key]) return CHIOME[key];
  const n = 128, cv = tela(n, n), g = cv.getContext('2d'), r = rng(col.charCodeAt(1) * 31 + col.charCodeAt(3));
  g.translate(n / 2, n / 2); g.beginPath(); const L = pino ? 13 : 9;
  for (let i = 0; i <= 72; i++) { const a = i / 72 * Math.PI * 2, rr = n * 0.47 * (1 - (pino ? 0.10 : 0.07) * (0.5 + 0.5 * Math.cos(a * L)) - 0.03 * Math.cos(a * 4 + 1)); if (i) g.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); else g.moveTo(Math.cos(a) * rr, Math.sin(a) * rr); }
  g.closePath(); const gr = g.createRadialGradient(-n * 0.14, -n * 0.17, n * 0.04, 0, 0, n * 0.48); gr.addColorStop(0, tono(col, 1.32)); gr.addColorStop(0.55, col); gr.addColorStop(1, tono(col, 0.62)); g.fillStyle = gr; g.fill(); g.clip();
  for (let i = 0; i < 26; i++) { const a = r() * 7, d = r() * n * 0.4, rr = n * (0.05 + r() * 0.07); g.fillStyle = i % 3 ? 'rgba(255,255,200,0.07)' : 'rgba(0,30,0,0.10)'; g.beginPath(); g.arc(Math.cos(a) * d, Math.sin(a) * d, rr, 0, 7); g.fill(); }
  return CHIOME[key] = cv;
}
function disegnaPalo(c, V, o) {   // lampioni, semafori, cartelli: un palo in prospettiva (o steso a terra, se abbattuto)
  c.setTransform(1, 0, 0, 1, 0, 0);
  const t = o.t, h = o.h || (t === 'lampione' ? 7 : t === 'semaforo' ? 5 : t === 'bandiera' ? 9 : t === 'manica' ? 6 : 2.6), lw = Math.max(1.2, V.s * 0.16);
  if (o.giu) {   // steso per terra, nella direzione in cui è caduto
    const x1 = o.x + Math.cos(o.giuA) * h, y1 = o.y + Math.sin(o.giuA) * h;
    c.strokeStyle = 'rgba(0,0,0,0.25)'; c.lineWidth = lw * 1.6; c.lineCap = 'round'; c.beginPath(); c.moveTo(V.X(o.x, o.y) + 2, V.Y(o.x, o.y) + 3); c.lineTo(V.X(x1, y1) + 2, V.Y(x1, y1) + 3); c.stroke();
    c.strokeStyle = '#5b5f66'; c.lineWidth = lw; c.beginPath(); c.moveTo(V.X(o.x, o.y), V.Y(o.x, o.y)); c.lineTo(V.X(x1, y1), V.Y(x1, y1)); c.stroke(); return;
  }
  const [ox, oy] = [0.42, 0.62], b = proietta(V, o.x, o.y, 0), bx = b.x, by = b.y, tp = proietta(V, o.x, o.y, h), tx = tp.x, ty = tp.y;
  c.strokeStyle = 'rgba(10,14,24,0.22)'; c.lineWidth = lw; c.lineCap = 'round'; c.beginPath(); c.moveTo(bx, by); c.lineTo(V.X(o.x + ox * h, o.y + oy * h), V.Y(o.x + ox * h, o.y + oy * h)); c.stroke();
  c.strokeStyle = t === 'cartello' ? '#7c8088' : t === 'bandiera' ? '#cfd3d8' : '#4f545c'; c.lineWidth = lw; c.beginPath(); c.moveTo(bx, by); c.lineTo(tx, ty); c.stroke();
  if (t === 'lampione') {
    const a = o.a || 0, ex = o.x + Math.cos(a) * 1.6, ey = o.y + Math.sin(a) * 1.6, e = proietta(V, ex, ey, h);
    c.beginPath(); c.moveTo(tx, ty); c.lineTo(e.x, e.y); c.stroke();
    pianoA(c, V, h - 0.1); c.fillStyle = '#3c4048'; c.save(); c.translate(ex, ey); c.rotate(a); c.fillRect(-0.45, -0.22, 0.9, 0.44); c.fillStyle = '#fff3c4'; c.fillRect(-0.3, -0.12, 0.6, 0.24); c.restore();
  } else if (t === 'semaforo') {
    const a = o.a || 0; pianoA(c, V, h); c.save(); c.translate(o.x, o.y); c.rotate(a); c.fillStyle = '#2a2c30'; c.fillRect(-0.25, -0.55, 0.5, 1.1); c.fillStyle = '#e8483c'; c.fillRect(-0.12, -0.42, 0.24, 0.22); c.fillStyle = '#f2c230'; c.fillRect(-0.12, -0.11, 0.24, 0.22); c.fillStyle = '#5ad06a'; c.fillRect(-0.12, 0.2, 0.24, 0.22); c.restore();
  } else if (t === 'cartello') {
    pianoA(c, V, h); c.save(); c.translate(o.x, o.y); c.rotate(o.a || 0); c.fillStyle = o.col || '#2f6fd8'; c.fillRect(-0.45, -0.45, 0.9, 0.9); c.strokeStyle = '#f4f0e6'; c.lineWidth = 0.08; c.strokeRect(-0.36, -0.36, 0.72, 0.72); c.restore();
  } else if (t === 'bandiera') {
    pianoA(c, V, h - 0.4); c.save(); c.translate(o.x, o.y); c.rotate(o.a || 0); const cols = o.cols || ['#3a9a4a', '#f4f0e6', '#d83a34']; for (let i = 0; i < 3; i++) { c.fillStyle = cols[i]; c.fillRect(0.1 + i * 0.6, -0.5, 0.6, 1); } c.restore();
  } else if (t === 'manica') {
    pianoA(c, V, h - 0.3); c.save(); c.translate(o.x, o.y); c.rotate(o.a || 0); for (let i = 0; i < 5; i++) { c.fillStyle = i % 2 ? '#f4f0e6' : '#f07a28'; c.fillRect(0.2 + i * 0.5, -0.3 + i * 0.04, 0.5, 0.6 - i * 0.08); } c.restore();
  }
}

// ---------- la carta (tutta la mappa, piccola) ----------
function carta(M, ppm = 0.5) {   // ppm: punti per metro
  const n = Math.ceil(M.W * ppm), cv = tela(n, n), g = cv.getContext('2d');
  g.fillStyle = '#2f6c98'; g.fillRect(0, 0, n, n);
  g.setTransform(ppm, 0, 0, ppm, 0, 0);
  const ops = M.ops.slice().sort((a, b) => a.z - b.z || a.i - b.i);
  for (const o of ops) o.f(g, 2);
  for (const e of M.edifici) for (const P of e.parti) { if (P.z0 > 0.5 && !P.st.carta) continue; g.fillStyle = P.st.carta || (P.st.coltegole ? tono(P.st.coltegole, 0.95) : P.st.coltetto || tono(P.st.muro || '#bbbbbb', 0.8)); g.beginPath(); P.p.forEach((q, i) => i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1])); g.closePath(); g.fill(); g.strokeStyle = 'rgba(30,30,40,0.5)'; g.lineWidth = 1 / ppm; g.stroke(); }
  for (const o of M.alti) if (o.t === 'albero' || o.t === 'pino' || o.t === 'palma') { g.fillStyle = o.t === 'palma' ? '#4f9a4a' : '#2f6a2e'; g.beginPath(); g.arc(o.x, o.y, 2.4, 0, 7); g.fill(); }
  return cv;
}

return { PXM, TS, TM, GM, MU, FRENA, FONDI, COSE, MURI, STILI, stile, contorno, via, clamp, lerp, sstep, angd, rng, hash, rumore, fbm, liscia, ricampiona, tartaruga, linea, puntoA, scosta, rett, tondo, arrotondato, dentro, scatola,
  nuovoMondo, fondoIn, muroVicino, coseVicine, spostaCosa, rifaiGrigliaCose, altiVicini, luogoIn, segna, vista, preparaRiquadri, sistemaPali, riquadro, dipingi, maschera, RQ, BD, disegnaTerra, disegnaCose, disegnaAlti, pilaSu, pila, modelli, modelloDi, AUTO_STILI, AUTO_COL, stileAuto, versoStrada, latoVerso, NEGOZI, proietta, pianoA, carta, trame, tono, mescola, tela };
})();
if (typeof module !== 'undefined') module.exports = MAPPA;
