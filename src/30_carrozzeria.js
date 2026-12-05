// ---------- la carrozzeria: dal disegno alla maglia ----------
// Un'auto è descritta come la si disegna sui fogli: la vista di fianco, quella dall'alto, il muso e la coda. Ogni vista è una superficie «ad altezza»:
//   Wb(x, z)  mezza larghezza del corpo (il fianco, visto di lato)      Tb(x, y)  altezza del corpo (cofano, spalle, baule: visto dall'alto)
//   Xf(y, z)  dove arriva il muso (visto da davanti)                     Xr(y, z)  dove arriva la coda (vista da dietro)
//   Wg(x, z)  mezza larghezza dell'abitacolo (i vetri di fianco)         Tg(x, y)  altezza dell'abitacolo (parabrezza, tetto, lunotto)
// Il corpo è quello che sta dentro a tutte le sue superfici, con gli spigoli raccordati; l'abitacolo gli si appoggia sopra; i passaruota vengono scavati.
// Misure in metri: x in avanti, y a sinistra, z in su; l'auto è simmetrica, quindi le funzioni ricevono y ≥ 0.
const ZONA = { LATO: 1, SOPRA: 2, SOTTO: 3, MUSO: 4, CODA: 5, VLATO: 6, TETTO: 7, ARCO: 8 };
function carrozzeria(D, h) {
  const p = 0.006, x0 = D.xR - 0.14, x1 = D.xF + 0.14, ym = D.largMax + 0.14, zm = D.alt + 0.12;
  const Wb = campo2(D.Wb, x0, x1, 0, zm, p), Tb = campo2(D.Tb, x0, x1, 0, ym, p), Xf = campo2(D.Xf, 0, ym, 0, zm, p), Xr = campo2(D.Xr, 0, ym, 0, zm, p), Wg = campo2(D.Wg, x0, x1, 0, zm, p), Tg = campo2(D.Tg, x0, x1, 0, ym, p);
  const c = { a: 0, b: 0, c: 0, d: 0, e: 0, ag: 0, bg: 0, fB: 0, fG: 0, arco: 0 };   // i vincoli dell'ultimo punto calcolato
  const f = (x, y, z) => {
    if (y < 0) y = -y;
    const a = (y - Wb.v(x, z)) * Wb.n(x, z), b = (z - Tb.v(x, y)) * Tb.n(x, y), cc = D.zb(x, y) - z, d = (x - Xf.v(y, z)) * Xf.n(y, z), e = (Xr.v(y, z) - x) * Xr.n(y, z);
    let fB = smax(a, b, D.kSpalla(x)); fB = smax(fB, d, D.kMuso); fB = smax(fB, e, D.kCoda); fB = smax(fB, cc, D.kFondo);
    const ag = (y - Wg.v(x, z)) * Wg.n(x, z), bg = (z - Tg.v(x, y)) * Tg.n(x, y); let fG = smax(ag, bg, D.kTetto); if (D.zG - z > fG) fG = D.zG - z;
    let ar = -1; for (let q = 0; q < 2; q++) { const dd = Math.hypot(x - D.assi[q], z - D.rr) - D.arco[q], hh = dd > D.yArco - y ? dd : D.yArco - y; if (-hh > ar) ar = -hh; }
    c.a = a; c.b = b; c.c = cc; c.d = d; c.e = e; c.ag = ag; c.bg = bg; c.fB = fB; c.fG = fG; c.arco = ar;
    let v = smin(fB, fG, D.kBase || 0.012); if (D.extra) v = D.extra(x, y, z, v, c);
    return smax(v, ar, 0.014);
  };
  let t0 = performance.now(); const tempi = {};
  let m = reteSuperficie(f, [x0, x1, -h, ym, 0.03, zm], h); tempi.rete = performance.now() - t0; t0 = performance.now();
  proietta(m, f); dividi(m, (x, y) => y, -1, null, f); m = pulisci(m);
  // di ogni punto: che parte dell'auto è (serve a scegliere i materiali), e quanto è in ombra
  const P = m.P, n = m.O.length;
  for (let i = 0; i < n; i++) {
    f(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]);
    if (c.arco > Math.min(c.fB, c.fG) - 0.004) m.G[i] = ZONA.ARCO;
    else if (c.fG < c.fB) m.G[i] = c.ag > c.bg ? ZONA.VLATO : ZONA.TETTO;
    else { let g = ZONA.LATO, v = c.a; if (c.b > v) { v = c.b; g = ZONA.SOPRA; } if (c.d > v) { v = c.d; g = ZONA.MUSO; } if (c.e > v) { v = c.e; g = ZONA.CODA; } if (c.c > v) g = ZONA.SOTTO; m.G[i] = g; }
  }
  occlusione(m, f); tempi.rifinitura = performance.now() - t0; t0 = performance.now();
  const zonaTri = t => { const a = m.G[m.T[t * 3]], b = m.G[m.T[t * 3 + 1]], cz = m.G[m.T[t * 3 + 2]]; return a === b || a === cz ? a : b === cz ? b : a; };
  const ctx = { D, f, c, m, Wb, Tb, Xf, Xr, Wg, Tg, zonaTri,
    // taglia e colora: dove g < 0, i triangoli del materiale «da» nelle zone date diventano k
    taglia(g, k, zone, da = K.VERNICE) { dividi(m, g, k, (k0, t) => k0 === da && (!zone || zone.includes(zonaTri(t))), f); },
    vinc(x, y, z) { f(x, y, z); return c; } };
  // passaruota e fondo: neri, con il bordo tagliato netto lungo l'arco e lungo il filo del sottoscocca
  ctx.taglia((x, y, z) => { let g = 1; for (let q = 0; q < 2; q++) g = Math.min(g, Math.max(Math.hypot(x - D.assi[q], z - D.rr) - D.arco[q] - 0.003, D.yArco - 0.03 - y)); return g; }, K.SOTTO);
  ctx.taglia((x, y, z) => z - D.zb(x, y) - 0.008, K.SOTTO);
  if (D.materiali) D.materiali(ctx);
  specchia(m); tempi.materiali = performance.now() - t0;
  // un po' d'ombra in più verso il basso: lì sotto arriva meno luce
  for (let i = 0; i < m.O.length; i++) m.O[i] *= 0.55 + 0.45 * sstep(0.10, 0.42, m.P[i * 3 + 2]);
  return { m, ctx, tempi };
}
// i tratti (linee delle porte e simili) come li vuole il disegno: liste di spezzate [[u, v], [u, v], ...] → segmenti
function tratti(spezzate, max) {
  const o = []; for (const s of spezzate) for (let i = 0; i < s.length - 1; i++) o.push(s[i][0], s[i][1], s[i + 1][0], s[i + 1][1]);
  if (o.length / 4 > max) console.warn('troppi tratti: ' + o.length / 4 + ' su ' + max); return new Float32Array(o.slice(0, max * 4));
}
