// ===================== LE AUTO DEGLI ALTRI (in sosta e nel traffico): figure costruite a facce =====================
// Prima erano «saponette»: una pelle liscia tirata sui cubetti della mappa. Ora ogni sagoma è un'auto vera, fatta di poche misure (disegni originali, nessuna marca):
//  - il corpo è una fila di sezioni (fondo, fascia bassa nera, fianco, spalla, cofano e baule), chiuso da muso e coda;
//  - l'abitacolo ha parabrezza, lunotto e finestrini scuri che specchiano il cielo, coi montanti e il tetto verniciati;
//  - quattro ruote coi cerchi a razze dentro i loro passaruota; fari chiari davanti, fanali rossi dietro, calandra, targhe, specchietti, le righe delle porte;
//  - il pick-up ha il cassone aperto, il furgone la fiancata chiusa, la familiare le barre sul tetto, la berlina gialla l'insegna del taxi.
// Il MUSO guarda verso +x (la direzione di marcia), y è il fianco sinistro, z in su; misure in metri, ruote appoggiate a z = 0.
// autoNpcGeom(k) restituisce i punti (dieci numeri l'uno: posizione, normale, colore, materiale) e i triangoli: non tocca la scheda grafica, così si prova anche a tavolino.
const AUTO_NPC = (() => {
  const VERN = 160, METAL = 176, LUCE = 128, VETRO = 0, OPACO = 255;
  const NERO = [30, 31, 35], PLAST = [44, 46, 51], GOMMA = [26, 27, 30], CERCHIO = [198, 202, 208], CERCHIO2 = [92, 96, 104], VETROC = [34, 44, 58], FARO = [255, 246, 220], STOP = [236, 44, 38], TARGA = [240, 240, 232], CROMO = [205, 208, 214], FRECCIA = [255, 170, 40];
  // le sei sagome. prof: il filo superiore del corpo (cofano, cintura, baule) da muso a coda; ab: l'abitacolo (base del parabrezza, inizio e fine del tetto, base del lunotto, altezza del tetto)
  const SAG = [
    { rw: 0.325, assi: [-1.37, 1.38], zs: 0.23, rf: 0.20, rr: 0.13, gobba: 0.022, prof: [[2.25, 0.70], [2.08, 0.775], [1.02, 0.915], [-1.28, 0.955], [-2.02, 0.945], [-2.25, 0.87]],
      ab: { x0: 1.04, x1: 0.36, x2: -0.96, x3: -1.66, zr: 1.435, rientro: 0.17 }, vetri: [[0.08, 0.475], [0.525, 0.90]], porte: [0.80, -0.22, -1.18], calandra: [0.36, 0.16, 0.06] },
    { rw: 0.305, assi: [-1.22, 1.20], zs: 0.23, rf: 0.20, rr: 0.10, gobba: 0.02, prof: [[1.95, 0.72], [1.80, 0.80], [0.96, 0.94], [-1.56, 0.99], [-1.95, 0.93]],
      ab: { x0: 0.98, x1: 0.40, x2: -1.40, x3: -1.88, zr: 1.475, rientro: 0.16 }, vetri: [[0.08, 0.50], [0.55, 0.90]], porte: [0.76, -0.30], calandra: [0.30, 0.13, 0.07], portellone: true },
    { rw: 0.34, assi: [-1.50, 1.62], zs: 0.27, rf: 0.14, rr: 0.05, gobba: 0.015, prof: [[2.45, 0.82], [2.31, 0.95], [1.78, 1.06], [-2.36, 1.10], [-2.45, 1.05]],
      ab: { x0: 1.80, x1: 1.28, x2: -2.37, x3: -2.44, zr: 1.99, rientro: 0.09 }, vetri: [[0.035, 0.215]], porte: [1.24, 0.42, -0.72], calandra: [0.44, 0.17, 0.05], furgone: true, fascia: true },
    { rw: 0.36, assi: [-1.62, 1.66], zs: 0.31, rf: 0.14, rr: 0.05, gobba: 0.02, prof: [[2.575, 0.88], [2.43, 0.98], [1.46, 1.09], [-0.36, 1.10], [-2.50, 1.08], [-2.575, 1.02]],
      ab: { x0: 1.48, x1: 0.94, x2: -0.08, x3: -0.34, zr: 1.75, rientro: 0.13 }, vetri: [[0.10, 0.50], [0.55, 0.88]], porte: [1.20, 0.40, -0.30], calandra: [0.50, 0.26, 0.05], cassone: [-0.44, -2.49, 0.72], fascia: true },
    { rw: 0.355, assi: [-1.36, 1.40], zs: 0.29, rf: 0.17, rr: 0.07, gobba: 0.02, prof: [[2.30, 0.83], [2.14, 0.93], [1.12, 1.05], [-1.92, 1.08], [-2.30, 1.01]],
      ab: { x0: 1.14, x1: 0.52, x2: -1.76, x3: -2.20, zr: 1.665, rientro: 0.16 }, vetri: [[0.07, 0.40], [0.44, 0.70], [0.74, 0.93]], porte: [0.90, -0.10, -1.08], calandra: [0.46, 0.24, 0.05], barre: true, fascia: true, portellone: true },
    { rw: 0.335, assi: [-1.30, 1.34], zs: 0.19, rf: 0.24, rr: 0.15, gobba: 0.03, prof: [[2.175, 0.60], [1.98, 0.685], [0.84, 0.835], [-1.18, 0.905], [-1.96, 0.90], [-2.175, 0.81]],
      ab: { x0: 0.86, x1: 0.06, x2: -0.72, x3: -1.64, zr: 1.27, rientro: 0.19 }, vetri: [[0.10, 0.82]], porte: [0.62, -0.52], calandra: [0.33, 0.10, 0.03], alettone: true }
  ];
  const cl = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t, mix = (A, B, t) => [lerp(A[0], B[0], t), lerp(A[1], B[1], t), lerp(A[2], B[2], t)], sc = (c, k) => [Math.min(255, c[0] * k), Math.min(255, c[1] * k), Math.min(255, c[2] * k)];
  const hexC = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];

  function geom(k, STILI, COL) {
    const tot = STILI.length * COL.length; k = ((k | 0) % tot + tot) % tot;
    const si = Math.floor(k / COL.length), ci = k % COL.length, S = SAG[si], L = STILI[si].L, W = STILI[si].W, Lh = L / 2, w = W / 2, vern = hexC(COL[ci]), scura = (vern[0] + vern[1] + vern[2]) < 200;
    const T = [];   // i triangoli: [a, b, c, colore, materiale]
    const tri = (a, b, c, col, mat, fu) => { const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2], nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
      if (nx * nx + ny * ny + nz * nz < 1e-13) return; if (nx * fu[0] + ny * fu[1] + nz * fu[2] < 0) T.push([a, c, b, col, mat]); else T.push([a, b, c, col, mat]); };
    const quad = (a, b, c, d, col, mat, fu) => { tri(a, b, c, col, mat, fu); tri(a, c, d, col, mat, fu); };
    // una scatola dritta (fari, targhe, specchietti, righe…)
    const scat = (x0, x1, y0, y1, z0, z1, col, mat = OPACO, colSu = null) => { if (x0 > x1) [x0, x1] = [x1, x0]; if (y0 > y1) [y0, y1] = [y1, y0];
      const P = (i, j, q) => [i ? x1 : x0, j ? y1 : y0, q ? z1 : z0];
      quad(P(1, 0, 0), P(1, 1, 0), P(1, 1, 1), P(1, 0, 1), col, mat, [1, 0, 0]); quad(P(0, 0, 0), P(0, 1, 0), P(0, 1, 1), P(0, 0, 1), col, mat, [-1, 0, 0]);
      quad(P(0, 1, 0), P(1, 1, 0), P(1, 1, 1), P(0, 1, 1), col, mat, [0, 1, 0]); quad(P(0, 0, 0), P(1, 0, 0), P(1, 0, 1), P(0, 0, 1), col, mat, [0, -1, 0]);
      quad(P(0, 0, 1), P(1, 0, 1), P(1, 1, 1), P(0, 1, 1), colSu || col, mat, [0, 0, 1]); quad(P(0, 0, 0), P(1, 0, 0), P(1, 1, 0), P(0, 1, 0), col, mat, [0, 0, -1]); };

    // ----- il corpo -----
    const zt = x => { const p = S.prof; if (x >= p[0][0]) return p[0][1]; for (let i = 1; i < p.length; i++) if (x >= p[i][0]) return lerp(p[i][1], p[i - 1][1], (x - p[i][0]) / (p[i - 1][0] - p[i][0])); return p[p.length - 1][1]; };
    const rast = x => { const uf = cl((x - (Lh - 0.62)) / 0.62, 0, 1), ur = cl((-x - (Lh - 0.62)) / 0.62, 0, 1); return 1 - S.rf * uf * uf - S.rr * ur * ur; };   // in pianta muso e coda si stringono
    const zsx = x => S.zs + 0.07 * Math.pow(cl((Math.abs(x) - (Lh - 0.5)) / 0.5, 0, 1), 2);                                                             // e il fondo risale
    const spalla = x => w * rast(x) - 0.105;
    const sez = x => { const wy = w * rast(x), z1 = zt(x), z0 = zsx(x), zm = z0 + (z1 - z0) * 0.45, meta = [[wy - 0.07, z0], [wy, z0 + 0.09], [wy + 0.012, zm], [wy - 0.025, z1 - 0.075], [wy - 0.105, z1 - 0.006]];
      const r = [[x, 0, z0]]; for (const [y, z] of meta) r.push([x, y, z]); r.push([x, 0, z1 + S.gobba]); for (let q = meta.length - 1; q >= 0; q--) r.push([x, -meta[q][0], meta[q][1]]); return r; };
    let xs = [Lh, Lh - 0.13, Lh - 0.36, Lh - 0.62, -Lh + 0.62, -Lh + 0.36, -Lh + 0.13, -Lh, S.ab.x0, S.ab.x3, S.assi[0], S.assi[1], 0];
    for (const q of S.prof) xs.push(q[0]); if (S.cassone) xs.push(S.cassone[0], S.cassone[1]);
    xs = xs.filter(x => x <= Lh + 1e-6 && x >= -Lh - 1e-6).sort((a, b) => b - a).filter((x, i, a) => !i || a[i - 1] - x > 0.07 || (S.cassone && (Math.abs(x - S.cassone[0]) < 1e-6 || Math.abs(x - S.cassone[1]) < 1e-6)));
    const anelli = xs.map(sez), NB = anelli[0].length, basso = S.fascia ? PLAST : NERO;
    for (let i = 0; i + 1 < anelli.length; i++) { const A = anelli[i], B = anelli[i + 1], xm = (xs[i] + xs[i + 1]) / 2, nelCassone = S.cassone && xm < S.cassone[0] && xm > S.cassone[1];
      for (let j = 0; j < NB; j++) { const j1 = (j + 1) % NB, sotto = j === 0 || j === NB - 1, fasciaB = j === 1 || j === NB - 2, sopra = j === 5 || j === 6; if (sopra && nelCassone) continue;
        const cm = [(A[j][0] + B[j1][0]) / 2, (A[j][1] + A[j1][1]) / 2, (A[j][2] + A[j1][2]) / 2];
        quad(A[j], A[j1], B[j1], B[j], sotto ? NERO : fasciaB ? basso : vern, sotto || fasciaB ? OPACO : VERN, sotto ? [0, 0, -1] : [0, cm[1], cm[2] - 0.55]); } }
    for (const [A, fu] of [[anelli[0], [1, 0, 0]], [anelli[anelli.length - 1], [-1, 0, 0]]]) { const c = [A[0][0], 0, (A[0][2] + A[6][2]) / 2]; for (let j = 0; j < NB; j++) tri(c, A[j], A[(j + 1) % NB], vern, VERN, fu); }

    // ----- il cassone del pick-up: il bordo, le sponde dentro, il pianale -----
    if (S.cassone) { const [xa, xb, zf] = S.cassone, gr = [70, 72, 78], n = 4;
      for (let i = 0; i < n; i++) { const x0 = lerp(xa, xb, i / n), x1 = lerp(xa, xb, (i + 1) / n);
        for (const sg of [1, -1]) { const y0 = sg * spalla(x0), y1 = sg * spalla(x1), i0 = sg * (spalla(x0) - 0.07), i1 = sg * (spalla(x1) - 0.07), za = zt(x0) - 0.006, zb = zt(x1) - 0.006;
          quad([x0, y0, za], [x1, y1, zb], [x1, i1, zb], [x0, i0, za], vern, VERN, [0, 0, 1]); quad([x0, i0, za], [x1, i1, zb], [x1, i1, zf], [x0, i0, zf], gr, OPACO, [0, -sg, 0]); }
        quad([x0, spalla(x0) - 0.07, zf], [x1, spalla(x1) - 0.07, zf], [x1, -(spalla(x1) - 0.07), zf], [x0, -(spalla(x0) - 0.07), zf], sc(gr, 0.8), OPACO, [0, 0, 1]); }
      const ya = spalla(xa) - 0.07, yb = spalla(xb) - 0.07; quad([xa, ya, zf], [xa, -ya, zf], [xa, -ya, zt(xa)], [xa, ya, zt(xa)], gr, OPACO, [-1, 0, 0]); quad([xb, yb, zf], [xb, -yb, zf], [xb, -yb, zt(xb)], [xb, yb, zt(xb)], gr, OPACO, [1, 0, 0]); }

    // ----- l'abitacolo: i vetri davanti e dietro, i fianchi coi finestrini, il tetto -----
    const ab = S.ab, zb0 = zt(ab.x0) - 0.012, zb3 = zt(ab.x3) - 0.012, ybm = Math.min(spalla(ab.x0), spalla(ab.x3)) - 0.004, yb0 = ybm, yb3 = ybm, yr = ybm - ab.rientro,   // (la base dell'abitacolo è larga uguale davanti e dietro: i fianchi restano piani)
      zr = ab.zr, tetto = S.furgone ? vern : (si === 1 && ci % 3 === 1) ? (scura ? [236, 236, 230] : NERO) : vern;
    const Fb = sg => [ab.x0, sg * yb0, zb0], Ft = sg => [ab.x1, sg * yr, zr], Rt = sg => [ab.x2, sg * yr, zr], Rb = sg => [ab.x3, sg * yb3, zb3], centro = [(ab.x0 + ab.x3) / 2, 0, (zb0 + zr) / 2];
    const fuoriDa = (...P) => { let x = 0, y = 0, z = 0; for (const p of P) { x += p[0]; y += p[1]; z += p[2]; } return [x / P.length - centro[0], y / P.length - centro[1], z / P.length - centro[2]]; };
    // una lastra (di vetro o altro) appoggiata sopra una faccia a quattro punti, tra le frazioni u0..u1 (lungo il lato a→b) e v0..v1 (da a verso d)
    const lastra = (a, b, c, d, u0, u1, v0, v1, col, mat, fu, stacco = 0.011) => { const P = (u, v) => { const p = [0, 0, 0]; for (let q = 0; q < 3; q++) p[q] = lerp(lerp(a[q], b[q], u), lerp(d[q], c[q], u), v); return p; };
      const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = d[0] - a[0], vy = d[1] - a[1], vz = d[2] - a[2]; let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = Math.hypot(nx, ny, nz) || 1; if (nx * fu[0] + ny * fu[1] + nz * fu[2] < 0) { nx = -nx; ny = -ny; nz = -nz; }
      const o = [nx / l * stacco, ny / l * stacco, nz / l * stacco], Q = (u, v) => { const p = P(u, v); return [p[0] + o[0], p[1] + o[1], p[2] + o[2]]; }; quad(Q(u0, v0), Q(u1, v0), Q(u1, v1), Q(u0, v1), col, mat, fu); };
    { // il parabrezza e il lunotto
      const fu = fuoriDa(Fb(1), Fb(-1), Ft(1), Ft(-1)); quad(Fb(1), Fb(-1), Ft(-1), Ft(1), vern, VERN, fu); lastra(Fb(1), Fb(-1), Ft(-1), Ft(1), 0.05, 0.95, 0.07, 0.93, VETROC, VETRO, fu);
      const fr = fuoriDa(Rb(1), Rb(-1), Rt(1), Rt(-1)); quad(Rb(1), Rb(-1), Rt(-1), Rt(1), vern, VERN, fr);
      if (S.furgone) { for (const [u0, u1] of [[0.10, 0.46], [0.54, 0.90]]) lastra(Rb(1), Rb(-1), Rt(-1), Rt(1), u0, u1, 0.40, 0.84, VETROC, VETRO, fr); lastra(Rb(1), Rb(-1), Rt(-1), Rt(1), 0.492, 0.508, 0.03, 0.97, NERO, OPACO, fr, 0.004); }
      else lastra(Rb(1), Rb(-1), Rt(-1), Rt(1), 0.06, 0.94, S.cassone ? 0.2 : 0.09, 0.9, VETROC, VETRO, fr);
      // i fianchi, coi finestrini (le frazioni vanno dal parabrezza al lunotto) e i montanti che restano del colore dell'auto
      for (const sg of [1, -1]) { const fl = [0, sg, 0.25]; quad(Fb(sg), Rb(sg), Rt(sg), Ft(sg), vern, VERN, fl);
        for (const [u0, u1] of S.vetri) lastra(Fb(sg), Rb(sg), Rt(sg), Ft(sg), u0, u1, S.furgone ? 0.42 : 0.13, S.furgone ? 0.86 : 0.87, VETROC, VETRO, fl); }
      // il tetto, con un filo di gobba
      const Fc = [ab.x1, 0, zr + 0.028], Rc = [ab.x2, 0, zr + 0.028]; for (const sg of [1, -1]) quad(Ft(sg), Fc, Rc, Rt(sg), tetto, VERN, [0, 0, 1]);
      if (S.barre) for (const sg of [1, -1]) { scat(ab.x2 + 0.1, ab.x1 - 0.12, sg * (yr - 0.09), sg * (yr - 0.045), zr + 0.035, zr + 0.065, NERO); for (const x of [ab.x2 + 0.16, ab.x1 - 0.2]) scat(x - 0.03, x + 0.03, sg * (yr - 0.09), sg * (yr - 0.045), zr, zr + 0.04, NERO); }
      if (si === 0 && ci === 4) { scat(-0.42, -0.12, -0.2, 0.2, zr + 0.02, zr + 0.05, NERO); scat(-0.40, -0.14, -0.18, 0.18, zr + 0.05, zr + 0.15, [255, 250, 225], LUCE); }   // la berlina gialla è un taxi
      // gli specchietti
      for (const sg of [1, -1]) scat(ab.x0 - 0.18, ab.x0 - 0.06, sg * (yb0 + 0.01), sg * (yb0 + 0.17), zb0 + 0.03, zb0 + 0.13, scura ? sc(vern, 1.25) : sc(vern, 0.8), VERN);
    }

    // ----- le ruote nei loro passaruota -----
    const NS = 12, rw = S.rw, lg = 0.21;
    for (const xa of S.assi) for (const sg of [1, -1]) { const yo = sg * (w + 0.026), yi = sg * (w + 0.026 - lg), ya = sg * (w + 0.016), P = (r, q, y) => { const a = q / NS * 2 * Math.PI; return [xa + Math.cos(a) * r, y, rw + Math.sin(a) * r]; };
      for (let q = 0; q < NS; q++) { const c0 = [xa, yo, rw], ci0 = [xa, yi, rw];
        tri([xa, ya, rw], P(rw + 0.068, q, ya), P(rw + 0.068, q + 1, ya), NERO, OPACO, [0, sg, 0]);                                              // il passaruota: un disco nero dietro la ruota
        quad(P(rw, q, yi), P(rw, q + 1, yi), P(rw, q + 1, yo), P(rw, q, yo), GOMMA, OPACO, [Math.cos((q + 0.5) / NS * 2 * Math.PI), 0, Math.sin((q + 0.5) / NS * 2 * Math.PI)]);   // il battistrada
        quad(P(rw, q, yo), P(rw, q + 1, yo), P(rw * 0.66, q + 1, yo), P(rw * 0.66, q, yo), GOMMA, OPACO, [0, sg, 0]);                           // la spalla della gomma
        quad(P(rw * 0.66, q, yo), P(rw * 0.66, q + 1, yo), P(rw * 0.16, q + 1, yo), P(rw * 0.16, q, yo), q % 2 ? CERCHIO2 : CERCHIO, METAL, [0, sg, 0]);   // il cerchio: sei razze chiare tra sei vani scuri
        tri(c0, P(rw * 0.16, q, yo), P(rw * 0.16, q + 1, yo), CERCHIO, METAL, [0, sg, 0]); tri(ci0, P(rw, q, yi), P(rw, q + 1, yi), GOMMA, OPACO, [0, -sg, 0]); } }

    // ----- muso e coda: fari, calandra, prese d'aria, targhe, fanali, paraurti; e le righe delle porte sui fianchi -----
    const zM = zt(Lh), z0M = zsx(Lh), yM = w * rast(Lh), [cw, ch, cg] = S.calandra;
    for (const sg of [1, -1]) { scat(Lh - 0.07, Lh + 0.014, sg * (yM - 0.33), sg * (yM - 0.07), zM - 0.2, zM - 0.085, FARO, LUCE); scat(Lh - 0.07, Lh + 0.012, sg * (yM - 0.16), sg * (yM - 0.07), zM - 0.245, zM - 0.21, FRECCIA, LUCE); }
    scat(Lh - 0.05, Lh + 0.009, -cw, cw, zM - cg - ch, zM - cg, NERO); scat(Lh - 0.05, Lh + 0.013, -cw + 0.03, cw - 0.03, zM - cg - ch * 0.56, zM - cg - ch * 0.44, CROMO, METAL);
    scat(Lh - 0.05, Lh + 0.009, -yM + 0.16, yM - 0.16, z0M + 0.02, z0M + 0.11, NERO); scat(Lh - 0.04, Lh + 0.016, -0.2, 0.2, z0M + 0.125, z0M + 0.215, TARGA);
    const zC = zt(-Lh), z0C = zsx(-Lh), yC = w * rast(-Lh);
    for (const sg of [1, -1]) { if (S.furgone || S.cassone) scat(-Lh - 0.012, -Lh + 0.06, sg * (yC - 0.15), sg * (yC - 0.04), zC - 0.36, zC - 0.06, STOP, LUCE); else scat(-Lh - 0.013, -Lh + 0.07, sg * (yC - 0.36), sg * (yC - 0.05), zC - 0.19, zC - 0.07, STOP, LUCE); }
    scat(-Lh - 0.015, -Lh + 0.04, -0.21, 0.21, (z0C + zC) / 2 - 0.09, (z0C + zC) / 2 + 0.0, TARGA); scat(-Lh - 0.008, -Lh + 0.05, -yC + 0.1, yC - 0.1, z0C, z0C + 0.13, S.fascia ? PLAST : NERO);
    if (S.alettone) scat(-Lh + 0.03, -Lh + 0.2, -yC + 0.12, yC - 0.12, zt(-Lh + 0.12) + 0.01, zt(-Lh + 0.12) + 0.05, scura ? sc(vern, 1.2) : NERO, VERN);
    if (S.portellone) scat(-Lh - 0.006, -Lh + 0.02, -yC + 0.1, yC - 0.1, zC - 0.215, zC - 0.2, NERO);
    for (const sg of [1, -1]) for (const x of S.porte) { const zA = zsx(x) + 0.13, zB = zt(x) - 0.09; scat(x - 0.008, x + 0.008, sg * (w - 0.02), sg * (w + 0.017), zA, zB, sc(vern, 0.45)); }
    if (S.furgone) for (const sg of [1, -1]) scat(S.porte[1] - 0.6, S.porte[1] - 0.2, sg * (w - 0.02), sg * (w + 0.016), 1.02, 1.045, sc(vern, 0.5));   // la guida della porta scorrevole

    // ----- la rifinitura: le normali, lisce dove la superficie piega poco e a spigolo dove piega molto (oltre 38 gradi) -----
    const nT = T.length, fn = new Float64Array(nT * 3), chiavi = new Map(), K = p => Math.round(p[0] * 500) + ',' + Math.round(p[1] * 500) + ',' + Math.round(p[2] * 500);
    for (let t = 0; t < nT; t++) { const [a, b, c] = T[t], ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2]; fn[t * 3] = uy * vz - uz * vy; fn[t * 3 + 1] = uz * vx - ux * vz; fn[t * 3 + 2] = ux * vy - uy * vx;
      for (let q = 0; q < 3; q++) { const key = K(T[t][q]); let l = chiavi.get(key); if (!l) chiavi.set(key, l = []); l.push(t); } }
    const v = [], idx = [], COSL = Math.cos(38 * Math.PI / 180); let bb = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9];
    for (let t = 0; t < nT; t++) { const col = T[t][3], mat = T[t][4], ax = fn[t * 3], ay = fn[t * 3 + 1], az = fn[t * 3 + 2], al = Math.hypot(ax, ay, az) || 1;
      for (let q = 0; q < 3; q++) { const p = T[t][q]; let nx = 0, ny = 0, nz = 0;
        for (const o of chiavi.get(K(p))) { const bx = fn[o * 3], by = fn[o * 3 + 1], bz = fn[o * 3 + 2], bl = Math.hypot(bx, by, bz) || 1; if ((ax * bx + ay * by + az * bz) / (al * bl) >= COSL) { nx += bx; ny += by; nz += bz; } }
        const l = Math.hypot(nx, ny, nz) || 1; v.push(p[0], p[1], p[2], nx / l, ny / l, nz / l, col[0], col[1], col[2], mat); idx.push(idx.length);
        for (let e = 0; e < 3; e++) { if (p[e] < bb[e]) bb[e] = p[e]; if (p[e] > bb[e + 3]) bb[e + 3] = p[e]; } } }
    return { v, i: idx, bb, stile: si, colore: ci, tri: nT };
  }
  return { geom, SAG };
})();
if (typeof module !== 'undefined') module.exports = AUTO_NPC;
