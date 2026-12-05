// ---------- le ruote: gomma, cerchio con canale e razze, disco, pinza ----------
// Nella ruota l'asse è y (la faccia in vista guarda verso +y), il centro è l'origine.
const giroAng = (a, b) => { let d = (a - b) % (2 * PI); if (d > PI) d -= 2 * PI; if (d < -PI) d += 2 * PI; return d; };
// una curva liscia per alcuni punti [r, y]: tra un punto e l'altro ne aggiunge n
function profilo(pts, n) {
  const o = [], P = i => pts[Math.max(0, Math.min(pts.length - 1, i))];
  for (let i = 0; i < pts.length - 1; i++) for (let s = 0; s < n; s++) { const t = s / n, a = P(i - 1), b = P(i), c = P(i + 1), d = P(i + 2), t2 = t * t, t3 = t2 * t;
    o.push([0, 1].map(q => 0.5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t2 + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t3))); }
  o.push(pts[pts.length - 1]); return o;
}
// I disegni dei cerchi: per ognuno, la sagoma del metallo vista di fronte (negativa dove c'è metallo) in funzione di raggio e angolo.
const CERCHI = [
  { nome: 'DOPPIE RAZZE', conc: 0.050, sp: 0.030, razze: (r, th, rc) => { let g = 1; for (let k = 0; k < 5; k++) for (const s of [-1, 1]) { const a = k * 2 * PI / 5 + PI / 2 + s * (0.085 + 0.20 * r / rc); g = smin(g, Math.abs(giroAng(th, a)) * r - (0.0135 - 0.004 * r / rc), 0.012); } return g; } },
  { nome: 'OTTO RAZZE', conc: 0.030, sp: 0.032, razze: (r, th, rc) => { let g = 1; for (let k = 0; k < 8; k++) { const a = k * PI / 4 + PI / 2; g = smin(g, Math.abs(giroAng(th, a)) * r - (0.019 - 0.007 * r / rc), 0.016); } return g; } },
  { nome: 'CINQUE RAZZE', conc: 0.060, sp: 0.034, razze: (r, th, rc) => { let g = 1; for (let k = 0; k < 5; k++) { const a = k * 2 * PI / 5 + PI / 2; g = smin(g, Math.abs(giroAng(th, a)) * r - (0.030 - 0.012 * r / rc), 0.02); } return g; } }
];
// R raggio della gomma, w larghezza, rc raggio del cerchio. Rende due maglie: quella che gira (gomma, cerchio, disco) e quella ferma (pinza).
function ruota(R, w, rc, disegno) {
  const C = CERCHI[disegno], m = nuovaMaglia(), hw = w / 2, yo = hw - 0.028, rb = rc - 0.012;
  // la gomma: tallone, fianco bombato, spalla tonda, battistrada appena curvo
  const meta = [[rc + 0.004, hw - 0.022], [rc + 0.016, hw - 0.006], [rc + 0.04, hw + 0.004], [(rc + R) / 2 + 0.008, hw + 0.007], [R - 0.034, hw + 0.001], [R - 0.016, hw - 0.012], [R - 0.005, hw - 0.030], [R - 0.0005, hw - 0.055], [R + 0.001, hw * 0.4], [R + 0.0018, 0]];
  const dietro = meta.map(p => [p[0], -p[1]]), davanti = meta.slice(0, -1).reverse();
  tornio(m, profilo(dietro.concat(davanti), 4), 72, K.GOMMA);
  // il cerchio: il bordo lucido, il canale (che si vede tra le razze), il fondo
  tornio(m, profilo([[rc + 0.005, hw - 0.024], [rc + 0.008, hw - 0.010], [rc + 0.002, hw - 0.004], [rc - 0.006, hw - 0.008], [rb, yo]], 4), 64, K.BORDO);
  tornio(m, profilo([[rb, yo], [rb - 0.004, yo - 0.03], [rb - 0.022, yo - 0.07], [rb - 0.022, -hw + 0.06], [rb - 0.004, -hw + 0.02]], 3), 48, K.SCURO);
  // le razze: una lastra con la sagoma del disegno, incurvata verso il mozzo
  const yf = r => yo - C.conc * Math.pow(1 - sstep(0.06, rb - 0.006, r), 1.4) - 0.004;
  const sag = (u, v) => { const r = Math.hypot(u, v), th = Math.atan2(v, u); let g = smin(C.razze(r, th, rc), r - 0.068, 0.014); g = smin(g, (rb - 0.022) - r, 0.012); return Math.max(g, r - (rb + 0.002)); };
  lastra(m, sag, -rc, rc, -rc, rc, 0.0065, C.sp, (u, v, wq) => [u, yf(Math.hypot(u, v)) + wq, v], K.CERCHIO, K.CERCHIO);
  // il coprimozzo e i dadi
  const yh = yf(0);
  tornio(m, profilo([[0.036, yh - 0.004], [0.034, yh + 0.006], [0.022, yh + 0.011], [0.0001, yh + 0.012]], 3), 24, K.SCURO);
  const dado = nuovaMaglia(); tornio(dado, [[0.0095, -0.004], [0.0095, 0.012], [0.0095, 0.012], [0.0001, 0.012]], 6, K.SCURO);
  for (let k = 0; k < 5; k++) { const a = k * 2 * PI / 5 + PI / 2 + PI / 5; unisci(m, dado, M4.tras(Math.cos(a) * 0.052, yh, Math.sin(a) * 0.052)); }
  // il disco del freno, dietro le razze
  const yd = yo - C.conc - C.sp - 0.028, rd = rb - 0.045;
  tornio(m, [[rd, yd - 0.026], [rd, yd], [rd, yd], [0.085, yd], [0.085, yd], [0.085, yd + 0.02], [0.085, yd + 0.02], [0.045, yd + 0.02]], 48, K.DISCO);
  tornio(m, [[0.085, yd - 0.026], [rd, yd - 0.026]], 32, K.DISCO);
  // la pinza: un arco che abbraccia il disco, ferma
  const p = nuovaMaglia(), rm = rd - 0.034, ac = PI * 0.92;
  lastra(p, (u, v) => { const r = Math.hypot(u, v), th = Math.atan2(v, u); return Math.max(Math.abs(r - rm) - 0.040, Math.abs(giroAng(th, ac)) * rm - 0.105 * (1 - 0.25 * Math.abs(r - rm) / 0.04)) - 0.0; }, -rc, rc, -rc, rc, 0.008, 0.075, (u, v, wq) => [u, yd + 0.030 + wq, v], K.PINZA, K.PINZA);
  return { gira: m, ferma: p, R, w, rd: [0.092, rd] };
}
