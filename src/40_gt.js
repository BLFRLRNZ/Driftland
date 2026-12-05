// ---------- KAMINARI GT: coupé gran turismo a motore davanti, larga e bassa (disegno originale) ----------
function disegnoGT() {
  const assi = [-1.36, 1.36], rr = 0.345, arco = [0.395, 0.39];
  // --- il corpo: profilo in mezzeria, altezza della spalla, pianta ---
  const Zc = curva([[-2.50, 0.90], [-2.38, 0.955], [-2.15, 0.955], [-1.80, 0.96], [-1.20, 0.955], [-0.40, 0.93], [0.50, 0.905], [0.80, 0.895], [1.00, 0.88], [1.36, 0.845], [1.75, 0.775], [2.05, 0.69], [2.20, 0.615], [2.40, 0.53]], 0.05);
  const Zs = curva([[-2.50, 0.80], [-2.25, 0.88], [-1.85, 0.91], [-1.36, 0.915], [-0.90, 0.88], [-0.30, 0.845], [0.40, 0.82], [0.90, 0.81], [1.36, 0.795], [1.80, 0.725], [2.10, 0.63], [2.40, 0.50]], 0.06);
  const Ysh = curva([[-2.50, 0.76], [-2.28, 0.89], [-1.90, 0.965], [-1.36, 0.985], [-0.80, 0.955], [-0.20, 0.932], [0.50, 0.93], [1.00, 0.95], [1.36, 0.965], [1.75, 0.94], [2.05, 0.87], [2.40, 0.69]], 0.06);
  const pc = curva([[-2.4, 3.2], [-1.3, 3.0], [0.0, 2.6], [1.4, 2.4], [2.3, 2.6]], 0.2);
  const Tb = (x, y) => { const zs = Zs(x), q = y / Ysh(x);
    return zs + (Zc(x) - zs) * (1 - Math.pow(q, pc(x))) + 0.026 * gobba(y, 0.75, 0.17) * gobba(x, 1.42, 0.50) + 0.016 * gobba(y, 0.80, 0.20) * gobba(x, -1.38, 0.60) + 0.010 * gobba(y, 0, 0.30) * sstep(0.85, 1.25, x) * (1 - sstep(1.85, 2.2, x)); };
  const rientro = curva([[-2.4, 0.02], [-1.36, 0.025], [-0.7, 0.062], [0.7, 0.062], [1.36, 0.025], [2.3, 0.02]], 0.12);
  const Wb = (x, z) => { const zs = Zs(x), ys = Ysh(x); if (z > zs) return ys - (z - zs) * 0.35;
    const t = (zs - z) / (zs - 0.14); let w = ys - rientro(x) * Math.pow(t, 2.4);
    w -= 0.012 * gobba(t, 0.5, 0.26) * gobba(x, 0.0, 0.75);                                                        // i fianchi appena scavati tra le ruote
    w += 0.030 * (1 - sstep(0.19, 0.27, z)) * sstep(-1.02, -0.9, x) * (1 - sstep(0.9, 1.02, x));                     // le minigonne
    for (let q = 0; q < 2; q++) { const dd = Math.hypot(x - assi[q], z - rr); w += (q ? 0.020 : 0.028) * gobba(dd, arco[q] + 0.03, 0.085) * sstep(0.16, 0.36, z); }   // i parafanghi allargati
    return w; };
  const zb = x => x > 1.9 ? 0.112 : x > -1.75 ? 0.125 : 0.125 + (-1.75 - x) * 0.27;
  // --- il muso e la coda ---
  const Xn = curva([[0.06, 2.27], [0.14, 2.295], [0.30, 2.30], [0.45, 2.29], [0.55, 2.26], [0.62, 2.20], [0.70, 2.08], [0.80, 1.9], [1.4, 1.5]], 0.025);
  const hBocca = z => 0.40 + (0.39 - z) * 0.55;
  const Xf = (y, z) => { let x = Xn(z) - 0.36 * Math.pow(y / 0.98, 2.4);
    x -= 0.045 * sstep(0, 0.035, -rettTondo(y, z, 0, 0.285, hBocca(z), 0.105, 0.045));                                // la bocca
    x -= 0.040 * sstep(0, 0.035, -rettTondo(y, z, 0.745, 0.31, 0.125, 0.11, 0.045));                                   // le prese ai lati
    x -= 0.016 * sstep(0, 0.02, -rettTondo(y, z, 0, 0.535, 0.37, 0.024, 0.02));                                        // la feritoia tra i fari
    return x; };
  const Xt = curva([[0.20, -2.27], [0.33, -2.36], [0.50, -2.385], [0.75, -2.39], [0.88, -2.38], [0.96, -2.355], [1.04, -2.30], [1.4, -2.0]], 0.025);
  const Xr = (y, z) => { let x = Xt(z) + 0.26 * Math.pow(y / 0.98, 2.8);
    x += 0.08 * sstep(0, 0.035, -rettTondo(y, z, 0.56, 0.33, 0.14, 0.07, 0.06));                                       // le uscite degli scarichi
    return x; };
  const kS = curva([[-2.4, 0.06], [-1.4, 0.075], [-0.5, 0.04], [0.5, 0.035], [1.4, 0.055], [2.3, 0.07]], 0.15);
  // --- l'abitacolo ---
  const Rg = curva([[1.50, 0.1], [1.40, 0.2], [1.20, 0.62], [0.94, 0.79], [0.80, 0.875], [0.50, 1.045], [0.20, 1.185], [-0.05, 1.262], [-0.30, 1.292], [-0.55, 1.298], [-0.90, 1.275], [-1.25, 1.21], [-1.60, 1.105], [-1.95, 0.985], [-2.15, 0.905], [-2.28, 0.80], [-2.34, 0.2], [-2.45, 0.1]], 0.05);
  const Yg = curva([[1.1, 0.63], [0.7, 0.735], [0.2, 0.80], [-0.4, 0.815], [-1.0, 0.80], [-1.5, 0.75], [-2.0, 0.66], [-2.3, 0.56]], 0.08);
  const xs = (x, y) => { const s = sstep(-0.6, 0.0, x); return x + (0.36 * s - 0.22 * (1 - s)) * y * y; };
  const Tg = (x, y) => Rg(xs(x, y)) - 0.06 * Math.pow(y / 0.6, 2.2);
  const Wg = (x, z) => { const u = z - 0.85; return Yg(x) - u * 0.40 - 0.35 * (u > 0 ? u * u : 0); };
  // --- i materiali: vetri con la loro cornice, fari, fanali, griglie, fascia bassa ---
  const zBassa = curva([[-2.5, 0.37], [-2.02, 0.345], [-1.86, 0.20], [-1.0, 0.185], [1.0, 0.185], [1.9, 0.172], [2.4, 0.172]], 0.02);
  function materiali(ctx) {
    const V = ctx.vinc, Tbv = ctx.Tb.v, ZV = [ZONA.VLATO, ZONA.TETTO];
    const vLato = (x, y, z) => smax(V(x, y, z).bg + 0.060, Tbv(x, y) + 0.016 + 0.11 * sstep(-0.55, -1.45, x) - z, 0.03);
    const vPara = (x, y, z) => smax(smax(V(x, y, z).ag + 0.062, Tbv(x, y) + 0.035 - z, 0.03), -0.07 - xs(x, y), 0.04);
    const vLun = (x, y, z) => smax(smax(V(x, y, z).ag + 0.075, Tbv(x, y) + 0.035 - z, 0.03), xs(x, y) + 1.12, 0.04);
    for (const [g, zona] of [[vLato, ZONA.VLATO], [vPara, ZONA.TETTO], [vLun, ZONA.TETTO]]) { ctx.taglia((x, y, z) => g(x, y, z) - 0.013, K.LUCIDO, [zona]); ctx.taglia(g, K.VETRO, [zona], K.LUCIDO); }
    // i fari: due lame sottili che salgono verso l'esterno e girano sul parafango
    ctx.taglia((x, y, z) => smax(smax(smax(0.552 + 0.085 * (y - 0.40) - z, z - (0.610 + 0.150 * (y - 0.42)), 0.02), 0.40 - y, 0.02), 1.78 - x, 0.03), K.FARO);
    // i fanali: una lama da un lato all'altro, che si allarga agli angoli
    ctx.taglia((x, y, z) => smax(smax(0.806 - 0.05 * sstep(0.62, 0.86, y) - z, z - 0.852, 0.012), x + 2.02, 0.03), K.STOP);
    // le griglie nelle prese d'aria
    ctx.taglia((x, y, z) => Math.max(rettTondo(y, z, 0, 0.285, hBocca(z) - 0.022, 0.083, 0.03), 2.0 - x), K.GRIGLIA, [ZONA.MUSO]);
    ctx.taglia((x, y, z) => Math.max(rettTondo(y, z, 0.745, 0.31, 0.103, 0.088, 0.03), 1.8 - x), K.GRIGLIA, [ZONA.MUSO, ZONA.LATO]);
    ctx.taglia((x, y, z) => Math.max(rettTondo(y, z, 0, 0.535, 0.36, 0.014, 0.012), 2.0 - x), K.GRIGLIA, [ZONA.MUSO]);
    ctx.taglia((x, y, z) => Math.max(rettTondo(y, z, 0.56, 0.33, 0.115, 0.048, 0.04), x + 2.0), K.SOTTO, [ZONA.CODA]);
    // una branchia dietro la ruota davanti
    ctx.taglia((x, y, z) => Math.max(rettTondo(x - (z - 0.55) * 0.9, z, 0.86, 0.555, 0.105, 0.036, 0.03), 0.6 - y), K.GRIGLIA, [ZONA.LATO]);
    // dietro: il riquadro nero della targa, due sfoghi agli angoli, e l'estrattore che sale al centro
    ctx.taglia((x, y, z) => Math.max(rettTondo(y, z, 0, 0.615, 0.33, 0.082, 0.03), x + 2.0), K.LUCIDO, [ZONA.CODA]);
    ctx.taglia((x, y, z) => Math.max(rettTondo(y, z, 0.80 - (z - 0.55) * 0.18, 0.555, 0.028, 0.105, 0.026), x + 1.9), K.GRIGLIA, [ZONA.CODA, ZONA.LATO]);
    ctx.taglia((x, y, z) => Math.max(z - (0.435 - 0.24 * sstep(0.60, 0.86, y)), x + 2.0), K.NERO, [ZONA.CODA, ZONA.LATO, ZONA.SOTTO]);
    // la fascia bassa nera: lama, minigonne, estrattore
    ctx.taglia((x, y, z) => z - zBassa(x), K.NERO);
  }
  // --- i tratti: porte, cofano, baule, paraurti (di fianco: x e z; dall'alto: x e y) ---
  const cerchio = (cx, cz, r, n) => Array.from({ length: n + 1 }, (_, i) => [cx + Math.cos(i / n * 2 * PI) * r, cz + Math.sin(i / n * 2 * PI) * r]);
  const linee = {
    S: [[[0.64, 0.19], [0.62, 0.50], [0.66, 0.74], [0.72, 0.86]], [[-0.56, 0.19], [-0.58, 0.55], [-0.66, 0.80], [-0.72, 0.89]], [[-0.56, 0.19], [0.64, 0.19]],
      [[1.66, 0.60], [1.78, 0.612]], [[-1.69, 0.57], [-2.0, 0.60], [-2.2, 0.80]], [[-0.44, 0.795], [-0.26, 0.795]], cerchio(-1.74, 0.80, 0.07, 8)],
    T: [[[0.84, 0.80], [1.40, 0.80], [1.85, 0.705], [2.06, 0.46], [2.14, 0.2], [2.155, 0]], [[0.84, 0.80], [0.88, 0.4], [0.90, 0]], [[-2.02, 0.66], [-2.30, 0.64], [-2.325, 0]]],
    F: []
  };
  // --- i pezzi aggiunti ---
  function parti(ctx, scelte) {
    const m = nuovaMaglia();
    doppio(m, specchietto([0.60, ctx.Wg.v(0.60, 0.90) - 0.012, 0.895]));
    doppio(m, scarico(-2.335, 0.56, 0.33, 0.058, 0.20, 1.55));
    unisci(m, lama(y => Xn(0.11) - 0.36 * Math.pow(y / 0.98, 2.4), 0.108, 0.055, 1.74, 0.90));
    unisci(m, pinne(x => zb(x), -2.36, -1.92, [-0.36, -0.12, 0.12, 0.36], 0.135));
    if (scelte.ala === 1) unisci(m, alettone({ x: -2.20, z: 1.235, largo: 0.84, corda: 0.27, inc: 0.16, base: (x, y) => Tb(x, y), ySost: 0.46 }));
    if (scelte.ala === 2) unisci(m, labbro(y => Xt(0.93) + 0.26 * Math.pow(y / 0.98, 2.8) + 0.035, (x, y) => Tb(x, y), 0.80, 0.20, 0.07));
    return m;
  }
  const perK = {};
  perK[K.FARO] = { S: tratti([[[0.43, 0.598], [0.92, 0.672], [0.955, 0.66]]], 28), el: [0.60, 0.585, 0.019, 3.5, 0.69, 0.597, 0.019, 3.5, 0.78, 0.609, 0.017, 2.5] };
  perK[K.STOP] = { S: tratti([[[0, 0.829], [0.62, 0.829], [0.93, 0.805]]], 28) };
  return { nome: 'KAMINARI GT', sotto: 'Coupé biturbo: pesante e potente', xF: 2.30, xR: -2.39, alt: 1.30, largMax: 1.0, assi, rr, lg: 0.275, rc: 0.254, cerchio: 0, carr: 0.835, arco, yArco: 0.50,
    Wb, Tb, Xf, Xr, Wg, Tg, zb, zG: 0.6, kSpalla: kS, kMuso: 0.06, kCoda: 0.05, kFondo: 0.03, kTetto: 0.065, materiali, linee, perK, parti, ali: ['NESSUNO', 'DA PISTA', 'A LABBRO'] };
}
