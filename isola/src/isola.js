// ===================== L'ISOLA DEL TRAVERSO =====================
// La mappa da esplorare: un'isola di due chilometri con la città nel mezzo, il monte a nord, il porto a sud-est.
// Le posizioni sono disegnate a mano (sempre uguali); i dettagli (finestre, alberi, coni, auto in sosta) vengono da un generatore
// con un seme fisso, così anche loro sono sempre gli stessi.
function creaIsola() {
  const W = 2048;
  return MAPPA.nuovoMondo(W, B => {
    const { rng, liscia, ricampiona, tartaruga, linea, puntoA, scosta, rett, tondo, arrotondato, rettAngoli, dentro, scatola, orario, fbm, clamp, lerp, tono } = B;
    const M = B.M, ISOLA = M.isola = {};
    const pick = (r, a) => a[Math.floor(r() * a.length)], tra = (r, a, b) => a + (b - a) * r();
    const PI = Math.PI;

    // ======================================================================
    // IL TERRENO
    // ======================================================================
    const COSTA = liscia(orario([
      [300, 300], [430, 200], [600, 150], [820, 112], [1060, 98], [1300, 116], [1520, 160], [1720, 236], [1868, 360], [1945, 540], [1972, 760],
      [1962, 990], [1975, 1210], [1972, 1330], [1930, 1400], [1760, 1470], [1640, 1560], [1600, 1660], [1530, 1730], [1440, 1772], [1340, 1790], [1220, 1832],
      [1060, 1852], [880, 1840], [720, 1805], [620, 1812], [520, 1862], [430, 1925], [350, 1952], [282, 1920], [250, 1840], [210, 1720],
      [150, 1560], [118, 1360], [108, 1140], [116, 920], [134, 700], [180, 470]
    ]), true, 4);
    ISOLA.costa = COSTA;
    const pCosta = MAPPA.via(COSTA, true);
    const terra = (x, y) => dentro(x, y, COSTA);
    B.poli([[0, 0], [W, 0], [W, W], [0, W]], 'mare', 0);
    B.fascia(COSTA, 90, 'acquaBassa', 1, true);
    B.segno(1.4, [0, 0, W, W], g => { g.lineJoin = 'round'; g.strokeStyle = 'rgba(255,255,255,0.10)'; g.lineWidth = 16; g.stroke(pCosta); g.strokeStyle = 'rgba(255,255,255,0.42)'; g.lineWidth = 3.2; g.stroke(pCosta); g.strokeStyle = 'rgba(255,255,255,0.7)'; g.lineWidth = 1.2; g.stroke(pCosta); });
    B.poli(COSTA, 'erba', 2);
    B.occPoli(COSTA, 64);
    const vicinoCosta = (x, y) => { let b = 0, bd = 1e9; COSTA.forEach((q, i) => { const d = Math.hypot(q[0] - x, q[1] - y); if (d < bd) { bd = d; b = i; } }); return b; };
    const trattoCosta = (a, b) => { const i0 = vicinoCosta(a[0], a[1]), i1 = vicinoCosta(b[0], b[1]), n = COSTA.length, out = []; for (let i = i0; ; i = (i + 1) % n) { out.push(COSTA[i]); if (i === i1) break; } return out; };
    const lungoCosta = (a, b, larg, st, z) => { const t = trattoCosta(a, b), cp = B.contorno(t, larg, false, 'round');
      B.opera(z, scatola(t, larg / 2 + 1), (g, m) => { g.save(); g.clip(pCosta); g.fillStyle = B.stile(g, m, st); g.fill(cp); g.restore(); }); return t; };
    // la costa spostata verso il mare di d metri (per i muri che chiudono l'isola)
    const versoMare = (pts, d) => pts.map((q, i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], h = Math.atan2(b[1] - a[1], b[0] - a[0]); return [q[0] + Math.sin(h) * d, q[1] - Math.cos(h) * d]; });
    // il bordo del mondo: un muro invisibile in mare, a 14 metri dalla costa (dove non c'è altro). Si alza alla fine, e si interrompe
    // dove c'è qualcosa di costruito sul mare (il piazzale del porto, il pontile): lì chiudono i loro muri, e ci si deve poter guidare
    const SUL_MARE = [];
    B.dopo(() => {
      const giro = ricampiona(versoMare(COSTA.concat([COSTA[0]]), 14), 4, false), sopra = (x, y) => SUL_MARE.some(f => { if (dentro(x, y, f)) return true;
        for (let i = 0; i < f.length; i++) { const a = f[i], b = f[(i + 1) % f.length], dx = b[0] - a[0], dy = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1))); if (Math.hypot(x - a[0] - dx * t, y - a[1] - dy * t) < 9) return true; } return false; });
      let pezzo = []; for (const q of giro) { if (sopra(q[0], q[1])) { if (pezzo.length > 1) B.muro(pezzo, 'invisibile', false); pezzo = []; } else pezzo.push(q); }
      if (pezzo.length > 1) B.muro(pezzo, 'invisibile', false);
    });

    // il monte: un rilievo fatto di gobbe, ombreggiato con la luce da nord-ovest
    const GOBBE = [[1060, 300, 250, 170, 1], [820, 320, 170, 120, 0.7], [1280, 300, 170, 125, 0.75], [920, 210, 120, 85, 0.5], [1180, 200, 140, 90, 0.55], [660, 300, 120, 100, 0.42], [1440, 300, 130, 110, 0.42], [540, 340, 100, 90, 0.26]];
    const quota = (x, y) => { let h = 0; for (const [cx, cy, rx, ry, a] of GOBBE) h += a * Math.exp(-(((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2)); return h + (fbm(x / 70, y / 70, 5) - 0.5) * 0.22 * Math.min(1, h * 2.5); };
    ISOLA.quota = quota;
    {
      const x0 = 380, y0 = 60, x1 = 1660, y1 = 780, P = 4, nw = Math.ceil((x1 - x0) / P), nh = Math.ceil((y1 - y0) / P);
      let cv = null;
      const fai = () => { cv = MAPPA.tela(nw, nh); const g = cv.getContext('2d'), d = g.createImageData(nw, nh), L = [-0.55, -0.7, 1.1], Ll = Math.hypot(...L);
        for (let j = 0; j < nh; j++) for (let i = 0; i < nw; i++) {
          const x = x0 + i * P, y = y0 + j * P, hx = (quota(x + 2, y) - quota(x - 2, y)) / 4 * 170, hy = (quota(x, y + 2) - quota(x, y - 2)) / 4 * 170;
          const nl = Math.hypot(hx, hy, 1), I = (-hx * L[0] - hy * L[1] + L[2]) / nl / Ll - L[2] / Ll, o = (j * nw + i) * 4;
          if (I > 0) { d.data[o] = 255; d.data[o + 1] = 244; d.data[o + 2] = 210; d.data[o + 3] = Math.min(150, I * 260); }
          else { d.data[o] = 16; d.data[o + 1] = 26; d.data[o + 2] = 40; d.data[o + 3] = Math.min(170, -I * 300); }
        }
        g.putImageData(d, 0, 0); };
      const disegna = (g, a) => { if (!cv) fai(); g.save(); g.clip(pCosta); g.globalAlpha = a; g.imageSmoothingEnabled = true; g.drawImage(cv, x0, y0, nw * P, nh * P); g.restore(); };
      ISOLA.prepara = () => { if (!cv) fai(); };   // il rilievo si può calcolare all'avvio, così non si aspetta quando si arriva al monte
      B.segno(2.9, [x0, y0, x1, y1], g => disegna(g, 1), g => disegna(g, 0.85));
    }
    const macchia = (cx, cy, r, seme, n = 14, irr = 0.35, sy = 0.8) => { const q = []; for (let i = 0; i < n; i++) { const t = i / n * PI * 2, k = 1 + (B.rumore(Math.cos(t) * 2 + seme, Math.sin(t) * 2, seme) - 0.5) * 2 * irr; q.push([cx + Math.cos(t) * r * k, cy + Math.sin(t) * r * k * sy]); } return liscia(q, true, 3); };
    B.poli(macchia(1060, 300, 230, 3, 16, 0.25), 'erbaSecca', 2.3);
    B.poli(macchia(820, 320, 140, 5), 'erbaSecca', 2.3); B.poli(macchia(1280, 300, 150, 7), 'erbaSecca', 2.3);
    for (const [x, y, r, s] of [[1070, 285, 70, 11], [830, 305, 50, 12], [1290, 285, 58, 13], [930, 205, 40, 14], [1180, 190, 46, 15]]) B.poli(macchia(x, y, r, s, 12, 0.4), 'roccia', 2.4);
    // le scogliere a nord: roccia lungo la costa, e scogli che fermano le auto
    const scogliera = lungoCosta([330, 270], [1860, 350], 60, 'roccia', 2.45);
    B.muro(versoMare(scogliera, 2), 'scoglio');
    B.muro(versoMare(lungoCosta([520, 1862], [210, 1720], 30, 'roccia', 2.45), 2), 'scoglio');
    B.muro(versoMare(lungoCosta([1945, 540], [1972, 1300], 26, 'roccia', 2.45), 2), 'scoglio');
    B.muro(versoMare(lungoCosta([180, 470], [300, 300], 26, 'roccia', 2.45), 2), 'scoglio');
    // le spiagge: la baia a sud e una caletta a ovest
    lungoCosta([1250, 1826], [700, 1806], 150, 'sabbia', 2.5);
    lungoCosta([118, 1300], [116, 1000], 60, 'sabbia', 2.5);

    // ======================================================================
    // LE STRADE PRINCIPALI
    // ======================================================================
    const S = ISOLA.strade = {};
    const CX0 = 840, CY0 = 800, CX1 = 1380, CY1 = 1320, CR = 75;
    ISOLA.centro = [CX0, CY0, CX1, CY1];
    S.circ = B.strada({ tipo: 'viale', p: ricampiona(arrotondato(CX0, CY0, CX1, CY1, CR, 12), 1.5, true), chiusa: true, nome: 'CIRCONVALLAZIONE', alberi: 14 });
    const LIT = [
      [330, 420], [470, 300], [640, 246], [800, 206], [960, 180], [1120, 178], [1290, 198], [1470, 232], [1640, 300], [1780, 400], [1858, 560], [1880, 760],
      [1872, 980], [1880, 1180], [1866, 1290], [1800, 1340], [1700, 1360], [1600, 1372], [1500, 1392], [1430, 1450], [1390, 1540], [1320, 1640], [1180, 1712],
      [1020, 1736], [860, 1726], [720, 1700], [600, 1712], [480, 1736], [370, 1700], [290, 1610], [236, 1450], [210, 1260], [204, 1060], [212, 860], [234, 670], [276, 520]
    ];
    S.lit = B.strada({ tipo: 'litoranea', via: LIT, chiusa: true, nome: 'LITORANEA' });
    S.aerop = B.strada({ tipo: 'viale', via: [[CX0, 1000], [770, 992], [700, 968], [640, 940]], nome: "VIALE DELL'AEROPORTO", alberi: 14 });
    S.porto = B.strada({ tipo: 'viale', via: [[1347, 1280], [1420, 1330], [1500, 1360], [1560, 1372], [1600, 1372]], nome: 'VIA DEL PORTO' });
    S.ind = B.strada({ tipo: 'strada', p: [[CX1, 1010], [1470, 1010]], nome: 'VIA DELLE FABBRICHE' });
    S.giard = B.strada({ tipo: 'strada', via: [[862, 1294], [800, 1336], [740, 1372], [680, 1392]], nome: 'VIA DEI GIARDINI' });
    S.mare = B.strada({ tipo: 'strada', via: [[1110, CY1], [1108, 1420], [1100, 1530], [1092, 1640], [1092, 1730]], nome: 'VIA AL MARE', alberi: 16 });
    S.circuito = B.strada({ tipo: 'strada', via: [[1353, 820], [1420, 760], [1490, 700], [1540, 655]], nome: 'STRADA DEL CIRCUITO' });
    // il passo del monte: tornanti dal parco fino in cima
    const salita = tartaruga(1180, 800, -PI / 2, [['d', 90], ['c', 45, -70], ['d', 110], ['c', 13, 140], ['d', 150], ['c', 13, -140], ['d', 150], ['c', 13, 140], ['d', 140], ['c', 13, -140], ['d', 60], ['c', 60, 70], ['d', 20]], 1.5);
    S.passo = B.strada({ tipo: 'passo', p: salita, guard: ['guard', 'guard'], nome: 'PASSO DEL TRAVERSO' });
    const cima = salita.fine; ISOLA.cima = cima;
    // la discesa a ovest, lungo la cresta, fino alla litoranea vicino all'aeroporto
    ISOLA.discesaVia = [[cima.x - 22, cima.y - 22], [cima.x - 70, cima.y - 30], [cima.x - 120, cima.y - 12], [cima.x - 175, cima.y - 34], [cima.x - 235, cima.y - 8], [cima.x - 300, cima.y - 30], [cima.x - 360, cima.y + 4], [cima.x - 420, cima.y - 20], [cima.x - 470, cima.y + 6], [540, 0]];

    // ======================================================================
    // IL CENTRO: la griglia dentro la circonvallazione, la piazza con la rotonda
    // ======================================================================
    const XL = [CX0, 950, 1030, 1110, 1190, 1270, CX1], YL = [CY0, 900, 980, 1060, 1140, 1220, CY1], PZ = [1110, 1060], PR = 30;
    const largL = i => i === 0 || i === 6 ? [7.5, 3.5] : i === 3 ? [7.5, 3.5] : [4.5, 2.8];
    for (let i = 1; i < 6; i++) {
      const x = XL[i], y = YL[i], via = i === 3 ? 'viale' : 'strada';
      if (i === 3) {
        B.strada({ tipo: via, p: [[x, CY0], [x, PZ[1] - PR]], nome: 'CORSO NORD', alberi: 12 }); B.strada({ tipo: via, p: [[x, PZ[1] + PR], [x, CY1]], nome: 'CORSO SUD', alberi: 12 });
        B.strada({ tipo: via, p: [[CX0, y], [PZ[0] - PR, y]], nome: 'CORSO OVEST', alberi: 12 }); B.strada({ tipo: via, p: [[PZ[0] + PR, y], [CX1, y]], nome: 'CORSO EST', alberi: 12 });
      } else { B.strada({ tipo: via, p: [[x, CY0], [x, CY1]] }); B.strada({ tipo: via, p: [[CX0, y], [CX1, y]] }); }
    }
    S.piazza = B.strada({ tipo: 'rotonda', p: ricampiona(tondo(PZ[0], PZ[1], PR, 96), 1.5, true), chiusa: true, larg: 12, marc: 4, righe: 'tratteggio', nome: 'PIAZZA GRANDE' });
    {
      const [x, y] = PZ, ri = PR - 6.2;
      B.cerchio(x, y, ri + 0.4, 'bordo', 6.6); B.cerchio(x, y, ri, 'prato', 6.7);
      B.segno(6.8, [x - ri, y - ri, x + ri, y + ri], g => { g.strokeStyle = '#c9b79c'; g.lineWidth = 2.4; for (let k = 0; k < 4; k++) { const a = k * PI / 2 + PI / 4; g.beginPath(); g.moveTo(x + Math.cos(a) * 11, y + Math.sin(a) * 11); g.lineTo(x + Math.cos(a) * (ri - 1), y + Math.sin(a) * (ri - 1)); g.stroke(); } g.beginPath(); g.arc(x, y, 12, 0, 7); g.stroke(); });
      B.cerchio(x, y, 9.4, 'pave', 6.8); B.cerchio(x, y, 8.4, 'lago', 6.9);
      B.segno(6.95, [x - 9, y - 9, x + 9, y + 9], g => { g.strokeStyle = 'rgba(255,255,255,0.5)'; g.lineWidth = 0.25; for (const r of [3.2, 5, 6.8]) { g.beginPath(); g.arc(x, y, r, 0, 7); g.stroke(); } });
      B.muro(tondo(x, y, 9, 28), 'muretto', true);
      const st = B.edificio(tondo(x, y, 2.6, 12), 2.4, { muro: '#d8d2c4', fin: 'nessuna', coltetto: '#e4dfd2', nudo: true });
      B.parte(st, tondo(x, y, 1.1, 10), 2.4, 6.2, { muro: '#7d8a6a', fin: 'nessuna', coltetto: '#93a07c', nudo: true }, 'piano');
      for (let k = 0; k < 8; k++) { const a = k * PI / 4; B.cosa('fiori', x + Math.cos(a) * 17, y + Math.sin(a) * 17); }
      B.luogo('PIAZZA GRANDE', tondo(x, y, 46, 24), { liv: 2 });
    }
    const MURI_PAL = ['#e6d3b3', '#d9a87e', '#c9785d', '#eeeadf', '#b8c4c9', '#e8c39a', '#d4c4a8', '#c2b29a', '#f0e2c4', '#d98e6c', '#a9b8a0', '#cfc3b0', '#e2cfa0', '#c7d0d6'];
    const VETRI = ['#3f5168', '#465a73', '#3a4c60', '#4d6078', '#44566a'];
    const stPalazzo = r => ({ muro: pick(r, MURI_PAL), fin: 'finestre', vetro: pick(r, VETRI), trama: pick(r, ['ghiaiaTetto', 'ghiaiaTetto', 'guaina']), negozi: r() < 0.75, passoF: tra(r, 2.6, 3.6), largF: tra(r, 1.1, 1.6), piano: tra(r, 3, 3.4) });
    const stTorre = r => ({ muro: pick(r, ['#8fa3b8', '#9aa9b5', '#7f95a8', '#a3aeb8', '#6f8496', '#b4bcc4', '#8e9aa0']), fin: 'vetrata', vetro: pick(r, ['#4f7594', '#3f6683', '#5a7f9c', '#36597a', '#4a6a6e', '#5d7f8a']), trama: 'ghiaiaTetto', passoF: tra(r, 1.5, 2.2) });
    const sulTetto = (e, poly, h, r, quanti = 1) => {
      const bb = scatola(poly), w = bb[2] - bb[0], l = bb[3] - bb[1]; let n = clamp(Math.round(w * l / 160 * quanti), 1, 9);
      for (let i = 0; i < 30 && n > 0; i++) {
        const x = bb[0] + 2.5 + r() * (w - 5), y = bb[1] + 2.5 + r() * (l - 5), k = r();
        let f, hh, col;
        if (k < 0.45) { f = rett(x, y, 1.8, 1.1, r() < 0.5 ? 0 : PI / 2); hh = 1.1; col = '#cfd3d8'; }
        else if (k < 0.65) { f = rett(x, y, 4, 3.4, 0); hh = 2.8; col = '#c4bcb0'; }
        else if (k < 0.8) { f = tondo(x, y, 1.3, 10); hh = 2.4; col = '#9aa0a8'; }
        else { f = rett(x, y, 5, 3, 0); hh = 0.5; col = '#2a3d63'; }
        if (!f.every(q => dentro(q[0], q[1], poly))) continue;
        B.parte(e, f, h, h + hh, { muro: col, fin: 'nessuna', coltetto: k > 0.8 ? null : tono(col, 1.05), trama: k > 0.8 ? 'pannelli' : null, nudo: true, senzaMuri: true, senzaBordo: true });
        n--;
      }
    };
    const eliporto = (P, x, y) => { P.sopra = { t: 'eliporto', x, y }; P.dettagli = (c) => { c.fillStyle = '#4b5058'; c.beginPath(); c.arc(x, y, 7, 0, 7); c.fill(); c.strokeStyle = '#e8c33a'; c.lineWidth = 0.4; c.beginPath(); c.arc(x, y, 6, 0, 7); c.stroke(); c.fillStyle = '#f2f2ea'; c.fillRect(x - 2.2, y - 2.6, 0.9, 5.2); c.fillRect(x + 1.3, y - 2.6, 0.9, 5.2); c.fillRect(x - 1.3, y - 0.45, 2.6, 0.9); }; };
    const piscina = (P, x, y, w, l) => { P.sopra = { t: 'piscina', x, y, w, l }; P.dettagli = (c) => { c.fillStyle = '#d8d2c4'; c.fillRect(x - w / 2 - 1, y - l / 2 - 1, w + 2, l + 2); c.fillStyle = '#3fb4d8'; c.fillRect(x - w / 2, y - l / 2, w, l); c.fillStyle = 'rgba(255,255,255,0.45)'; for (let i = 0; i < 4; i++) c.fillRect(x - w / 2 + 0.5 + i * w / 4, y - l / 2 + 0.6 + (i % 2), w / 6, 0.15); c.fillStyle = '#e8483c'; for (let i = 0; i < 3; i++) c.fillRect(x + w / 2 + 1.5, y - l / 2 + i * 2.2, 1.6, 0.8); }; };
    const palazzo = (f, h, st, r, quanti = 1) => { const e = B.edificio(f, h, st); sulTetto(e, f, h, r, quanti); return e; };
    // ---- per riempire i terreni attorno ai palazzi (tutta roba che vola via, tranne le vasche e i chioschi) ----
    // (il posto della BASE, che si sceglie più tardi lungo il viale vicino alla partenza, resta libero: lo segna il 32)
    B.occPoli([[1081, 1153], [1104, 1153], [1104, 1181], [1081, 1181]], 32);
    const posa = (t, x, y, extra, rg = 0.6, maschera = 1 | 2 | 8) => B.libero([x, y, rg], maschera | 32) ? B.cosa(t, x, y, extra) : null;
    // una terrazza coi tavolini (lunga w nel verso «ang», larga l), con sedie e ombrelloni
    const terrazza = (cx, cy, w, l, ang, r, fondo = 'mattonelle') => { const ca = Math.cos(ang), sa = Math.sin(ang), f = rett(cx, cy, w, l, ang); if (!B.libero(f, 1 | 2 | 8 | 32)) return false; if (fondo) B.poli(f, fondo, 3.25);
      for (let u = -w / 2 + 1.7; u <= w / 2 - 1.7; u += 3.3) for (let v = -l / 2 + 1.6; v <= l / 2 - 1.6; v += 3.2) { if (r() < 0.2) continue; const x = cx + ca * u - sa * v, y = cy + sa * u + ca * v;
        B.cosa('tavolino', x, y, { a: ang }); for (const sg of [-1, 1]) B.cosa('sedia', x + ca * 0.75 * sg, y + sa * 0.75 * sg, { a: ang + (sg > 0 ? PI : 0) }); if (r() < 0.6) B.cosa('ombrellone', x - sa * 0.95, y + ca * 0.95, { k: Math.floor(r() * 5) }); }
      return true; };
    // una piscina a terra: la vasca col bordo di mattonelle, i lettini e gli ombrelloni (chi ci finisce dentro fa SPLASH)
    const vasca = (cx, cy, w, l, ang, r) => { const f = rett(cx, cy, w + 4.6, l + 4.6, ang); if (!B.libero(f, 1 | 2 | 8 | 32)) return false; B.poli(f, 'mattonelle', 3.25); B.poli(rett(cx, cy, w, l, ang), 'acquaBassa', 3.3);
      const ca = Math.cos(ang), sa = Math.sin(ang); for (let u = -w / 2 + 1; u <= w / 2 - 1; u += 2.1) for (const sg of [-1, 1]) { if (r() < 0.25) continue; const v = sg * (l / 2 + 1.15); B.cosa('lettino', cx + ca * u - sa * v, cy + sa * u + ca * v, { a: ang + PI / 2 }); if (r() < 0.4) B.cosa('ombrellone', cx + ca * (u + 1.05) - sa * v, cy + sa * (u + 1.05) + ca * v, { k: Math.floor(r() * 5) }); }
      B.occPoli(f, 8); return true; };
    // un'aiuola tonda: l'erba, un albero o una palma in mezzo, i fiori attorno
    const aiuola = (x, y, rg, r, pianta = 'albero') => { if (!B.libero([x, y, rg + 0.8], 1 | 2 | 8 | 32)) return false; B.cerchio(x, y, rg, 'prato', 3.4); for (let k = 0, n = Math.round(rg * 3.2); k < n; k++) { const a = k / n * PI * 2 + r(); B.cosa(r() < 0.6 ? 'fiori' : 'cesp', x + Math.cos(a) * rg * 0.68, y + Math.sin(a) * rg * 0.68, { k: Math.floor(r() * 2), a: r() * 6 }); }
      if (pianta) B.cosa(pianta, x, y, pianta === 'albero' ? { k: Math.floor(r() * 4), s: tra(r, 0.75, 1) } : { s: tra(r, 0.9, 1.15) }); return true; };
    // una fontana: la vasca tonda con l'acqua e la colonna, e le panchine attorno
    const fontana = (x, y, r) => { if (!B.libero([x, y, 6.5], 1 | 2 | 8 | 32)) return false; B.edificio(tondo(x, y, 2.6, 18), 0.7, { muro: '#d9d2c2', fin: 'nessuna', coltetto: '#5aa6c9', nudo: true, senzaBordo: true }); B.edificio(tondo(x, y, 0.5, 8), 2.3, { muro: '#e6dfd0', fin: 'nessuna', nudo: true, senzaBordo: true });
      for (let k = 0; k < 4; k++) { const a = k * PI / 2 + PI / 4; B.cosa('panchina', x + Math.cos(a) * 5.2, y + Math.sin(a) * 5.2, { a: a + PI / 2 }); } return true; };
    // un chiosco: una casetta con la bottega da una parte (il bar, l'edicola, i gelati, i fiori) e la sua roba davanti
    const chiosco = (x, y, ang, r) => { const f = rett(x, y, 5.6, 3.4, ang), nx = -Math.sin(ang), ny = Math.cos(ang); if (!B.libero(rett(x + nx * 2.5, y + ny * 2.5, 8, 9, ang), 1 | 2 | 8 | 32)) return false;
      B.edificio(f, 3.7, { muro: pick(r, ['#2f6b4a', '#b8322a', '#24456e', '#e8e2d2', '#d9a52f']), fin: 'finestre', vetro: '#3f5168', passoF: 9, negozi: true, fronte: [x + nx * 12, y + ny * 12], botteghe: ['BAR', 'EDICOLA', 'GELATERIA', 'FIORISTA', 'TABACCHI', 'PIADINERIA', 'CAFFÈ'], coltetto: pick(r, ['#3a3d44', '#7a3b1e', '#2f6b4a']), chiosco: true }); return true; };
    // una rastrelliera: una fila di biciclette e un cestino
    const rastrelliera = (x, y, ang, r) => { if (!B.libero(rett(x, y, 5, 2.4, ang), 1 | 2 | 8 | 32)) return false; const ca = Math.cos(ang), sa = Math.sin(ang); for (let k = 0, n = 3 + Math.floor(r() * 3); k < n; k++) B.cosa('bici', x + ca * (k - n / 2 + 0.5) * 0.8, y + sa * (k - n / 2 + 0.5) * 0.8, { a: ang + PI / 2 + tra(r, -0.15, 0.15) }); B.cosa('cestino', x + ca * 2.6, y + sa * 2.6); return true; };
    const fuoriPiazza = (f, m = 0) => f.every(q => Math.hypot(q[0] - PZ[0], q[1] - PZ[1]) > PR + 14 + m);
    const isolatoCorte = (x0, y0, x1, y1, r, hmin, hmax) => {
      const d = tra(r, 12, 15);
      const riga = (ax, ay, bx, by, lungoX) => {
        const L = lungoX ? bx - ax : by - ay; let s = 0;
        while (s < L - 6) {
          let w = tra(r, 14, 28); if (L - s - w < 10) w = L - s; const gap = r() < 0.18 ? tra(r, 3, 6) : 0;
          const f = lungoX ? [[ax + s, ay], [ax + s + w - gap, ay], [ax + s + w - gap, by], [ax + s, by]] : [[ax, ay + s], [bx, ay + s], [bx, ay + s + w - gap], [ax, ay + s + w - gap]];
          if (w - gap > 6 && fuoriPiazza(f) && B.libero(f, 3)) palazzo(f, Math.round(tra(r, hmin, hmax) / 3) * 3 + 1, stPalazzo(r), r);
          s += w;
        }
      };
      riga(x0, y0, x1, y0 + d, true); riga(x0, y1 - d, x1, y1, true); riga(x0, y0 + d, x0 + d, y1 - d, false); riga(x1 - d, y0 + d, x1, y1 - d, false);
      const cx0 = x0 + d + 1, cy0 = y0 + d + 1, cx1 = x1 - d - 1, cy1 = y1 - d - 1;
      if (cx1 - cx0 > 8 && cy1 - cy0 > 8) {
        const k = r();
        B.poli([[cx0, cy0], [cx1, cy0], [cx1, cy1], [cx0, cy1]], k < 0.45 ? 'prato' : 'mattonelle', 3.2);
        for (let i = 0; i < (cx1 - cx0) * (cy1 - cy0) / 140; i++) { const x = tra(r, cx0 + 3, cx1 - 3), y = tra(r, cy0 + 3, cy1 - 3); if (B.libero([x, y, 3], 2 | 8)) B.cosa('albero', x, y, { k: Math.floor(r() * 3), s: tra(r, 0.7, 1) }); }
        if (k >= 0.45 && cx1 - cx0 > 16) for (let x = cx0 + 3; x < cx1 - 3; x += 2.6) if (r() < 0.6) B.cosa('auto', x, cy0 + 3, { k: Math.floor(r() * 72), a: PI / 2 });
      }
    };
    const isolatoTorri = (x0, y0, x1, y1, r) => {
      B.poli([[x0, y0], [x1, y0], [x1, y1], [x0, y1]], 'mattonelle', 3.2);
      const w = x1 - x0, l = y1 - y0, due = w > 60 || l > 60;
      const posti = due ? (w > l ? [[x0 + w * 0.28, y0 + l / 2], [x0 + w * 0.72, y0 + l / 2]] : [[x0 + w / 2, y0 + l * 0.28], [x0 + w / 2, y0 + l * 0.72]]) : [[x0 + w / 2, y0 + l / 2]];
      let piu = null;
      for (const [cx, cy] of posti) {
        let sw = Math.min(due ? (w > l ? w * 0.36 : w * 0.6) : w * 0.62, tra(r, 22, 34)), sl = Math.min(due ? (w > l ? l * 0.6 : l * 0.36) : l * 0.62, tra(r, 22, 34));
        let f = rett(cx, cy, sw, sl); const h = Math.round(tra(r, 36, 62));
        if (!fuoriPiazza(f, 4)) { sw *= 0.7; sl *= 0.7; f = rett(cx, cy, sw, sl); if (!fuoriPiazza(f, 2)) continue; }
        const e = B.edificio(f, h, stTorre(r)); sulTetto(e, rett(cx, cy, sw * 0.8, sl * 0.8), h, r, 0.6);
        if (!piu || h > piu.h) piu = { e, h, cx, cy, sw, sl };
        // ai piedi del grattacielo: fioriere, vasi e panchine lungo i muri (davanti agli ingressi si passa)
        for (const [ux, uy, hu, hv] of [[1, 0, sw / 2, sl / 2], [0, 1, sl / 2, sw / 2]]) for (const sg of [-1, 1]) for (let u = -hu + 2.2; u <= hu - 2.2; u += 4.4) { if (Math.abs(u) < 3.4) continue; const k = r(), v = sg * (hv + 1.7), x = cx + ux * u + uy * v, y = cy + uy * u + ux * v, lungoMuro = ux ? 0 : PI / 2;
          if (k < 0.42) posa('fioriera', x, y, { a: lungoMuro }, 0.9); else if (k < 0.62) posa('vaso', x, y, {}, 0.6); else if (k < 0.8) posa('panchina', x, y, { a: lungoMuro }, 0.9); }
      }
      // e nella piazza: un chiosco, una fontana, aiuole fiorite, rastrelliere
      { let fatti = 0; const cose = [chiosco, fontana, aiuola, aiuola, rastrelliera, aiuola, chiosco]; for (let i = 0; i < 26 && fatti < (due ? 6 : 4); i++) { const x = tra(r, x0 + 6, x1 - 6), y = tra(r, y0 + 6, y1 - 6); if (!fuoriPiazza([[x, y]], -2)) continue; const quale = cose[(fatti + i) % cose.length];
          const ok = quale === chiosco ? chiosco(x, y, r() < 0.5 ? 0 : PI / 2, r) : quale === fontana ? fontana(x, y, r) : quale === aiuola ? aiuola(x, y, tra(r, 2.4, 3.6), r, r() < 0.7 ? 'albero' : 'palma') : rastrelliera(x, y, r() < 0.5 ? 0 : PI / 2, r); if (ok) fatti++; } }
      if (piu) { const P = piu.e.parti[0]; if (r() < 0.5) eliporto(P, piu.cx, piu.cy); else piscina(P, piu.cx - piu.sw * 0.15, piu.cy, piu.sw * 0.3, piu.sl * 0.4); }
      for (let i = 0; i < 14; i++) { const x = tra(r, x0 + 3, x1 - 3), y = tra(r, y0 + 3, y1 - 3); if (B.libero([x, y, 3.5], 2 | 8 | 1 | 32) && fuoriPiazza([[x, y]], -6)) { B.cerchio(x, y, 2.2, 'prato', 3.4); B.cosa('albero', x, y, { k: 2, s: 0.75 }); } }
      for (let i = 0; i < 6; i++) { const x = tra(r, x0 + 4, x1 - 4), y = tra(r, y0 + 4, y1 - 4); if (B.libero([x, y, 1.2], 2 | 8 | 1 | 32)) B.cosa('panchina', x, y, { a: r() < 0.5 ? 0 : PI / 2 }); }
    };
    const parcheggio = (x0, y0, x1, y1, r, nome, zona) => {
      B.poli([[x0, y0], [x1, y0], [x1, y1], [x0, y1]], 'asfaltoV', 3.3);
      const file = []; for (let y = y0 + 8; y + 5 < y1 - 2; y += 21) file.push(y);
      B.segno(7, [x0, y0, x1, y1], g => { g.strokeStyle = '#e6e6de'; g.lineWidth = 0.13; g.beginPath(); for (const y of file) for (let x = x0 + 4; x <= x1 - 4; x += 2.6) { g.moveTo(x, y - 5); g.lineTo(x, y); g.moveTo(x, y + 0.2); g.lineTo(x, y + 5.2); } g.stroke(); g.beginPath(); for (const y of file) { g.moveTo(x0 + 4, y + 0.1); g.lineTo(x1 - 4, y + 0.1); } g.stroke(); });
      for (const y of file) for (let x = x0 + 5.3; x < x1 - 4; x += 2.6) { if (r() < 0.45) B.cosa('auto', x, y - 2.5, { k: Math.floor(r() * 72), a: PI / 2 + (r() - 0.5) * 0.08 }); if (r() < 0.4) B.cosa('auto', x, y + 2.7, { k: Math.floor(r() * 72), a: -PI / 2 + (r() - 0.5) * 0.08 }); }
      for (let x = x0 + 3; x < x1; x += 26) for (const y of [y0 + 2, y1 - 2]) B.cosa('lampione', x, y, { a: y < (y0 + y1) / 2 ? PI / 2 : -PI / 2 });
      if (zona) B.zona(zona);
      if (nome) B.luogo(nome, [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], { liv: 2 });
    };
    const giardino = (x0, y0, x1, y1, r) => {
      B.poli([[x0, y0], [x1, y0], [x1, y1], [x0, y1]], 'prato', 3.2);
      const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
      B.segno(3.3, [x0, y0, x1, y1], g => { g.strokeStyle = '#c9b79c'; g.lineWidth = 3; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.moveTo(x1, y0); g.lineTo(x0, y1); g.stroke(); g.beginPath(); g.arc(cx, cy, 9, 0, 7); g.stroke(); });
      B.cerchio(cx, cy, 4.5, 'pave', 3.4); B.cerchio(cx, cy, 3.6, 'lago', 3.5); B.muro(tondo(cx, cy, 4, 16), 'muretto', true);
      for (let i = 0; i < (x1 - x0) * (y1 - y0) / 110; i++) { const x = tra(r, x0 + 3, x1 - 3), y = tra(r, y0 + 3, y1 - 3), dd = Math.min(Math.abs((x - x0) * (y1 - y0) - (y - y0) * (x1 - x0)), Math.abs((x1 - x) * (y1 - y0) - (y - y0) * (x0 - x1))) / Math.hypot(x1 - x0, y1 - y0);
        if (dd > 3 && Math.hypot(x - cx, y - cy) > 13 && B.libero([x, y, 3], 8)) B.cosa('albero', x, y, { k: Math.floor(r() * 4), s: tra(r, 0.8, 1.15) }); }
      for (let k = 0; k < 4; k++) { const a = k * PI / 2 + PI / 4; B.cosa('panchina', cx + Math.cos(a) * 12, cy + Math.sin(a) * 12, { a: a + PI / 2 }); }
    };
    const distributore = (x0, y0, x1, y1, r) => {
      B.poli([[x0, y0], [x1, y0], [x1, y1], [x0, y1]], 'cemento', 3.3);
      const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2 - 6;
      const tetto = B.edificio(rett(cx, cy, 30, 16), 5.6, { muro: '#d8443c', fin: 'nessuna', coltetto: '#e8e6e0', nudo: true }, { senzaMuri: true, senzaOmbra: true });
      tetto.parti[0].z0 = 4.6; B.ombra(rett(cx, cy, 30, 16), 4.6, 5.6, 0.2);
      for (const [dx, dy] of [[-12, -5], [12, -5], [-12, 5], [12, 5]]) { const f = rett(cx + dx, cy + dy, 0.6, 0.6); B.parte(tetto, f, 0, 4.6, { muro: '#cfd3d8', fin: 'nessuna', nudo: true }); }
      for (const dx of [-7, 0, 7]) { const f = rett(cx + dx, cy, 1.2, 2.4); B.parte(tetto, f, 0, 1.6, { muro: '#e8e6e0', fin: 'nessuna', coltetto: '#d8443c', nudo: true }); }
      palazzo(rett(cx, y1 - 9, 22, 10), 4.2, { muro: '#e8e6e0', fin: 'finestre', vetro: '#3f5168', negozi: true, coltetto: '#d8443c', trama: 'guaina', cat: 'liscio', fronte: [cx, cy], botteghe: ['BAR', 'TABACCHI', 'RICAMBI', 'GOMMISTA', 'OFFICINA'], insegna: 'DISTRIBUTORE' }, r, 0.5);
      B.cosa('cartello', x0 + 3, y0 + 3, { h: 7, col: '#d8443c' });
      // chi fa benzina (le auto ferme alle pompe), i coni, e di fianco al negozio le gomme, i bidoni dell'olio, il cassonetto
      for (const dx of [-7, 0, 7]) for (const sg of [-1, 1]) if (r() < 0.5) B.cosa('auto', cx + dx + sg * 2.5, cy + tra(r, -1.5, 1.5), { k: Math.floor(r() * 72), a: sg > 0 ? PI / 2 : -PI / 2 });
      for (const dx of [-3.5, 3.5]) for (const dy of [-4.5, 4.5]) if (r() < 0.6) posa('cono', cx + dx, cy + dy, {}, 0.5, 2 | 8);
      for (let k = 0; k < 3; k++) posa('gomme', cx - 12.6, y1 - 12 + k * 1.2, {}, 0.6, 2 | 8); for (let k = 0; k < 3; k++) posa('barile', cx + 12.4 + (k % 2) * 0.95, y1 - 11.5 + k * 0.9, {}, 0.6, 2 | 8); posa('cassonetto', cx + 13.2, y1 - 5.5, { a: PI / 2 }, 1.1, 2 | 8);
      B.luogo('DISTRIBUTORE', [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], { liv: 2 });
    };
    const grandeMagazzino = (x0, y0, x1, y1, r) => {
      B.poli([[x0, y0], [x1, y0], [x1, y1], [x0, y1]], 'asfaltoV', 3.3);
      const f = [[x0 + 6, y0 + 6], [x1 - 6, y0 + 6], [x1 - 6, y0 + (y1 - y0) * 0.62], [x0 + 6, y0 + (y1 - y0) * 0.62]];
      const e = B.edificio(f, 16, { muro: '#e8e6e0', fin: 'nastro', vetro: '#3f6683', coltetto: '#b8bcc2', trama: 'ghiaiaTetto', negozi: true, fronte: [(x0 + x1) / 2, y1 - 10], insegna: 'SUPERMERCATO' });
      sulTetto(e, f, 16, r, 1.2);
      e.parti[0].dettagli = c => { c.fillStyle = '#e8483c'; c.fillRect(x0 + 12, y0 + 10, 26, 7); c.fillStyle = '#ffffff'; c.font = 'bold 5px sans-serif'; c.fillText('SUPER', x0 + 13.5, y0 + 15.5); };
      for (let x = x0 + 8; x < x1 - 8; x += 2.7) for (const y of [y1 - 18, y1 - 8]) if (r() < 0.5) B.cosa('auto', x, y, { k: Math.floor(r() * 72), a: r() < 0.5 ? PI / 2 : -PI / 2 });
      B.segno(7, [x0, y0, x1, y1], g => { g.strokeStyle = '#e6e6de'; g.lineWidth = 0.13; g.beginPath(); for (const y of [y1 - 18, y1 - 8]) for (let x = x0 + 6.65; x < x1 - 6; x += 2.7) { g.moveTo(x, y - 2.5); g.lineTo(x, y + 2.5); } g.stroke(); });
      for (let i = 0; i < 5; i++) B.cosa('cassonetto', x0 + 8 + i * 3, y0 + (y1 - y0) * 0.62 + 2.5, { a: 0 });
      B.luogo('IL SUPER', [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], { liv: 2 });
    };
    const SPECIALI = { '0,0': 'parcheggioNord', '5,0': 'magazzino', '0,5': 'parcheggioSud', '5,5': 'distributore', '1,4': 'giardino', '4,1': 'giardino' };
    const TORRI = new Set(['2,1', '3,1', '1,2', '4,2', '1,3', '4,3', '2,4', '3,4', '2,2', '3,2', '2,3', '3,3']);
    for (let j = 0; j < 6; j++) for (let i = 0; i < 6; i++) {
      const [hwa, ma] = largL(i), [hwb, mb] = largL(i + 1), [hwc, mc] = largL(j), [hwd, md] = largL(j + 1);
      let x0 = XL[i] + hwa + ma + 0.6, x1 = XL[i + 1] - hwb - mb - 0.6, y0 = YL[j] + hwc + mc + 0.6, y1 = YL[j + 1] - hwd - md - 0.6;
      const key = i + ',' + j, tipo = SPECIALI[key], r = rng(100 + i * 7 + j * 31);
      B.poli([[XL[i], YL[j]], [XL[i + 1], YL[j]], [XL[i + 1], YL[j + 1]], [XL[i], YL[j + 1]]], 'mattonelle', 3);
      // gli isolati d'angolo: si stringono per lasciare la curva alla circonvallazione
      const angolo = (i === 0 || i === 5) && (j === 0 || j === 5);
      if (angolo) { const m = CR * 0.42; if (i === 0) x0 += m; else x1 -= m; if (j === 0) y0 += m * 0.5; else y1 -= m * 0.5; }
      if (tipo === 'parcheggioNord') parcheggio(x0, y0, x1, y1, r, 'PARCHEGGIO NORD', [[x0 + 8, y0 + 18], [x1 - 6, y0 + 18], [x1 - 6, y1 - 4], [x0 + 8, y1 - 4]]);
      else if (tipo === 'parcheggioSud') parcheggio(x0, y0, x1, y1, r, 'PARCHEGGIO SUD');
      else if (tipo === 'magazzino') grandeMagazzino(x0, y0, x1, y1, r);
      else if (tipo === 'distributore') distributore(x0, y0, x1, y1, r);
      else if (tipo === 'giardino') giardino(x0, y0, x1, y1, r);
      else if (TORRI.has(key)) isolatoTorri(x0, y0, x1, y1, r);
      else isolatoCorte(x0, y0, x1, y1, r, 13, 28);
    }
    B.luogo('IL CENTRO', rettAngoli(CX0, CY0, CX1, CY1, [CR, CR, CR, CR]), { liv: 1 });

    // ======================================================================
    // IL PARCO, tra il centro e il monte
    // ======================================================================
    {
      const r = rng(31);
      B.poli(liscia([[850, 650], [1000, 625], [1180, 640], [1340, 650], [1385, 700], [1360, 786], [1100, 788], [870, 786], [836, 720]], true, 3), 'prato', 3);
      const lago = liscia([[930, 690], [990, 668], [1060, 680], [1090, 712], [1060, 748], [990, 754], [935, 735]], true, 2);
      B.fascia(lago, 3.5, 'sabbia', 3.1, true); B.poli(lago, 'lago', 3.2); B.occPoli(lago, 4);
      B.muro(lago.concat([lago[0]]), 'invisibile');
      B.segno(3.25, scatola(lago), g => { g.strokeStyle = 'rgba(255,255,255,0.35)'; g.lineWidth = 0.3; for (let i = 0; i < 9; i++) { const x = 950 + i * 14, y = 700 + (i % 3) * 14; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 4, y); g.stroke(); } });
      const v1 = B.strada({ tipo: 'sterrato', larg: 3.6, via: [[870, 785], [900, 760], [920, 740], [960, 770], [1040, 772], [1110, 745], [1160, 720], [1176, 712]] });
      const v2 = B.strada({ tipo: 'sterrato', larg: 3.6, via: [[1110, 745], [1112, 700], [1090, 668], [1020, 650], [960, 655], [920, 690], [920, 740]] });
      const v3 = B.strada({ tipo: 'sterrato', larg: 3.6, via: [[1184, 700], [1230, 690], [1290, 700], [1340, 740], [1352, 780]] });
      for (let i = 0; i < 260; i++) { const x = tra(r, 860, 1370), y = tra(r, 650, 782); if (!B.libero([x, y, 3.2], 1 | 2 | 4 | 8)) continue; B.cosa('albero', x, y, { k: Math.floor(r() * 4), s: tra(r, 0.8, 1.25) }); }
      for (const R2 of [v1, v2, v3]) for (let s = 10; s < R2.Ln.L - 5; s += 24) { const q = puntoA(R2.Ln, s), d = 3.2; B.cosa('panchina', q.x - Math.sin(q.h) * d, q.y + Math.cos(q.h) * d, { a: q.h }); }
      const gz = B.edificio(tondo(1015, 760, 5, 12), 3.2, { muro: '#e8e2d4', fin: 'nessuna', nudo: true, colcupola: '#5d8a6a', alta: 0.6 }, { tetto: 'cupola' });
      B.luogo('IL PARCO', [[850, 640], [1385, 640], [1385, 790], [836, 790]], { liv: 1 });
    }

    // ======================================================================
    // IL MONTE: tornanti, la torre in cima, la discesa, i boschi
    // ======================================================================
    {
      const r = rng(41), c = cima;
      B.poli(tondo(c.x, c.y - 22, 30, 24), 'piazzale', 3.3);
      B.strada({ tipo: 'servizio', larg: 8, p: ricampiona(tondo(c.x, c.y - 22, 22, 72), 1.5, true), chiusa: true, nome: 'BELVEDERE' });
      B.cerchio(c.x, c.y - 22, 17.6, 'roccia', 6.5);
      const torre = B.edificio(rett(c.x, c.y - 22, 9, 9, 0.3), 16, { muro: '#b9ad96', fin: 'finestre', vetro: '#2e3440', passoF: 3, largF: 0.8, altoF: 1.4, trama: 'pave', coltetto: '#8d8270', cat: 'mon' });
      for (let k = 0; k < 4; k++) { const a = 0.3 + k * PI / 2, f = rett(c.x + Math.cos(a) * 3.8 - Math.sin(a) * 3.8, c.y - 22 + Math.sin(a) * 3.8 + Math.cos(a) * 3.8, 1.4, 1.4, 0.3); B.parte(torre, f, 16, 17.4, { muro: '#b9ad96', fin: 'nessuna', coltetto: '#a59a84', nudo: true, senzaMuri: true }); }
      B.cosa('bandiera', c.x, c.y - 22, { h: 23, a: 0.4 });
      for (let k = 0; k < 10; k++) { const a = k / 10 * PI * 2; B.cosa('panchina', c.x + Math.cos(a) * 28, c.y - 22 + Math.sin(a) * 28, { a: a + PI / 2 }); }
      B.luogo('BELVEDERE DEL MONTE', tondo(c.x, c.y - 22, 45, 20), { liv: 2 });
      { const v = ISOLA.discesaVia, Ln = S.lit.Ln; let best = 1e9, bp = null; for (const q of Ln.p) { const d = Math.hypot(q[0] - 540, q[1] - 285); if (d < best) { best = d; bp = q; } } v[v.length - 1] = [bp[0], bp[1]];
        S.discesa = B.strada({ tipo: 'passo', via: v, guard: ['guard', 'guard'], nome: 'DISCESA DEI PINI' }); }
      // una sterrata nel bosco, dal parco fino alla discesa: una prova speciale da rally
      { let best = 1e9, bp = null; for (const q of S.discesa.Ln.p) { const d = Math.hypot(q[0] - 900, q[1] - 270); if (d < best) { best = d; bp = q; } }
        S.sentiero = B.strada({ tipo: 'sterrato', larg: 6, via: [[872, 652], [850, 590], [890, 520], [840, 455], [880, 380], [920, 330], [bp[0], bp[1]]], nome: 'SENTIERO DEI PINI' }); }
      B.luogo('PASSO DEL TRAVERSO', liscia([[1150, 790], [1220, 700], [1200, 430], [1100, 300], [980, 300], [900, 450], [920, 640], [1060, 700]], true, 4), { liv: 1 });
      B.luogo('IL MONTE', macchia(1060, 300, 360, 4, 14, 0.15), { liv: 0 });
      ISOLA.boschi = [
        liscia([[620, 380], [720, 360], [860, 420], [960, 520], [1010, 620], [920, 640], [800, 600], [700, 560], [600, 500], [560, 430]], true, 3),
        liscia([[1230, 380], [1330, 360], [1440, 400], [1500, 480], [1470, 600], [1380, 620], [1300, 590], [1250, 500]], true, 3),
        liscia([[700, 180], [820, 160], [930, 150], [930, 190], [860, 230], [760, 250], [690, 230]], true, 3),
        liscia([[1210, 160], [1330, 160], [1430, 190], [1420, 230], [1320, 230], [1230, 210]], true, 3),
        liscia([[470, 440], [560, 420], [600, 520], [560, 600], [490, 580], [460, 500]], true, 3)
      ];
    }

    // ======================================================================
    // L'AEROPORTO DISMESSO, a ovest
    // ======================================================================
    {
      const r = rng(51), a = PI / 2 + 0.08, cx = 420, cy = 760, L = 620, Wp = 40;
      const ca = Math.cos(a), sa = Math.sin(a), lungo = (s, d) => [cx + ca * s + sa * d, cy + sa * s - ca * d];   // s lungo la pista (verso sud), d di lato (verso est)
      const recinto = liscia([[300, 420], [540, 410], [700, 560], [720, 900], [660, 1100], [520, 1150], [330, 1110], [280, 760]], true, 4);
      B.poli(recinto, 'erbaSecca', 3);
      const pista = rett(cx, cy, L, Wp, a);
      B.poli(pista, 'asfaltoV', 3.4); B.occPoli(pista, 16);
      B.segno(7, scatola(pista, 2), g => { g.save(); g.translate(cx, cy); g.rotate(a); g.fillStyle = '#e6e6de';
        for (const sg of [-1, 1]) { for (let k = 0; k < 8; k++) g.fillRect(sg * (L / 2 - 8) - 15 * (sg > 0 ? 1 : 0), -Wp / 2 + 3 + k * 4.6 + (k >= 4 ? 2 : 0), 15, 1.6); }
        for (let s = -L / 2 + 60; s < L / 2 - 60; s += 30) g.fillRect(s, -0.45, 15, 0.9);
        g.font = 'bold 9px sans-serif'; g.textAlign = 'center'; g.save(); g.translate(-L / 2 + 36, 0); g.rotate(PI / 2); g.fillText('36', 0, 3); g.restore(); g.save(); g.translate(L / 2 - 36, 0); g.rotate(-PI / 2); g.fillText('18', 0, 3); g.restore();
        g.fillStyle = 'rgba(20,20,24,0.18)'; for (let s = -L / 2 + 20; s < L / 2 - 20; s += 7) { g.fillRect(s, -Wp / 2 + 8 + ((s * 7) % 5), 5, 1.4); g.fillRect(s + 2, Wp / 2 - 10 - ((s * 3) % 4), 4, 1.2); }
        g.strokeStyle = 'rgba(70,110,40,0.55)'; g.lineWidth = 0.3; for (let s = -L / 2 + 30; s < L / 2; s += 23) { g.beginPath(); g.moveTo(s, -Wp / 2); g.lineTo(s + 6, -Wp / 2 + 8); g.lineTo(s + 2, -Wp / 2 + 14); g.stroke(); }
        g.restore(); });
      const tx = 100;
      B.strada({ tipo: 'servizio', larg: 16, p: [lungo(-L / 2 + 30, tx), lungo(L / 2 - 30, tx)], righe: 'gialla', nome: 'VIA DI RULLAGGIO' });
      for (const s of [-L / 2 + 30, -40, L / 2 - 30]) B.strada({ tipo: 'servizio', larg: 14, p: [lungo(s, Wp / 2 - 1), lungo(s, tx)], righe: 'gialla' });
      const ap = [lungo(-150, tx + 8), lungo(182, tx + 8), lungo(182, tx + 150), lungo(-150, tx + 150)];
      B.poli(ap, 'cemento', 3.4);
      B.segno(7, scatola(ap), g => { g.save(); g.translate(...lungo(-5, tx + 79)); g.rotate(a); g.strokeStyle = 'rgba(232,195,58,0.85)'; g.lineWidth = 0.3; for (let k = -2; k <= 2; k++) { g.beginPath(); g.moveTo(-140, k * 26); g.lineTo(140, k * 26); g.stroke(); } g.strokeStyle = 'rgba(0,0,0,0.1)'; g.lineWidth = 0.15; for (let s = -145; s < 145; s += 7.5) { g.beginPath(); g.moveTo(s, -71); g.lineTo(s, 71); g.stroke(); } g.restore(); });
      for (let k = 0; k < 4; k++) { const c = lungo(-120 + k * 70, tx + 175); B.edificio(rett(c[0], c[1], 48, 36, a), 9, { muro: '#9aa3ab', fin: 'nastro', vetro: '#3f5168', coltetto: '#a9b2b8', alzata: 0.32, insegna: 'HANGAR ' + (k + 1) }, { tetto: 'volta' }); }
      const tc = lungo(150, tx + 120), torreC = B.edificio(rett(tc[0], tc[1], 8, 8, a), 20, { muro: '#e2dccf', fin: 'finestre', vetro: '#3f5168', passoF: 3, coltetto: '#cfc8b8', cat: 'liscio' });
      B.parte(torreC, rett(tc[0], tc[1], 11, 11, a), 20, 24, { muro: '#e2dccf', fin: 'vetrata', vetro: '#5aa0c8', passoF: 1.3, coltetto: '#7a7f88' });
      B.parte(torreC, rett(tc[0], tc[1], 2, 2, a), 24, 27, { muro: '#cfd3d8', fin: 'nessuna', nudo: true, senzaMuri: true });
      const term = lungo(80, tx + 165); palazzo(rett(term[0], term[1], 40, 16, a), 8, { muro: '#e8e2d4', fin: 'finestre', vetro: '#3f6683', passoF: 2.4, largF: 2, trama: 'guaina', cat: 'liscio', insegna: 'AEROPORTO', negozi: true, fronte: lungo(80, tx + 200), botteghe: ['BAR', 'TABACCHI', 'NOLEGGIO', 'EDICOLA', 'CAFFÈ'] }, r, 1);
      const aereo = (x, y, ang) => { const e = B.edificio(rett(x, y, 30, 3.4, ang), 3.4, { muro: '#e8e6e0', fin: 'finestre', vetro: '#3a4c60', passoF: 1.4, largF: 0.5, altoF: 0.6, primo: 1.8, coltetto: '#f2f0ea', cat: 'aereo' });
        const ca2 = Math.cos(ang), sa2 = Math.sin(ang); B.parte(e, rett(x + ca2 * 2, y + sa2 * 2, 4, 32, ang), 1.4, 2.0, { muro: '#cfd3d8', fin: 'nessuna', coltetto: '#e2e2dc', nudo: true });
        B.parte(e, rett(x - ca2 * 13, y - sa2 * 13, 3, 10, ang), 2.6, 3, { muro: '#cfd3d8', fin: 'nessuna', coltetto: '#e2e2dc', nudo: true });
        B.parte(e, rett(x - ca2 * 13.5, y - sa2 * 13.5, 3, 0.5, ang), 3.4, 7, { muro: '#d8443c', fin: 'nessuna', coltetto: '#d8443c', nudo: true, senzaMuri: true }); };
      aereo(...lungo(-70, tx + 70), a + 0.5); aereo(...lungo(40, tx + 110), a - 2.2);
      for (let k = 0; k < 7; k++) { const p = lungo(-130 + k * 18, tx + 60); B.corda(p[0], p[1]); }
      for (const [s, d] of [[-100, tx + 30], [-60, tx + 120], [0, tx + 40], [100, tx + 70]]) { const p = lungo(s, d); B.bersaglio(p[0], p[1], 4.6); }
      B.zona([lungo(-140, tx + 125), lungo(-80, tx + 125), lungo(-80, tx + 145), lungo(-140, tx + 145)]);
      for (let k = 0; k < 3; k++) { const p = lungo(-200 + k * 16, tx + 140); B.edificio(tondo(p[0], p[1], 6, 18), 9, { muro: '#e8e6e0', fin: 'nessuna', coltetto: '#cfd3d8' }); }
      const mv = lungo(-L / 2 + 40, -Wp / 2 - 20); B.cosa('manica', mv[0], mv[1], { a: 0.6 });
      B.luogo("L'AEROPORTO", recinto, { liv: 1 });
      ISOLA.aeroporto = { cx, cy, a, lungo, tx };
    }

    // container: file di pile di container, con corridoi in mezzo
    function contenitori(x0, y0, x1, y1, r, maxAlt = 4) {
      const COL = ['#c0392b', '#2e6da4', '#27865a', '#d98a1e', '#8a8f96', '#e8e6e0', '#d4b82c', '#6a3d8a', '#3a9aa8', '#a0522d'];
      B.poli([[x0, y0], [x1, y0], [x1, y1], [x0, y1]], 'piazzale', 3.2);
      for (let y = y0 + 2; y + 12.2 <= y1; y += 12.2 + 9) {
        for (let x = x0 + 2; x + 2.44 * 5 <= x1; x += 2.44 * 5 + 1.2 + (r() < 0.2 ? 8 : 0)) {
          for (let k = 0; k < 5; k++) { const n = Math.floor(r() * (maxAlt + 0.99)); if (!n) continue; const cx = x + k * 2.44 + 1.22, cy = y + 6.1, c = pick(r, COL);
            B.edificio(rett(cx, cy, 2.42, 12.1, 0), 2.6 * n, { muro: c, fin: 'nessuna', trama: 'containerTop', coltetto: c, velo: 0.75, nudo: true, senzaBordo: true, carta: c }); }
        }
      }
    }

    // ======================================================================
    // LA ZONA INDUSTRIALE, a est
    // ======================================================================
    {
      const r = rng(61);
      const ys = [700, 850, 1010, 1160, 1290];
      for (const x of [1470, 1610, 1750]) B.strada({ tipo: 'strada', marc: 1.5, p: [[x, 680], [x, 1302]], fondo: 'asfaltoV' });
      for (const y of ys.slice(1)) B.strada({ tipo: 'strada', marc: 1.5, p: [[1470, y], [1874, y]], fondo: 'asfaltoV' });
      B.strada({ tipo: 'strada', marc: 1.5, p: [[1470, 680], [1750, 680]], fondo: 'asfaltoV' });
      B.poli([[1440, 650], [1866, 650], [1866, 1320], [1440, 1320]], 'cemento', 3);
      const piazzaleDrift = (x0, y0, x1, y1) => {   // IL PIAZZALE: come la pista di Pixel Drift, coni per l'otto, bersagli, mezzaluna a punti
        const t = arrotondato(x0, y0, x1, y1, 12, 8);
        B.poli(t, 'cemento', 3.3);
        B.segno(7, [x0, y0, x1, y1], g => { g.strokeStyle = 'rgba(0,0,0,0.12)'; g.lineWidth = 0.14; g.beginPath(); for (let x = x0 + 11.5; x < x1; x += 11.5) { g.moveTo(x, y0); g.lineTo(x, y1); } for (let y = y0 + 12.5; y < y1; y += 12.5) { g.moveTo(x0, y); g.lineTo(x1, y); } g.stroke(); });
        const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, w = x1 - x0;
        for (const dx of [-w * 0.3, w * 0.3]) for (let k = 0; k < 8; k++) B.cosa('cono', cx + dx + Math.cos(k * PI / 4) * 6.5, cy + Math.sin(k * PI / 4) * 6.5);
        for (let k = 0; k < 6; k++) B.cosa('cono', x0 + 18 + k * (w - 36) / 5, y0 + 14);
        const mezza = []; for (let i = 0; i <= 40; i++) { const t = PI * 0.15 + i / 40 * PI * 0.7; mezza.push([cx + Math.cos(t) * 33, cy + 6 + Math.sin(t) * 26]); } for (let i = 40; i >= 0; i--) { const t = PI * 0.15 + i / 40 * PI * 0.7; mezza.push([cx + Math.cos(t) * 28.5, cy + 6 + Math.sin(t) * 21.5]); }
        B.zona(mezza);
        for (const [x, y] of [[x0 + 14, y1 - 14], [x1 - 14, y1 - 14], [cx, y0 + 30]]) B.bersaglio(x, y, 4.6);
        for (let k = 0; k < 10; k++) B.cosa('gomme', cx + Math.cos(k * PI / 5) * 6, cy + 4 + Math.sin(k * PI / 5) * 4.5);
        const giro = t.concat([t[0]]), varco = giro.filter(q => q[1] < y1 - 2 || q[0] < cx - 14 || q[0] > cx + 14);
        B.muro(varco, 'nj');
        B.luogo('IL PIAZZALE', t, { liv: 2 });
      };
      const lotto = (x0, y0, x1, y1, tipo) => {
        const w = x1 - x0, l = y1 - y0, rr = rng(Math.round(x0 * 3 + y0));
        if (tipo === 'capannoni') {
          const n = w > 100 ? 2 : 1;
          for (let k = 0; k < n; k++) { const cw = w / n - 14, f = [[x0 + 7 + k * w / n, y0 + 10], [x0 + 7 + k * w / n + cw, y0 + 10], [x0 + 7 + k * w / n + cw, y0 + l * 0.6], [x0 + 7 + k * w / n, y0 + l * 0.6]];
            const e = B.edificio(f, Math.round(tra(rr, 9, 14)), { muro: pick(rr, ['#a9b2b8', '#8d99a3', '#b7aa92', '#7f9aa3', '#9fa88f', '#b3a48a']), fin: 'nastro', vetro: '#3f5168', trama: 'lamiera', coltetto: pick(rr, ['#9aa3ab', '#7d8a96', '#a6b3b8', '#5f8a8f']), velo: 0.5, fronte: [x0 + 7 + k * w / n + cw / 2, y0 + l * 0.8] });
            e.parti[0].dettagli = c => { c.fillStyle = 'rgba(255,255,255,0.5)'; for (let x = f[0][0] + 4; x < f[1][0] - 4; x += 8) c.fillRect(x, f[0][1] + 3, 2.2, (f[2][1] - f[0][1]) - 6); };
            for (let x = f[0][0] + 6; x < f[1][0] - 6; x += 9) B.cosa('bancale', x + tra(rr, -1, 1), y0 + l * 0.6 + 5, { a: tra(rr, -0.2, 0.2) });
          }
          // nel piazzale: i rimorchi fermi in fila (cassoni colorati sulle loro ruote), e cataste di bancali, casse e bidoni
          { const COLR = ['#d8443c', '#2f6fd8', '#e8e6e0', '#3fae5a', '#e8c33a', '#f07a28', '#7f95a8']; let xr = x0 + 12 + rr() * 8;
            while (xr < x1 - 14) { if (rr() < 0.62) { const yr = y1 - 14 - rr() * 3, f = rett(xr, yr, 12.2, 2.5, PI / 2); if (B.libero(f, 1 | 2 | 8 | 16)) { const c = pick(rr, COLR), e = B.edificio(rett(xr, yr, 12.2, 2.3, PI / 2), 1.25, { muro: '#2a2c30', fin: 'nessuna', coltetto: '#2a2c30', nudo: true, senzaBordo: true, carta: c });
                  B.parte(e, f, 1.25, 4.0, { muro: c, fin: 'nessuna', trama: 'containerTop', coltetto: c, velo: 0.75, nudo: true, senzaBordo: true }); } }
              xr += 4.2 + rr() * 5; } }
          for (let x = x0 + 8; x < x1 - 8; x += 4) if (rr() < 0.42) { const y = y0 + l * 0.6 + 2.2 + rr() * 1.5, t = pick(rr, ['bancale', 'cassa', 'barile', 'bancale', 'gomme']); if (B.libero([x, y, 0.8], 2 | 8)) { B.cosa(t, x, y, { a: rr() * 3 }); if (t === 'bancale' && rr() < 0.6) B.cosa('cassa', x + 0.1, y + 0.1, { a: rr() * 3 }); } }
          for (let x = x0 + 8; x < x1 - 8; x += 6) if (rr() < 0.3) { const y = y1 - 6 - rr() * 3; if (B.libero([x, y, 0.8], 2 | 8)) B.cosa(pick(rr, ['barile', 'cassa', 'gomme', 'bancale']), x, y, { a: rr() * 3 }); }
        } else if (tipo === 'container') {
          contenitori(x0 + 6, y0 + 6, x1 - 6, y1 - 6, rr, 3);
        } else if (tipo === 'serbatoi') {
          for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) { const x = x0 + w * (0.28 + i * 0.44), y = y0 + l * (0.28 + j * 0.44), rad = Math.min(w, l) * 0.17; B.edificio(tondo(x, y, rad, 22), tra(rr, 11, 16), { muro: '#e8e6e0', fin: 'nessuna', coltetto: '#d6d9dc', bordo: '#b8bcc2' }); }
        } else if (tipo === 'centrale') {
          const f = [[x0 + 10, y0 + 12], [x1 - 40, y0 + 12], [x1 - 40, y1 - 12], [x0 + 10, y1 - 12]];
          B.edificio(f, 18, { muro: '#9e8f7c', fin: 'nastro', vetro: '#3f5168', trama: 'lamiera', coltetto: '#7f7466', velo: 0.5 });
          for (let k = 0; k < 3; k++) { const cx = x1 - 22, cy = y0 + 20 + k * (l - 40) / 2; const cam = B.edificio(tondo(cx, cy, 4.2, 18), 34, { muro: '#e8e6e0', fin: 'nessuna', coltetto: '#3a3c40', nudo: true });
            B.parte(cam, tondo(cx, cy, 4.2, 18), 34, 38, { muro: '#d8443c', fin: 'nessuna', coltetto: '#3a3c40', nudo: true, senzaMuri: true });
            B.parte(cam, tondo(cx, cy, 4.2, 18), 38, 44, { muro: '#e8e6e0', fin: 'nessuna', coltetto: '#3a3c40', nudo: true, senzaMuri: true });
            B.parte(cam, tondo(cx, cy, 4.2, 18), 44, 47, { muro: '#d8443c', fin: 'nessuna', coltetto: '#2a2c30', nudo: true, senzaMuri: true }); }
          B.luogo('LA CENTRALE', [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], { liv: 2 });
        } else if (tipo === 'piazzale') {
          piazzaleDrift(x0, y0, x1, y1);
        } else if (tipo === 'camion') {
          B.poli([[x0, y0], [x1, y0], [x1, y1], [x0, y1]], 'asfaltoV', 3.2);
          for (let x = x0 + 8; x < x1 - 8; x += 5) { if (rr() < 0.7) { const f = rett(x, y0 + l * 0.35, 13, 2.6, PI / 2); B.edificio(f, 4, { muro: pick(rr, ['#e8e6e0', '#d8443c', '#2f6fd8', '#3fae5a', '#e8c33a']), fin: 'nessuna', coltetto: '#cfd3d8', nudo: true }); } }
          B.segno(7, [x0, y0, x1, y1], g => { g.strokeStyle = '#e8c33a'; g.lineWidth = 0.15; g.beginPath(); for (let x = x0 + 5.5; x < x1 - 5; x += 5) { g.moveTo(x, y0 + l * 0.35 - 8); g.lineTo(x, y0 + l * 0.35 + 8); } g.stroke(); });
        }
      };
      const TIPI = [['capannoni', 'container', 'serbatoi'], ['centrale', 'capannoni', 'camion'], ['capannoni', 'piazzale', 'capannoni'], ['camion', 'capannoni', 'container']];
      const xl = [1470, 1610, 1750, 1874];   // l'ultima colonna si ferma prima della ferrovia
      for (let j = 0; j < 4; j++) for (let i = 0; i < 3; i++) lotto(xl[i] + 8, ys[j] + 8, xl[i + 1] - (i === 2 ? 34 : 8), ys[j + 1] - 8, TIPI[j][i]);
      B.segno(3.5, [1840, 650, 1860, 1300], g => { g.fillStyle = '#7a6e60'; g.fillRect(1847.5, 660, 4.4, 640); g.fillStyle = '#5a5048'; for (let y = 660; y < 1300; y += 0.8) g.fillRect(1847.8, y, 3.8, 0.3); g.fillStyle = '#9aa0a8'; g.fillRect(1848.6, 660, 0.18, 640); g.fillRect(1850.8, 660, 0.18, 640); });
      for (let k = 0; k < 6; k++) { const y = 750 + k * 15.5; B.edificio(rett(1849.7, y, 14, 2.9, PI / 2), 3.6,   // il treno merci, fermo prima del passaggio a livello (la strada a y = 850 resta libera)
        { muro: pick(r, ['#7a4a3a', '#5a6a7a', '#8a7a4a', '#6a7a5a']), fin: 'nessuna', coltetto: '#5d5048', nudo: true }); }
      B.luogo('ZONA INDUSTRIALE', [[1440, 650], [1880, 650], [1880, 1320], [1440, 1320]], { liv: 1 });
    }

    // ======================================================================
    // IL PORTO, a sud-est
    // ======================================================================
    {
      const r = rng(71);
      const PT = [[1600, 1390], [1990, 1390], [1990, 1890], [1640, 1890], [1640, 1760], [1610, 1700]];
      B.poli(PT, 'piazzale', 2.2); B.occPoli(PT, 64); SUL_MARE.push(PT);
      for (let i = 0; i < PT.length; i++) { const a = PT[i], b = PT[(i + 1) % PT.length], mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2, nx = (b[1] - a[1]), ny = -(b[0] - a[0]), nl = Math.hypot(nx, ny);
        if (!terra(mx + nx / nl * 6, my + ny / nl * 6)) B.muro([a, b], 'molo'); }
      B.strada({ tipo: 'servizio', larg: 12, p: [[1600, 1372], [1600, 1420], [1960, 1420]], righe: 'gialla', nome: 'IL PORTO' });
      B.strada({ tipo: 'servizio', larg: 12, p: [[1665, 1420], [1665, 1860]], righe: 'gialla' });
      B.strada({ tipo: 'servizio', larg: 14, p: [[1665, 1860], [1950, 1860], [1950, 1420]], righe: 'gialla' });
      contenitori(1680, 1436, 1900, 1630, r, 4);
      contenitori(1680, 1650, 1900, 1800, r, 3);
      for (let k = 0; k < 3; k++) {
        const y = 1470 + k * 130, gx = 1950, e = B.edificio(rett(gx - 18, y - 8, 1.6, 1.6), 38, { muro: '#e8c33a', fin: 'nessuna', coltetto: '#d8b42a', nudo: true });
        for (const [dx, dy] of [[18, -8], [-18, 8], [18, 8]]) B.parte(e, rett(gx + dx, y + dy, 1.6, 1.6), 0, 38, { muro: '#e8c33a', fin: 'nessuna', coltetto: '#d8b42a', nudo: true });
        B.parte(e, rett(gx + 12, y, 124, 5), 38, 42, { muro: '#e8c33a', fin: 'nessuna', coltetto: '#f0c840', nudo: true });
        B.parte(e, rett(gx - 2, y, 10, 8), 42, 46, { muro: '#e8e6e0', fin: 'finestre', vetro: '#3f5168', passoF: 2, coltetto: '#d8d8d0' });
        B.ombra(rett(gx + 12, y, 124, 5), 38, 42, 0.2);
      }
      {
        const x = 2015, y0 = 1460, y1 = 1720, sc = B.edificio([[x - 14, y0 + 20], [x, y0], [x + 14, y0 + 20], [x + 14, y1], [x - 14, y1]], 9, { muro: '#2a3d5a', fin: 'nessuna', coltetto: '#6a7078', nudo: true }, { senzaMuri: true });
        for (let yy = y0 + 30; yy < y1 - 50; yy += 13) for (let k = -2; k <= 2; k++) { const c = pick(r, ['#c0392b', '#2e6da4', '#27865a', '#d98a1e', '#e8e6e0']), n = 1 + Math.floor(r() * 3); B.parte(sc, rett(x + k * 2.44, yy, 2.42, 12.1), 9, 9 + 2.6 * n, { muro: c, fin: 'nessuna', trama: 'containerTop', coltetto: c, velo: 0.75, nudo: true, senzaMuri: true, senzaBordo: true }); }
        B.parte(sc, rett(x, y1 - 22, 24, 14), 9, 24, { muro: '#e8e6e0', fin: 'finestre', vetro: '#3f5168', passoF: 2.2, coltetto: '#d8d8d0', senzaMuri: true });
        B.parte(sc, tondo(x, y1 - 10, 2.4, 12), 24, 30, { muro: '#d8443c', fin: 'nessuna', coltetto: '#2a2c30', nudo: true, senzaMuri: true });
      }
      for (let k = 0; k < 3; k++) { const x0 = 1684 + k * 88; const f = [[x0, 1815], [x0 + 76, 1815], [x0 + 76, 1848], [x0, 1848]];   // tra le due strade del porto, senza salirci sopra
        const nn = 'ABC'[k]; const e = B.edificio(f, 11, { muro: pick(r, ['#9aa3ab', '#b7aa92', '#8d99a3']), fin: 'nastro', vetro: '#3f5168', trama: 'lamiera', coltetto: '#7d8a96', velo: 0.4, insegna: 'MAGAZZINO ' + nn });
        e.parti[0].dettagli = c => { c.fillStyle = '#f2f2ea'; c.font = 'bold 18px sans-serif'; c.textAlign = 'center'; c.fillText(nn, x0 + 38, 1838); }; }
      for (let y = 1440; y < 1860; y += 18) B.cosa('dissuasore', 1985, y);
      B.luogo('IL PORTO', PT, { liv: 1 });
    }

    // ======================================================================
    // IL BORGO VECCHIO, sul promontorio tra il porto e la spiaggia
    // ======================================================================
    {
      const r = rng(81);
      const area = liscia([[1420, 1470], [1590, 1440], [1625, 1520], [1600, 1640], [1540, 1720], [1450, 1752], [1370, 1700], [1400, 1560]], true, 3);
      B.poli(area, 'pave', 3);
      B.strada({ tipo: 'vicolo', via: [[1430, 1452], [1470, 1500], [1500, 1560], [1510, 1620], [1490, 1690], [1450, 1740]], nome: 'IL BORGO VECCHIO' });
      B.strada({ tipo: 'vicolo', via: [[1397, 1530], [1440, 1545], [1468, 1552], [1500, 1560], [1560, 1555], [1600, 1520]] });
      // le stradine minori, che chiudono gli isolati
      B.strada({ tipo: 'vicolo', larg: 4.6, via: [[1440, 1545], [1432, 1598], [1420, 1640]] });
      B.strada({ tipo: 'vicolo', larg: 4.6, via: [[1420, 1640], [1418, 1695], [1450, 1740]] });
      B.strada({ tipo: 'vicolo', larg: 4.6, via: [[1470, 1650], [1463, 1600], [1468, 1552]] });
      B.strada({ tipo: 'vicolo', larg: 4.6, via: [[1530, 1490], [1548, 1522], [1560, 1555]] });
      B.strada({ tipo: 'vicolo', via: [[1356, 1660], [1420, 1640], [1470, 1650], [1510, 1620]] });
      B.strada({ tipo: 'vicolo', larg: 5, via: [[1560, 1555], [1596, 1578], [1598, 1630], [1560, 1668], [1490, 1690]] });
      B.strada({ tipo: 'vicolo', larg: 5, via: [[1470, 1500], [1530, 1490], [1590, 1470]] });
      const pz = [1530, 1600];
      B.poli(tondo(pz[0], pz[1], 22, 24), 'mattonelle', 3.4); B.occPoli(tondo(pz[0], pz[1], 22, 24), 16);
      const duomo = B.edificio(rett(1556, 1592, 34, 18, -0.15), 17, { muro: '#efe6d2', fin: 'finestre', vetro: '#4a3a5a', passoF: 4, largF: 1, altoF: 3, primo: 6, piano: 8, coltegole: '#b55d3e', pendenza: 0.2, cat: 'mon', facciata: pz }, { tetto: 'capanna' });
      B.parte(duomo, tondo(1561, 1590, 7.5, 20), 17, 22.6, { muro: '#efe6d2', fin: 'finestre', vetro: '#4a3a5a', passoF: 2.5, largF: 0.8, altoF: 2, primo: 19.6, cat: 'mon' }, 'piano');
      B.parte(duomo, tondo(1561, 1590, 7.5, 20), 22.6, 22.61, { colcupola: '#9a8a6a', lanterna: true, costoloni: true, alta: 0.9, muro: '#efe6d2', fin: 'nessuna' }, 'cupola');
      B.edificio(rett(1536, 1572, 6, 6, -0.15), 34, { muro: '#e2d4b8', fin: 'finestre', vetro: '#2e3440', passoF: 2.5, largF: 1, altoF: 2.4, primo: 26, piano: 9, coltegole: '#a9492f', pendenza: 1.1, cat: 'mon' }, { tetto: 'falde' });
      B.edificio(tondo(1528, 1601, 2.6, 18), 0.7, { muro: '#d9d2c2', fin: 'nessuna', coltetto: '#5aa6c9', nudo: true, senzaBordo: true });   // la fontana: la vasca con l'acqua e la colonna
      B.edificio(tondo(1528, 1601, 0.5, 8), 2.3, { muro: '#e6dfd0', fin: 'nessuna', nudo: true, senzaBordo: true });
      B.luogo('PIAZZA DEL DUOMO', tondo(pz[0], pz[1], 26, 16), { liv: 2 });
      const COLB = ['#e3c08a', '#d99f6c', '#eedcb5', '#c98a62', '#f0e2c4', '#e8b88a', '#d4a373', '#f2d6a2', '#c97a5a'];
      for (let i = 0; i < 0; i++) {
        const x = tra(r, 1380, 1625), y = tra(r, 1445, 1755); if (!dentro(x, y, area)) continue;
        const a = -0.15 + (r() < 0.5 ? 0 : PI / 2) + tra(r, -0.12, 0.12), l = tra(r, 8, 15), w = tra(r, 7, 10), f = rett(x, y, l, w, a);
        if (!f.every(q => dentro(q[0], q[1], area)) || !B.libero(f, 1 | 2 | 8 | 16)) continue;
        const st = { muro: pick(r, COLB), fin: 'persiane', vetro: '#2e3440', persiane: pick(r, ['#4c7a4a', '#6a4a3a', '#3f6a7a', '#7a6a3a']), passoF: tra(r, 2.6, 3.2), largF: 0.9, altoF: 1.4, piano: 3, primo: 1, coltegole: pick(r, ['#b55d3e', '#a9492f', '#c06848', '#9e4a32']), pendenza: 0.32 };
        B.edificio(f, Math.round(tra(r, 2, 4)) * 3, st, { tetto: r() < 0.6 ? 'falde' : 'capanna' });
      }
      for (let k = 0; k < 6; k++) { const x = 1600 + k * 6, y = 1712 + (k % 2) * 4; B.edificio(rett(x, y, 6, 2.2, PI / 2 + 0.2), 1.2, { muro: pick(r, ['#e8e6e0', '#2f6fd8', '#d8443c', '#3fae5a']), fin: 'nessuna', coltetto: '#c9a87a', nudo: true }, { senzaMuri: true }); }
      for (let k = 0; k < 8; k++) B.cosa('boa', 1620 + k * 7, 1740 + (k % 3) * 5);
      B.luogo('IL BORGO VECCHIO', area, { liv: 1 });
      ISOLA.borgo = area;
    }

    // ======================================================================
    // LA SPIAGGIA, IL LUNGOMARE, IL FARO
    // ======================================================================
    {
      const r = rng(91);
      for (let x = 740; x < 1240; x += 7) for (let f = 0; f < 3; f++) {
        const cy = 1756 + f * 9 + (x - 740) * 0.04; if (!terra(x, cy + 10)) continue; if (Math.abs(x - 1000) < 20 || Math.abs(x - 860) < 10 || Math.abs(x - 1169) < 10) continue;
        B.cosa('ombrellone', x, cy, { k: (Math.floor(x / 7) + f) % 5 }); if (r() < 0.6) B.cosa('lettino', x + 2, cy + 2.5, { a: 0.1 });
      }
      for (let k = 0; k < 10; k++) { const x = 760 + k * 4.2; B.edificio(rett(x, 1747, 3.4, 3.8, PI / 2), 2.4, { muro: pick(r, ['#e8483c', '#2f7fd8', '#f2c230', '#3fae5a', '#2f9f9a']), fin: 'nessuna', coltegole: '#f4f0e6', pendenza: 0.3, mat: 254, matTetto: 255, nudo: true }, { tetto: 'capanna' }); }   // le cabine: a righe, col tettuccio bianco
      const bg = B.edificio(rett(1000, 1795, 3, 3), 4, { muro: '#e8483c', fin: 'nessuna', coltetto: '#f4f0e6', nudo: true }, { senzaMuri: true }); bg.parti[0].z0 = 2.4;
      for (const [dx, dy] of [[-1.2, -1.2], [1.2, -1.2], [-1.2, 1.2], [1.2, 1.2]]) B.parte(bg, rett(1000 + dx, 1795 + dy, 0.3, 0.3), 0, 2.4, { muro: '#cfd3d8', fin: 'nessuna', nudo: true });
      B.poli([[1164, 1752], [1174, 1752], [1174, 1904], [1164, 1904]], 'legno', 3.5); SUL_MARE.push([[1164, 1752], [1174, 1752], [1174, 1904], [1164, 1904]]); B.muro([[1164, 1790], [1164, 1904], [1174, 1904], [1174, 1790]], 'ringhiera');
      B.edificio(rett(905, 1752, 12, 8), 3.7, { muro: '#f4f0e6', fin: 'finestre', vetro: '#3f6683', passoF: 2, negozi: true, fronte: [905, 1775], botteghe: ['BAR', 'GELATERIA', 'PIADINERIA', 'CAFFÈ'], coltegole: '#c9a87a', pendenza: 0.25, cat: 'liscio' }, { tetto: 'falde' });
      B.zona([[1060, 1754], [1150, 1756], [1150, 1776], [1060, 1774]]);
      B.luogo('LA SPIAGGIA', [[700, 1742], [1260, 1742], [1260, 1860], [700, 1860]], { liv: 1 });
      B.luogo('IL LUNGOMARE', [[700, 1700], [1340, 1660], [1340, 1742], [700, 1742]], { liv: 1 });
      const fx = 352, fy = 1916;
      B.strada({ tipo: 'servizio', via: [[440, 1734], [430, 1790], [400, 1850], [372, 1888]], nome: 'IL FARO' });
      B.poli(tondo(368, 1896, 16, 20), 'piazzale', 3.3);
      const faro = B.edificio(tondo(fx, fy - 2, 4.2, 20), 6, { muro: '#f4f0e6', fin: 'nessuna', nudo: true });
      for (let k = 0; k < 4; k++) B.parte(faro, tondo(fx, fy - 2, 4 - k * 0.2, 20), 6 + k * 5, 11 + k * 5, { muro: k % 2 ? '#f4f0e6' : '#d8443c', fin: 'nessuna', nudo: true, senzaMuri: true });
      B.parte(faro, tondo(fx, fy - 2, 5, 20), 26, 26.6, { muro: '#3a3c40', fin: 'nessuna', coltetto: '#55585e', nudo: true, senzaMuri: true });
      B.parte(faro, tondo(fx, fy - 2, 2.6, 16), 26.6, 29.4, { muro: '#fff3a0', fin: 'vetrata', vetro: '#fff6c0', passoF: 1, nudo: true, senzaMuri: true });
      B.parte(faro, tondo(fx, fy - 2, 2.6, 16), 29.4, 29.41, { colcupola: '#3a3c40', alta: 0.7, muro: '#3a3c40', fin: 'nessuna' }, 'cupola');
      B.edificio(rett(384, 1904, 10, 7, 0.4), 5, { muro: '#f4f0e6', fin: 'casa', coltegole: '#a9492f' }, { tetto: 'falde' });
      B.luogo('IL FARO', tondo(fx, fy - 10, 50, 16), { liv: 2 });
    }

    // ======================================================================
    // I GIARDINI: le villette a sud-ovest
    // ======================================================================
    {
      const r = rng(101);
      const vie = [
        B.strada({ tipo: 'strada', marc: 1.8, via: [[680, 1392], [600, 1400], [520, 1380], [440, 1330], [380, 1270], [330, 1250], [221, 1250]] }),
        B.strada({ tipo: 'strada', marc: 1.8, via: [[600, 1400], [590, 1470], [560, 1540], [500, 1590], [420, 1600], [350, 1570], [300, 1520], [243, 1450]] }),
        B.strada({ tipo: 'strada', marc: 1.8, via: [[440, 1330], [430, 1420], [420, 1500], [420, 1600]] }),
        B.strada({ tipo: 'strada', marc: 1.8, via: [[520, 1380], [530, 1460], [560, 1540]] }),
        B.strada({ tipo: 'strada', marc: 1.8, via: [[380, 1270], [360, 1350], [330, 1420], [300, 1470]] }),
        B.strada({ tipo: 'strada', marc: 1.8, via: [[680, 1392], [700, 1480], [720, 1560], [700, 1640], [650, 1690]] }),
        B.strada({ tipo: 'strada', marc: 1.8, cap: 'round', via: [[700, 1480], [760, 1470], [800, 1440]] }),
        B.strada({ tipo: 'strada', marc: 1.8, cap: 'round', via: [[590, 1470], [640, 1500], [660, 1560]] })
      ];
      ISOLA.vieGiardini = vie;
      const sx = 330, sy = 1340;
      B.poli(rett(sx, sy, 64, 40, 0.2), 'campo', 3.2); B.occPoli(rett(sx, sy, 64, 40, 0.2), 16);
      B.segno(3.3, scatola(rett(sx, sy, 64, 40, 0.2)), g => { g.save(); g.translate(sx, sy); g.rotate(0.2); g.strokeStyle = 'rgba(255,255,255,0.85)'; g.lineWidth = 0.15; g.strokeRect(-29, -17, 58, 34); g.beginPath(); g.moveTo(0, -17); g.lineTo(0, 17); g.stroke(); g.beginPath(); g.arc(0, 0, 5, 0, 7); g.stroke(); g.strokeRect(-29, -8, 8, 16); g.strokeRect(21, -8, 8, 16); g.restore(); });
      B.edificio(rett(262, 1296, 40, 14, 0.2), 10, { muro: '#e8c39a', fin: 'finestre', vetro: '#3f6683', passoF: 3, largF: 2, trama: 'guaina', cat: 'liscio', insegna: 'SCUOLA', fronte: [256, 1326] });
      for (let k = 0; k < 5; k++) posa('bici', 286 + k * 0.8, 1316 + k * 0.16, { a: 0.2 + PI / 2 }, 0.5, 2 | 8); for (const [dx, dy] of [[-6, 18], [8, 21]]) posa('panchina', 262 + dx, 1296 + dy, { a: 0.2 }, 0.9, 2 | 8);
      B.luogo('LA SCUOLA', rett(300, 1320, 110, 80, 0.2), { liv: 2 });
      B.cosa('bandiera', 280, 1310, { h: 8 });
      const COLV = ['#f2e6d0', '#f0d9a8', '#e8c39a', '#f4f0e6', '#dcd4c0', '#e6d0c0', '#d8e2d0', '#f0e0d0'];
      for (const R2 of vie) for (const lato of [-1, 1]) for (let s = 12; s < R2.Ln.L - 12; s += tra(r, 20, 26)) {
        const q = puntoA(R2.Ln, s), nx = -Math.sin(q.h) * lato, ny = Math.cos(q.h) * lato, d0 = R2.hw + 1.8 + 4.5, l = tra(r, 10, 13), w = tra(r, 8, 10);
        const cx = q.x + nx * (d0 + w / 2), cy = q.y + ny * (d0 + w / 2), f = rett(cx, cy, l, w, q.h);
        const lotto = rett(q.x + nx * (d0 + 9), q.y + ny * (d0 + 9), l + 7, 22, q.h);
        if (!lotto.every(p => terra(p[0], p[1])) || !B.libero(lotto, 1 | 2 | 16)) continue;
        B.poli(lotto, 'prato', 3.1);
        // il lotto, visto dal marciapiede: «a» corre lungo la strada (zero davanti alla porta), «d» entra nel lotto
        const O0 = [q.x + nx * (R2.hw + 1.8), q.y + ny * (R2.hw + 1.8)], ax = Math.cos(q.h), ay = Math.sin(q.h), pt = (a, d) => [O0[0] + ax * a + nx * d, O0[1] + ay * a + ny * d], la = l / 2, largo = la + 3.4, sd = r() < 0.5 ? 1 : -1;
        const pa = pt(sd * (la + 1.75), 4.3);
        B.edificio(f, tra(r, 5.5, 7), { muro: pick(r, COLV), fin: 'casa', vetro: '#3f5168', coltegole: pick(r, ['#b85a3a', '#a9492f', '#c06848', '#8a5a4a', '#6a6a72', '#4f6a5a', '#5a6f8a']), pendenza: tra(r, 0.3, 0.42), vialetto: pt(sd * (la + 1.75), 6.9) }, { tetto: r() < 0.55 ? 'falde' : 'capanna' });
        B.occPoli(lotto, 16);
        // il posto dell'auto di fianco alla casa (lì si apre il garage) e il vialetto di mattonelle fino alla porta
        B.poli(rett(pa[0], pa[1], 8.6, 3.0, q.h + PI / 2), 'cemento', 3.15);
        if (r() < 0.6) { const c = pt(sd * (la + 1.75), 3 + r() * 2.2); B.cosa('auto', c[0], c[1], { k: Math.floor(r() * 72), a: Math.atan2(ny, nx) + (r() < 0.5 ? PI : 0) }); }
        { const c = pt(0, 2.25); B.poli(rett(c[0], c[1], 4.6, 1.3, q.h + PI / 2), 'mattonelle', 3.16); }
        // lo steccato (bianco o di legno): davanti, aperto dove passano il vialetto e l'auto; sui fianchi e in fondo
        const kS = r() < 0.6 ? 1 : 0, posa = (a, d, ang) => { const c = pt(a, d); if (B.libero([c[0], c[1], 0.9], 1 | 2)) B.cosa('steccato', c[0], c[1], { a: ang, k: kS }); };
        if (r() < 0.7) for (let a = -largo + 1.03; a < largo; a += 2.06) { if (Math.abs(a) < 1.25 || Math.abs(a - sd * (la + 1.75)) < 2.05) continue; posa(a, 2.7, q.h); }
        for (const sg of [-1, 1]) if (r() < 0.55) for (let d = 3.75; d < 24; d += 2.06) posa(sg * largo, d, q.h + PI / 2);
        if (r() < 0.6) for (let a = -largo + 1.03; a < largo; a += 2.06) posa(a, 24.3, q.h);
        // cespugli e fiori sotto le finestre, la cassetta delle lettere al cancello, i bidoni dove passa il camion
        for (const a of [-la + 1.3, la - 1.3, -2.3, 2.3]) if (r() < 0.75) { const c = pt(a, 3.7); if (B.libero([c[0], c[1], 0.5], 2)) B.cosa(r() < 0.6 ? 'cesp' : 'fiori', c[0], c[1], { k: Math.floor(r() * 2) }); }
        { const c = pt(1.2, 0.75); B.cosa('cassetta', c[0], c[1], { a: q.h + PI / 2, k: Math.floor(r() * 3) }); }
        for (let k = 0, nb = 1 + Math.floor(r() * 2); k < nb; k++) { const c = pt(sd * (la - 0.4 - k * 0.8), 1.15); B.cosa('pattumiera', c[0], c[1], { a: q.h, k: Math.floor(r() * 3) }); }
        // dietro casa: ogni giardino ha le sue cose (e tutte volano via)
        const dietro = 4.5 + w + 1.4, metti = (t, rg, extra) => { for (let k = 0; k < 7; k++) { const c = pt(tra(r, -largo + 1.8, largo - 1.8), tra(r, dietro + 0.6, 22.6)); if (B.libero([c[0], c[1], rg], 2 | 8)) { B.cosa(t, c[0], c[1], Object.assign({ a: q.h + tra(r, -0.5, 0.5) }, extra)); return c; } } return null; };
        if (r() < 0.25) { const px = cx + nx * 7, py = cy + ny * 7; B.poli(rett(px, py, 6, 3.4, q.h), 'acquaBassa', 3.2); B.poli(rett(px, py, 7, 4.4, q.h), 'mattonelle', 3.18); B.poli(rett(px, py, 6, 3.4, q.h), 'acquaBassa', 3.2); B.occPoli(rett(px, py, 7, 4.4, q.h), 8); }
        if (r() < 0.55) { const c = metti('tavolo', 1.4); if (c) { const g = [c[0] + ax * 2.1, c[1] + ay * 2.1]; if (B.libero([g[0], g[1], 0.6], 2 | 8)) B.cosa('griglia', g[0], g[1], { a: r() * 6 }); } }
        if (r() < 0.35) metti('piscinetta', 1.6); if (r() < 0.32) metti('altalena', 1.8); if (r() < 0.22) metti('trampolino', 1.7); if (r() < 0.32) metti('stendino', 1.1); if (r() < 0.3) metti('cuccia', 1.0);
        if (r() < 0.3) { const c = metti('ombrellone', 1.6, { k: Math.floor(r() * 5) }); if (c) B.cosa('lettino', c[0] + ax * 1.7, c[1] + ay * 1.7, { a: q.h + PI / 2 }); }
        if (r() < 0.8) { const c = pt(-sd * (largo - 3), 20 + r() * 2); if (B.libero([c[0], c[1], 2.5], 2 | 1 | 8)) B.cosa('albero', c[0], c[1], { k: Math.floor(r() * 4), s: tra(r, 0.7, 1) }); }
        // la casetta degli attrezzi in un angolo
        if (r() < 0.38) { const c = pt(sd * (largo - 2.4), 21.6), fs = rett(c[0], c[1], 3, 2.4, q.h); if (B.libero(fs, 1 | 2 | 8)) B.edificio(fs, 2.1, { muro: pick(r, ['#7a5a3a', '#4f6a4a', '#8a3a30', '#5a6a7a']), fin: 'nessuna', coltegole: '#5a5a62', pendenza: 0.3, mat: 246 }, { tetto: 'capanna' }); }
      }
      B.luogo('I GIARDINI', liscia([[240, 1240], [680, 1370], [760, 1460], [730, 1650], [470, 1700], [280, 1580], [220, 1400]], true, 4), { liv: 1 });
    }

    // ======================================================================
    // IL CIRCUITO, a nord-est: L'ANELLO di Pixel Drift, con un ingresso dal paddock
    // ======================================================================
    {
      const SEGS = [['d', 105], ['c', 36, -180], ['d', 68], ['c', 22, 90], ['d', 14], ['c', 26, 90], ['d', 25], ['c', 15, -180], ['d', 60], ['c', 26, -90], ['d', 21.6325], ['c', 24, -45], ['d', 6], ['c', 24, 90], ['d', 6], ['c', 24, -45], ['d', 20], ['c', 20, -90]];
      const OX = 1480, OY = 250, P = [];
      { let x = 70, y = 228, h = 0, q = 0; for (const sg of SEGS) { if (sg[0] === 'd') { const n = Math.max(1, Math.round(sg[1])), dl = sg[1] / n; for (let i = 0; i < n; i++) { P.push({ x: x + OX, y: y + OY, h, k: 0, q }); x += Math.cos(h) * dl; y += Math.sin(h) * dl; } }
        else { const Rr = sg[1], ang = sg[2] * PI / 180, len = Math.abs(ang) * Rr, n = Math.max(1, Math.round(len)), da = ang / n; for (let i = 0; i < n; i++) { P.push({ x: x + OX, y: y + OY, h, k: Math.sign(ang) / Rr, q }); const hm = h + da / 2, ch = 2 * Rr * Math.sin(Math.abs(da) / 2); x += Math.cos(hm) * ch; y += Math.sin(hm) * ch; h += da; } } q++; } }
      const n = P.length, hw = 6.5, I = i => ((i % n) + n) % n, angd = B.angd;
      const off = (i, d) => { const f = Math.floor(i), t = i - f, p = P[I(f)]; if (!t) return [p.x - Math.sin(p.h) * d, p.y + Math.cos(p.h) * d]; const q = P[I(f + 1)], h = p.h + angd(q.h - p.h) * t; return [lerp(p.x, q.x, t) - Math.sin(h) * d, lerp(p.y, q.y, t) + Math.cos(h) * d]; };
      const tratto = q => { let a = -1, b = -1; for (let i = 0; i < n; i++) if (P[i].q === q) { if (a < 0) a = i; b = i; } return [a, b]; };
      const banda = (i0, i1, lato, d0, d1) => { const sg = lato ? 1 : -1, a = [], f = (d, i) => typeof d === 'function' ? d(I(i)) : d; for (let i = i0; i <= i1; i++) a.push(off(i, sg * f(d0, i))); for (let i = i1; i >= i0; i--) a.push(off(i, sg * f(d1, i))); return a; };
      const dist = [0, 1].map(lato => { const sg = lato ? 1 : -1, a = new Float32Array(n);
        for (let i = 0; i < n; i++) { const p = P[i], nx = -Math.sin(p.h) * sg, ny = Math.cos(p.h) * sg; let m = 80;
          for (let j = 0; j < n; j += 2) { const ds = Math.abs(j - i); if (Math.min(ds, n - ds) < 50) continue; const ex = P[j].x - p.x, ey = P[j].y - p.y, d = Math.hypot(ex, ey); if (d < m && ex * nx + ey * ny > d * 0.5) m = d; }
          const den = p.k !== 0 && (p.k > 0) === (lato === 1); a[i] = Math.min(hw + (p.k === 0 ? 5 : den ? 6 : 8), m / 2); }
        return a; });
      { const [a, b] = tratto(1); for (let i = a + 8; i <= b - 8; i++) dist[1][i] = Math.min(dist[1][i], hw + 1.5); }
      for (const a of dist) for (let it = 0; it < 3; it++) { const b2 = Float32Array.from(a); for (let i = 0; i < n; i++) a[i] = (b2[I(i - 3)] + b2[I(i - 1)] + b2[i] + b2[I(i + 1)] + b2[I(i + 3)]) / 5; }
      const bbC = scatola(P.map(p => [p.x, p.y]), 40);
      B.poli([[bbC[0], bbC[1]], [bbC[2], bbC[1]], [bbC[2], bbC[3]], [bbC[0], bbC[3]]], 'prato', 3);
      B.occPoli([[bbC[0] + 30, bbC[1] + 30], [bbC[2] - 30, bbC[1] + 30], [bbC[2] - 30, bbC[3] - 30], [bbC[0] + 30, bbC[3] - 30]], 16);
      for (let q = 0; q < SEGS.length; q++) { const sg = SEGS[q]; if (sg[0] !== 'c' || sg[1] > 30) continue; const [a, b] = tratto(q), lato = sg[2] > 0 ? 0 : 1; if (dist[lato][I((a + b) >> 1)] - hw < 3.4) continue; B.poli(banda(a - 2, b + 10, lato, hw + 0.5, i => Math.max(hw + 0.6, dist[lato][i] - 0.8)), 'sabbia', 3.4); }
      const centro = P.map(p => [p.x, p.y]);
      B.fascia(centro, hw * 2, 'asfalto', 6, true);
      B.occLinea(centro.concat([centro[0]]), hw + 3, 1);
      const vL = MAPPA.via(P.map((p, i) => off(i, -(hw - 0.4))), true), vR = MAPPA.via(P.map((p, i) => off(i, hw - 0.4)), true), scure = [-2.2, 0, 2.2].map(d => MAPPA.via(P.map((p, i) => off(i, d)), true));
      B.segno(7, bbC, g => { g.lineJoin = 'round'; g.strokeStyle = 'rgba(16,16,20,0.07)'; g.lineWidth = 3.4; for (const v of scure) g.stroke(v); g.strokeStyle = '#deded8'; g.lineWidth = 0.18; g.stroke(vL); g.stroke(vR); });
      for (let q = 0; q < SEGS.length; q++) { if (SEGS[q][0] !== 'c') continue; const [a, b] = tratto(q), sg = SEGS[q][2] > 0 ? 1 : -1, quad = [];
        for (let i = a - 3; i < b + 4; i++) quad.push([off(i, sg * (hw - 0.25)), off(i + 1.12, sg * (hw - 0.25)), off(i + 1.12, sg * (hw + 1.1)), off(i, sg * (hw + 1.1)), (I(i) >> 1) & 1]);
        B.opera(7.2, bbC, (g, m) => { if (m === 2) return; for (const c of quad) { g.fillStyle = m ? '#ffff00' : c[4] ? '#d8443c' : '#ececec'; g.beginPath(); g.moveTo(c[0][0], c[0][1]); g.lineTo(c[1][0], c[1][1]); g.lineTo(c[2][0], c[2][1]); g.lineTo(c[3][0], c[3][1]); g.closePath(); g.fill(); } }); }
      const giro = lato => { const a = []; for (let i = 0; i < n; i += 2) a.push(off(i, (lato ? 1 : -1) * dist[lato][i])); return a; };
      const fuori = giro(1);
      B.muro(fuori.slice(26).concat(fuori.slice(0, 13)), 'nj');   // il varco verso il paddock: tra P[26] e P[50]
      B.muro(giro(0), 'gomme', true);
      const [g0, g1] = tratto(1); B.zona(banda(g0 + 14, g1 - 14, 1, hw - 3.1, hw - 0.5));
      for (const q of [3, 7, 9, 13, 17]) { const [a, b] = tratto(q), sg = SEGS[q][2] > 0 ? 1 : -1, p = off((a + b) >> 1, sg * (hw + 0.5)); B.corda(p[0], p[1]); }
      B.segno(7.3, bbC, g => { for (let i = 0; i < 2; i++) for (let j = 0; j < 20; j++) { g.fillStyle = (i + j) % 2 ? '#101114' : '#f0f0ea'; g.fillRect(OX + 70 + i * 0.65, OY + 228 - hw + j * 0.65, 0.66, 0.66); } });
      const tr = B.edificio([[OX + 122, OY + 241.5], [OX + 162, OY + 241.5], [OX + 162, OY + 250.5], [OX + 122, OY + 250.5]], 7, { muro: '#7b2f2c', fin: 'nessuna', coltetto: '#93403a', nudo: true });
      tr.parti[0].dettagli = c => { for (let x = OX + 122; x < OX + 162; x += 5) { c.fillStyle = '#a8483f'; c.fillRect(x, OY + 241.5, 2.5, 9); } c.fillStyle = '#e6e6e0'; c.fillRect(OX + 122, OY + 241.5, 40, 0.5); };
      ISOLA.anello = { P, OX, OY, fuori, partenza: { x: OX + 78.4, y: OY + 225.4, a: 0 } };
      // l'accesso: dalla strada del circuito al varco nel muro, accanto al paddock
      B.strada({ tipo: 'servizio', larg: 10, via: [[1540, 655], [1560, 600], [1578, 540], [1586, 489]], nome: 'IL CIRCUITO' });
      const pad = [[1606, 506], [1700, 506], [1700, 566], [1606, 566]];
      B.poli(pad, 'asfaltoV', 3.3); B.occPoli(pad, 16);
      for (let k = 0; k < 5; k++) { const x = 1616 + k * 17; B.edificio(rett(x, 558, 14, 10), 4.5, { muro: '#e8e6e0', fin: 'nastro', vetro: '#3f5168', coltetto: '#d8443c', fronte: [x, 530], box: k + 1 }); }
      for (let k = 0; k < 12; k++) B.cosa('gomme', 1690 + (k % 3) * 1.1, 516 + Math.floor(k / 3) * 1.1);
      for (let k = 0; k < 6; k++) B.cosa('transenna', 1612 + k * 6, 512, { a: 0 });
      B.luogo('IL PADDOCK', pad, { liv: 2 });
      B.luogo("L'ANELLO", P.filter((q, i) => i % 6 === 0).map(p => [p.x, p.y]), { liv: 2 });
      B.luogo('IL CIRCUITO', [[bbC[0], bbC[1]], [bbC[2], bbC[1]], [bbC[2], bbC[3] + 40], [bbC[0], bbC[3] + 40]], { liv: 1 });
    }

    // ======================================================================
    // IL QUARTIERE MARINA, tra il centro e il mare: condomini, lo stadio, il mercato, gli alberghi
    // ======================================================================
    {
      const r = rng(131);
      const sulLit = (x, y) => { let best = 1e9, bp = null; for (const q of S.lit.Ln.p) { const d = Math.hypot(q[0] - x, q[1] - y); if (d < best) { best = d; bp = q; } } return [bp[0], bp[1]]; };
      const yA = 1420, yB = 1520, yC = 1610;
      B.strada({ tipo: 'strada', p: [[880, yA], sulLit(1466, yA)], nome: 'VIA DELLO STADIO' });
      B.strada({ tipo: 'strada', p: [[900, yB], sulLit(1399, yB)] });
      B.strada({ tipo: 'strada', p: [[940, yC], sulLit(1341, yC)], nome: 'VIA DEL MERCATO' });
      B.strada({ tipo: 'strada', p: [[960, CY1], [960, yC]] });
      B.strada({ tipo: 'strada', p: [[1240, CY1], [1240, yC]] });
      // lo stadio: tre anelli di gradinate a gradini, il campo in mezzo, due varchi per entrarci con l'auto
      const sx = 1172, sy = 1470;
      B.poli([[1116, 1428], [1232, 1428], [1232, 1512], [1116, 1512]], 'mattonelle', 3.1);
      B.poli(rett(sx, sy, 76, 52), 'campo', 3.3);
      B.segno(3.4, [sx - 40, sy - 28, sx + 40, sy + 28], g => { g.strokeStyle = 'rgba(255,255,255,0.9)'; g.lineWidth = 0.15; g.strokeRect(sx - 34, sy - 22, 68, 44); g.beginPath(); g.moveTo(sx, sy - 22); g.lineTo(sx, sy + 22); g.stroke(); g.beginPath(); g.arc(sx, sy, 6, 0, 7); g.stroke(); g.strokeRect(sx - 34, sy - 10, 10, 20); g.strokeRect(sx + 24, sy - 10, 10, 20); g.fillStyle = '#ffffff'; g.fillRect(sx - 35, sy - 3, 1, 6); g.fillRect(sx + 34, sy - 3, 1, 6); });
      const N = 30, ANELLI = [[38, 26.5, 42, 30, 4], [42, 30, 47, 34, 8.5], [47, 34, 53, 38.5, 13.5]];
      for (let j = 0; j < 3; j++) { const [ri, qi, ro, qo, h] = ANELLI[j];
        for (let k = 0; k < N; k++) { const a0 = k / N * PI * 2 - 1e-3, a1 = (k + 1) / N * PI * 2 + 1e-3, am = (a0 + a1) / 2;
          if (Math.abs(Math.sin(am)) < 0.2) continue;   // i varchi alle due testate
          const f = [[sx + Math.cos(a0) * ri, sy + Math.sin(a0) * qi], [sx + Math.cos(a0) * ro, sy + Math.sin(a0) * qo], [sx + Math.cos(a1) * ro, sy + Math.sin(a1) * qo], [sx + Math.cos(a1) * ri, sy + Math.sin(a1) * qi]];
          B.edificio(f, h, { muro: '#c9ccd2', fin: 'nessuna', coltetto: (k + j) % 2 ? '#2f6fd8' : '#e8e6e0', nudo: true, senzaBordo: true, carta: '#9aa6b8' }, { senzaOmbra: j < 2 }); } }
      for (const [dx, dy] of [[-52, -36], [52, -36], [-52, 36], [52, 36]]) { const e = B.edificio(rett(sx + dx, sy + dy, 1.4, 1.4), 28, { muro: '#9aa0a8', fin: 'nessuna', nudo: true });
        const P = B.parte(e, rett(sx + dx * 1.02, sy + dy * 1.02, 5, 2.4, Math.atan2(dy, dx) + PI / 2), 28, 30.5, { muro: '#55585e', fin: 'nessuna', coltetto: '#fff6c8', nudo: true, senzaMuri: true }); }
      B.luogo('LO STADIO', tondo(sx, sy, 56, 24, 0, 42), { liv: 2 });
      // i condomini: stecche di cinque-sette piani con giardini e posti auto
      const condomini = (x0, y0, x1, y1, rr) => {
        B.poli([[x0, y0], [x1, y0], [x1, y1], [x0, y1]], 'prato', 3.1);
        const w = x1 - x0, l = y1 - y0, lungoX = w >= l, n = Math.max(1, Math.floor((lungoX ? l : w) / 30));
        for (let i = 0; i < n; i++) {
          const t = (i + 0.5) / n, L = (lungoX ? w : l) - tra(rr, 14, 24), sp = 12.5;
          const cx = lungoX ? x0 + w / 2 + tra(rr, -4, 4) : x0 + w * t, cy = lungoX ? y0 + l * t : y0 + l / 2 + tra(rr, -4, 4);
          const f = lungoX ? rett(cx, cy, L, sp) : rett(cx, cy, sp, L);
          if (!B.libero(f, 1 | 2 | 16)) continue;
          const st = { muro: pick(rr, ['#e8d9bc', '#f0e2c4', '#d9c2a0', '#e6e0d2', '#cfd8d0', '#e8cfb8', '#d7cbe0']), fin: 'finestre', vetro: pick(rr, VETRI), passoF: 3.2, largF: 1.6, piano: 3, trama: 'guaina', negozi: rr() < 0.4 };
          palazzo(f, 3 * Math.round(tra(rr, 4, 7)) + 1, st, rr, 0.8);
          { // il terreno della stecca: «u» corre lungo il palazzo, «v» di traverso
            const P2 = (u, v) => lungoX ? [cx + u, cy + v] : [cx + v, cy + u], ang = lungoX ? 0 : PI / 2, sgP = rr() < 0.5 ? 1 : -1, hl = L / 2;
            // da una parte i posti auto: l'asfalto, le righe, le macchine
            const pk = P2(0, sgP * (sp / 2 + 6)), fpk = rett(pk[0], pk[1], L - 10, 5.4, ang);
            if (B.libero(fpk, 1 | 2 | 8 | 16)) { B.poli(fpk, 'asfaltoV', 3.3); const strisce = []; for (let u = -hl + 6.3; u <= hl - 6.3; u += 2.6) { strisce.push(u); if (rr() < 0.55) { const c = P2(u + 1.3, sgP * (sp / 2 + 6)); if (u + 2.6 <= hl - 6.3) B.cosa('auto', c[0], c[1], { k: Math.floor(rr() * 72), a: ang + PI / 2 + (rr() < 0.5 ? PI : 0) }); } }
              B.segno(7, scatola(fpk), g => { g.strokeStyle = '#e6e6de'; g.lineWidth = 0.13; g.beginPath(); for (const u of strisce) { const a0 = P2(u, sgP * (sp / 2 + 3.5)), a1 = P2(u, sgP * (sp / 2 + 8.5)); g.moveTo(a0[0], a0[1]); g.lineTo(a1[0], a1[1]); } g.stroke(); });
              for (const u of [-hl + 3.2, hl - 3.2]) { const c = P2(u, sgP * (sp / 2 + 6)); posa('cassonetto', c[0], c[1], { a: ang }, 1.1, 1 | 2 | 8); } }
            // dall'altra il giardino: il vialetto lungo il palazzo, le panchine, i giochi, gli stendini
            const vl = P2(0, -sgP * (sp / 2 + 2.6)); if (B.libero(rett(vl[0], vl[1], L - 2, 1.8, ang), 1 | 2)) B.poli(rett(vl[0], vl[1], L - 2, 1.8, ang), 'mattonelle', 3.2);
            for (let u = -hl + 5; u <= hl - 5; u += 7.5) { const k = rr(), c = P2(u + tra(rr, -1, 1), -sgP * (sp / 2 + 4.6 + rr() * 3.4));
              if (k < 0.22) posa('panchina', c[0], c[1], { a: ang }, 0.9); else if (k < 0.36) posa('altalena', c[0], c[1], { a: ang + tra(rr, -0.3, 0.3) }, 1.5); else if (k < 0.5) posa('stendino', c[0], c[1], { a: ang + tra(rr, -0.3, 0.3) }, 1); else if (k < 0.6) posa('tavolo', c[0], c[1], { a: ang }, 1.3); else if (k < 0.68) posa('trampolino', c[0], c[1], {}, 1.5); else if (k < 0.8) aiuola(c[0], c[1], tra(rr, 1.6, 2.4), rr, null); }
            // e ai piedi dei muri, da tutte e due le parti, cespugli e fiori
            for (const sg of [-1, 1]) for (let u = -hl + 1.6; u <= hl - 1.6; u += 3.2) { if (rr() < 0.35) continue; const c = P2(u, sg * (sp / 2 + 0.75)); if (!(B.occ(c[0], c[1]) & (1 | 2))) B.cosa(rr() < 0.55 ? 'cesp' : 'fiori', c[0], c[1], { k: Math.floor(rr() * 2), a: rr() * 6 }); } }
          for (let q = 0; q < 6; q++) { const ax = lungoX ? cx + tra(rr, -L / 2, L / 2) : cx + (rr() < 0.5 ? -1 : 1) * (sp / 2 + 5), ay = lungoX ? cy + (rr() < 0.5 ? -1 : 1) * (sp / 2 + 5) : cy + tra(rr, -L / 2, L / 2);
            if (B.libero([ax, ay, 2.6], 1 | 2 | 8)) B.cosa('albero', ax, ay, { k: Math.floor(rr() * 4), s: tra(rr, 0.7, 1) }); }
        }
      };
      condomini(888, 1334, 952, 1412, r); condomini(968, 1334, 1100, 1412, r); condomini(1118, 1334, 1232, 1412, r); condomini(1248, 1334, 1336, 1412, r);
      condomini(908, 1428, 952, 1512, r); condomini(968, 1428, 1100, 1512, r); condomini(1248, 1428, 1380, 1512, r);
      condomini(1118, 1528, 1232, 1602, r); condomini(1248, 1528, 1330, 1602, r);
      // la piazza del mercato: banchi colorati e cassette (che volano)
      { const x0 = 968, y0 = 1528, x1 = 1100, y1 = 1602; B.poli([[x0, y0], [x1, y0], [x1, y1], [x0, y1]], 'pave', 3.2);
        // due file doppie di bancarelle (si travolgono: volano via intere), con le cassette davanti e qualche cassa e bancale dietro
        for (let fila = 0; fila < 4; fila++) for (let k = 0; k < 8; k++) { const x = x0 + 12 + k * 15.4 + (fila % 2) * 2, y = y0 + 15 + fila * 14.5 + (fila > 1 ? 4 : 0), davanti = fila % 2 ? -1 : 1;
          if (r() < 0.12) continue;   // qualche posto vuoto
          B.cosa('bancarella', x, y, { a: davanti > 0 ? 0 : PI, k: Math.floor(r() * 5) });
          for (let q = 0; q < 3; q++) if (r() < 0.75) B.cosa('cassaFrutta', x - 1.4 + q * 1.4 + tra(r, -0.2, 0.2), y + davanti * 1.5, { a: tra(r, -0.4, 0.4) });
          if (r() < 0.3) B.cosa(pick(r, ['cassa', 'bancale', 'cestino', 'vaso']), x + tra(r, -3.5, 3.5), y - davanti * 1.6, { a: r() * 3 }); }
        B.luogo('PIAZZA DEL MERCATO', [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], { liv: 2 }); }
      // gli alberghi sul lungomare, con la piscina sul tetto e le palme davanti
      for (let k = 0; k < 5; k++) { const x = 925 + k * 84, yl = sulLit(x, 1700)[1], y = Math.min(yl - 30, 1660);
        const f = rett(x, y, 44, 16), st = { muro: pick(r, ['#f4f0e6', '#e8f0f0', '#f0e2c4', '#e2ecf2']), fin: 'finestre', vetro: '#3f6683', passoF: 2.8, largF: 2.2, altoF: 2, piano: 3, trama: 'guaina', negozi: true, fronte: [x, y + 30], insegna: ['HOTEL MIRAMARE', 'GRAND HOTEL', 'HOTEL LIDO', 'HOTEL RIVIERA', 'HOTEL BELLAVISTA'][k] };
        if (!B.libero(f, 1 | 2)) continue;
        const e = palazzo(f, 3 * Math.round(tra(r, 6, 9)) + 1, st, r, 0.4); piscina(e.parti[0], x + 8, y, 12, 6);
        // davanti, verso il mare: il vialetto fino alla strada, da una parte la piscina coi lettini, dall'altra la terrazza coi tavolini; e le palme
        const giu = Math.min(yl - 8, y + 44), lato = k % 2 ? 1 : -1; if (giu > y + 16) B.poli([[x - 1.6, y + 8], [x + 1.6, y + 8], [x + 1.6, giu], [x - 1.6, giu]], 'mattonelle', 3.2);
        B.poli(rett(x, y + 11.5, 44, 7), 'mattonelle', 3.2);
        vasca(x + lato * 12, y + 24, 13, 6.5, 0, r); terrazza(x - lato * 12, y + 22.5, 15, 8.5, 0, r);
        for (const [dx, dy] of [[-21, 17], [21, 17], [-3.4, 20], [3.4, 20], [-3.4, 31], [3.4, 31], [-22, 31], [22, 31]]) { const px = x + dx, py = y + dy; if (py < yl - 6 && B.libero([px, py, 1.4], 1 | 2 | 8)) B.cosa('palma', px, py, { s: tra(r, 0.9, 1.15) }); }
        for (const dx of [-9, 9]) aiuola(x + dx * 2.2, y + 36, 2.2, r, null); }
      // tra un albergo e l'altro: i campi da tennis in terra rossa (la rete è fatta di transenne: si porta via) e quelli da bocce
      for (let k = 0; k < 4; k++) { const x = 925 + k * 84 + 42, yl = sulLit(x, 1700)[1], y = Math.min(yl - 30, 1660) + 6, campo = rett(x, y, 12, 25, 0);
        if (!B.libero(rett(x, y, 15, 29, 0), 1 | 2 | 8) || y + 16 > yl - 6) continue;
        B.poli(rett(x, y, 15, 29, 0), '#4f8f5a', 3.25); B.poli(campo, '#b9583f', 3.3); B.occPoli(rett(x, y, 15, 29, 0), 16);
        B.segno(3.4, scatola(campo, 1), g => { g.strokeStyle = 'rgba(255,255,255,0.9)'; g.lineWidth = 0.12; g.strokeRect(x - 5.5, y - 11.9, 11, 23.8); g.strokeRect(x - 4.1, y - 11.9, 8.2, 23.8); g.beginPath(); g.moveTo(x - 4.1, y - 6.4); g.lineTo(x + 4.1, y - 6.4); g.moveTo(x - 4.1, y + 6.4); g.lineTo(x + 4.1, y + 6.4); g.moveTo(x, y - 6.4); g.lineTo(x, y + 6.4); g.stroke(); });
        for (let q = 0; q < 6; q++) B.cosa('transenna', x - 5.5 + q * 2.2, y, { a: 0 });
        B.cosa('panchina', x + 8.6, y - 4, { a: PI / 2 }); B.cosa('panchina', x + 8.6, y + 4, { a: PI / 2 }); B.cosa('cestino', x + 8.6, y);
        if (B.libero(rett(x, y + 22, 14, 5, 0), 1 | 2 | 8) && y + 26 < yl - 6) { B.poli(rett(x, y + 22, 14, 4, 0), 'sabbia', 3.25); B.segno(3.4, [x - 8, y + 19, x + 8, y + 25], g => { g.strokeStyle = '#8a6238'; g.lineWidth = 0.25; g.strokeRect(x - 7, y + 20, 14, 4); g.beginPath(); g.moveTo(x, y + 20); g.lineTo(x, y + 24); g.stroke(); }); posa('panchina', x - 4, y + 25.6, { a: 0 }, 0.9); posa('panchina', x + 4, y + 25.6, { a: 0 }, 0.9); } }
      B.luogo('QUARTIERE MARINA', [[860, 1330], [1380, 1330], [1420, 1450], [1330, 1650], [860, 1690]], { liv: 1 });
    }

    // ======================================================================
    // LA CAMPAGNA, tra l'aeroporto e il centro: l'uliveto, il grano, la cascina, la vigna con la pista di terra
    // ======================================================================
    {
      const r = rng(141);
      const sulla = (R, x, y) => { let best = 1e9, bp = null; for (const q of R.Ln.p) { const d = Math.hypot(q[0] - x, q[1] - y); if (d < best) { best = d; bp = q; } } return [bp[0], bp[1]]; };
      // la strada bianca che taglia i campi, dal viale dell'aeroporto ai giardini
      const bianca = B.strada({ tipo: 'sterrato', larg: 6, via: [sulla(S.aerop, 762, 990), [772, 1060], [748, 1140], [770, 1220], [752, 1300], sulla(S.giard, 760, 1366)], nome: 'LA CAMPAGNA' });
      // la cascina con l'aia
      const cx = 800, cy = 1080;
      B.poli(rett(cx, cy, 44, 34, 0.05), 'sterrato', 3.2); B.occPoli(rett(cx, cy, 44, 34, 0.05), 16);
      B.edificio([[cx - 18, cy - 14], [cx + 6, cy - 14], [cx + 6, cy - 6], [cx - 18, cy - 6]], 7, { muro: '#e3c08a', fin: 'persiane', vetro: '#2e3440', persiane: '#6a4a3a', passoF: 3, largF: 1, altoF: 1.4, coltegole: '#b55d3e' }, { tetto: 'capanna' });
      B.edificio([[cx + 8, cy - 14], [cx + 18, cy - 14], [cx + 18, cy + 12], [cx + 8, cy + 12]], 6, { muro: '#b9805a', fin: 'nessuna', coltegole: '#a9492f', mat: 250 }, { tetto: 'capanna' });
      for (let k = 0; k < 9; k++) B.cosa('balla', cx - 14 + (k % 3) * 1.5, cy + 6 + Math.floor(k / 3) * 1.5, { a: 0 });
      B.luogo('LA CASCINA', rett(cx, cy, 50, 40), { liv: 2 });
      // l'uliveto: file di ulivi, tra cui passare di traverso
      for (let y = 1018; y < 1060; y += 9) for (let x = 690; x < 760; x += 9) { const px = x + tra(r, -1, 1), py = y + tra(r, -1, 1); if (B.libero([px, py, 3.2], 1 | 2 | 16)) B.cosa('albero', px, py, { k: 4, s: tra(r, 0.75, 0.95) }); }
      for (let y = 1110; y < 1190; y += 9) for (let x = 672; x < 742; x += 9) { const px = x + tra(r, -1, 1), py = y + tra(r, -1, 1); if (B.libero([px, py, 3.2], 1 | 2 | 16)) B.cosa('albero', px, py, { k: 4, s: tra(r, 0.75, 0.95) }); }
      B.poli([[668, 1012], [758, 1012], [748, 1196], [664, 1196]], 'erbaSecca', 3.1);
      B.luogo("L'ULIVETO", [[668, 1012], [758, 1012], [748, 1196], [664, 1196]], { liv: 2 });
      // il grano, con le balle
      const grano = [[780, 1140], [826, 1140], [826, 1290], [764, 1300], [770, 1220]];
      B.poli(grano, 'grano', 3.1);
      for (let k = 0; k < 14; k++) { const x = tra(r, 784, 820), y = tra(r, 1150, 1285); if (B.libero([x, y, 1.5], 1 | 2 | 8)) B.cosa('balla', x, y, { a: r() * 3 }); }
      const grano2 = [[340, 1158], [650, 1150], [640, 1232], [345, 1238]];
      B.poli(grano2, 'grano', 3.1);
      for (let k = 0; k < 30; k++) { const x = tra(r, 350, 640), y = tra(r, 1165, 1228); if (B.libero([x, y, 1.5], 1 | 2 | 8)) B.cosa('balla', x, y, { a: r() * 3 }); }
      B.luogo('I CAMPI DI GRANO', grano2, { liv: 2 });
      // la vigna, a nord del viale: filari, una cantina e un anello di terra battuta per il rally
      const vg = [[724, 650], [828, 650], [828, 978], [724, 958]];
      B.poli(vg, 'vigna', 3.1, PI / 2);
      const anello = B.strada({ tipo: 'sterrato', larg: 7, p: ricampiona(liscia([[746, 690], [800, 676], [812, 760], [782, 820], [810, 890], [790, 950], [744, 930], [758, 850], [736, 770]], true, 2), 1.5, true), chiusa: true, nome: 'LA VIGNA' });
      B.strada({ tipo: 'sterrato', larg: 6, via: [sulla(S.aerop, 770, 992), [776, 970], sulla(anello, 790, 950)] });
      B.edificio(rett(800, 720, 18, 10, 0.1), 6, { muro: '#e8d6b0', fin: 'persiane', vetro: '#2e3440', persiane: '#4c7a4a', passoF: 3, coltegole: '#a9492f' }, { tetto: 'falde' });
      for (let k = 0; k < 8; k++) B.cosa('barile', 788 + k * 1.1, 728, { a: 0 });
      B.luogo('LA VIGNA', vg, { liv: 2 });
    }

    // il borgo: case a schiera lungo i vicoli (le facciate fanno da muro alla strada)
    {
      const r = rng(151), area = ISOLA.borgo;
      const COLB = ['#e3c08a', '#d99f6c', '#eedcb5', '#c98a62', '#f0e2c4', '#e8b88a', '#d4a373', '#f2d6a2', '#c97a5a'];
      for (const Rs of M.strade) { if (Rs.tipo !== 'vicolo') continue;
        for (const lato of [-1, 1]) for (let s = 3; s < Rs.Ln.L - 3;) {
          const w = tra(r, 6, 10), q = puntoA(Rs.Ln, s + w / 2), dep = tra(r, 8, 12), d = Rs.hw + 0.9 + dep / 2, nx = -Math.sin(q.h) * lato, ny = Math.cos(q.h) * lato;
          const f = rett(q.x + nx * d, q.y + ny * d, w, dep, q.h);
          if (f.every(p => dentro(p[0], p[1], area)) && B.libero(f, 1 | 2 | 16)) {
            const st = { muro: pick(r, COLB), fin: 'persiane', vetro: '#2e3440', persiane: pick(r, ['#4c7a4a', '#6a4a3a', '#3f6a7a', '#7a6a3a']), passoF: tra(r, 2.6, 3.2), largF: 0.9, altoF: 1.4, piano: 3, primo: 1, coltegole: pick(r, ['#b55d3e', '#a9492f', '#c06848', '#9e4a32']), pendenza: 0.32, negozi: r() < 0.3 };
            B.edificio(f, Math.round(tra(r, 2, 4)) * 3, st, { tetto: 'capanna' });
          }
          s += w + 0.05;
        } }
      // e negli spazi rimasti, case più piccole e cortili
      for (let i = 0; i < 240; i++) {
        const x = tra(r, 1380, 1625), y = tra(r, 1445, 1755); if (!dentro(x, y, area)) continue;
        const a = -0.15 + (r() < 0.5 ? 0 : PI / 2) + tra(r, -0.1, 0.1), f = rett(x, y, tra(r, 7, 12), tra(r, 6, 9), a);
        if (!f.every(q => dentro(q[0], q[1], area)) || !B.libero(f, 1 | 2 | 8 | 16)) continue;
        const st = { muro: pick(r, COLB), fin: 'persiane', vetro: '#2e3440', persiane: pick(r, ['#4c7a4a', '#6a4a3a', '#3f6a7a', '#7a6a3a']), passoF: tra(r, 2.6, 3.2), largF: 0.9, altoF: 1.4, piano: 3, primo: 1, coltegole: pick(r, ['#b55d3e', '#a9492f', '#c06848', '#9e4a32']), pendenza: 0.32 };
        B.edificio(f, Math.round(tra(r, 2, 3)) * 3, st, { tetto: r() < 0.6 ? 'falde' : 'capanna' });
      }
      // nei cortili rimasti liberi: ulivi e alberelli, e qualche oggetto
      for (let i = 0; i < 160; i++) { const x = tra(r, 1380, 1625), y = tra(r, 1445, 1755); if (dentro(x, y, area) && B.libero([x, y, 3], 1 | 2 | 8 | 16)) B.cosa('albero', x, y, { k: r() < 0.6 ? 4 : 2, s: tra(r, 0.8, 1.05), raggio: 1.6 }); }
      for (let i = 0; i < 70; i++) { const x = tra(r, 1380, 1625), y = tra(r, 1445, 1755); if (dentro(x, y, area) && B.libero([x, y, 2], 1 | 2 | 8)) B.cosa(pick(r, ['cassaFrutta', 'panchina', 'fiori', 'cestino', 'vaso', 'vaso', 'bici', 'tavolino', 'sedia']), x, y, { a: r() * 3 }); }
    }
    // il monte: pini sparsi sui fianchi e massi
    {
      const r = rng(161);
      for (let i = 0; i < 2400; i++) { const x = tra(r, 520, 1560), y = tra(r, 120, 660), qq = quota(x, y); if (qq < 0.22 || !terra(x, y) || !B.libero([x, y, 4], 1 | 2 | 8 | 16)) continue;
        if (r() > Math.min(1, qq * 1.4)) continue; B.cosa('pino', x, y, { k: Math.floor(r() * 2), s: tra(r, 0.7, 1.15) }); }
    }

    // ======================================================================
    // I BOSCHI (dopo le strade): chiome dall'alto, alberi veri ai bordi, muri invisibili
    // ======================================================================
    {
      const r = rng(111);
      for (const bosco of ISOLA.boschi) {
        B.poli(bosco, 'bosco', 2.6);
        const bb = scatola(bosco, 20), pb = MAPPA.via(bosco, true);
        for (const Rs of M.strade) { if (!Rs.Ln.p.some(q => q[0] > bb[0] && q[0] < bb[2] && q[1] > bb[1] && q[1] < bb[3])) continue;
          const cp = B.contorno(Rs.Ln.p, Rs.larg + 2 * 12, !!Rs.chiusa, 'round');
          B.opera(2.7, bb, (g, m) => { g.save(); g.clip(pb); g.fillStyle = B.stile(g, m, 'erba'); g.fill(cp, Rs.chiusa ? 'evenodd' : 'nonzero'); g.restore(); }); }
        const giro = ricampiona(bosco, 4.5, true); let pezzo = [];
        for (const q of giro) {
          const vicina = !B.libero([q[0], q[1], 13], 1);
          if (!vicina) { pezzo.push(q); if (r() < 0.85) B.cosa(r() < 0.6 ? 'pino' : 'albero', q[0] + tra(r, -1.5, 1.5), q[1] + tra(r, -1.5, 1.5), { k: Math.floor(r() * 2), s: tra(r, 0.8, 1.15) }); }
          else { if (pezzo.length > 1) B.muro(pezzo, 'invisibile'); pezzo = []; }
        }
        if (pezzo.length > 1) B.muro(pezzo, 'invisibile');
        for (const Rs of M.strade) { if (!Rs.Ln.p.some(q => q[0] > bb[0] && q[0] < bb[2] && q[1] > bb[1] && q[1] < bb[3])) continue;
          for (const lato of [-1, 1]) { const d = lato * (Rs.larg / 2 + 12), q = scosta(Rs.Ln, d); let pz = [];
            for (let i = 0; i < q.length; i += 2) { const p = q[i], ok = dentro(p[0], p[1], bosco) && B.libero([p[0], p[1], 6], 1);
              if (ok) { pz.push(p); if (r() < 0.55) B.cosa(r() < 0.65 ? 'pino' : 'albero', p[0] + Math.sin(Rs.Ln.h[i]) * lato * tra(r, 0.5, 3), p[1] - Math.cos(Rs.Ln.h[i]) * lato * tra(r, 0.5, 3), { k: Math.floor(r() * 2), s: tra(r, 0.8, 1.2) }); }
              else { if (pz.length > 1) B.muro(pz, 'invisibile'); pz = []; } }
            if (pz.length > 1) B.muro(pz, 'invisibile'); } }
      }
      for (let i = 0; i < 2600; i++) {
        const x = tra(r, 120, 1960), y = tra(r, 100, 1950);
        if (!terra(x, y) || !B.libero([x, y, 4.5], 1 | 2 | 4 | 8 | 16)) continue;
        if (ISOLA.boschi.some(b => dentro(x, y, b))) continue;
        if (x > 830 && x < 1390 && y > 790 && y < 1330) continue;
        if (B.M.luoghi.some(l => (l.nome === 'IL PORTO' || l.nome === 'ZONA INDUSTRIALE' || l.nome === "L'AEROPORTO" || l.nome === 'IL BORGO VECCHIO') && dentro(x, y, l.p))) continue;
        const qq = quota(x, y);
        B.cosa(qq > 0.35 ? 'pino' : y > 1600 && r() < 0.6 ? 'palma' : 'albero', x, y, { k: Math.floor(r() * (qq > 0.35 ? 2 : 4)), s: tra(r, 0.75, 1.2) });
      }
      for (let i = 0; i < 260; i++) { const x = tra(r, 560, 1500), y = tra(r, 140, 640), qq = quota(x, y); if (qq < 0.45 || !terra(x, y) || !B.libero([x, y, 3], 1 | 2 | 8)) continue; if (ISOLA.boschi.some(b => dentro(x, y, b))) continue; B.cosa('masso', x, y, { k: Math.floor(r() * 3), a: r() * 6 }); }
    }

    // ======================================================================
    // ARREDO DELLE STRADE (dopo gli incroci): lampioni, alberi dei viali, panchine, idranti, semafori
    // ======================================================================
    B.dopo(() => {
      const r = rng(121);
      // LA BASE: il nostro garage. Un capannone scuro con la serranda sulla strada, il più vicino possibile alla partenza: ci si ferma davanti e si entra.
      {
        const P0 = [1110, 1250], LB = 16, DB = 12; let best = null;
        for (const Rs of M.strade) { if (!Rs.marc || Rs.fondo === 'pave' || (Rs.tipo !== 'viale' && Rs.tipo !== 'strada')) continue;
          for (const [a, b] of B.liberi(Rs)) for (let s = a + 12; s < b - 12; s += 6) { const q = puntoA(Rs.Ln, s); if (Math.abs(Math.sin(2 * q.h)) > 0.05) continue;   // solo lungo le strade dritte, nord-sud o est-ovest
            for (const lato of [-1, 1]) { const nx = -Math.sin(q.h) * lato, ny = Math.cos(q.h) * lato, d = Rs.hw + Rs.marc + 0.5 + DB / 2, cx = q.x + nx * d, cy = q.y + ny * d, dist = Math.hypot(cx - P0[0], cy - P0[1]);
              if ((best && dist >= best.dist) || !B.libero(rett(cx, cy, LB + 3, DB + 2, q.h), 1 | 2 | 8 | 16)) continue; best = { dist, Rs, q, nx, ny, cx, cy }; } } }
        if (best) { const { Rs, q, nx, ny, cx, cy } = best, ex = -nx, ey = -ny, f = rett(cx, cy, LB, DB, q.h);   // (ex, ey): dalla base verso la strada
          const px = cx + ex * DB / 2, py = cy + ey * DB / 2, fondo = Rs.marc + 0.7, zx = px + ex * fondo / 2, zy = py + ey * fondo / 2, piazz = rett(zx, zy, 8.4, fondo + 0.4, q.h);   // la serranda, e il piazzale che va dal muro all'asfalto
          B.edificio(f, 6.5, { muro: '#2b2e36', fin: 'nessuna', coltetto: '#20232a', nudo: true, bordo: '#ffd23f' });
          B.poli(piazz, 'asfaltoV', 6.4); B.occPoli(piazz, 2 | 8);
          B.segno(7.2, scatola(piazz, 1), g => { g.strokeStyle = '#ffd23f'; g.lineWidth = 0.24; g.beginPath(); piazz.forEach((v, i) => i ? g.lineTo(v[0], v[1]) : g.moveTo(v[0], v[1])); g.closePath(); g.stroke();
            g.save(); g.translate(zx, zy); g.rotate(Math.atan2(nx, -ny)); g.scale(0.1, 0.1); g.font = '800 15px system-ui, -apple-system, "Segoe UI", Roboto, Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#ffd23f'; g.fillText('GARAGE', 0, 1); g.restore(); });
          M.base = { x: px, y: py, nx: ex, ny: ey, tx: Math.cos(q.h), ty: Math.sin(q.h), zona: [zx, zy], esce: Math.atan2(ey, ex), larg: 5.4, alto: 3.7, poli: f, alt: 6.5, cx, cy, lato: Math.min(LB, DB) - 1.5,
            fuori: [zx + ex * (fondo / 2 + Rs.hw * 0.5), zy + ey * (fondo / 2 + Rs.hw * 0.5), Math.atan2(ex, -ey)] };   // dove ci si ritrova uscendo: in strada, nella corsia davanti alla base
          B.luogo('LA BASE', rett(cx + ex * 5, cy + ey * 5, LB + 8, DB + 16, q.h), { liv: 2 });
          B.partenzaIn('LA BASE', zx + ex * (fondo / 2 + Rs.hw * 0.5), zy + ey * (fondo / 2 + Rs.hw * 0.5), Math.atan2(ny, nx)); }
      }
      // il borgo: lanterne lungo i vicoli, a ridosso dei muri, una di qua e una di là
      for (const Rs of M.strade) { if (Rs.tipo !== 'vicolo') continue; let k = 0;
        for (let s = 7; s < Rs.Ln.L - 5; s += 18) { const q = puntoA(Rs.Ln, s), lato = (k++ % 2) ? 1 : -1, d = lato * (Rs.hw - 0.35), x = q.x - Math.sin(q.h) * d, y = q.y + Math.cos(q.h) * d; if (B.libero([x, y, 0.3], 2 | 8)) B.cosa('lanterna', x, y, { a: q.h }); } }
      // la campagna: steccati di legno attorno all'aia e lungo i campi (dove non passano strade); si sfondano
      { const steccato = (p0, p1) => { const L = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]), n = Math.floor(L / 2.08), a = Math.atan2(p1[1] - p0[1], p1[0] - p0[0]);
          for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, x = p0[0] + (p1[0] - p0[0]) * t, y = p0[1] + (p1[1] - p0[1]) * t; if (B.libero([x, y, 1.0], 1 | 2 | 16) && !terraNo(x, y)) B.cosa('steccato', x, y, { a }); } };
        const terraNo = (x, y) => !dentro(x, y, COSTA), giro = (f, salta) => f.forEach((a, i) => { if (!(salta || []).includes(i)) steccato(a, f[(i + 1) % f.length]); });
        giro(rett(800, 1080, 47, 37, 0.05)); giro([[338, 1156], [652, 1148], [642, 1234], [343, 1240]]); giro([[778, 1138], [828, 1138], [828, 1292], [762, 1302], [768, 1220]]);
        steccato([666, 1012], [662, 1196]); steccato([760, 1012], [750, 1196]); }
      // i negozi al piano terra dei palazzi, con la loro roba sul marciapiede (prima del resto dell'arredo, che così le gira attorno)
      B.botteghe(rng(733));
      // il borgo: davanti alle case, sull'orlo di pietra dei vicoli (fuori dalla carreggiata), vasi, sedie, biciclette appoggiate al muro, qualche botte
      { const rb = rng(911); for (const e of M.edifici) { const P = e.parti[0]; if (!P || P.st.fin !== 'persiane' || P.z0 > 0.1) continue;
          for (const l of P.lati) { if (l.L < 4 || l.neg) continue; const vs = B.versoStrada((l.ax + l.bx) / 2 + l.nx * 0.5, (l.ay + l.by) / 2 + l.ny * 0.5, l.nx, l.ny), lib = vs[1] + 0.5; if (lib > 7 || lib < 0.8) continue;
            const tx = (l.bx - l.ax) / l.L, ty = (l.by - l.ay) / l.L, ang = Math.atan2(ty, tx);
            for (let u = 0.7 + rb() * 1.5; u < l.L - 0.6; u += 1.7 + rb() * 2.8) { const k = rb(), t = k < 0.4 ? 'vaso' : k < 0.54 ? 'sedia' : k < 0.64 ? 'bici' : k < 0.72 ? 'cassaFrutta' : k < 0.78 ? 'botte' : k < 0.86 ? 'fiori' : null; if (!t) continue;
              const rg = t === 'bici' ? 0.32 : Math.max(0.2, MAPPA.COSE[t].r || 0.25), o = Math.min(0.46, lib - rg - 0.06); if (o < 0.24) continue; const x = l.ax + tx * u + l.nx * o, y = l.ay + ty * u + l.ny * o;
              if (B.occ(x, y) & (2 | 8)) continue; B.cosa(t, x, y, { a: t === 'sedia' ? Math.atan2(l.ny, l.nx) : ang + (t === 'bici' ? 0.12 : 0), k: Math.floor(rb() * 2) }); } } } }
      for (const Rs of M.strade) {
        if (!Rs.marc || Rs.fondo === 'pave') continue;
        const liberi = B.liberi(Rs), passoL = Rs.tipo === 'viale' ? 26 : 30;
        for (const [a, b] of liberi) {
          if (b - a < 8) continue;
          for (const lato of [-1, 1]) {
            for (let s = a + 4 + (lato > 0 ? passoL / 2 : 0); s < b - 3; s += passoL) {
              const q = puntoA(Rs.Ln, s), d = lato * (Rs.hw + 0.6), x = q.x - Math.sin(q.h) * d, y = q.y + Math.cos(q.h) * d;
              if (B.occ(x, y) & 2) continue;
              B.cosa('lampione', x, y, { a: q.h - lato * PI / 2 });
            }
            if (Rs.alberi && Rs.marc >= 2.8) for (let s = a + 8; s < b - 6; s += Rs.alberi) {
              const q = puntoA(Rs.Ln, s), d = lato * (Rs.hw + Rs.marc * 0.5), x = q.x - Math.sin(q.h) * d, y = q.y + Math.cos(q.h) * d;
              if (B.occ(x, y) & 2) continue; B.cosa('albero', x, y, { k: 2, s: 0.8, raggio: 1.8 }); }
            for (let s = a + 10; s < b - 10; s += 17) { const k = r(); if (k > 0.35) continue;
              const q = puntoA(Rs.Ln, s), d = lato * (Rs.hw + Rs.marc - 0.6), x = q.x - Math.sin(q.h) * d, y = q.y + Math.cos(q.h) * d; if (!B.libero([x, y, 0.8], 2 | 8)) continue;
              B.cosa(k < 0.12 ? 'panchina' : k < 0.22 ? 'cestino' : k < 0.28 ? 'idrante' : k < 0.32 ? (Rs.marc >= 2.4 ? 'cassonetto' : 'bidone') : 'cassaFrutta', x, y, { a: q.h }); }
          }
        }
      }
      // altre cose da marciapiede: biciclette, cassette della posta, vasi e fioriere; e sui marciapiedi larghi i tavolini dei bar
      for (const Rs of M.strade) { if (!Rs.marc || Rs.marc < 2.2 || Rs.fondo === 'pave') continue;
        for (const [a, b] of B.liberi(Rs)) { if (b - a < 14) continue;
          for (const lato of [-1, 1]) {
            for (let s = a + 7 + r() * 6; s < b - 7; s += 11 + r() * 8) { const k = r(); if (k > 0.5) continue;
              const q = puntoA(Rs.Ln, s), d = lato * (Rs.hw + Rs.marc - 0.55), x = q.x - Math.sin(q.h) * d, y = q.y + Math.cos(q.h) * d; if (!B.libero([x, y, 0.9], 2 | 8)) continue;
              B.cosa(k < 0.14 ? 'bici' : k < 0.22 ? 'posta' : k < 0.36 ? 'vaso' : 'fioriera', x, y, { a: q.h + (k < 0.14 ? 0.25 : 0) }); }
            if (Rs.marc >= 3) for (let s = a + 12 + r() * 20; s < b - 12; s += 38 + r() * 30) { if (r() > 0.45) continue;   // un bar: tre tavolini in fila, con le sedie
              for (let t = 0; t < 3; t++) { const q = puntoA(Rs.Ln, s + t * 2.3), d = lato * (Rs.hw + Rs.marc - 1.25), x = q.x - Math.sin(q.h) * d, y = q.y + Math.cos(q.h) * d; if (!B.libero([x, y, 0.7], 2 | 8)) continue;
                B.cosa('tavolino', x, y, { a: q.h }); for (const sg of [-1, 1]) B.cosa('sedia', x + Math.cos(q.h) * 0.8 * sg, y + Math.sin(q.h) * 0.8 * sg, { a: q.h + (sg > 0 ? PI : 0) }); } }
          } } }
      // le auto in sosta lungo i marciapiedi delle strade larghe (nel verso di marcia)
      for (const Rs of M.strade) { if (!Rs.marc || Rs.hw < 5.4 || Rs.fondo === 'pave') continue;
        for (const [a, b] of B.liberi(Rs)) { if (b - a < 40) continue;
          for (const lato of [-1, 1]) for (let s = a + 14 + r() * 6; s < b - 14; s += 5.6) { if (r() > 0.3) { if (r() < 0.3) s += 12; continue; }
            const q = puntoA(Rs.Ln, s), d = lato * (Rs.hw - 1.05), x = q.x - Math.sin(q.h) * d, y = q.y + Math.cos(q.h) * d; if (!B.libero([x, y, 1.2], 2 | 8)) continue;
            if (M.strade.some(Q => { if (Q === Rs) return false; const p = Q.Ln.p, n = p.length, m = Q.hw + 0.6; for (let i = 0; i < (Q.chiusa ? n : n - 1); i++) { const u = p[i], v = p[(i + 1) % n]; if (B.distSeg(x, y, u[0], u[1], v[0], v[1]) < m) return true; } return false; })) { r(); r(); continue; }   // non nella carreggiata di un'altra strada (dove due strade si affiancano prima di unirsi, come al porto); i due numeri a caso si consumano lo stesso, così il resto della mappa non cambia
            B.cosa('auto', x, y, { a: q.h + (lato < 0 ? PI : 0) + (r() - 0.5) * 0.06, k: Math.floor(r() * 72) }); } } }
      // le barche in mare, tutt'intorno all'isola: stanno oltre il muro che chiude la costa, fanno solo scena
      { const r = rng(207), n = COSTA.length, COLH = ['#f4f1ea', '#f4f1ea', '#e9e4d6', '#d8443c', '#2f6fb8', '#2f7d5a'];
        for (let i = 0; i < n; i += Math.max(5, Math.floor(n / 52))) { if (r() < 0.2) continue; const a = COSTA[(i - 2 + n) % n], b = COSTA[(i + 2) % n], h = Math.atan2(b[1] - a[1], b[0] - a[0]), d = 22 + r() * 50, x = COSTA[i][0] + Math.sin(h) * d, y = COSTA[i][1] - Math.cos(h) * d;
          if (dentro(x, y, COSTA) || COSTA.some(q => Math.hypot(q[0] - x, q[1] - y) < 16) || B.occ(x, y) || M.luoghi.some(l => dentro(x, y, l.p))) continue;   // solo in acqua aperta
          const L = 5 + r() * 7, W = L * 0.34, rot = h + (r() - 0.5) * 1.6, c = Math.cos(rot), s = Math.sin(rot), P = (u, v) => [x + c * u - s * v, y + s * u + c * v];
          const sc = B.edificio([P(-L / 2, -W / 2), P(L * 0.2, -W / 2), P(L / 2, 0), P(L * 0.2, W / 2), P(-L / 2, W / 2)], 0.9, { muro: pick(r, COLH), fin: 'nessuna', coltetto: '#d9c9a4', nudo: true, senzaBordo: true }, { senzaMuri: true });
          if (L > 8) B.parte(sc, [P(-L * 0.3, -W * 0.3), P(L * 0.05, -W * 0.3), P(L * 0.05, W * 0.3), P(-L * 0.3, W * 0.3)], 0.9, 2.1, { muro: '#f4f1ea', fin: 'nessuna', coltetto: '#e9e4d6', nudo: true, senzaBordo: true });
          else if (r() < 0.6) B.parte(sc, [P(0, -0.08), P(0.16, -0.08), P(0.16, 0.08), P(0, 0.08)], 0.9, 0.9 + L * 0.9, { muro: '#c9c2b0', fin: 'nessuna', nudo: true, senzaBordo: true }); } }
      // le pensiline delle fermate dell'autobus, e qualche edicola
      for (const Rs of M.strade) { if (!Rs.marc || Rs.marc < 2.8 || Rs.fondo === 'pave' || (Rs.tipo !== 'viale' && Rs.tipo !== 'strada')) continue;
        for (const [a, b] of B.liberi(Rs)) { if (b - a < 50) continue;
          for (const lato of [-1, 1]) for (let s = a + 22 + r() * 30; s < b - 22; s += 110 + r() * 70) {
            const q = puntoA(Rs.Ln, s), d = lato * (Rs.hw + Rs.marc - 0.95), x = q.x - Math.sin(q.h) * d, y = q.y + Math.cos(q.h) * d, ed = Rs.tipo !== 'viale' && r() < 0.45, f = rett(x, y, ed ? 2.2 : 3.8, ed ? 1.7 : 1.3, q.h);
            if (!B.libero(f, 2 | 8 | 16)) continue;
            if (ed) B.edificio(f, 2.6, { muro: '#2f6b4a', fin: 'nessuna', coltegole: '#24543a', pendenza: 0.5, nudo: true }, { tetto: 'falde' });
            else B.edificio(f, 2.5, { muro: '#aebdc9', fin: 'nessuna', coltetto: '#3c4048', nudo: true, senzaBordo: true }); } } }
      // i cartelli di stop agli incroci senza semaforo
      for (const X of M.incroci) { if ((X.urb && X.r >= 6) || (X.a.tipo === 'vicolo' && X.b.tipo === 'vicolo')) continue; for (const k of [0, 2]) { const ang = PI / 4 + k * PI / 2, x = X.x + Math.cos(ang) * (X.r + 1.4), y = X.y + Math.sin(ang) * (X.r + 1.4); if (B.occ(x, y) & 2) continue; B.cosa('stop', x, y, { a: ang + PI }); } }
      for (const X of M.incroci) { if (!X.urb || X.r < 6 || X.a.tipo === 'rotonda' || X.b.tipo === 'rotonda') continue;   // (in rotonda niente semafori: si dà la precedenza a chi gira)
        for (let k = 0; k < 4; k++) { const ang = PI / 4 + k * PI / 2, x = X.x + Math.cos(ang) * (X.r + 1.2), y = X.y + Math.sin(ang) * (X.r + 1.2); if (B.occ(x, y) & 2) continue; B.cosa('semaforo', x, y, { a: ang + PI }); } }
    });

    M.partenza = { x: 1110, y: 1250, a: -PI / 2 };
    B.partenzaIn('LA PIAZZA', 1110, 1230, -PI / 2);
    B.partenzaIn('IL PORTO', 1640, 1420, 0);
    B.partenzaIn('IL MONTE', 1180, 780, -PI / 2);
    B.partenzaIn("L'AEROPORTO", 640, 940, -2.8);
    B.partenzaIn('IL CIRCUITO', ISOLA.anello.partenza.x, ISOLA.anello.partenza.y, 0);
    B.partenzaIn('IL LUNGOMARE', 900, 1724, PI);
    B.partenzaIn('IL BORGO', 1468, 1497, 1.0);
    B.partenzaIn('I GIARDINI', 600, 1398, PI);
    B.partenzaIn('LA ZONA INDUSTRIALE', 1610, 1010, 0);
  });
}
if (typeof module !== 'undefined') module.exports = creaIsola;
