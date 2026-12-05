// ---------- FURETTO: compatta a tre porte, corta e larga di spalle, con i parafanghi squadrati (disegno originale) ----------
function disegnoFuretto() {
  const assi = [-1.28, 1.28], rr = 0.318, arco = [0.368, 0.365];
  const Zc = curva([[-2.10, 0.93], [-1.96, 0.985], [-1.60, 0.995], [-1.00, 0.98], [0.00, 0.96], [0.95, 0.925], [1.28, 0.885], [1.75, 0.80], [1.98, 0.705], [2.10, 0.62], [2.2, 0.55]], 0.05);
  const Zs = curva([[-2.10, 0.84], [-1.80, 0.895], [-1.28, 0.895], [-0.50, 0.87], [0.50, 0.845], [1.28, 0.81], [1.80, 0.70], [2.00, 0.60], [2.2, 0.48]], 0.06);
  const Ysh = curva([[-2.12, 0.64], [-1.98, 0.80], [-1.75, 0.872], [-1.28, 0.892], [-0.50, 0.885], [0.50, 0.882], [1.28, 0.888], [1.62, 0.872], [1.95, 0.79], [2.18, 0.60]], 0.05);
  const Tb = (x, y) => { const zs = Zs(x), q = y / Ysh(x); return zs + (Zc(x) - zs) * (1 - Math.pow(q, 3.0)) + 0.014 * gobba(y, 0.70, 0.16) * gobba(x, 1.3, 0.45) + 0.014 * gobba(y, 0, 0.26) * sstep(0.9, 1.25, x) * (1 - sstep(1.7, 2.0, x)); };
  const rientro = curva([[-2.1, 0.02], [-1.28, 0.02], [-0.6, 0.045], [0.6, 0.045], [1.28, 0.02], [2.1, 0.02]], 0.12);
  const Wb = (x, z) => { const zs = Zs(x), ys = Ysh(x); if (z > zs) return ys - (z - zs) * 0.3;
    const t = (zs - z) / (zs - 0.15); let w = ys - rientro(x) * Math.pow(t, 2.2);
    w += 0.026 * (1 - sstep(0.20, 0.27, z)) * sstep(-0.95, -0.85, x) * (1 - sstep(0.85, 0.95, x));                    // le minigonne
    for (let q = 0; q < 2; q++) { const dd = Math.hypot(x - assi[q], z - rr); w += 0.042 * (1 - sstep(arco[q] + 0.07, arco[q] + 0.105, dd)) * sstep(0.13, 0.24, z); }   // i parafanghi squadrati
    return w; };
  const zb = x => x > 1.75 ? 0.12 : x > -1.55 ? 0.135 : 0.135 + (-1.55 - x) * 0.30;
  const Xn = curva([[0.06, 2.02], [0.15, 2.05], [0.30, 2.06], [0.46, 2.05], [0.56, 2.025], [0.64, 1.965], [0.72, 1.86], [0.9, 1.6], [1.4, 1.3]], 0.025);
  const Sf = y => 0.25 * Math.pow(y / 0.9, 2.6);
  const Xf = (y, z) => { let x = Xn(z) - Sf(y);
    x -= 0.045 * sstep(0, 0.035, -rettTondo(y, z, 0, 0.295, 0.54, 0.10, 0.04));                                       // la bocca larga
    x -= 0.018 * sstep(0, 0.02, -rettTondo(y, z, 0, 0.605, 0.41, 0.036, 0.022));                                       // la calandra tra i fari
    return x; };
  const Xt = curva([[0.20, -1.86], [0.34, -1.94], [0.50, -1.96], [0.80, -1.955], [0.95, -1.935], [1.05, -1.89], [1.4, -1.6]], 0.02);
  const Sr = y => 0.17 * Math.pow(y / 0.9, 3.0);
  const Xr = (y, z) => Xt(z) + Sr(y) + 0.07 * sstep(0, 0.03, -rettTondo(y, z, 0, 0.30, 0.20, 0.062, 0.05));
  const kS = curva([[-2.1, 0.04], [-1.3, 0.045], [0, 0.035], [1.3, 0.045], [2.1, 0.06]], 0.15);
  const Rg = curva([[1.50, 0.1], [1.38, 0.3], [1.12, 0.75], [0.98, 0.90], [0.70, 1.10], [0.42, 1.27], [0.20, 1.36], [-0.05, 1.405], [-0.40, 1.42], [-0.90, 1.415], [-1.30, 1.39], [-1.52, 1.335], [-1.70, 1.17], [-1.86, 0.99], [-1.93, 0.88], [-1.97, 0.3], [-2.05, 0.1]], 0.035);
  const Yg = curva([[1.2, 0.60], [0.9, 0.70], [0.4, 0.765], [-0.4, 0.778], [-1.2, 0.765], [-1.7, 0.725], [-2.0, 0.68]], 0.08);
  const xs = (x, y) => { const s = sstep(-0.9, -0.2, x); return x + (0.30 * s - 0.10 * (1 - s)) * y * y; };
  const Tg = (x, y) => Rg(xs(x, y)) - 0.045 * Math.pow(y / 0.6, 2.2);
  const Wg = (x, z) => { const u = z - 0.9; return Yg(x) - u * 0.30 - 0.25 * (u > 0 ? u * u : 0); };
  const zBassa = curva([[-2.1, 0.38], [-1.72, 0.36], [-1.6, 0.20], [-0.9, 0.19], [0.9, 0.19], [1.7, 0.175], [2.2, 0.175]], 0.02);
  function materiali(ctx) {
    const V = ctx.vinc, Tbv = ctx.Tb.v;
    const vLato = (x, y, z) => smax(smax(V(x, y, z).bg + 0.062, Tbv(x, y) + 0.018 + 0.05 * sstep(-0.3, -1.1, x) - z, 0.03), -1.18 - 0.42 * (z - 0.9) - x, 0.06);   // il montante dietro è largo: è una compatta, non una familiare
    const vPara = (x, y, z) => smax(smax(V(x, y, z).ag + 0.060, Tbv(x, y) + 0.035 - z, 0.03), 0.30 - xs(x, y), 0.04);
    const vLun = (x, y, z) => smax(smax(V(x, y, z).ag + 0.065, Tbv(x, y) + 0.04 - z, 0.03), xs(x, y) + 1.565, 0.03);
    for (const [g, zona] of [[vLato, ZONA.VLATO], [vPara, ZONA.TETTO], [vLun, ZONA.TETTO]]) { ctx.taglia((x, y, z) => g(x, y, z) - 0.013, K.LUCIDO, [zona]); ctx.taglia(g, K.VETRO, [zona], K.LUCIDO); }
    // i fari: due rettangoli smussati che girano l'angolo; i fanali: due torrette ai lati del portellone
    ctx.taglia((x, y, z) => smax(smax(rettTondo(y, z, 0.66, 0.612 + (y - 0.66) * 0.10, 0.215, 0.052, 0.03), 0.455 + (0.66 - z) * 0.5 - y, 0.02), 1.60 - x, 0.03), K.FARO);
    ctx.taglia((x, y, z) => smax(smax(Math.max(0.745 - z, z - 0.985), 0.625 - y, 0.03), x + 1.66, 0.03), K.STOP, [ZONA.CODA, ZONA.LATO, ZONA.SOPRA]);
    ctx.taglia((x, y, z) => Math.max(rettTondo(y, z, 0, 0.295, 0.518, 0.078, 0.028), 1.8 - x), K.GRIGLIA, [ZONA.MUSO]);
    ctx.taglia((x, y, z) => Math.max(rettTondo(y, z, 0, 0.605, 0.40, 0.026, 0.016), 1.8 - x), K.GRIGLIA, [ZONA.MUSO]);
    ctx.taglia((x, y, z) => Math.max(rettTondo(y, z, 0.735, 0.30, 0.075, 0.07, 0.03), 1.6 - x), K.GRIGLIA, [ZONA.MUSO, ZONA.LATO]);
    ctx.taglia((x, y, z) => Math.max(rettTondo(y, z, 0, 0.30, 0.175, 0.04, 0.035), x + 1.7), K.SOTTO, [ZONA.CODA]);
    ctx.taglia((x, y, z) => Math.max(rettTondo(y, z, 0, 0.60, 0.30, 0.075, 0.025), x + 1.7), K.LUCIDO, [ZONA.CODA]);
    // il filo nero attorno ai passaruota e la fascia bassa
    ctx.taglia((x, y, z) => { let g = 1; for (let q = 0; q < 2; q++) g = Math.min(g, Math.hypot(x - assi[q], z - rr) - arco[q] - 0.03); return Math.max(g, 0.7 - y); }, K.NERO, [ZONA.LATO]);
    ctx.taglia((x, y, z) => Math.max(z - (0.43 - 0.22 * sstep(0.5, 0.8, y)), x + 1.6), K.NERO, [ZONA.CODA, ZONA.LATO, ZONA.SOTTO]);
    ctx.taglia((x, y, z) => z - zBassa(x), K.NERO);
  }
  const cerchio = (cx, cz, r, n) => Array.from({ length: n + 1 }, (_, i) => [cx + Math.cos(i / n * 2 * PI) * r, cz + Math.sin(i / n * 2 * PI) * r]);
  const linee = {
    S: [[[0.80, 0.20], [0.78, 0.55], [0.80, 0.80], [0.86, 0.89]], [[-0.40, 0.20], [-0.42, 0.60], [-0.44, 0.90]], [[-0.40, 0.20], [0.80, 0.20]],
      [[1.70, 0.60], [1.56, 0.585]], [[-1.62, 0.55], [-1.72, 0.745]], [[-0.30, 0.82], [-0.14, 0.82]], cerchio(-1.02, 0.82, 0.065, 8)],
    T: [[[0.92, 0.80], [1.40, 0.80], [1.78, 0.74], [1.90, 0.45], [1.945, 0.2], [1.955, 0]], [[0.92, 0.80], [0.97, 0.4], [0.985, 0]]],
    F: []
  };
  function parti(ctx, scelte) {
    const m = nuovaMaglia();
    doppio(m, specchietto([0.72, ctx.Wg.v(0.72, 0.94) - 0.012, 0.935]));
    doppio(m, scarico(-1.915, 0.10, 0.30, 0.046, 0.18));
    unisci(m, lama(y => Xn(0.12) - Sf(y), 0.115, 0.045, 1.60, 0.84, K.NERO));
    unisci(m, pinne(x => zb(x), -1.93, -1.62, [-0.34, 0.34], 0.145));
    if (scelte.ala === 1) unisci(m, labbro(y => -1.74 + 0.10 * y * y, (x, y) => Tg(Math.max(x, -1.50 + 0.10 * y * y), y) - 0.006, 0.60, 0.30, 0.035));
    if (scelte.ala === 2) unisci(m, alettone({ x: -1.80, z: 1.50, largo: 0.70, corda: 0.24, inc: 0.14, base: (x, y) => Tg(-1.45, y), ySost: 0.38 }));
    return m;
  }
  const perK = {};
  perK[K.FARO] = { S: tratti([[[0.47, 0.585], [0.47, 0.655], [0.84, 0.675]], [[0.50, 0.565], [0.84, 0.59]]], 28), el: [0.60, 0.618, 0.027, 3.5, 0.74, 0.628, 0.027, 3.5] };
  perK[K.STOP] = { S: tratti([[[0.66, 0.775], [0.66, 0.955], [0.86, 0.955]], [[0.74, 0.775], [0.74, 0.90]]], 28) };
  return { nome: 'FURETTO', sotto: 'Leggera e nervosa: gira in un fazzoletto', xF: 2.07, xR: -1.96, alt: 1.43, largMax: 0.95, assi, rr, lg: 0.235, rc: 0.2286, cerchio: 1, carr: 0.795, arco, yArco: 0.48,
    Wb, Tb, Xf, Xr, Wg, Tg, zb, zG: 0.6, kSpalla: kS, kMuso: 0.05, kCoda: 0.04, kFondo: 0.03, kTetto: 0.05, materiali, linee, perK, parti, ali: ['NESSUNO', 'SUL TETTO', 'DA PISTA'] };
}
