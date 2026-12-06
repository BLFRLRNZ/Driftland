  // ===================== PALAZZI E CASE: muri, finestre, negozi, insegne, balconi, tetti e tutto quello che ci sta sopra =====================
  // (questo file sta dentro creaMondo: usa gl, cantiere, cella, col3, sc3, mix3, seme3, tela, tess, triangola, media, MAPPA, M, clamp, lerp, PI, TENDE, FERRO)
  // Ogni edificio della mappa è un poligono con un'altezza e uno stile; qui diventa una cosa piena, come nei giochi a cui ci ispiriamo:
  //  - i muri hanno un materiale (intonaco, mattoni, doghe, pietra, lamiera) e uno zoccolo;
  //  - le finestre hanno cornice, davanzale, tende e tapparelle; sotto, fioriere, panni stesi, condizionatori; sopra, tendine; e balconi con le piante;
  //  - dove la mappa ha messo le botteghe (l.neg): vetrina, porta, insegna col nome, tenda a righe, insegna a bandiera, stendardo;
  //  - sui palazzi di mattoni le scale antincendio; sui muri i manifesti; tra le case del borgo i fili coi panni e i festoni;
  //  - i tetti a falde sporgono dai muri, hanno il colmo, comignoli, abbaini, pannelli solari, antenne;
  //  - i tetti piani hanno torrino delle scale, cisterne, macchine dell'aria, antenne, terrazze con ombrelloni, panni, insegne grandi e cartelloni;
  //  - i capannoni hanno portoni a serranda numerati, la fascia e il nome della ditta sul muro e dipinto sul tetto, sfiati e lucernari;
  //  - i grattacieli hanno l'atrio a vetri con l'ingresso, e in cima l'antenna, l'eliporto o la piscina.
  // I volumi (muri e falde) vanno nel cantiere della cella; i dettagli in un secondo cantiere, che da lontano non si disegna.
  const cantD = new Array(nc * nc).fill(null);
  const cellaD = (x, y) => { const k = clamp(Math.floor(y / CH), 0, nc - 1) * nc + clamp(Math.floor(x / CH), 0, nc - 1); return cantD[k] || (cantD[k] = cantiere()); };
  const versoStrada = (x, y, nx, ny, rc) => MAPPA.versoStrada(M, x, y, nx, ny, rc)[0];   // quanto dista il marciapiede di una strada, guardando da quella parte (99: nessuna)

  // ----- le insegne: un atlante di caselle (8 colonne × 32 righe, ognuna 256 × 64 punti) con le scritte disegnate una volta sola -----
  // Nomi di fantasia e parole comuni: nessuna marca vera.
  const ATL = (() => {
    const cv = tela(2048, 2048), g = cv.getContext('2d'), FONT = 'system-ui, -apple-system, "Segoe UI", Roboto, Arial, sans-serif'; let nq = 0;
    const casella = f => { const k = nq++; g.save(); g.translate((k % 8) * 256, Math.floor(k / 8) * 64); g.beginPath(); g.rect(0, 0, 256, 64); g.clip(); f(); g.restore(); return k; };
    const testo = (t, col, px, peso, x = 128, y = 34, larg = 230, bordo = null) => { g.font = peso + ' ' + px + 'px ' + FONT; g.textAlign = 'center'; g.textBaseline = 'middle'; const w = g.measureText(t).width; g.save(); g.translate(x, y); if (w > larg) g.scale(larg / w, 1);
      if (bordo) { g.lineJoin = 'round'; g.lineWidth = 9; g.strokeStyle = bordo; g.strokeText(t, 0, 0); } g.fillStyle = col; g.fillText(t, 0, 0); g.restore(); };
    const TINTE = [['#b8322a', '#fff4dc'], ['#1f5c46', '#f2e9c8'], ['#f2c230', '#2a2218'], ['#24456e', '#ffffff'], ['#f4f0e6', '#2a2c30'], ['#2a2c30', '#ffd23f'], ['#7a3b1e', '#f8e2b0'], ['#d9642f', '#ffffff'], ['#2f7f7a', '#ffffff'], ['#5e2f66', '#f6e6ff'], ['#e8e0cc', '#8a2f24'], ['#16324a', '#8fd6ff']];
    // le insegne dei negozi (nello stesso ordine in cui la mappa li conosce)
    const neg = MAPPA.NEGOZI.map(([t], i) => casella(() => { const [bg, fg] = TINTE[(i * 5 + 3) % TINTE.length]; g.fillStyle = bg; g.fillRect(0, 0, 256, 64); g.globalAlpha = 0.5; g.strokeStyle = fg; g.lineWidth = 3; g.strokeRect(5.5, 5.5, 245, 53); g.globalAlpha = 1; testo(t, fg, 38, 800, 128, 34, 222); }));
    // le scritte grandi sui tetti: solo le lettere, chiare col bordo scuro
    const ritaglio = (t, col) => casella(() => testo(t, col, 50, 900, 128, 34, 236, '#1d1f24'));
    const tetto = ['HOTEL', 'BAR', 'CINEMA', 'GARAGE', 'MARKET', 'PIZZA', 'CAFFÈ', 'RADIO ISOLA', 'DRIFTLAND', 'TEATRO', 'GRAND HOTEL', 'BOWLING', 'MUSEO', 'GELATI'].map((t, i) => ritaglio(t, ['#fff6e0', '#ffd23f', '#ff6a4a', '#8fe0ff'][i % 4]));
    const torri = ['BANCA', 'HOTEL', 'TORRE NORD', 'ISOLA TV', 'UFFICI', 'CONGRESSI'].map((t, i) => ritaglio(t, ['#ffffff', '#8fe0ff', '#ffd23f'][i % 3]));
    // le ditte dei capannoni: tavole scure o chiare con una riga di colore (lo stesso della fascia sul muro)
    const ACC = ['#e8483c', '#ffd23f', '#3fb4d8', '#7fc24a', '#f07a28'];
    const tavola = (t, i) => casella(() => { g.fillStyle = i % 3 ? '#20262e' : '#e9e6de'; g.fillRect(0, 0, 256, 64); g.fillStyle = ACC[i % 5]; g.fillRect(0, 0, 14, 64); g.fillRect(0, 54, 256, 10); testo(t, i % 3 ? '#f4f1e8' : '#20262e', 36, 800, 134, 30, 214); });
    const ditte = ['LOGISTICA', 'TRASPORTI', 'ACCIAI', 'LEGNAMI', 'CEMENTI', 'OFFICINE', 'DEPOSITO', 'MAGAZZINO', 'RICAMBI', 'CANTIERE', 'SPEDIZIONI', 'IMBALLAGGI', 'FONDERIA', 'CERAMICHE', 'VERNICI', 'TESSUTI'].map(tavola);
    // gli ingressi dei grattacieli: targhe scure con le lettere d'acciaio
    const uffici = ['BANCA', 'HOTEL', 'UFFICI', 'ASSICURAZIONI', 'CLINICA', 'STUDIO LEGALE', 'NOTAIO', 'AGENZIA VIAGGI', 'CONGRESSI', 'GALLERIA', 'RADIO ISOLA', 'ISOLA TV'].map((t, i) => casella(() => { g.fillStyle = i % 2 ? '#1c222b' : '#2b2f36'; g.fillRect(0, 0, 256, 64); g.fillStyle = '#c9a24a'; g.fillRect(0, 58, 256, 6); testo(t, '#e6e9ee', 34, 700, 128, 30, 226); }));
    // i manifesti (larghi il doppio dell'altezza: si disegnano in 128 × 64 e si allargano)
    const MAN = [['SALDI', '#e8483c', '#fff4dc'], ['ESTATE', '#2f9fd8', '#fff6c0'], ['CIRCO', '#f2c230', '#b8322a'], ['GRAN PREMIO', '#20262e', '#ffd23f'], ['CONCERTO', '#5e2f66', '#ffb0e0'], ['GELATO', '#f6c6d6', '#7a2f4a'], ['PIZZA 2×1', '#1f5c46', '#fff4dc'], ['FESTA DEL MARE', '#16324a', '#8fd6ff'],
      ['MERCATO', '#f07a28', '#2a2218'], ['DRIFT NIGHT', '#141418', '#ff4a8a'], ['LUNA PARK', '#3a2f8a', '#ffe27a'], ['SAGRA', '#7a3b1e', '#f8e2b0'], ['FIERA', '#e9e6de', '#24456e'], ['TUTTO A 1', '#ffd23f', '#b8322a'], ['RADIO ISOLA', '#b8322a', '#ffffff'], ['TEATRO', '#2a2c30', '#f2c230']];
    const man = MAN.map(([t, bg, fg], i) => casella(() => { g.scale(2, 1); g.fillStyle = bg; g.fillRect(0, 0, 128, 64); g.fillStyle = fg; g.globalAlpha = 0.22; g.beginPath(); g.arc(i % 2 ? 100 : 26, 30, 30, 0, 7); g.fill(); g.globalAlpha = 0.9; for (let q = 0; q < 3; q++) g.fillRect(8 + q * 5, 50, 3, 8);
      g.globalAlpha = 1; testo(t, fg, 22, 900, 64, 28, 112); g.fillRect(40, 44, 48, 2.5); }));
    // i numeri dei portoni, e le insegne a bandiera (tonde, con segni che si leggono uguali dai due lati)
    const num = [1, 2, 3, 4, 5, 6, 7, 8, 9].map(k => casella(() => testo(String(k), '#f4f1e8', 54, 900, 128, 34, 200, '#20262e')));
    const ICO = [['T', '#16324a'], ['+', '#2f8f4a'], ['H', '#7a3b1e'], ['i', '#2f7f7a'], ['A', '#b8322a'], ['M', '#5e2f66'], ['O', '#d9642f'], ['U', '#24456e'], ['V', '#1f5c46'], ['X', '#2a2c30'], ['Y', '#3a2a20'], ['*', '#b8322a']];
    const ico = ICO.map(([t, bg]) => casella(() => { g.scale(4, 1); g.fillStyle = '#f4f1e8'; g.fillRect(0, 0, 64, 64); g.fillStyle = bg; g.beginPath(); g.arc(32, 32, 27, 0, 7); g.fill(); g.fillStyle = '#ffffff';
      if (t === '*') { g.beginPath(); for (let q = 0; q < 10; q++) { const a = -PI / 2 + q * PI / 5, rq = q % 2 ? 8 : 19; g.lineTo(32 + Math.cos(a) * rq, 33 + Math.sin(a) * rq); } g.closePath(); g.fill(); } else { g.font = '900 34px ' + FONT; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, 32, 34); } }));
    // i nomi che la mappa chiede per filo e per segno: [la tavola piena, le sole lettere]
    const nomi = {}, chiesti = []; for (const e of M.edifici) for (const P of e.parti) if (P.st.insegna && !chiesti.includes(P.st.insegna)) chiesti.push(P.st.insegna);
    chiesti.slice(0, 40).forEach((t, i) => { const rosso = t === 'SUPERMERCATO', albergo = /HOTEL/.test(t); nomi[t] = [rosso ? casella(() => { g.fillStyle = '#d8342c'; g.fillRect(0, 0, 256, 64); testo(t, '#ffffff', 38, 900, 128, 34, 232); }) : tavola(t, i + 1), ritaglio(t, rosso ? '#ff5a4a' : albergo ? ['#ffd23f', '#8fe0ff', '#fff6e0'][i % 3] : '#f4f1e8')]; });
    const tex = tess(cv, true); if (window.__spiaAtl) window.__spiaAtl = cv.toDataURL('image/png');   // (per le prove: l'atlante com'è venuto)
    cv.width = cv.height = 1;   // la tela non serve più: la memoria torna libera
    return { tex, neg, tetto, torri, ditte, uffici, man, num, ico, nomi, ACC: ACC.map(col3) };
  })();

  const FIORI = ['#e8483c', '#f2c230', '#e86aa8', '#f4f0e6', '#b85ad8', '#f07a28'].map(col3), VERDE = col3('#4f8a3c'), COTTO = col3('#b5653f'), GRIGIO = col3('#c2c6cc'), SCURO = col3('#3a3d44'), LEGNO = col3('#8a6a4a');
  const PANNI = ['#f4f0e6', '#e8483c', '#2f7fd8', '#f2c230', '#3fae5a', '#e8a0b8', '#2a2c30', '#f07a28', '#f4f0e6', '#9ad0e8'].map(col3), BLU = col3('#1d2f4a'), MATT = col3('#a5553a'), FE = col3('#3b3f46'), FE2 = col3('#5d626b');
  // un cilindro col coperchio (cisterne, sfiati, tavolini)
  function cilindro(K, x, y, r, za, zb, col, lati = 8, tappo = null) { K.tronco(x, y, r, za, zb, col, lati); const c = tappo || sc3(col, 1.1); for (let q = 0; q < lati; q++) { const a0 = q / lati * 2 * PI, a1 = (q + 1) / lati * 2 * PI; K.tri([x, y, zb], [x + Math.cos(a0) * r, y + Math.sin(a0) * r, zb], [x + Math.cos(a1) * r, y + Math.sin(a1) * r, zb], [0, 0, 1], c); } }
  // un cono (ombrelloni, cappelli dei camini)
  function cono(K, x, y, r, za, zb, col, lati = 8, col2 = null) { for (let q = 0; q < lati; q++) { const a0 = q / lati * 2 * PI, a1 = (q + 1) / lati * 2 * PI, A = [x + Math.cos(a0) * r, y + Math.sin(a0) * r, za], B = [x + Math.cos(a1) * r, y + Math.sin(a1) * r, za], C = [x, y, zb]; K.tri(A, B, C, K.su(A, B, C), col2 && q % 2 ? col2 : col); } }
  // una parabola: un dischetto inclinato su un paletto
  function parabola(K, x, y, z, verso) { K.tronco(x, y, 0.03, z, z + 0.5, SCURO, 3); const dx = Math.cos(verso), dy = Math.sin(verso), c = [x + dx * 0.12, y + dy * 0.12, z + 0.62], e1 = [-dy, dx, 0], e2 = [-dx * 0.5, -dy * 0.5, 0.866], N = [dx * 0.866, dy * 0.866, 0.5], r = 0.42;
    for (let q = 0; q < 7; q++) { const a0 = q / 7 * 2 * PI, a1 = (q + 1) / 7 * 2 * PI, P0 = [c[0] + (e1[0] * Math.cos(a0) + e2[0] * Math.sin(a0)) * r, c[1] + (e1[1] * Math.cos(a0) + e2[1] * Math.sin(a0)) * r, c[2] + e2[2] * Math.sin(a0) * r], P1 = [c[0] + (e1[0] * Math.cos(a1) + e2[0] * Math.sin(a1)) * r, c[1] + (e1[1] * Math.cos(a1) + e2[1] * Math.sin(a1)) * r, c[2] + e2[2] * Math.sin(a1) * r];
      K.tri(c, P0, P1, N, GRIGIO); K.tri(c, P1, P0, [-N[0], -N[1], -N[2]], sc3(GRIGIO, 0.7)); } }
  // un'antenna della televisione: il palo e tre traverse
  function antenna(K, x, y, z, h, ux, uy) { K.tronco(x, y, 0.035, z, z + h, SCURO, 3); for (let q = 0; q < 3; q++) { const w = 0.55 - q * 0.12, zz = z + h - 0.15 - q * 0.3; K.scatola(x - ux * w, y - uy * w, x + ux * w, y + uy * w, 0.05, zz, zz + 0.05, GRIGIO, GRIGIO); } }
  // una faccia vista da tutte e due le parti
  function dueFacce(K, a, b, c, d, N, col, alfa = 255, dietro = 0.8) { K.quad(a, b, c, d, N, col, alfa); K.quad(a, b, c, d, [-N[0], -N[1], -N[2]], dietro === 1 ? col : sc3(col, dietro), alfa); }
  // una ringhiera di ferro tra due punti (a bacchette: le disegna il materiale), vista da tutte e due le parti
  function ferro(K, a, b, h, N, k) { const c = [b[0], b[1], b[2] + h], d = [a[0], a[1], a[2] + h]; K.quadUV(a, b, c, d, N, k, 56); K.quadUV(a, b, c, d, [-N[0], -N[1], -N[2]], k, 56); }
  // una lucina: tre facce incrociate che non prendono ombra
  function lucina(K, x, y, z, r, col) { dueFacce(K, [x - r, y, z - r], [x + r, y, z - r], [x + r, y, z + r], [x - r, y, z + r], [0, 1, 0], col, 128, 1); dueFacce(K, [x, y - r, z - r], [x, y + r, z - r], [x, y + r, z + r], [x, y - r, z + r], [1, 0, 0], col, 128, 1); K.quad([x - r, y - r, z], [x + r, y - r, z], [x + r, y + r, z], [x - r, y + r, z], [0, 0, 1], col, 128); }
  // panni stesi lungo un filo tra due punti
  function panni(K, ax, ay, bx, by, z, rr, quanti) { const L = Math.hypot(bx - ax, by - ay) || 1, tx = (bx - ax) / L, ty = (by - ay) / L, N = [-ty, tx, 0]; K.scatola(ax, ay, bx, by, 0.03, z - 0.02, z + 0.01, SCURO, SCURO, false);
    let s = 0.12; for (let q = 0; q < quanti && s < L - 0.3; q++) { const w = 0.3 + rr() * 0.4, h = 0.4 + rr() * 0.45, c = PANNI[Math.floor(rr() * PANNI.length)], A = [ax + tx * s, ay + ty * s], B = [ax + tx * (s + w), ay + ty * (s + w)];
      dueFacce(K, [A[0], A[1], z - h], [B[0], B[1], z - h], [B[0], B[1], z], [A[0], A[1], z], N, c, 255, 0.85); s += w + 0.06 + rr() * 0.2; } }
  // un festone di bandierine tra due punti, che pende nel mezzo
  function festone(K, ax, ay, bx, by, z, rr) { const L = Math.hypot(bx - ax, by - ay) || 1, N = [-(by - ay) / L, (bx - ax) / L, 0], nn = Math.max(2, Math.floor(L / 0.55)), k0 = Math.floor(rr() * 6), giu = Math.min(0.9, L * 0.07), zq = t => z - giu * 4 * t * (1 - t);
    for (let q = 0; q < nn; q++) { const t0 = q / nn, t1 = (q + 0.82) / nn, A = [lerp(ax, bx, t0), lerp(ay, by, t0), zq(t0)], B = [lerp(ax, bx, t1), lerp(ay, by, t1), zq(t1)], C = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2, (A[2] + B[2]) / 2 - 0.52], c = FIORI[(q + k0) % FIORI.length];
      K.tri(A, B, C, N, c); K.tri(A, B, C, [-N[0], -N[1], 0], sc3(c, 0.85)); } }
  // un cartellone pubblicitario su un tetto: il tabellone verso (nx, ny), i pali e i puntoni dietro
  function cartellone(K, x, y, tx, ty, nx, ny, z, larg, rr) { const alt = larg / 2, zb = z + 1.1, hw = larg / 2, k = ATL.man[Math.floor(rr() * ATL.man.length)], A = [x - tx * hw, y - ty * hw], B = [x + tx * hw, y + ty * hw], N = [nx, ny, 0];
    K.quadUV([A[0], A[1], zb], [B[0], B[1], zb], [B[0], B[1], zb + alt], [A[0], A[1], zb + alt], N, k, 96, true); K.quad([A[0] - nx * 0.06, A[1] - ny * 0.06, zb - 0.1], [B[0] - nx * 0.06, B[1] - ny * 0.06, zb - 0.1], [B[0] - nx * 0.06, B[1] - ny * 0.06, zb + alt + 0.1], [A[0] - nx * 0.06, A[1] - ny * 0.06, zb + alt + 0.1], [-nx, -ny, 0], SCURO);
    K.scatola(A[0] - nx * 0.03, A[1] - ny * 0.03, B[0] - nx * 0.03, B[1] - ny * 0.03, 0.1, zb + alt, zb + alt + 0.1, FE2, FE, true); K.scatola(A[0] - nx * 0.03, A[1] - ny * 0.03, B[0] - nx * 0.03, B[1] - ny * 0.03, 0.1, zb - 0.1, zb, FE2, FE, true);
    for (const f of [-0.36, 0, 0.36]) { const px = x + tx * larg * f - nx * 0.12, py = y + ty * larg * f - ny * 0.12; K.tronco(px, py, 0.07, z, zb + alt, FE, 4); const Q0 = [px - nx * 1.7, py - ny * 1.7, z], Q1 = [px, py, zb + alt * 0.7]; dueFacce(K, [Q0[0] - tx * 0.05, Q0[1] - ty * 0.05, Q0[2]], [Q0[0] + tx * 0.05, Q0[1] + ty * 0.05, Q0[2]], [Q1[0] + tx * 0.05, Q1[1] + ty * 0.05, Q1[2]], [Q1[0] - tx * 0.05, Q1[1] - ty * 0.05, Q1[2]], [-nx * 0.8, -ny * 0.8, 0.6], FE, 255, 1); }
    for (const f of [-0.3, 0, 0.3]) lucina(K, x + tx * larg * f + nx * 0.5, y + ty * larg * f + ny * 0.5, zb + alt + 0.3, 0.1, [255, 244, 200]); }

  function parte(P, e) {
    const st = P.st, p = P.p, n = p.length, z0 = P.z0, z1 = P.z1, alto = z1 - z0, muro = col3(st.muro || '#cccccc'); let cx = 0, cy = 0; for (const q of p) { cx += q[0] / n; cy += q[1] / n; }
    const K = cella(cx, cy), D = cellaD(cx, cy), rr = seme3(cx, cy), F = st.fin || 'nessuna', aTerra = z0 < 0.1, piano = !P.tetto || !/falde|capanna|cupola|volta/.test(P.tetto);
    const cat = F === 'vetrata' ? 'torre' : F === 'nastro' ? 'capan' : F === 'casa' ? 'casa' : F === 'persiane' ? 'borgo' : F === 'finestre' ? 'pal' : st.trama === 'containerTop' ? 'cont' : 'nudo';
    const r1 = rr(), r2 = rr(), r3 = rr(), r4 = rr(), r5 = rr(), r6 = rr();
    // i palazzi «seri» (scuola, aerostazione, chioschi...) non hanno balconi né panni stesi; i monumenti (duomo, campanile, torri di pietra) nemmeno porte e grondaie; gli aerei solo i finestrini
    const mon = st.cat === 'mon', aereo = st.cat === 'aereo', sobrio = mon || aereo || st.cat === 'liscio' || !!st.chiosco;
    // di che cosa sono fatti i muri
    const mm = st.mat !== undefined ? st.mat : mon ? 252 : aereo ? 255 : cat === 'cont' ? 244 : cat === 'capan' ? (st.trama === 'lamiera' ? 244 : 248) : cat === 'casa' ? (r1 < 0.45 ? 246 : 248) : cat === 'borgo' ? (r1 < 0.2 ? 252 : 248) : cat === 'pal' ? (r1 < 0.3 ? 250 : 248) : 255;
    const zb = st.nudo || aereo ? z0 : Math.min(z1, z0 + (st.zoccolo || (cat === 'pal' ? 0.9 : 0.7))), zc2 = piano && !st.senzaBordo && alto > 2 ? z1 + 0.32 : z1, cb = col3(st.bordo || MAPPA.tono(st.muro || '#cccccc', 1.08));
    const telaio = mon ? 2 : cat === 'borgo' ? [1, 3, 4, 1][Math.floor(r2 * 4)] : cat === 'casa' ? (r2 < 0.7 ? 0 : 4) : cat === 'pal' ? [0, 0, 2, 4][Math.floor(r2 * 4)] : 0, ringh = Math.floor(r3 * 3), kFerro = cat === 'borgo' ? [0, 2, 3][Math.floor(r6 * 3)] : [0, 0, 1][Math.floor(r6 * 3)];
    const cp = col3(st.persiane || '#4c7a4a'), vet = col3(st.vetro || '#3f5168'), kDitta = Math.floor(r3 * ATL.ditte.length), accento = ATL.ACC[kDitta % 5];
    // quali lati danno sulla strada; da che parte sta la porta di casa, il garage, la facciata del capannone
    const dStr = P.lati.map(l => aTerra && cat !== 'nudo' && cat !== 'cont' ? versoStrada((l.ax + l.bx) / 2 + l.nx * 0.5, (l.ay + l.by) / 2 + l.ny * 0.5, l.nx, l.ny, cat === 'capan' ? 2 : 1) : 99);
    let latoPorta = -1; if (cat === 'casa' || cat === 'borgo') { let b = 98; dStr.forEach((d, i) => { if (P.lati[i].L > 4 && d < b) { b = d; latoPorta = i; } }); if (latoPorta < 0) latoPorta = 0; }
    let latoFronte = -1; if (aTerra && st.fronte) latoFronte = MAPPA.latoVerso(P, st.fronte); else if (aTerra && cat === 'capan') { let b = 60; dStr.forEach((d, i) => { if (P.lati[i].L > 9 && d < b) { b = d; latoFronte = i; } }); }
    let latoGarage = -1, gs0 = 0, gs1 = 0; if (cat === 'casa' && aTerra && st.vialetto) { const k = MAPPA.latoVerso(P, st.vialetto), l = P.lati[k]; if (k !== latoPorta && l.L >= 4.6) { const s = clamp(((st.vialetto[0] - l.ax) * (l.bx - l.ax) + (st.vialetto[1] - l.ay) * (l.by - l.ay)) / l.L, 1.75, l.L - 1.75); latoGarage = k; gs0 = s - 1.35; gs1 = s + 1.35; } }
    // il lato più lungo sulla strada: lì vanno l'insegna grande e il cartellone
    let latoInsegna = -1; if (cat === 'capan' || (st.fronte && latoFronte >= 0)) latoInsegna = latoFronte; else { let b = 0; dStr.forEach((d, i) => { if (d < 12 && P.lati[i].L > b) { b = P.lati[i].L; latoInsegna = i; } }); }
    // la scala antincendio (soprattutto sui palazzi di mattoni): su un lato lungo, davanti a due colonne di finestre
    let latoScala = -1, colScala = -1; if (cat === 'pal' && !sobrio && aTerra && alto >= 9.5 && P.piani && P.piani.length >= 3 && (mm === 250 ? r5 < 0.6 : r5 < 0.16)) { let b = 0; P.lati.forEach((l, i) => { const nq = (l.col || []).length; if (nq < 3 || l.L < 8) return; const v = l.L * (dStr[i] < 10 ? 1.4 : 1); if (v > b) { b = v; latoScala = i; } }); if (latoScala >= 0) colScala = r6 < 0.5 ? 0 : P.lati[latoScala].col.length - 2; }
    const tendine = cat === 'pal' && !sobrio && r5 > 0.8 ? TENDE[Math.floor(r6 * TENDE.length)] : null;

    const latoFacciata = mon && aTerra && st.facciata ? MAPPA.latoVerso(P, st.facciata) : -1;
    for (let i = 0; i < n; i++) { const a = p[i], b = p[(i + 1) % n], l = P.lati[i], N = [l.nx, l.ny, 0], L = l.L, tx = (b[0] - a[0]) / L, ty = (b[1] - a[1]) / L, strada = dStr[i] < 10, fronte = i === latoFronte;
      const px = (u, z, o) => [a[0] + (b[0] - a[0]) * u + l.nx * o, a[1] + (b[1] - a[1]) * u + l.ny * o, z], pm = (s, z, o) => px(s / L, z, o);   // px: a frazioni del lato; pm: in metri
      // il muro: zoccolo, corpo, e dentro il bordo del tetto piano
      if (zb > z0) K.quad(px(0, z0, 0), px(1, z0, 0), px(1, zb, 0), px(0, zb, 0), N, sc3(muro, 0.78), cat === 'pal' || cat === 'borgo' ? 252 : 255);
      if (z1 > zb) K.quad(px(0, zb, 0), px(1, zb, 0), px(1, zc2, 0), px(0, zc2, 0), N, muro, mm);
      if (zc2 > z1) K.quad(px(0, z1, 0), px(1, z1, 0), px(1, zc2, 0), px(0, zc2, 0), [-l.nx, -l.ny, 0], cb);
      if (cat === 'nudo' || cat === 'cont' || !(L > 1.5)) continue;
      if (cat === 'torre') {   // i palazzi di vetro: sopra una griglia di montanti e solai; sotto, l'atrio a vetri tra i pilastri, e sulla strada l'ingresso con la pensilina e la targa
        const atrio = aTerra && alto > 12 ? 4.4 : 0.8, za = z0 + atrio, zc = z1 - 0.6; if (zc > za + 0.5) K.quad(px(0.02, za, 0.03), px(0.98, za, 0.03), px(0.98, zc, 0.03), px(0.02, zc, 0.03), N, col3(st.vetro || '#4f7594'), 24);
        if (atrio > 1 && L > 6) { const nb = Math.max(1, Math.round(L / 5.2)), wb = L / nb, centro = strada ? Math.floor(nb / 2) : -1, sv = Math.floor(r2 * 32);
          K.quad(px(0, zb, 0.02), px(1, zb, 0.02), px(1, za, 0.02), px(0, za, 0.02), N, sc3(muro, 0.72), 252);
          for (let q = 0; q < nb; q++) { const s0 = q * wb + 0.45, s1 = (q + 1) * wb - 0.45;
            if (q === centro) { K.quadUV(pm(s0, 0.02, 0.06), pm(s1, 0.02, 0.06), pm(s1, 3.1, 0.06), pm(s0, 3.1, 0.06), N, 8 * sv, 32); const c = (s0 + s1) / 2; K.quadUV(pm(c - 1.1, 0.02, 0.09), pm(c + 1.1, 0.02, 0.09), pm(c + 1.1, 2.6, 0.09), pm(c - 1.1, 2.6, 0.09), N, 5, 40);
              const A0 = pm(s0 - 0.3, 3.3, 0), A1 = pm(s1 + 0.3, 3.3, 0), B1 = pm(s1 + 0.3, 3.3, 2.4), B0 = pm(s0 - 0.3, 3.3, 2.4); D.quad(A0, A1, B1, B0, [0, 0, 1], sc3(muro, 0.7)); D.quad(A0, A1, B1, B0, [0, 0, -1], sc3(muro, 0.5)); D.quad(B0, B1, [B1[0], B1[1], 3.6], [B0[0], B0[1], 3.6], N, sc3(muro, 0.6));
              const wi = Math.min(s1 - s0 + 0.4, 3.6), hi = wi / 4; D.quadUV(pm(c - wi / 2, 3.62, 2.42), pm(c + wi / 2, 3.62, 2.42), pm(c + wi / 2, 3.62 + hi, 2.42), pm(c - wi / 2, 3.62 + hi, 2.42), N, ATL.uffici[Math.floor(r4 * ATL.uffici.length)], 96, true); D.quad(pm(c - wi / 2, 3.62, 2.36), pm(c + wi / 2, 3.62, 2.36), pm(c + wi / 2, 3.62 + hi, 2.36), pm(c - wi / 2, 3.62 + hi, 2.36), [-l.nx, -l.ny, 0], SCURO);
              for (const s of [s0 - 0.1, s1 + 0.1]) { const q0 = pm(s, 0, 2.25); D.tronco(q0[0], q0[1], 0.09, 0, 3.3, sc3(muro, 0.55), 5); } }
            else K.quadUV(pm(s0, 0.5, 0.06), pm(s1, 0.5, 0.06), pm(s1, 3.7, 0.06), pm(s0, 3.7, 0.06), N, 8 * ((sv + q * 5) % 32), 32); } }
        continue; }
      if (i === latoFacciata) { const c = L / 2, pietra = sc3(muro, 1.08), zr = z0 + alto * 0.66, rg = Math.min(2.6, L * 0.16), NS = 20, o = pm(c, zr, 0.1), viola = col3('#4a3a6a');
        K.quadUV(pm(c - 1.7, 0.5, 0.1), pm(c + 1.7, 0.5, 0.1), pm(c + 1.7, 5.4, 0.1), pm(c - 1.7, 5.4, 0.1), N, 0, 40);
        for (const ds of [-L * 0.3, L * 0.3]) K.quadUV(pm(c + ds - 0.9, 0.5, 0.1), pm(c + ds + 0.9, 0.5, 0.1), pm(c + ds + 0.9, 3.4, 0.1), pm(c + ds - 0.9, 3.4, 0.1), N, 4, 40);
        for (let q = 0; q < 3; q++) { const zs = 0.5 - q * 0.17, sp = 0.7 + q * 0.55, S0 = pm(0.6, zs, 0), S1 = pm(L - 0.6, zs, 0), S2 = pm(L - 0.6, zs, sp), S3 = pm(0.6, zs, sp); D.quad(S0, S1, S2, S3, [0, 0, 1], sc3(pietra, 1 - q * 0.04)); D.quad([S3[0], S3[1], zs - 0.17], [S2[0], S2[1], zs - 0.17], S2, S3, N, sc3(pietra, 0.8)); }
        { const A0 = pm(c - 2.4, 5.6, 0.12), A1 = pm(c + 2.4, 5.6, 0.12), T = pm(c, 7.2, 0.12); D.tri(A0, A1, T, N, pietra); D.quad(pm(c - 2.4, 5.4, 0.12), pm(c + 2.4, 5.4, 0.12), A1, A0, N, sc3(pietra, 0.9)); }
        for (let q = 0; q < NS; q++) { const a0 = q / NS * 2 * PI, a1 = (q + 1) / NS * 2 * PI, pr = (ang, rq, off) => [o[0] + tx * Math.cos(ang) * rq + l.nx * off, o[1] + ty * Math.cos(ang) * rq + l.ny * off, zr + Math.sin(ang) * rq];
          D.tri(pr(0, 0, 0), pr(a0, rg, 0), pr(a1, rg, 0), N, q % 2 ? viola : col3('#3f5a8a'), 0); D.quad(pr(a0, rg, 0.03), pr(a1, rg, 0.03), pr(a1, rg + 0.35, 0.03), pr(a0, rg + 0.35, 0.03), N, pietra);
          if (q % 2 === 0) { const am = a0, e1 = [-Math.sin(am) * 0.06, Math.cos(am) * 0.06]; D.quad([pr(am, 0.3, 0.04)[0] + tx * e1[0], pr(am, 0.3, 0.04)[1] + ty * e1[0], pr(am, 0.3, 0.04)[2] + e1[1]], [pr(am, rg, 0.04)[0] + tx * e1[0], pr(am, rg, 0.04)[1] + ty * e1[0], pr(am, rg, 0.04)[2] + e1[1]], [pr(am, rg, 0.04)[0] - tx * e1[0], pr(am, rg, 0.04)[1] - ty * e1[0], pr(am, rg, 0.04)[2] - e1[1]], [pr(am, 0.3, 0.04)[0] - tx * e1[0], pr(am, 0.3, 0.04)[1] - ty * e1[0], pr(am, 0.3, 0.04)[2] - e1[1]], N, pietra); } }
        continue; }
      const cols = l.col || [], NG = aTerra && alto > 3.4 && l.neg && l.neg.length ? l.neg : null, negozi = !!NG, garage = i === latoGarage, scala = i === latoScala, piccolo = cat === 'capan' && alto <= 5.5;
      // le finestre, piano per piano, con quello che hanno intorno
      if (P.piani) for (let f = 0; f < P.piani.length; f++) { const [za, zc] = P.piani[f]; if (negozi && za < z0 + 3.4) continue;   // al piano terra, sulla strada, ci sono i negozi
        for (let q = 0; q < cols.length; q++) { const [u0, u1] = cols[q], e0 = 0.07 / L;
          if (garage && za < z0 + 2.4 && u1 * L > gs0 - 0.2 && u0 * L < gs1 + 0.2) continue;
          if (cat === 'capan') { if (!(piccolo && fronte)) K.quad(px(u0, za, 0.03), px(u1, za, 0.03), px(u1, zc, 0.03), px(u0, zc, 0.03), N, vet, 0); continue; }
          const kq = rr(), sopra = za > z0 + 2.9, suScala = scala && (q === colScala || q === colScala + 1) && sopra;
          if (cat === 'borgo' && kq < 0.1) { K.quad(px(u0 - e0, za - 0.05, 0.05), px(u1 + e0, za - 0.05, 0.05), px(u1 + e0, zc + 0.05, 0.05), px(u0 - e0, zc + 0.05, 0.05), N, cp, 246); }   // persiane chiuse
          else { K.quadUV(px(u0 - e0, za - 0.1, 0.035), px(u1 + e0, za - 0.1, 0.035), px(u1 + e0, zc + 0.07, 0.035), px(u0 - e0, zc + 0.07, 0.035), N, telaio + 8 * Math.floor(rr() * 32), 16);
            if (cat === 'borgo') { const du = (u1 - u0) * 0.44; K.quad(px(u0 - e0 - du, za, 0.06), px(u0 - e0, za, 0.06), px(u0 - e0, zc, 0.06), px(u0 - e0 - du, zc, 0.06), N, cp, 246); K.quad(px(u1 + e0, za, 0.06), px(u1 + e0 + du, za, 0.06), px(u1 + e0 + du, zc, 0.06), px(u1 + e0, zc, 0.06), N, cp, 246); } }
          const k2 = rr(), k3 = rr(), k4 = rr(), k5 = rr(); if (suScala || sobrio) continue;
          // una tendina sopra la finestra (i palazzi che le hanno, le hanno tutte uguali)
          if (tendine && strada && sopra) { const A0 = px(u0 - e0, zc + 0.14, 0.04), A1 = px(u1 + e0, zc + 0.14, 0.04), B1 = px(u1 + e0, zc - 0.3, 0.62), B0 = px(u0 - e0, zc - 0.3, 0.62), ns = D.su(A0, A1, B1); D.quad(A0, A1, B1, B0, ns, tendine, 254); D.quad(A0, A1, B1, B0, ns.map(v => -v), sc3(tendine, 0.7)); }
          // un balcone, oppure qualcosa sotto la finestra
          const pb = !sopra ? 0 : cat === 'pal' ? (strada ? 0.3 : 0.17) : cat === 'borgo' ? 0.1 : 0;
          if (k2 < pb) { const ua = u0 - 0.38 / L, ub = u1 + 0.38 / L, zs = za - 0.1, sp = 0.86, zr2 = zs + 0.95, cr = ringh === 0 ? FERRO : ringh === 1 ? col3('#8fb4c8') : sc3(muro, 0.92), ar = ringh === 1 ? 0 : 255;
            D.quad(px(ua, zs, 0), px(ub, zs, 0), px(ub, zs, sp), px(ua, zs, sp), [0, 0, 1], sc3(muro, 1.1), 212); D.quad(px(ua, zs - 0.14, 0), px(ub, zs - 0.14, 0), px(ub, zs - 0.14, sp), px(ua, zs - 0.14, sp), [0, 0, -1], sc3(muro, 0.66));
            if (ringh === 0) { D.quad(px(ua, zs - 0.14, sp), px(ub, zs - 0.14, sp), px(ub, zs, sp), px(ua, zs, sp), N, sc3(muro, 0.8)); D.quad(px(ua, zs - 0.14, 0), px(ua, zs - 0.14, sp), px(ua, zs, sp), px(ua, zs, 0), [-tx, -ty, 0], sc3(muro, 0.8)); D.quad(px(ub, zs - 0.14, 0), px(ub, zs - 0.14, sp), px(ub, zs, sp), px(ub, zs, 0), [tx, ty, 0], sc3(muro, 0.8));
              ferro(D, px(ua, zs, sp), px(ub, zs, sp), zr2 - zs, N, kFerro); ferro(D, px(ua, zs, 0), px(ua, zs, sp), zr2 - zs, [-tx, -ty, 0], kFerro); ferro(D, px(ub, zs, 0), px(ub, zs, sp), zr2 - zs, [tx, ty, 0], kFerro); }
            else { D.quad(px(ua, zs - 0.14, sp), px(ub, zs - 0.14, sp), px(ub, zr2, sp), px(ua, zr2, sp), N, cr, ar); D.quad(px(ua, zs - 0.14, sp), px(ub, zs - 0.14, sp), px(ub, zr2, sp), px(ua, zr2, sp), [-l.nx, -l.ny, 0], sc3(cr, 0.8), ar);
              D.quad(px(ua, zs - 0.14, 0), px(ua, zs - 0.14, sp), px(ua, zr2, sp), px(ua, zr2, 0), [-tx, -ty, 0], cr, ar); D.quad(px(ub, zs - 0.14, 0), px(ub, zs - 0.14, sp), px(ub, zr2, sp), px(ub, zr2, 0), [tx, ty, 0], cr, ar); }
            if (k3 < 0.5) { const A = px(ua + 0.12 / L, zs, sp - 0.22), B = px(ua + (0.7 + k4 * 0.6) / L, zs, sp - 0.22); D.scatola(A[0], A[1], B[0], B[1], 0.3, zs, zs + 0.5 + k5 * 0.25, mix3(VERDE, FIORI[Math.floor(k4 * FIORI.length)], k5 * 0.6), COTTO); }
            if (k3 > 0.82) { const A = px(ua + 0.1 / L, 0, sp + 0.07), B = px(ub - 0.1 / L, 0, sp + 0.07); panni(D, A[0], A[1], B[0], B[1], zr2 - 0.04, rr, 4); } }
          else { const pf = cat === 'borgo' ? 0.3 : cat === 'casa' ? 0.24 : 0.1, pl = !sopra ? 0 : cat === 'borgo' ? 0.13 : cat === 'pal' && !strada ? 0.12 : 0.02, pa = cat === 'pal' ? 0.07 : cat === 'borgo' ? 0.03 : 0;
            if (k3 < pf) { const A = px(u0, 0, 0.19), B = px(u1, 0, 0.19); D.scatola(A[0], A[1], B[0], B[1], 0.3, za - 0.34, za - 0.08, mix3(VERDE, FIORI[Math.floor(k4 * FIORI.length)], 0.35 + k5 * 0.5), COTTO); }
            else if (k3 < pf + pl) { const A = px(u0 - 0.35 / L, 0, 0.5), B = px(u1 + 0.35 / L, 0, 0.5); panni(D, A[0], A[1], B[0], B[1], za - 0.12, rr, 4); }
            else if (k3 < pf + pl + pa) { const A = px(u1 - 0.95 / L, 0, 0.2), B = px(u1 - 0.1 / L, 0, 0.2); D.scatola(A[0], A[1], B[0], B[1], 0.36, za - 0.78, za - 0.22, GRIGIO, sc3(GRIGIO, 0.8)); } }
        } }
      // la scala antincendio: un ballatoio di ferro a ogni piano, le rampe che salgono a zig zag, la scaletta che scende
      if (scala && colScala >= 0) { const sa = cols[colScala][0] * L - 0.35, sb = cols[colScala + 1][1] * L + 0.35, sp = 1.05, PI2 = P.piani.filter(q => q[0] > z0 + 2.9); let giro = 1;
        PI2.forEach((q, f) => { const z = q[0] - 0.55;
          D.quad(pm(sa, z, 0), pm(sb, z, 0), pm(sb, z, sp), pm(sa, z, sp), [0, 0, 1], FE2, 244); D.quad(pm(sa, z - 0.08, 0), pm(sb, z - 0.08, 0), pm(sb, z - 0.08, sp), pm(sa, z - 0.08, sp), [0, 0, -1], sc3(FE, 0.7)); D.quad(pm(sa, z - 0.08, sp), pm(sb, z - 0.08, sp), pm(sb, z, sp), pm(sa, z, sp), N, FE);
          ferro(D, pm(sa, z, sp), pm(sb, z, sp), 1.0, N, 0); ferro(D, pm(sa, z, 0), pm(sa, z, sp), 1.0, [-tx, -ty, 0], 0); ferro(D, pm(sb, z, 0), pm(sb, z, sp), 1.0, [tx, ty, 0], 0);
          if (f + 1 < PI2.length) { const zs = PI2[f + 1][0] - 0.55, s0 = giro > 0 ? sa + 0.45 : sb - 0.45, s1 = giro > 0 ? sb - 0.95 : sa + 0.95, A0 = pm(s0, z, 0.42), A1 = pm(s0, z, 0.98), B1 = pm(s1, zs, 0.98), B0 = pm(s1, zs, 0.42), ns = D.su(A0, A1, B1);
            D.quad(A0, A1, B1, B0, ns, FE2, 230); D.quad(A0, A1, B1, B0, ns.map(v => -v), sc3(FE, 0.7)); D.quadUV(A1, B1, [B1[0], B1[1], zs + 0.95], [A1[0], A1[1], z + 0.95], N, 0, 56); D.quadUV(A1, B1, [B1[0], B1[1], zs + 0.95], [A1[0], A1[1], z + 0.95], [-l.nx, -l.ny, 0], 0, 56); giro = -giro; } });
        if (PI2.length) { const z = PI2[0][0] - 0.55; for (const ds of [0.3, 0.72]) dueFacce(D, pm(sb - ds - 0.025, z0 + 2.7, sp + 0.03), pm(sb - ds + 0.025, z0 + 2.7, sp + 0.03), pm(sb - ds + 0.025, z, sp + 0.03), pm(sb - ds - 0.025, z, sp + 0.03), N, FE, 255, 1); for (let zz = z0 + 2.9; zz < z; zz += 0.4) dueFacce(D, pm(sb - 0.72, zz, sp + 0.03), pm(sb - 0.3, zz, sp + 0.03), pm(sb - 0.3, zz + 0.04, sp + 0.03), pm(sb - 0.72, zz + 0.04, sp + 0.03), N, FE, 255, 1); } }
      // le botteghe: per ognuna una porta, la vetrina, l'insegna col nome, la tenda, e ogni tanto l'insegna a bandiera
      if (negozi) { K.quad(px(0, zb, 0.015), px(1, zb, 0.015), px(1, z0 + 3.55, 0.015), px(0, z0 + 3.55, 0.015), N, sc3(muro, 0.9), 252);
        for (const G of NG) { const s0 = G.s0, s1 = G.s1, w = s1 - s0, conPorta = w > 3.2, v0 = conPorta ? s0 + 1.25 : s0;
          if (conPorta) K.quadUV(pm(s0, 0.02, 0.05), pm(s0 + 1.0, 0.02, 0.05), pm(s0 + 1.0, 2.45, 0.05), pm(s0, 2.45, 0.05), N, G.porta, 40);
          K.quadUV(pm(v0, 0.02, 0.05), pm(s1, 0.02, 0.05), pm(s1, 2.6, 0.05), pm(v0, 2.6, 0.05), N, G.st + 8 * G.seme, 32);
          const hi = 0.7, wi = Math.min(w, hi * 4), c0 = (s0 + s1) / 2 - wi / 2;
          D.quadUV(pm(c0, 2.8, 0.13), pm(c0 + wi, 2.8, 0.13), pm(c0 + wi, 2.8 + hi, 0.13), pm(c0, 2.8 + hi, 0.13), N, ATL.neg[G.k], 96, true);
          D.quad(pm(c0, 2.8 + hi, 0), pm(c0 + wi, 2.8 + hi, 0), pm(c0 + wi, 2.8 + hi, 0.13), pm(c0, 2.8 + hi, 0.13), [0, 0, 1], SCURO);
          if (G.tenda >= 0) { const tc = TENDE[G.tenda % TENDE.length], sp = G.sp, mt = G.righe ? 254 : 255, A0 = pm(v0 - 0.1, 2.74, 0.1), A1 = pm(s1 + 0.1, 2.74, 0.1), B1 = pm(s1 + 0.1, 2.22, sp), B0 = pm(v0 - 0.1, 2.22, sp), ns = D.su(A0, A1, B1);
            D.quad(A0, A1, B1, B0, ns, tc, mt); D.quad(A0, A1, B1, B0, ns.map(v => -v), sc3(tc, 0.7)); D.quad([B0[0], B0[1], 1.98], [B1[0], B1[1], 1.98], B1, B0, N, tc, mt); }
          if (G.bandiera >= 0 && alto > 5) { const P0 = pm(s1 + 0.2, 3.62, 0.12), P1 = pm(s1 + 0.2, 3.62, 0.95), k = ATL.ico[G.bandiera % ATL.ico.length], T0 = [P0[0], P0[1], 4.3], T1 = [P1[0], P1[1], 4.3];
            D.quadUV(P0, P1, T1, T0, [tx, ty, 0], k, 96); D.quadUV(P1, P0, T0, T1, [-tx, -ty, 0], k, 96); D.scatola(P0[0], P0[1], P1[0], P1[1], 0.04, 4.3, 4.34, SCURO, SCURO, false); } }
        // uno stendardo che scende lungo il muro, col nome di una delle botteghe
        if (cat === 'pal' && !sobrio && alto >= 9.5 && cols.length && (1 - cols[cols.length - 1][1]) * L >= 1.35 && rr() < 0.45) { const G = NG[NG.length - 1], sA = L - 1.15, sB = L - 0.25, zA = z0 + 4.3, zB = Math.min(z1 - 0.8, zA + 3.6);
          D.quadUV(pm(sA, zA, 0.14), pm(sA, zB, 0.14), pm(sB, zB, 0.14), pm(sB, zA, 0.14), N, ATL.neg[G.k], 96); for (const zz of [zA - 0.05, zB]) D.scatola(pm(sA - 0.1, 0, 0.1)[0], pm(sA - 0.1, 0, 0.1)[1], pm(sB + 0.1, 0, 0.1)[0], pm(sB + 0.1, 0, 0.1)[1], 0.12, zz, zz + 0.05, SCURO, SCURO, true); } }
      // i manifesti, sui muri che danno sulla strada e non hanno botteghe: tra una finestra e l'altra
      else if (cat === 'pal' && !sobrio && aTerra && strada && L > 6) { let fatti = 0; for (let q = 0; q + 1 < cols.length && fatti < 3; q++) { const g0 = cols[q][1] * L, g1 = cols[q + 1][0] * L; if (g1 - g0 < 1.9 || rr() > 0.5) continue; const c = (g0 + g1) / 2;
          D.quadUV(pm(c - 0.8, 1.25, 0.04), pm(c + 0.8, 1.25, 0.04), pm(c + 0.8, 2.05, 0.04), pm(c - 0.8, 2.05, 0.04), N, ATL.man[Math.floor(rr() * ATL.man.length)], 96, true); fatti++; } }
      // la porta di casa (col portico), il portone dei palazzi (con la pensilina), il garage
      const tocca = aTerra && !negozi && !mon && !aereo && !st.chiosco && L > 3.2 && alto > 2.6 && (cat === 'casa' || cat === 'borgo' ? i === latoPorta : cat === 'pal' ? (latoFronte >= 0 ? fronte : strada || i === 0) && L > 5 : false);
      if (tocca) { let um = 0.5; if (cols.length > 1) { let best = 9; for (let q = 0; q + 1 < cols.length; q++) { const m = (cols[q][1] + cols[q + 1][0]) / 2; if (Math.abs(m - 0.5) < best) { best = Math.abs(m - 0.5); um = m; } } }
        const c = um * L, lp = cat === 'pal' ? 0.85 : 0.55, hp = cat === 'pal' ? 2.6 : 2.15;
        K.quadUV(pm(c - lp, 0.02, 0.09), pm(c + lp, 0.02, 0.09), pm(c + lp, hp, 0.09), pm(c - lp, hp, 0.09), N, Math.floor(rr() * 6), 40);
        if (cat === 'pal') { const A0 = pm(c - 1.5, hp + 0.25, 0), A1 = pm(c + 1.5, hp + 0.25, 0), B1 = pm(c + 1.5, hp + 0.25, 1.15), B0 = pm(c - 1.5, hp + 0.25, 1.15); D.quad(A0, A1, B1, B0, [0, 0, 1], sc3(muro, 1.12)); D.quad(A0, A1, B1, B0, [0, 0, -1], sc3(muro, 0.6)); D.quad([B0[0], B0[1], hp + 0.08], [B1[0], B1[1], hp + 0.08], B1, B0, N, sc3(muro, 0.85)); }
        else if (cat === 'casa') { const ct = col3(st.coltegole || '#b55d3e'), A0 = pm(c - 1.25, 2.72, 0), A1 = pm(c + 1.25, 2.72, 0), B1 = pm(c + 1.25, 2.38, 1.35), B0 = pm(c - 1.25, 2.38, 1.35), ns = D.su(A0, A1, B1);   // il portico: una tettoia su due pali, e lo scalino
          D.quad(A0, A1, B1, B0, ns, ct, 232); D.quad(A0, A1, B1, B0, ns.map(v => -v), sc3(ct, 0.6)); D.quad([B0[0], B0[1], 2.26], [B1[0], B1[1], 2.26], B1, B0, N, col3('#f1eee6'));
          for (const s of [c - 1.12, c + 1.12]) { const q0 = pm(s, 0, 1.22); D.tronco(q0[0], q0[1], 0.07, 0, 2.3, col3('#f1eee6'), 4); }
          const S0 = pm(c - 1.3, 0.16, 0), S1 = pm(c + 1.3, 0.16, 0), S2 = pm(c + 1.3, 0.16, 1.45), S3 = pm(c - 1.3, 0.16, 1.45); D.quad(S0, S1, S2, S3, [0, 0, 1], col3('#cfc8ba')); D.quad([S3[0], S3[1], 0], [S2[0], S2[1], 0], S2, S3, N, col3('#b3ac9e')); }
        else { const S0 = pm(c - 0.75, 0.14, 0), S1 = pm(c + 0.75, 0.14, 0), S2 = pm(c + 0.75, 0.14, 0.4), S3 = pm(c - 0.75, 0.14, 0.4); D.quad(S0, S1, S2, S3, [0, 0, 1], col3('#cfc8ba')); D.quad([S3[0], S3[1], 0], [S2[0], S2[1], 0], S2, S3, N, col3('#b3ac9e'));   // nel borgo: lo scalino di pietra e la lanterna accanto alla porta
          const q0 = pm(c + 0.85, 2.3, 0.14); D.scatola(q0[0], q0[1], q0[0] + l.nx * 0.01, q0[1] + l.ny * 0.01, 0.2, 2.3, 2.62, SCURO, [255, 226, 150], true); } }
      if (garage) K.quadUV(pm(gs0, 0.02, 0.07), pm(gs1, 0.02, 0.07), pm(gs1, 2.2, 0.07), pm(gs0, 2.2, 0.07), N, [0, 1, 2][Math.floor(r4 * 3)], 48);
      // i capannoni: una fascia di colore tutt'intorno; sulla facciata i portoni col numero, la porticina dell'ufficio, il nome della ditta
      if (cat === 'capan' && alto > 5 && !st.negozi) K.quad(px(0, z1 - 0.95, 0.02), px(1, z1 - 0.95, 0.02), px(1, z1 - 0.55, 0.02), px(0, z1 - 0.55, 0.02), N, accento);
      if (cat === 'capan' && aTerra && fronte && !negozi && L > 9 && alto > 5) { const nd = clamp(Math.floor(L / 15), 1, 4), hd = Math.min(4.4, alto - 3.4), sd = Math.floor(r5 * 5);
        for (let q = 0; q < nd; q++) { const c = L * (q + 0.5) / nd; K.quadUV(pm(c - 2.1, 0.02, 0.06), pm(c + 2.1, 0.02, 0.06), pm(c + 2.1, hd, 0.06), pm(c - 2.1, hd, 0.06), N, [0, 3, 2, 0, 4][sd], 48);
          D.quadUV(pm(c - 3.6, hd - 2.3, 0.09), pm(c + 3.6, hd - 2.3, 0.09), pm(c + 3.6, hd - 0.5, 0.09), pm(c - 3.6, hd - 0.5, 0.09), N, ATL.num[(q + Math.floor(r2 * 6)) % 9], 104, true);
          for (const sg of [-1, 1]) { const q0 = pm(c + sg * 2.45, 0, 0.12); D.scatola(q0[0], q0[1], q0[0] + tx * 0.01, q0[1] + ty * 0.01, 0.22, 0, 1.1, [240, 200, 40], [240, 200, 40], true); }   // i paracolpi gialli ai lati del portone
          if (c + 3.7 < L) K.quadUV(pm(c + 2.8, 0.02, 0.06), pm(c + 3.7, 0.02, 0.06), pm(c + 3.7, 2.1, 0.06), pm(c + 2.8, 2.1, 0.06), N, 5, 40); }
        const zlo = hd + 0.35, zhi = alto - 2.85, hi = Math.min(L * 0.5 / 4, 2.2, zhi - zlo), wi = hi * 4;
        if (hi > 0.9) { const zs = (zlo + zhi) / 2 - hi / 2, c0 = L / 2 - wi / 2, kI = st.insegna && ATL.nomi[st.insegna] ? ATL.nomi[st.insegna][0] : ATL.ditte[kDitta]; D.quadUV(pm(c0, zs, 0.09), pm(c0 + wi, zs, 0.09), pm(c0 + wi, zs + hi, 0.09), pm(c0, zs + hi, 0.09), N, kI, 96, true); } }
      if (piccolo && aTerra && fronte && L > 5) { const hd = alto - 1.3, c = L / 2, hw = Math.min(2.6, L / 2 - 0.8); K.quadUV(pm(c - hw, 0.02, 0.06), pm(c + hw, 0.02, 0.06), pm(c + hw, hd, 0.06), pm(c - hw, hd, 0.06), N, [1, 0, 3, 4, 2][(st.box || 0) % 5], 48);
        if (st.box) D.quadUV(pm(c - 3.2, hd - 2.0, 0.09), pm(c + 3.2, hd - 2.0, 0.09), pm(c + 3.2, hd - 0.4, 0.09), pm(c - 3.2, hd - 0.4, 0.09), N, ATL.num[(st.box - 1) % 9], 104, true);
        K.quad(px(0, z1 - 1.0, 0.02), px(1, z1 - 1.0, 0.02), px(1, z1 - 0.2, 0.02), px(0, z1 - 0.2, 0.02), N, col3(st.coltetto || '#d8443c')); }
      // il marcapiano, il cornicione e la grondaia che scende
      if (cat === 'pal' && alto > 6.5 && !aereo) { if (!mon) K.quad(px(0, z0 + 3.58, 0.1), px(1, z0 + 3.58, 0.1), px(1, z0 + 3.78, 0.1), px(0, z0 + 3.78, 0.1), N, sc3(muro, 1.12));
        if (piano) { const zt = zc2, zq = zt - 0.45; K.quad(px(0, zq, 0.24), px(1, zq, 0.24), px(1, zt, 0.24), px(0, zt, 0.24), N, sc3(muro, 1.1)); K.quad(px(0, zt, 0), px(1, zt, 0), px(1, zt, 0.24), px(0, zt, 0.24), [0, 0, 1], sc3(muro, 1.16)); K.quad(px(0, zq, 0), px(1, zq, 0), px(1, zq, 0.24), px(0, zq, 0.24), [0, 0, -1], sc3(muro, 0.78)); } }
      if ((cat === 'pal' || cat === 'borgo' || cat === 'casa') && !mon && !aereo && !st.chiosco && alto > 3 && L > 4) { const g0 = pm(0.16, 0, 0.07); D.scatola(g0[0], g0[1], g0[0] + tx * 0.1, g0[1] + ty * 0.1, 0.1, z0, z1, SCURO, SCURO, false); }
    }

    // ----- il tetto -----
    const t = P.tetto;
    if ((t === 'falde' || t === 'capanna') && n === 4) {
      const w = Math.hypot(p[2][0] - p[1][0], p[2][1] - p[1][1]) || 1, L = Math.hypot(p[1][0] - p[0][0], p[1][1] - p[0][1]) || 1, pend = st.pendenza || 0.36, zr = z1 + w * pend, ux = (p[1][0] - p[0][0]) / L, uy = (p[1][1] - p[0][1]) / L, vx = (p[2][0] - p[1][0]) / w, vy = (p[2][1] - p[1][1]) / w, mx = (p[0][0] + p[3][0]) / 2, my = (p[0][1] + p[3][1]) / 2;
      const cap = t === 'capanna', rin = cap ? 0 : Math.min(w / 2, L / 2 - 0.3), sp = st.nudo ? 0.1 : cat === 'casa' ? 0.45 : 0.3, ze = z1 - sp * 2 * pend, ct = col3(st.coltegole || '#b55d3e'), mt = st.matTetto !== undefined ? st.matTetto : cat === 'casa' ? (r4 < 0.5 ? 232 : 230) : 230;
      const E = [[p[0][0] - ux * sp - vx * sp, p[0][1] - uy * sp - vy * sp, ze], [p[1][0] + ux * sp - vx * sp, p[1][1] + uy * sp - vy * sp, ze], [p[2][0] + ux * sp + vx * sp, p[2][1] + uy * sp + vy * sp, ze], [p[3][0] - ux * sp + vx * sp, p[3][1] - uy * sp + vy * sp, ze]], Q = p.map(q => [q[0], q[1], z1]);
      const r0 = [mx + ux * rin, my + uy * rin, zr], rb = [mx + ux * (L - rin), my + uy * (L - rin), zr], r0e = cap ? [r0[0] - ux * sp, r0[1] - uy * sp, zr] : r0, rbe = cap ? [rb[0] + ux * sp, rb[1] + uy * sp, zr] : rb;
      // le falde sporgono dai muri (la gronda), col colmo in cima e una fascia chiara sotto il bordo
      K.quad(E[0], E[1], rbe, r0e, K.su(E[0], E[1], rbe), ct, mt); K.quad(E[2], E[3], r0e, rbe, K.su(E[2], E[3], r0e), ct, mt);
      if (cap) { K.tri(Q[1], Q[2], [rb[0], rb[1], zr], [P.lati[1].nx, P.lati[1].ny, 0], muro, mm); K.tri(Q[3], Q[0], [r0[0], r0[1], zr], [P.lati[3].nx, P.lati[3].ny, 0], muro, mm); }
      else { K.tri(E[1], E[2], rb, K.su(E[1], E[2], rb), ct, mt); K.tri(E[3], E[0], r0, K.su(E[3], E[0], r0), ct, mt); }
      if (!st.nudo) { const fascia = col3('#efe9dc'), fq = (A, B, N) => D.quad([A[0], A[1], ze - 0.16], [B[0], B[1], ze - 0.16], [B[0], B[1], ze + 0.02], [A[0], A[1], ze + 0.02], N, fascia);
        fq(E[0], E[1], [P.lati[0].nx, P.lati[0].ny, 0]); fq(E[2], E[3], [P.lati[2].nx, P.lati[2].ny, 0]); if (!cap) { fq(E[1], E[2], [P.lati[1].nx, P.lati[1].ny, 0]); fq(E[3], E[0], [P.lati[3].nx, P.lati[3].ny, 0]); }
        D.scatola(r0e[0], r0e[1], rbe[0], rbe[1], 0.3, zr - 0.05, zr + 0.1, sc3(ct, 0.82), sc3(ct, 0.7));
        const lr = Math.hypot(rb[0] - r0[0], rb[1] - r0[1]), zp = d => zr - Math.abs(d) * 2 * pend, sul = (tq, d) => [r0[0] + (rb[0] - r0[0]) * tq + vx * d, r0[1] + (rb[1] - r0[1]) * tq + vy * d];   // zp: l'altezza della falda a distanza d dal colmo
        if ((lr > 1.2 || cap) && (cat === 'casa' || cat === 'borgo' || cat === 'pal') && !sobrio && alto > 3) {
          // i comignoli (uno o due), col loro cappello
          const nco = L > 9 && rr() < 0.4 ? 2 : 1; for (let q = 0; q < nco; q++) { const tq = 0.2 + rr() * 0.6, d = (rr() < 0.5 ? -1 : 1) * w * (0.1 + rr() * 0.14), c = sul(tq, d), zt = zr + 0.35 + rr() * 0.35;
            D.scatola(c[0] - ux * 0.3, c[1] - uy * 0.3, c[0] + ux * 0.3, c[1] + uy * 0.3, 0.6, zp(d) - 0.4, zt, SCURO, cat === 'borgo' ? sc3(muro, 0.92) : MATT); D.scatola(c[0] - ux * 0.42, c[1] - uy * 0.42, c[0] + ux * 0.42, c[1] + uy * 0.42, 0.84, zt, zt + 0.1, col3('#d8d2c4'), col3('#b9b2a4')); }
          // gli abbaini
          if ((cat === 'casa' || cat === 'borgo') && L >= 7.5 && w >= 6.2 && rr() < 0.42) { const sg = rr() < 0.5 ? -1 : 1, nab = L > 11 && rr() < 0.5 ? 2 : 1;
            for (let q = 0; q < nab; q++) { const tq = nab === 1 ? 0.3 + rr() * 0.4 : 0.28 + q * 0.44, df = w * 0.33, hf = 1.0, db = Math.max(0.15, df - hf / (2 * pend)), zf = zp(df), c0 = sul(tq, sg * df), cb0 = sul(tq, sg * db), hw = 0.72, No = [vx * sg, vy * sg, 0];
              const FB0 = [c0[0] - ux * hw, c0[1] - uy * hw, zf], FB1 = [c0[0] + ux * hw, c0[1] + uy * hw, zf], FT0 = [FB0[0], FB0[1], zf + hf], FT1 = [FB1[0], FB1[1], zf + hf], BT0 = [cb0[0] - ux * hw, cb0[1] - uy * hw, zf + hf], BT1 = [cb0[0] + ux * hw, cb0[1] + uy * hw, zf + hf];
              D.quad(FB0, FB1, FT1, FT0, No, muro, mm); D.quadUV([FB0[0] + ux * 0.18 + No[0] * 0.03, FB0[1] + uy * 0.18 + No[1] * 0.03, zf + 0.12], [FB1[0] - ux * 0.18 + No[0] * 0.03, FB1[1] - uy * 0.18 + No[1] * 0.03, zf + 0.12], [FB1[0] - ux * 0.18 + No[0] * 0.03, FB1[1] - uy * 0.18 + No[1] * 0.03, zf + hf - 0.08], [FB0[0] + ux * 0.18 + No[0] * 0.03, FB0[1] + uy * 0.18 + No[1] * 0.03, zf + hf - 0.08], No, telaio + 8 * Math.floor(rr() * 32), 16);
              D.tri(FB0, FT0, BT0, [-ux, -uy, 0], muro, mm); D.tri(FB1, FT1, BT1, [ux, uy, 0], muro, mm);
              const O0 = [FT0[0] - ux * 0.12 + No[0] * 0.14, FT0[1] - uy * 0.12 + No[1] * 0.14, zf + hf + 0.02], O1 = [FT1[0] + ux * 0.12 + No[0] * 0.14, FT1[1] + uy * 0.12 + No[1] * 0.14, zf + hf + 0.02], O2 = [BT1[0] + ux * 0.12, BT1[1] + uy * 0.12, zf + hf + 0.06], O3 = [BT0[0] - ux * 0.12, BT0[1] - uy * 0.12, zf + hf + 0.06]; D.quad(O0, O1, O2, O3, [0, 0, 1], sc3(ct, 0.9), mt); } }
          // i pannelli solari, sdraiati sulla falda
          if (cat === 'casa' && rr() < 0.3) { const sg = rr() < 0.5 ? -1 : 1, tq = 0.3 + rr() * 0.4, la = Math.min(1.7, L * 0.2), d1 = w * 0.1, d2 = w * 0.36, al = 0.07, c1 = sul(tq, sg * d1), c2 = sul(tq, sg * d2);
            const A = [c2[0] - ux * la, c2[1] - uy * la, zp(d2) + al], B = [c2[0] + ux * la, c2[1] + uy * la, zp(d2) + al], C = [c1[0] + ux * la, c1[1] + uy * la, zp(d1) + al], Dd = [c1[0] - ux * la, c1[1] - uy * la, zp(d1) + al]; D.quad(A, B, C, Dd, D.su(A, B, C), BLU, 216); }
          // l'antenna, la parabola
          const ka = rr(); if (ka < 0.34) { const c = sul(0.15 + rr() * 0.7, 0); antenna(D, c[0], c[1], zr, 1.5 + rr() * 0.6, ux, uy); } else if (ka < 0.5) { const d = (rr() < 0.5 ? -1 : 1) * w * 0.2, c = sul(0.2 + rr() * 0.6, d); parabola(D, c[0], c[1], zp(d) - 0.05, rr() * 6.28); }
        } }
    } else if (t === 'falde' || t === 'capanna') {   // (pianta non rettangolare: come prima, senza gronda)
      const T = triangola(p), ct = col3(st.coltegole || '#b55d3e'); for (let k = 0; k < T.length; k += 3) K.tri([p[T[k]][0], p[T[k]][1], z1], [p[T[k + 1]][0], p[T[k + 1]][1], z1], [p[T[k + 2]][0], p[T[k + 2]][1], z1], [0, 0, 1], ct, 230);
    } else if (t === 'cupola') {
      const b = P.bb, ox = (b[0] + b[2]) / 2, oy = (b[1] + b[3]) / 2, r = (b[2] - b[0]) / 2, alta = r * (st.alta || 0.9), cc = col3(st.colcupola || '#8fa8b8'), NS = 18, NR = 6, Pp = [], T = [];
      for (let j = 0; j <= NR; j++) for (let q = 0; q < NS; q++) { const th = j / NR * PI / 2, a = q / NS * 2 * PI, c1 = Math.cos(th), s1 = Math.sin(th); Pp.push([ox + r * c1 * Math.cos(a), oy + r * c1 * Math.sin(a), z1 + alta * s1, c1 * Math.cos(a), c1 * Math.sin(a), s1 + 0.01, sc3(cc, 0.9 + 0.15 * s1)]); }
      for (let j = 0; j < NR; j++) for (let q = 0; q < NS; q++) { const a = j * NS + q, b2 = j * NS + (q + 1) % NS; T.push(a, b2, b2 + NS, a, b2 + NS, a + NS); }
      K.forma(Pp, T);
    } else if (t === 'volta') {
      const NV = 8, rise = (st.alzata || 0.4) * Math.hypot(p[3][0] - p[0][0], p[3][1] - p[0][1]), cv = col3(st.coltetto || '#9aa3ab'), at = (i0, i1, tt) => [lerp(p[i0][0], p[i1][0], tt), lerp(p[i0][1], p[i1][1], tt), z1 + rise * Math.sin(PI * tt)];
      for (let q = 0; q < NV; q++) { const t0 = q / NV, t1 = (q + 1) / NV, A = at(0, 3, t0), B = at(1, 2, t0), C2 = at(1, 2, t1), D2 = at(0, 3, t1); K.quad(A, B, C2, D2, K.su(A, B, C2), cv, 234); }
      for (const [ia, ib] of [[1, 2], [3, 0]]) { const N = [P.lati[ia].nx, P.lati[ia].ny, 0], base = [(p[ia][0] + p[ib][0]) / 2, (p[ia][1] + p[ib][1]) / 2, z1]; for (let q = 0; q < NV; q++) K.tri(base, at(ia, ib, q / NV), at(ia, ib, (q + 1) / NV), N, muro, mm); }
    } else {
      // il tetto piano: ghiaia (o lamiera, o pannelli), e sopra tutto quello che ci si mette
      const mtp = st.trama === 'pannelli' ? 216 : st.trama === 'lamiera' ? 234 : st.trama === 'containerTop' ? 244 : 210, cr = st.trama ? (st.coltetto ? mix3(media(st.trama), col3(st.coltetto), st.velo || 0.35) : media(st.trama)) : col3(st.coltetto || MAPPA.tono(st.muro || '#cccccc', 0.92)), T = triangola(p);
      for (let k = 0; k < T.length; k += 3) K.tri([p[T[k]][0], p[T[k]][1], z1], [p[T[k + 1]][0], p[T[k + 1]][1], z1], [p[T[k + 2]][0], p[T[k + 2]][1], z1], [0, 0, 1], cr, mtp);
      let b0 = 1e9, b1 = 1e9, b2 = -1e9, b3 = -1e9; for (const q of p) { b0 = Math.min(b0, q[0]); b1 = Math.min(b1, q[1]); b2 = Math.max(b2, q[0]); b3 = Math.max(b3, q[1]); }
      const lx = b2 - b0, ly = b3 - b1, area = lx * ly, principale = e && e.parti[0] === P, S3 = P.sopra;
      if (st.chiosco && n === 4) { const ct = sc3(cr, 0.9), sp = 0.7, E = p.map((q, k) => { const l0 = P.lati[(k + n - 1) % n], l1 = P.lati[k]; return [q[0] + (l0.nx + l1.nx) * sp, q[1] + (l0.ny + l1.ny) * sp]; }), zt = z1 + 0.12;   // il tetto del chiosco sporge tutt'intorno
        D.quad([E[0][0], E[0][1], zt + 0.14], [E[1][0], E[1][1], zt + 0.14], [E[2][0], E[2][1], zt + 0.14], [E[3][0], E[3][1], zt + 0.14], [0, 0, 1], ct, 234); D.quad([E[0][0], E[0][1], zt], [E[1][0], E[1][1], zt], [E[2][0], E[2][1], zt], [E[3][0], E[3][1], zt], [0, 0, -1], sc3(ct, 0.6));
        for (let k = 0; k < 4; k++) { const A = E[k], B = E[(k + 1) % 4], l1 = P.lati[k]; D.quad([A[0], A[1], zt], [B[0], B[1], zt], [B[0], B[1], zt + 0.14], [A[0], A[1], zt + 0.14], [l1.nx, l1.ny, 0], sc3(ct, 0.8)); } }
      if (principale && !mon && !aereo && alto > 4 && lx > 7 && ly > 7 && (cat === 'pal' || cat === 'capan' || cat === 'torre')) {
        // i posti liberi sul tetto: un rettangolo a caso che stia tutto dentro e non tocchi quelli già presi (né le cose che la mappa ci ha già messo)
        const presi = e.parti.slice(1).filter(Q => Q.z0 >= z1 - 0.2).map(Q => [Q.bb[0] - 0.4, Q.bb[1] - 0.4, Q.bb[2] + 0.4, Q.bb[3] + 0.4]), gia = presi.length > 0;
        const posto = (w, h, m = 1.2) => { for (let k = 0; k < 9; k++) { const x = b0 + m + w / 2 + rr() * Math.max(0.01, lx - 2 * m - w), y = b1 + m + h / 2 + rr() * Math.max(0.01, ly - 2 * m - h), R = [x - w / 2, y - h / 2, x + w / 2, y + h / 2];
          if (!MAPPA.dentro(R[0] - 0.5, R[1] - 0.5, p) || !MAPPA.dentro(R[2] + 0.5, R[3] + 0.5, p) || !MAPPA.dentro(R[0] - 0.5, R[3] + 0.5, p) || !MAPPA.dentro(R[2] + 0.5, R[1] - 0.5, p)) continue;
          if (presi.some(q => R[0] < q[2] && R[2] > q[0] && R[1] < q[3] && R[3] > q[1])) continue; presi.push(R); return [x, y]; } return null; };
        // quello che la mappa vuole proprio qui: l'eliporto, la piscina
        if (S3 && S3.t === 'eliporto') { const x = S3.x, y = S3.y, zz = z1 + 0.05, NS = 24, bianco = col3('#f2f2ea'); presi.push([x - 7.6, y - 7.6, x + 7.6, y + 7.6]);
          for (let q = 0; q < NS; q++) { const a0 = q / NS * 2 * PI, a1 = (q + 1) / NS * 2 * PI, c0 = Math.cos(a0), s0 = Math.sin(a0), c1 = Math.cos(a1), s1 = Math.sin(a1);
            D.tri([x, y, zz], [x + c0 * 7, y + s0 * 7, zz], [x + c1 * 7, y + s1 * 7, zz], [0, 0, 1], col3('#4b5058')); D.quad([x + c0 * 5.6, y + s0 * 5.6, zz + 0.03], [x + c1 * 5.6, y + s1 * 5.6, zz + 0.03], [x + c1 * 6.1, y + s1 * 6.1, zz + 0.03], [x + c0 * 6.1, y + s0 * 6.1, zz + 0.03], [0, 0, 1], col3('#e8c33a')); }
          const rt = (xa, ya, xb, yb) => D.quad([x + xa, y + ya, zz + 0.04], [x + xb, y + ya, zz + 0.04], [x + xb, y + yb, zz + 0.04], [x + xa, y + yb, zz + 0.04], [0, 0, 1], bianco); rt(-2.2, -2.6, -1.3, 2.6); rt(1.3, -2.6, 2.2, 2.6); rt(-1.3, -0.45, 1.3, 0.45);
          for (let q = 0; q < 8; q++) { const a = q / 8 * 2 * PI; lucina(D, x + Math.cos(a) * 6.6, y + Math.sin(a) * 6.6, zz + 0.14, 0.13, q % 2 ? [120, 255, 140] : [255, 220, 90]); } }
        if (S3 && S3.t === 'piscina') { const x = S3.x, y = S3.y, w = S3.w / 2, l = S3.l / 2, zz = z1 + 0.05; presi.push([x - w - 1.3, y - l - 1.3, x + w + 5, y + l + 1.3]);
          D.quad([x - w - 1, y - l - 1, zz], [x + w + 1, y - l - 1, zz], [x + w + 1, y + l + 1, zz], [x - w - 1, y + l + 1, zz], [0, 0, 1], col3('#d8d2c4'), 212); D.quad([x - w, y - l, zz + 0.04], [x + w, y - l, zz + 0.04], [x + w, y + l, zz + 0.04], [x - w, y + l, zz + 0.04], [0, 0, 1], col3('#3fb4d8'), 0);
          for (let q = 0; q < 3; q++) { const yy = y - l + 0.4 + q * 2.2; D.scatola(x + w + 1.5, yy, x + w + 3.1, yy, 0.8, z1, z1 + 0.32, col3('#e8483c'), col3('#f4f0e6')); }
          for (const yy of [y - l + 1.5, y + l - 1.5]) { D.tronco(x + w + 3.7, yy, 0.04, z1, z1 + 2.2, SCURO, 3); cono(D, x + w + 3.7, yy, 1.2, z1 + 1.95, z1 + 2.45, TENDE[2], 8, col3('#f4f0e6')); } }
        if (cat === 'capan') {
          // capannoni: il nome dipinto sul tetto (si legge dall'alto), le file di lucernari, gli sfiati, una macchina grande
          const lungoX = lx >= ly, e1 = lungoX ? [1, 0] : [0, -1], e2 = [e1[1], -e1[0]], Lg = Math.max(lx, ly), Wd = Math.min(lx, ly), kI = st.insegna && ATL.nomi[st.insegna] ? ATL.nomi[st.insegna][0] : ATL.ditte[kDitta];
          if ((st.insegna || rr() < 0.6) && Lg > 16 && Wd > 9) { const wi = Math.min(Lg * 0.5, Wd * 2.6, 22), hi = wi / 4, c = posto(lungoX ? wi : hi, lungoX ? hi : wi, 1.5);
            if (c) { const q = (a, b) => [c[0] + e1[0] * a + e2[0] * b, c[1] + e1[1] * a + e2[1] * b, z1 + 0.05]; D.quadUV(q(-wi / 2, -hi / 2), q(wi / 2, -hi / 2), q(wi / 2, hi / 2), q(-wi / 2, hi / 2), [0, 0, 1], kI, 96); } }
          const nl = clamp(Math.floor(Lg / 9), 1, 6); for (let q = 0; q < nl; q++) if (rr() < 0.8) { const c = posto(lungoX ? 1.3 : Wd * 0.5, lungoX ? Wd * 0.5 : 1.3, 1.6); if (c) { const hx = lungoX ? 0.65 : Wd * 0.25, hy = lungoX ? Wd * 0.25 : 0.65; D.quad([c[0] - hx, c[1] - hy, z1 + 0.22], [c[0] + hx, c[1] - hy, z1 + 0.22], [c[0] + hx, c[1] + hy, z1 + 0.22], [c[0] - hx, c[1] + hy, z1 + 0.22], [0, 0, 1], col3('#a9cbe0'), 0); D.scatola(c[0] - hx, c[1], c[0] + hx, c[1], hy * 2, z1, z1 + 0.2, col3('#d6d6d0'), col3('#c6c6c0')); } }
          for (let q = 0; q < clamp(Math.floor(area / 260), 1, 5); q++) { const c = posto(1.3, 1.3); if (c) { D.scatola(c[0] - 0.55, c[1], c[0] + 0.55, c[1], 1.1, z1, z1 + 0.7, SCURO, GRIGIO); cono(D, c[0], c[1], 0.5, z1 + 0.7, z1 + 1.0, sc3(GRIGIO, 0.8), 6); } }
          if (rr() < 0.6) { const c = posto(2.8, 2); if (c) { D.scatola(c[0] - 1.2, c[1], c[0] + 1.2, c[1], 1.6, z1, z1 + 1.2, col3('#c9ccd1'), col3('#989ea6')); cilindro(D, c[0] - 0.5, c[1], 0.42, z1 + 1.2, z1 + 1.32, SCURO, 8, col3('#55585e')); cilindro(D, c[0] + 0.5, c[1], 0.42, z1 + 1.2, z1 + 1.32, SCURO, 8, col3('#55585e')); } }
          if (rr() < 0.4) { const c = posto(1, 1); if (c) cilindro(D, c[0], c[1], 0.3, z1, z1 + 2.4 + rr() * 1.5, col3('#8a8e96'), 7, SCURO); }
        } else if (cat === 'pal') {
          // palazzi e condomini: torrino delle scale, cisterna, macchine dell'aria, sfiati, antenne, pannelli, terrazza, panni
          if (!gia && area > 110) { const c = posto(3.4, 2.8); if (c) { D.scatola(c[0] - 1.6, c[1], c[0] + 1.6, c[1], 2.6, z1, z1 + 2.5, sc3(cb, 0.95), sc3(muro, 0.96)); D.quadUV([c[0] - 0.5, c[1] + 1.33, z1 + 0.02], [c[0] + 0.5, c[1] + 1.33, z1 + 0.02], [c[0] + 0.5, c[1] + 1.33, z1 + 2.1], [c[0] - 0.5, c[1] + 1.33, z1 + 2.1], [0, 1, 0], 5, 40); } }
          if (!gia) for (let q = 0; q < clamp(Math.floor(area / 150), 1, 4); q++) { const c = posto(2.2, 1.5); if (!c) continue; if (rr() < 0.62) D.scatola(c[0] - 0.9, c[1], c[0] + 0.9, c[1], 1.1, z1, z1 + 0.7 + rr() * 0.5, col3('#c9ccd1'), col3('#989ea6')); else { D.scatola(c[0] - 1.0, c[1], c[0] + 1.0, c[1], 1.3, z1, z1 + 0.28, col3('#d6d6d0'), col3('#c6c6c0')); D.quad([c[0] - 0.9, c[1] - 0.55, z1 + 0.3], [c[0] + 0.9, c[1] - 0.55, z1 + 0.3], [c[0] + 0.9, c[1] + 0.55, z1 + 0.3], [c[0] - 0.9, c[1] + 0.55, z1 + 0.3], [0, 0, 1], col3('#a9cbe0'), 0); } }
          if (rr() < 0.4) { const c = posto(2, 2); if (c) { for (const [dx, dy] of [[-0.6, -0.6], [0.6, -0.6], [-0.6, 0.6], [0.6, 0.6]]) D.tronco(c[0] + dx, c[1] + dy, 0.06, z1, z1 + 0.7, SCURO, 3); cilindro(D, c[0], c[1], 0.85, z1 + 0.7, z1 + 2.2, col3(rr() < 0.5 ? '#8fa3b8' : '#b9b2a4'), 9); cono(D, c[0], c[1], 0.88, z1 + 2.2, z1 + 2.55, col3('#7d8a96'), 9); } }
          for (let q = 0; q < 2 + Math.floor(rr() * 4); q++) { const c = posto(0.6, 0.6, 0.9); if (c) cilindro(D, c[0], c[1], 0.13, z1, z1 + 0.5 + rr() * 0.5, col3('#8a8e96'), 5, SCURO); }
          if (rr() < 0.55) { const c = posto(1, 1); if (c) { antenna(D, c[0], c[1], z1, 2.6 + rr() * 2, 1, 0); if (rr() < 0.6) parabola(D, c[0] + 0.6, c[1] + 0.3, z1, rr() * 6.28); } }
          if (rr() < 0.3 && area > 140) { const c = posto(5.2, 2.6); if (c) for (let q = 0; q < 3; q++) { const x = c[0] - 1.8 + q * 1.8; const A = [x - 0.8, c[1] + 0.9, z1 + 0.15], B = [x + 0.8, c[1] + 0.9, z1 + 0.15], C = [x + 0.8, c[1] - 0.6, z1 + 0.95], Dd = [x - 0.8, c[1] - 0.6, z1 + 0.95]; D.quad(A, B, C, Dd, D.su(A, B, C), BLU, 216); D.quad(A, B, C, Dd, D.su(A, B, C).map(v => -v), SCURO); } }
          if (!sobrio && rr() < 0.3 && alto <= 19 && area > 150) { const c = posto(6.4, 5); if (c) { const x0 = c[0] - 3, y0 = c[1] - 2.3, x1 = c[0] + 3, y1 = c[1] + 2.3;   // la terrazza: piastrelle, ombrelloni, tavolino, vasi
              D.quad([x0, y0, z1 + 0.04], [x1, y0, z1 + 0.04], [x1, y1, z1 + 0.04], [x0, y1, z1 + 0.04], [0, 0, 1], col3('#c9b9a0'), 212);
              for (let q = 0; q < 1 + Math.floor(rr() * 2); q++) { const ox = x0 + 1.5 + q * 2.8, oy = c[1] + (rr() - 0.5) * 1.6, tc = TENDE[Math.floor(rr() * TENDE.length)]; D.tronco(ox, oy, 0.04, z1, z1 + 2.2, SCURO, 3); cono(D, ox, oy, 1.25, z1 + 1.95, z1 + 2.45, tc, 8, col3('#f4f0e6')); cilindro(D, ox + 0.5, oy + 0.3, 0.42, z1 + 0.04, z1 + 0.72, col3('#e8e2d2'), 7); }
              for (const [dx, dy] of [[0.4, 0.4], [5.6, 0.4], [0.4, 4.2], [5.6, 4.2]]) if (rr() < 0.75) D.scatola(x0 + dx - 0.3, y0 + dy, x0 + dx + 0.3, y0 + dy, 0.6, z1, z1 + 0.5 + rr() * 0.5, mix3(VERDE, FIORI[Math.floor(rr() * FIORI.length)], rr() * 0.5), COTTO); } }
          if (!sobrio && rr() < 0.3 && alto <= 19) { const c = posto(4.6, 1.6); if (c) { D.tronco(c[0] - 2, c[1], 0.04, z1, z1 + 1.8, SCURO, 3); D.tronco(c[0] + 2, c[1], 0.04, z1, z1 + 1.8, SCURO, 3); panni(D, c[0] - 2, c[1], c[0] + 2, c[1], z1 + 1.75, rr, 7); if (rr() < 0.5) panni(D, c[0] - 2, c[1] + 0.7, c[0] + 2, c[1] + 0.7, z1 + 1.75, rr, 6); } }
        } else {
          // grattacieli: le macchine grandi, e l'antenna con la luce rossa in cima
          if (!gia) for (let q = 0; q < 3; q++) { const c = posto(4.2, 3); if (c) D.scatola(c[0] - 1.8, c[1], c[0] + 1.8, c[1], 2.6, z1, z1 + 1.6 + rr() * 1.2, col3('#b9bec6'), col3('#8d939c')); }
          if (!(S3 && S3.t === 'eliporto')) { const c = posto(1.6, 1.6); if (c) { const h = 9 + rr() * 8; D.tronco(c[0], c[1], 0.17, z1, z1 + h * 0.62, col3('#d8dade'), 5); D.tronco(c[0], c[1], 0.08, z1 + h * 0.62, z1 + h, col3('#c8362e'), 4); lucina(D, c[0], c[1], z1 + h + 0.2, 0.22, [255, 70, 60]); for (const zz of [0.3, 0.5]) D.scatola(c[0] - 0.5, c[1], c[0] + 0.5, c[1], 0.3, z1 + h * zz, z1 + h * zz + 0.25, GRIGIO, sc3(GRIGIO, 0.8)); } }
        }
        // l'insegna grande in cima, verso la strada: solo le lettere, su un telaio
        const nomeI = st.insegna && ATL.nomi[st.insegna] ? ATL.nomi[st.insegna][1] : -1; let conInsegna = false;
        if (latoInsegna >= 0 && (nomeI >= 0 || (cat === 'pal' ? st.negozi && alto <= 24 && alto > 6 && rr() < 0.42 : cat === 'torre' && rr() < 0.7))) { const l = P.lati[latoInsegna], a = p[latoInsegna], b = p[(latoInsegna + 1) % n], L = l.L, wi = Math.min(L * 0.72, cat === 'pal' ? 9.5 : 16), hi = wi / 4, c0 = (L - wi) / 2, zs = zc2 + 0.55, k = nomeI >= 0 ? nomeI : cat === 'torre' ? ATL.torri[Math.floor(rr() * ATL.torri.length)] : ATL.tetto[Math.floor(rr() * ATL.tetto.length)];
          const at = (s, z, o) => [a[0] + (b[0] - a[0]) * s / L + l.nx * o, a[1] + (b[1] - a[1]) * s / L + l.ny * o, z]; conInsegna = true;
          D.quadUV(at(c0, zs, -0.5), at(c0 + wi, zs, -0.5), at(c0 + wi, zs + hi, -0.5), at(c0, zs + hi, -0.5), [l.nx, l.ny, 0], k, 104, true); D.quadUV(at(c0, zs, -0.56), at(c0 + wi, zs, -0.56), at(c0 + wi, zs + hi, -0.56), at(c0, zs + hi, -0.56), [-l.nx, -l.ny, 0], k, 104);
          for (let q = 0; q <= 3; q++) { const s = c0 + wi * q / 3, g0 = at(s, 0, -0.62); D.tronco(g0[0], g0[1], 0.05, z1, zs + hi * 0.9, SCURO, 3); const g1 = at(s, 0, -1.7); D.scatola(g0[0], g0[1], g1[0], g1[1], 0.05, z1 + 0.02, z1 + 0.08, SCURO, SCURO, false); }
          D.scatola(at(c0, 0, -0.62)[0], at(c0, 0, -0.62)[1], at(c0 + wi, 0, -0.62)[0], at(c0 + wi, 0, -0.62)[1], 0.05, zs - 0.06, zs, SCURO, SCURO, false); }
        // oppure un cartellone pubblicitario, sui tetti che dalla strada si vedono
        if (!conInsegna && latoInsegna >= 0 && cat !== 'torre' && alto <= 17 && P.lati[latoInsegna].L >= 7.5 && rr() < (cat === 'pal' ? 0.34 : 0.3)) { const l = P.lati[latoInsegna], L = l.L, larg = L >= 10 ? 6 : 4.4, s = larg / 2 + 0.6 + rr() * (L - larg - 1.2), tx = (l.bx - l.ax) / L, ty = (l.by - l.ay) / L;
          cartellone(D, l.ax + tx * s - l.nx * 0.75, l.ay + ty * s - l.ny * 0.75, tx, ty, l.nx, l.ny, z1, larg, rr); }
      } else if (alto > 5 && lx > 9 && ly > 9 && !P.dettagli && principale && cat === 'nudo' && !st.nudo) { const nq = Math.min(4, Math.floor(area / 200) + 1);   // gli altri tetti grandi: qualche macchina dell'aria
        for (let q = 0; q < nq; q++) { const x = b0 + 2.5 + rr() * (lx - 5), y = b1 + 2.5 + rr() * (ly - 5); if (!MAPPA.dentro(x - 1.6, y - 1.1, p) || !MAPPA.dentro(x + 1.6, y + 1.1, p) || !MAPPA.dentro(x - 1.6, y + 1.1, p) || !MAPPA.dentro(x + 1.6, y - 1.1, p)) continue; D.scatola(x - 0.9, y, x + 0.9, y, 1.1, z1, z1 + 0.7 + rr() * 0.5, col3('#c9ccd1'), col3('#989ea6')); } }
    }
  }

  // ----- tra una casa e l'altra del borgo: i fili coi panni stesi sopra i vicoli, e i festoni di bandierine sulle strade più larghe -----
  function traLeCase() {
    const GE = new Map(), cg = 16;
    for (const e of M.edifici) { const P = e.parti[0]; if (!P || P.z0 > 0.1 || P.z1 < 5.5 || !P.bb) continue; for (let j = Math.floor(P.bb[1] / cg); j <= Math.floor(P.bb[3] / cg); j++) for (let i = Math.floor(P.bb[0] / cg); i <= Math.floor(P.bb[2] / cg); i++) { const k = i + ',' + j; let l = GE.get(k); if (!l) GE.set(k, l = []); l.push(P); } }
    const dove = (x, y) => { const l = GE.get(Math.floor(x / cg) + ',' + Math.floor(y / cg)); if (l) for (const P of l) if (x >= P.bb[0] && x <= P.bb[2] && y >= P.bb[1] && y <= P.bb[3] && MAPPA.dentro(x, y, P.p)) return P; return null; };
    for (const e of M.edifici) { const P = e.parti[0]; if (!P || P.z0 > 0.1 || P.st.fin !== 'persiane' || P.z1 < 6 || !P.bb) continue; const rr = seme3(P.bb[0] + 7, P.bb[1] + 3);
      for (const l of P.lati) { if (l.L < 4 || rr() > 0.4) continue; const s = l.L * (0.25 + rr() * 0.5), x = l.ax + (l.bx - l.ax) * s / l.L, y = l.ay + (l.by - l.ay) * s / l.L;
        let Q = null, d = 2.5; for (; d <= 11; d += 0.5) { Q = dove(x + l.nx * d, y + l.ny * d); if (Q) break; }
        if (!Q || Q === P || d < 3.2) continue; const z = Math.min(P.z1, Q.z1) - 0.7 - rr() * 0.9; if (z < 5) continue;
        const D = cellaD(x, y), bx = x + l.nx * (d - 0.25), by = y + l.ny * (d - 0.25);
        if (d > 6 && rr() < 0.65) festone(D, x, y, bx, by, z, rr); else panni(D, x + l.nx * 0.1, y + l.ny * 0.1, bx, by, z, rr, Math.ceil(d / 0.7)); } }
  }
