// ===================== LA FISICA DELLE COSE =====================
// Chi gioca urta muri, pali, oggetti e altre auto; qui si decide che cosa succede a ciascuno.
//  - I PALI (lampioni, semafori, cartelli): reggono le botte leggere e restano storti; oltre una certa velocità si spezzano al piede e CADONO
//    davvero: ruotano attorno al piede nella direzione dell'urto, sempre più in fretta (come un'asta che cade), picchiano a terra con un
//    rimbalzo e restano lì; se in quella direzione c'è un palazzo ci si appoggiano; il piede intanto viene trascinato via.
//  - GLI OGGETTI LEGGERI (coni, sedie, casse…): partono in volo con la gravità, ruzzolano, rimbalzano e si fermano su un fianco o capovolti.
//  - BARILI E BIDONI: si rovesciano e rotolano lontano.
//  - LE COSE PESANTI E LE AUTO: corpi rigidi. La spinta arriva nel punto dell'urto (quindi girano anche), poi strisciano frenate dall'attrito
//    (le auto molto di traverso, poco in avanti: hanno le ruote), urtano muri, pali e le altre cose, e non rimbalzano come palloni.
//  - In acqua si affonda, con lo spruzzo.
// Usa le variabili del gioco (M, car, G, fumo, scosse, time) e nuvola(), PD.suoni: si chiama solo a gioco avviato.
const FG = 13;   // gravità «da gioco» (m/s²): un po' più della vera, i voli durano il giusto
const inMovimento = [], cadenti = [], getti = [], VICF = [], VIC = [];
const ALT_PALI = { lampione: 7, semaforo: 5.05, cartello: 2.8, stop: 2.67, lanterna: 3.3 };

// ---------- forma, massa e carattere di ogni tipo di cosa ----------
const FORME = new Map();
function forma(o) {
  if (o.F) return o.F;
  const auto = o.t === 'auto', SA = auto ? MAPPA.AUTO_STILI[MAPPA.stileAuto(o.k || 0)] : null, chiave = auto ? 'auto' + MAPPA.stileAuto(o.k || 0) : o.t;   // ogni sagoma d'auto ha le sue misure
  let F = FORME.get(chiave);
  if (!F) {
    const C = o.C || MAPPA.COSE[o.t] || {}, O = MAPPA.modelli(), md = auto ? null : MAPPA.modelloDi(O, { t: o.t, k: 0 });
    const lx = auto ? SA.L : md && md.NX ? md.NX * 0.1 : 2 * (C.r || 0.3), ly = auto ? SA.W : md && md.NY ? md.NY * 0.1 : 2 * (C.r || 0.3), h = auto ? SA.H : md && md.NZ ? md.NZ * (md.passo || 1) * 0.1 : 1, m = (C.m || 30) * (auto ? SA.L * SA.W * SA.H / 11.7 : 1);
    const scatola = auto || ((C.come === 'spinge' || C.come === 'vola') && lx > 1.2 && lx > ly * 1.45),   // le cose lunghe (auto, new jersey, panchine, steccati…) sono rettangoli, le altre cerchi
      hl = auto ? SA.L / 2 - 0.08 : lx / 2, hw = auto ? SA.W / 2 : ly / 2, r = C.r || 0.3;
    F = { scatola, hl, hw, r, h, larg: Math.max(0.25, Math.min(lx, ly)), m, im: 1 / m, iI: 1 / (m * (scatola ? (hl * hl + hw * hw) / 3 : r * r / 2 + 0.03)), rag: scatola ? Math.hypot(hl, hw) : r, auto,
      e: auto ? 0.1 : m >= 150 ? 0.14 : m >= 35 ? 0.18 : 0.3,   // quanto rimbalza negli urti
      att: auto ? 8 : m >= 150 ? 8 : 5.5,             // quanto frena strisciando (m/s²)
      rotola: o.t === 'barile' || o.t === 'bidone', leggero: C.come === 'vola' || m < 35 };   // (l'auto «tipo» pesa 1100 kg: il furgone di più, l'utilitaria di meno)
    FORME.set(chiave, F);
  }
  return o.F = F;
}
function muovi(o) { if (!o.inMoto && o.cel !== undefined) { o.inMoto = true; if (o.vx === undefined) { o.vx = 0; o.vy = 0; } if (o.w === undefined) o.w = 0; inMovimento.push(o); } }
function rotto(o, p) { G.rotti += p; }
function edificioIn(x, y) { const en = M.en, CE = M.CE, l = M.grigliaEd[clamp(Math.floor(y / CE), 0, en - 1) * en + clamp(Math.floor(x / CE), 0, en - 1)]; if (!l) return null;
  for (const e of l) for (const P of e.parti) if (P.z0 < 0.5 && P.z1 > 2.5 && x >= P.bb[0] && x <= P.bb[2] && y >= P.bb[1] && y <= P.bb[3] && MAPPA.dentro(x, y, P.p)) return P; return null; }

// ---------- i contatti ----------
// Ritornano null oppure CT: la normale (nx, ny) va DALLA SECONDA figura VERSO LA PRIMA, prof è quanto si compenetrano, (px, py) il punto.
const CT = { nx: 0, ny: 0, prof: 0, px: 0, py: 0 };
function rettCerchio(cx, cy, a, hl, hw, x, y, r) {   // primo: rettangolo; secondo: cerchio
  const ca = Math.cos(a), sa = Math.sin(a), dx = x - cx, dy = y - cy, lx = dx * ca + dy * sa, ly = -dx * sa + dy * ca;
  const qx = clamp(lx, -hl, hl), qy = clamp(ly, -hw, hw), ex = lx - qx, ey = ly - qy, d = Math.hypot(ex, ey);
  if (d >= r) return null;
  if (d > 1e-4) { CT.nx = -(ex * ca - ey * sa) / d; CT.ny = -(ex * sa + ey * ca) / d; CT.prof = r - d; }
  else { const fx = hl - Math.abs(lx), fy = hw - Math.abs(ly);   // il centro del cerchio è dentro: si esce dal lato più vicino
    if (fx < fy) { const s = lx < 0 ? -1 : 1; CT.nx = -s * ca; CT.ny = -s * sa; CT.prof = r + fx; } else { const s = ly < 0 ? -1 : 1; CT.nx = s * sa; CT.ny = -s * ca; CT.prof = r + fy; } }
  CT.px = cx + ca * qx - sa * qy; CT.py = cy + sa * qx + ca * qy; return CT;
}
function rettRett(ax, ay, aa, ahl, ahw, bx, by, ba, bhl, bhw) {   // due rettangoli girati: assi separatori, poi il punto (la media degli spigoli dell'uno dentro l'altro)
  const ca = Math.cos(aa), sa = Math.sin(aa), cb = Math.cos(ba), sb = Math.sin(ba), dx = ax - bx, dy = ay - by; let best = 1e9, nx = 0, ny = 0;
  for (let k = 0; k < 4; k++) { const ux = k === 0 ? ca : k === 1 ? -sa : k === 2 ? cb : -sb, uy = k === 0 ? sa : k === 1 ? ca : k === 2 ? sb : cb;
    const ra = ahl * Math.abs(ca * ux + sa * uy) + ahw * Math.abs(-sa * ux + ca * uy), rb = bhl * Math.abs(cb * ux + sb * uy) + bhw * Math.abs(-sb * ux + cb * uy), dist = dx * ux + dy * uy, ov = ra + rb - Math.abs(dist);
    if (ov <= 0) return null; if (ov < best) { best = ov; const s = dist < 0 ? -1 : 1; nx = ux * s; ny = uy * s; } }
  let px = 0, py = 0, n = 0;
  for (let k = 0; k < 4; k++) { const sx = k & 1 ? 1 : -1, sy = k & 2 ? 1 : -1;
    let x = ax + ca * ahl * sx - sa * ahw * sy, y = ay + sa * ahl * sx + ca * ahw * sy, lx = (x - bx) * cb + (y - by) * sb, ly = -(x - bx) * sb + (y - by) * cb;
    if (Math.abs(lx) <= bhl + 0.03 && Math.abs(ly) <= bhw + 0.03) { px += x; py += y; n++; }
    x = bx + cb * bhl * sx - sb * bhw * sy; y = by + sb * bhl * sx + cb * bhw * sy; lx = (x - ax) * ca + (y - ay) * sa; ly = -(x - ax) * sa + (y - ay) * ca;
    if (Math.abs(lx) <= ahl + 0.03 && Math.abs(ly) <= ahw + 0.03) { px += x; py += y; n++; } }
  if (n) { px /= n; py /= n; } else { px = (ax + bx) / 2; py = (ay + by) / 2; }
  CT.nx = nx; CT.ny = ny; CT.prof = best; CT.px = px; CT.py = py; return CT;
}
function contattoCose(o, F, p, G2) {   // tra due cose della mappa: normale da p verso o
  if (F.scatola && G2.scatola) return rettRett(o.x, o.y, o.a || 0, F.hl, F.hw, p.x, p.y, p.a || 0, G2.hl, G2.hw);
  if (F.scatola) return rettCerchio(o.x, o.y, o.a || 0, F.hl, F.hw, p.x, p.y, G2.r);
  if (G2.scatola) { const c = rettCerchio(p.x, p.y, p.a || 0, G2.hl, G2.hw, o.x, o.y, F.r); if (c) { c.nx = -c.nx; c.ny = -c.ny; } return c; }
  const dx = o.x - p.x, dy = o.y - p.y, d = Math.hypot(dx, dy), rr = F.r + G2.r; if (d >= rr) return null;
  const nx = d > 1e-4 ? dx / d : 1, ny = d > 1e-4 ? dy / d : 0; CT.nx = nx; CT.ny = ny; CT.prof = rr - d; CT.px = p.x + nx * G2.r; CT.py = p.y + ny * G2.r; return CT;
}
// Lo scambio di spinta tra due corpi nel punto (px, py); la normale va da B verso A. Ogni corpo: { x, y, vx, vy, w } più la massa e l'inerzia
// «al contrario» (im, iI: zero vuol dire che non si sposta). e: rimbalzo; mu: attrito di striscio. Ritorna la velocità con cui si venivano incontro.
const SC = { j: 0 }, FERMO = { x: 0, y: 0, vx: 0, vy: 0, w: 0 };
function scambio(A, aim, aiI, B, bim, biI, px, py, nx, ny, e, mu) {
  const rax = px - A.x, ray = py - A.y, rbx = px - B.x, rby = py - B.y;
  const rvx = (A.vx - A.w * ray) - (B.vx - B.w * rby), rvy = (A.vy + A.w * rax) - (B.vy + B.w * rbx), vn = rvx * nx + rvy * ny; SC.j = 0;
  if (vn >= 0) return 0;
  const ran = rax * ny - ray * nx, rbn = rbx * ny - rby * nx, j = -(1 + e) * vn / (aim + bim + ran * ran * aiI + rbn * rbn * biI);
  A.vx += j * nx * aim; A.vy += j * ny * aim; A.w += j * ran * aiI; B.vx -= j * nx * bim; B.vy -= j * ny * bim; B.w -= j * rbn * biI;
  const tx = -ny, ty = nx, vt = rvx * tx + rvy * ty, rat = rax * ty - ray * tx, rbt = rbx * ty - rby * tx, jt = clamp(-vt / (aim + bim + rat * rat * aiI + rbt * rbt * biI), -mu * j, mu * j);
  A.vx += jt * tx * aim; A.vy += jt * ty * aim; A.w += jt * rat * aiI; B.vx -= jt * tx * bim; B.vy -= jt * ty * bim; B.w -= jt * rbt * biI;
  SC.j = j; return -vn;
}

// ---------- che cosa succede alle cose ----------
function lancia(o, vx, vy, su) {   // un oggetto leggero parte in volo: velocità, spinta verso l'alto, e via a ruzzolare
  const F = forma(o), sp = Math.hypot(vx, vy);
  o.vx = vx; o.vy = vy; o.vz = su * (0.8 + Math.random() * 0.4); o.z = Math.max(o.z || 0, 0.03); o.rib = o.rib || 0; o.ribT = null; o.rot = false;
  o.ribA = Math.atan2(vy, vx) + (Math.random() - 0.5) * 0.8; o.ribW = clamp(sp / Math.max(0.5, F.h) * 0.9, 2.5, 12) * (0.45 + Math.random() * 0.65) * (Math.random() < 0.85 ? 1 : -1);   // ognuno ruzzola a modo suo
  o.w = (Math.random() - 0.5) * 7; muovi(o);
}
function rovescia(o) {   // barili e bidoni: giù su un fianco, di traverso alla corsa, e poi rotolano
  if (o.rot) return; o.rot = true; o.rib = o.rib || 0; o.ribT = Math.PI / 2; o.ribW = 0; o.psi = o.psi || 0;
  o.ribA = Math.atan2(o.vy, o.vx) + (Math.random() < 0.5 ? 1 : -1) * Math.PI / 2;
}
function scintille(x, y, z, n, col) { for (let q = 0; q < n; q++) { nuvola(x, y, (Math.random() - 0.5) * 7, (Math.random() - 0.5) * 7, col || (q % 2 ? '#ffe27a' : '#fff6d0'), 2.2, 0.3 + Math.random() * 0.35, 0.2, 0.09 + Math.random() * 0.06); const p = fumo[fumo.length - 1]; p.z = z; p.vz = 2 + Math.random() * 5; } }
function spruzzo(x, y, forza) { for (let q = 0; q < 10 + forza * 8; q++) { nuvola(x + (Math.random() - 0.5) * forza, y + (Math.random() - 0.5) * forza, (Math.random() - 0.5) * 4 * forza, (Math.random() - 0.5) * 4 * forza, q % 3 ? '#e8f6ff' : '#bfe3f7', 1.3, 0.5 + Math.random() * 0.5, 1.4, 0.25 + Math.random() * 0.25); const p = fumo[fumo.length - 1]; p.z = 0.2; p.vz = (3 + Math.random() * 5) * Math.sqrt(forza); } }
function abbatti(o, vx, vy, px, py) {   // un palo si spezza al piede e cade; (vx, vy): la velocità di chi l'ha preso, (px, py): dove
  const sp = Math.hypot(vx, vy) || 1, F = forma(o), L = ALT_PALI[o.t] || 3, leggero = F.m < 60;
  // cade nel verso di chi l'ha preso; preso di striscio va un po' di lato, dalla parte opposta al punto dell'urto
  let lat = ((o.x - px) * -vy + (o.y - py) * vx) / sp; if (Math.abs(lat) < 0.12) lat = Math.random() < 0.5 ? -0.25 : 0.25;   // preso proprio in pieno: da una parte a caso
  let dir = Math.atan2(vy, vx) + clamp(lat * 1.4, -0.7, 0.7) + (Math.random() - 0.5) * 0.25;
  // se da quella parte c'è un palazzo vicino, ci si appoggia contro invece di stendersi
  let max = Math.PI / 2; const dc = Math.cos(dir), ds = Math.sin(dir);
  for (let d = 0.7; d <= L; d += 0.5) { if (edificioIn(o.x + dc * d, o.y + ds * d)) { max = Math.asin(Math.min(1, d / L)); break; } }
  const r0 = dir - (o.a || 0), scatto = o.t === 'lampione' ? Math.PI : o.t === 'semaforo' ? Math.PI / 2 : Math.PI, sfas = o.t === 'lampione' ? Math.PI / 2 : 0;   // a terra si gira di piatto: il braccio (o il cartello) non resta piantato nell'asfalto
  o.giu = true; o.giuA = dir; o.pende = null;
  // il piede parte in avanti e di lato (fuori dalla strada di chi l'ha preso); om è la spinta iniziale, poi la gravità fa cadere il palo sempre più in fretta
  o.cade = { dir, th: 0.04, om: clamp(0.3 + sp * (leggero ? 0.2 : 0.07), 0.6, leggero ? 5 : 2.4), max, L, n: 0, fermo: false, r0, r1: Math.round((r0 - sfas) / scatto) * scatto + sfas,
    vx: max < 1.5 ? 0 : vx * (leggero ? 0.55 : 0.3) - vy / sp * Math.sign(lat) * clamp(sp * 0.2, 2.5, 7), vy: max < 1.5 ? 0 : vy * (leggero ? 0.55 : 0.3) + vx / sp * Math.sign(lat) * clamp(sp * 0.2, 2.5, 7), spin: max < 1.5 ? 0 : clamp(lat, -1, 1) * (leggero ? 2.6 : 0.9) * Math.min(1, sp / 12) };
  cadenti.push(o);
  if (!leggero) { scintille(o.x, o.y, 0.3, 9); if (o.t === 'lampione' || o.t === 'semaforo') scintille(o.x + dc * 0.5, o.y + ds * 0.5, L - 0.4, 6); }
}
function rompi(o, vx, vy) {   // idranti e cassette della posta: saltano via; l'idrante lascia il getto d'acqua
  o.come = 'vola'; lancia(o, vx * 0.55 + (Math.random() - 0.5) * 3, vy * 0.55 + (Math.random() - 0.5) * 3, 4.5);
  if (o.t === 'idrante') { getti.push({ x: o.x, y: o.y, t: 0, dura: 9 }); spruzzo(o.x, o.y, 0.7); }
  else for (let q = 0; q < 9; q++) { nuvola(o.x, o.y, vx * 0.5 + (Math.random() - 0.5) * 5, vy * 0.5 + (Math.random() - 0.5) * 5, '#f6f3ea', 2.2, 0.8 + Math.random() * 0.6, 0.1, 0.11); const p = fumo[fumo.length - 1]; p.z = 0.9; p.vz = 2 + Math.random() * 4; }   // le lettere
}
function affonda(o) { spruzzo(o.x, o.y, o.t === 'auto' ? 1.6 : 0.8); PD.suoni.tuffo && PD.suoni.tuffo(o.t === 'auto'); const k = M.cose.indexOf(o); if (k >= 0) M.cose.splice(k, 1); o.inMoto = false; o.come = 'nessuno'; MAPPA.rifaiGrigliaCose(M); if (o.t === 'auto') rotto(o, 10); }

// ---------- chi gioca contro i muri e le cose ----------
function contatto(px, py, nx, ny, prof, molla) {   // l'auto esce dall'ostacolo, perde la velocità verso di lui, striscia e ruota un po'
  car.x += nx * prof; car.y += ny * prof;
  const rx = px - car.x, ry = py - car.y, vn = (car.vx - car.w * ry) * nx + (car.vy + car.w * rx) * ny;
  if (vn >= 0) return 0;
  const k2 = 2.4, rn = rx * ny - ry * nx, j = -(1 + molla) * vn / (1 + rn * rn / k2), dw = j * rn / k2 * 0.6;
  car.vx += j * nx; car.vy += j * ny; car.w += dw; if (-vn > 3) car.scossa = Math.min(0.6, (car.scossa || 0) + Math.abs(dw) * 0.3);   // una botta vera fa girare l'auto per un momento
  const tx = -ny, ty = nx, vt = car.vx * tx + car.vy * ty, jt = clamp(-vt * 0.22, -0.3 * j, 0.3 * j); car.vx += jt * tx; car.vy += jt * ty;
  return -vn;
}
const ORLO = [[1, 1], [1, -1], [-1, 1], [-1, -1], [1, 0], [-1, 0], [0, 1], [0, -1], [0.5, 1], [0.5, -1], [-0.5, 1], [-0.5, -1]];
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
    const v = contatto(bx, by, bnx, bny, peggio, 0.16); if (v > colpo) { colpo = v; cx = bx; cy = by; }
  }
  // le cose della mappa
  const cim = 1 / (P.massa || 1300), ciI = cim / 2.4 * 0.6;
  MAPPA.coseVicine(M, car.x, car.y, 5.2, VIC);
  for (const o of VIC) {
    if (o.come === 'nessuno' || o.giu || o.z > 1.1) continue;
    const F = forma(o), c = F.scatola ? rettRett(car.x, car.y, car.a, P.mezzaL, P.mezzaW, o.x, o.y, o.a || 0, F.hl, F.hw) : rettCerchio(car.x, car.y, car.a, P.mezzaL, P.mezzaW, o.x, o.y, F.r);
    if (!c) continue;
    const nx = c.nx, ny = c.ny, px = c.px, py = c.py, prof = c.prof, rx = px - car.x, ry = py - car.y;
    const vn = -(((car.vx - car.w * ry) - (o.vx || 0)) * nx + ((car.vy + car.w * rx) - (o.vy || 0)) * ny);   // con che velocità si vengono incontro
    if (o.come === 'vola') {   // leggeri: volano via, l'auto quasi non se ne accorge
      if (!(o.z > 0.05) && vn > 0.5) {   // schizza di lato e in alto, più piano dell'auto: così l'auto gli passa sotto invece di portarselo davanti
        const ca = Math.cos(car.a), sa = Math.sin(car.a), ly = -(o.x - car.x) * sa + (o.y - car.y) * ca, lato = Math.abs(ly) > 0.25 ? Math.sign(ly) : (Math.random() < 0.5 ? -1 : 1), sp = car.sp;
        const av = (0.5 + Math.random() * 0.3) * (F.m > 20 ? 0.75 : 1), fuori = (0.2 + Math.random() * 0.22) * sp + 1.5;
        lancia(o, car.vx * av - sa * lato * fuori + (Math.random() - 0.5) * 2, car.vy * av + ca * lato * fuori + (Math.random() - 0.5) * 2, clamp(2.2 + sp * 0.22, 2.5, 8.5) * (F.m > 20 ? 0.75 : 1));
        const perde = Math.min(0.04, F.m * cim * 1.2); car.vx *= 1 - perde; car.vy *= 1 - perde; if (!o.toccata) { rotto(o, 1); o.toccata = true; } PD.suoni.cono(); }
      continue;
    }
    if (o.come === 'abbatti') {
      const alto = o.C && o.C.alto, soglia = alto ? (F.m >= 60 ? 4.2 : 2.2) : 3.2;
      if (vn > soglia) {
        FERMO.x = o.x; FERMO.y = o.y; FERMO.vx = 0; FERMO.vy = 0; FERMO.w = 0; const w0 = car.w; scambio(car, cim, ciI, FERMO, F.im, 0, px, py, nx, ny, 0.1, 0.15); car.scossa = Math.min(0.5, (car.scossa || 0) + Math.abs(car.w - w0) * 0.3);
        if (alto) { abbatti(o, car.vx, car.vy, px, py); rotto(o, 3); scosse = Math.max(scosse, F.m >= 60 ? 0.12 : 0.05); PD.suoni.botta(F.m >= 60 ? 3 : 1.2); }
        else { rompi(o, car.vx, car.vy); rotto(o, 3); PD.suoni.botta(2); }
        continue;
      }
      if (alto && vn > 1.6 && !o.pende) o.pende = [Math.atan2(-ny, -nx), 0.05 + Math.min(0.14, vn * 0.03)];   // non si spezza, ma resta storto
    }
    if (o.come === 'spinge') {
      const fermoAlMuro = o.muroT !== undefined && time - o.muroT < 0.06 && nx * o.muroNx + ny * o.muroNy > 0.5;   // schiacciata contro un muro non può più cedere
      const oim = fermoAlMuro ? 0 : F.im, oiI = fermoAlMuro ? 0 : F.iI, tot = cim + oim;
      car.x += nx * prof * cim / tot; car.y += ny * prof * cim / tot; o.x -= nx * prof * oim / tot; o.y -= ny * prof * oim / tot;
      if (o.vx === undefined) { o.vx = 0; o.vy = 0; } if (o.w === undefined) o.w = 0;
      const ovx = o.vx, ovy = o.vy, ow = o.w, w0 = car.w, v = scambio(car, cim, ciI, o, oim, oiI, px, py, nx, ny, F.e, 0.3);
      if (v > 0) { const dv = SC.j * oim;   // di quanto è cambiata la velocità della cosa
        if (o.T && dv < 1.3) { o.vx = ovx; o.vy = ovy; o.w = ow; }   // un'auto del traffico appena sfiorata: resta in carreggiata
        else if (dv > 0.25 || o.inMoto) { muovi(o); if (dv > 1.5 && !o.toccata) { rotto(o, F.auto ? 5 : 2); o.toccata = true; } if (F.rotola && dv > 3) rovescia(o); if (F.auto && dv > 2) o.danno = (o.danno || 0) + dv; }
        car.scossa = Math.min(0.6, (car.scossa || 0) + Math.abs(car.w - w0) * 0.35);
        // spinta a lungo, una cosa non resta incollata al muso: dopo un attimo scivola via di lato (dalla parte in cui già pende) e gira
        o.spDur = time - (o.spT || -9) < 0.12 ? (o.spDur || 0) + (time - o.spT) : 0; o.spT = time;
        if (o.spDur > 0.18 && !fermoAlMuro && car.sp > 3) { const ca = Math.cos(car.a), sa = Math.sin(car.a), ly = -(o.x - car.x) * sa + (o.y - car.y) * ca, lato = Math.abs(ly) > 0.08 ? Math.sign(ly) : ((o.id || 0) & 1 ? 1 : -1), acc = Math.min(22, 5 + 16 * o.spDur) / 60;
          o.vx += -sa * lato * acc; o.vy += ca * lato * acc; o.w += lato * (F.auto ? 0.02 : 0.05); muovi(o); }
        if (v > 3.5) { PD.suoni.botta(Math.min(6, v * 0.45 * (F.auto ? 1 : 0.6))); if (F.auto && v > 6) { scosse = Math.max(scosse, 0.14); scintille(px, py, 0.6, 5); } } }
      continue;
    }
    const v = contatto(px, py, nx, ny, prof, 0.2); if (v > colpo) { colpo = v; cx = px; cy = py; }   // fisso (o palo che ha retto): ferma l'auto
  }
  if (colpo > 0.8) { car.colpo = Math.max(car.colpo || 0, colpo); car.colpoX = cx; car.colpoY = cy; }
}

// ---------- le cose in movimento ----------
function coseInMoto(dt) {
  for (let i = inMovimento.length - 1; i >= 0; i--) {
    const o = inMovimento[i], F = forma(o), inAria = o.z > 0 || o.vz > 0;
    if (inAria) {
      o.vz -= FG * dt; o.z += o.vz * dt; o.rib += (o.ribW || 0) * dt;
      if (o.z <= 0) { const giu = -o.vz;
        if (giu > 2.6) { o.z = 0.001; o.vz = giu * (F.m > 20 ? 0.26 : 0.4); o.vx *= 0.72; o.vy *= 0.72; o.ribW *= 0.6; o.w *= 0.6; if (giu > 4) nuvola(o.x, o.y, 0, 0, '#d8d2c4', 0.5, 0.4, 1.6, 0.25); }
        else { o.z = 0; o.vz = 0; const q = Math.PI / 2; let k = Math.round(o.rib / q); if (o.t === 'cono' && ((k % 4) + 4) % 4 === 2) k += o.ribW >= 0 ? 1 : -1;   // si posa sul lato più vicino (il cono non resta sulla punta)
          o.ribT = k * q; o.ribW = 0; } }
    } else {
      if (o.ribT !== undefined && o.ribT !== null && o.rib !== o.ribT) { const d = o.ribT - o.rib; if (Math.abs(d) <= 8 * dt) o.rib = o.ribT; else o.rib += Math.sign(d) * 8 * dt; }
      const v = Math.hypot(o.vx, o.vy);
      if (v > 0) {
        if (F.auto) {   // un'auto ha le ruote: di traverso stride e si ferma presto, in avanti scorre di più
          const ca = Math.cos(o.a), sa = Math.sin(o.a); let lon = o.vx * ca + o.vy * sa, lat = -o.vx * sa + o.vy * ca;
          const fl = 3.6 + Math.min(4.5, (o.danno || 0) * 0.45); lon -= clamp(lon, -fl * dt, fl * dt); lat -= clamp(lat, -11.5 * dt, 11.5 * dt); o.vx = ca * lon - sa * lat; o.vy = sa * lon + ca * lat;
          if (Math.abs(lat) > 3 && Math.random() < dt * 14) nuvola(o.x - ca * 1.3, o.y - sa * 1.3, 0, 0, '#e9e9ee', 0.4, 0.6, 2.2, 0.3);
        } else if (o.rot && o.rib === o.ribT) {   // un barile sdraiato rotola di traverso al suo asse (e striscia lungo l'asse)
          const ax = Math.cos(o.ribA), ay = Math.sin(o.ribA); let lungo = o.vx * ax + o.vy * ay, rot = -o.vx * ay + o.vy * ax;
          lungo -= clamp(lungo, -6 * dt, 6 * dt); const fr = (3 + 0.2 * Math.abs(rot)) * dt; rot -= clamp(rot, -fr, fr); o.vx = ax * lungo - ay * rot; o.vy = ay * lungo + ax * rot; o.psi = (o.psi || 0) + rot / Math.max(0.2, F.r) * dt;
        } else { const k = Math.max(0, v - F.att * dt) / v; o.vx *= k; o.vy *= k; }
      }
      o.w -= clamp(o.w, -(F.auto ? 3.5 : 5) * dt, (F.auto ? 3.5 : 5) * dt); o.w *= Math.max(0, 1 - 1.2 * dt);
    }
    o.x += o.vx * dt; o.y += o.vy * dt; const da = (o.w || 0) * dt; o.a = (o.a || 0) + da; if (o.ribA !== undefined) o.ribA += da;
    // i muri
    const n = F.scatola ? 3 : 1;
    for (let q = 0; q < n; q++) { const f = n === 1 ? 0 : (q - 1) * 0.72 * F.hl, sx = o.x + Math.cos(o.a) * f, sy = o.y + Math.sin(o.a) * f, rr = (F.scatola ? F.hw : F.r) * 0.9, mv = MAPPA.muroVicino(M, sx, sy);
      if (!mv || mv.d >= rr) continue;
      const pr = rr - mv.d; o.x += mv.nx * pr; o.y += mv.ny * pr; o.muroT = time; o.muroNx = mv.nx; o.muroNy = mv.ny;
      FERMO.x = sx; FERMO.y = sy; FERMO.vx = 0; FERMO.vy = 0; FERMO.w = 0; const v = scambio(o, F.im, F.iI, FERMO, 0, 0, sx - mv.nx * rr, sy - mv.ny * rr, mv.nx, mv.ny, F.leggero ? 0.35 : F.e, 0.3);
      if (v > 4 && !F.leggero) { PD.suoni.botta(Math.min(4, v * 0.3)); if (F.auto) scintille(sx - mv.nx * rr, sy - mv.ny * rr, 0.6, 4); } }
    // le altre cose: pali, alberi, oggetti, auto
    if (!(o.z > 0.7)) { MAPPA.coseVicine(M, o.x, o.y, F.rag + 2.6, VICF);
      for (const p of VICF) { if (p === o || p.come === 'nessuno' || p.giu || p.z > 0.7) continue;
        const G2 = forma(p), c = contattoCose(o, F, p, G2); if (!c) continue;
        const nx = c.nx, ny = c.ny, px = c.px, py = c.py, prof = c.prof, vrel = -(((o.vx - o.w * (py - o.y)) - (p.vx || 0)) * nx + ((o.vy + o.w * (px - o.x)) - (p.vy || 0)) * ny);
        if (p.come === 'vola') { if (!F.leggero && vrel > 1 && !(p.z > 0.05)) { const lt = (Math.random() < 0.5 ? -1 : 1) * (1 + vrel * 0.25); lancia(p, o.vx * 0.7 - nx * (2 + vrel * 0.2) - ny * lt, o.vy * 0.7 - ny * (2 + vrel * 0.2) + nx * lt, clamp(1.8 + vrel * 0.22, 2.2, 7)); if (!p.toccata) { rotto(p, 1); p.toccata = true; } } else if (F.leggero && !(p.z > 0.05) && !(o.z > 0.05)) { o.x += nx * prof * 0.5; o.y += ny * prof * 0.5; } continue; }
        const palo = p.come === 'abbatti', fisso = p.come === 'fisso' || palo;
        if (palo && !F.leggero) { const alto = p.C && p.C.alto, soglia = (alto ? (G2.m >= 60 ? 4.2 : 2.2) : 3.2) * Math.sqrt(1400 / F.m);
          if (vrel > soglia) { const kk = G2.m / (F.m + G2.m) * 1.1; o.vx += nx * vrel * kk; o.vy += ny * vrel * kk; if (alto) { abbatti(p, o.vx, o.vy, px, py); PD.suoni.botta(2); } else rompi(p, o.vx, o.vy); rotto(p, 3); continue; } }
        if (fisso) { o.x += nx * prof; o.y += ny * prof; FERMO.x = p.x; FERMO.y = p.y; FERMO.vx = 0; FERMO.vy = 0; FERMO.w = 0; const v = scambio(o, F.im, F.iI, FERMO, 0, 0, px, py, nx, ny, F.leggero ? 0.35 : F.e, 0.3); if (v > 4 && !F.leggero) PD.suoni.botta(Math.min(4, v * 0.3)); continue; }
        if (F.leggero) { if (!(o.z > 0.05)) { o.x += nx * prof; o.y += ny * prof; FERMO.x = p.x; FERMO.y = p.y; FERMO.vx = p.vx || 0; FERMO.vy = p.vy || 0; FERMO.w = 0; scambio(o, F.im, F.iI, FERMO, 0, 0, px, py, nx, ny, 0.35, 0.3); } continue; }   // un oggetto leggero contro uno pesante: rimbalza lui
        // due cose pesanti: si spartiscono la spinta
        const tot = F.im + G2.im; o.x += nx * prof * F.im / tot; o.y += ny * prof * F.im / tot; p.x -= nx * prof * G2.im / tot; p.y -= ny * prof * G2.im / tot;
        if (p.vx === undefined) { p.vx = 0; p.vy = 0; } if (p.w === undefined) p.w = 0;
        const pvx = p.vx, pvy = p.vy, pw = p.w, v = scambio(o, F.im, F.iI, p, G2.im, G2.iI, px, py, nx, ny, Math.min(F.e, G2.e), 0.3);
        if (v > 0) { const dv = SC.j * G2.im; if (p.T && dv < 1.3) { p.vx = pvx; p.vy = pvy; p.w = pw; } else if (dv > 0.25 || p.inMoto) { muovi(p); MAPPA.spostaCosa(M, p); if (dv > 1.5 && !p.toccata) { rotto(p, G2.auto ? 5 : 2); p.toccata = true; } if (G2.rotola && dv > 3) rovescia(p); if (G2.auto && dv > 2) p.danno = (p.danno || 0) + dv; }
          if (v > 3.5) PD.suoni.botta(Math.min(5, v * 0.35)); } } }
    MAPPA.spostaCosa(M, o);
    // in acqua si affonda
    if (!(o.z > 0.05) && MAPPA.fondoIn(M, o.x, o.y) === 6 && Math.floor(time * 6) !== Math.floor((time - dt) * 6)) { inMovimento.splice(i, 1); affonda(o); continue; }
    if (!(o.z > 0) && !(o.vz > 0) && Math.hypot(o.vx, o.vy) < 0.22 && Math.abs(o.w) < 0.25 && (o.ribT === undefined || o.ribT === null || o.rib === o.ribT)) { o.vx = 0; o.vy = 0; o.w = 0; o.inMoto = false; inMovimento.splice(i, 1); }
  }
}
// ---------- i pali che cadono ----------
function passoPali(dt) {
  for (let i = cadenti.length - 1; i >= 0; i--) { const o = cadenti[i], c = o.cade;
    if (c.th < c.max) { c.om += 1.5 * FG / c.L * Math.sin(c.th) * dt; c.th += c.om * dt; if (c.th < 0.02) { c.th = 0.02; c.om = Math.abs(c.om) * 0.3; }
      if (c.th >= c.max) { const forte = c.om * c.L, aTerra = c.max > 1.5, tx = o.x + Math.cos(c.dir) * c.L * Math.sin(c.max), ty = o.y + Math.sin(c.dir) * c.L * Math.sin(c.max);   // la punta picchia
        if (forte > 5) { PD.suoni.botta(Math.min(3.5, forte * 0.18)); for (let q = 0; q < 4; q++) nuvola(tx + (Math.random() - 0.5), ty + (Math.random() - 0.5), 0, 0, '#d8d2c4', 0.5, 0.5, 1.8, 0.3); if (o.t === 'lampione' && c.n === 0) scintille(tx, ty, aTerra ? 0.15 : c.L * Math.cos(c.max), 8); }
        if (c.om > 1.5 && c.n < (aTerra ? 2 : 1)) { c.om = -c.om * (aTerra ? 0.3 : 0.18); c.n++; c.th = c.max - 0.002; } else { c.om = 0; c.th = c.max; } } }
    const v = Math.hypot(c.vx, c.vy);   // il piede trascinato via
    if (v > 0.05) { const k = Math.max(0, v - (c.th >= c.max ? 10 : 5) * dt) / v; c.vx *= k; c.vy *= k; o.x += c.vx * dt; o.y += c.vy * dt; c.dir += c.spin * dt; c.spin *= Math.max(0, 1 - 2.5 * dt);
      const mv = MAPPA.muroVicino(M, o.x, o.y); if (mv && mv.d < 0.12) { o.x += mv.nx * (0.12 - mv.d); o.y += mv.ny * (0.12 - mv.d); const vn = c.vx * mv.nx + c.vy * mv.ny; if (vn < 0) { c.vx -= 1.25 * vn * mv.nx; c.vy -= 1.25 * vn * mv.ny; } } }
    else { c.vx = 0; c.vy = 0; if (c.th >= c.max && c.om === 0) { c.fermo = true; o.giuA = c.dir; cadenti.splice(i, 1); } }
  }
}
// ---------- gli idranti rotti: il getto d'acqua ----------
function passoGetti(dt) {
  for (let i = getti.length - 1; i >= 0; i--) { const g = getti[i]; g.t += dt; if (g.t > g.dura) { getti.splice(i, 1); continue; }
    if (Math.hypot(g.x - car.x, g.y - car.y) > 90) continue; const forza = Math.min(1, (g.dura - g.t) / 2.5);
    for (let q = 0; q < 2; q++) { nuvola(g.x + (Math.random() - 0.5) * 0.2, g.y + (Math.random() - 0.5) * 0.2, (Math.random() - 0.5) * 1.6, (Math.random() - 0.5) * 1.6, q ? '#e8f6ff' : '#c6e6f8', 1.2, 0.75 + Math.random() * 0.3, 1.1, 0.2 + Math.random() * 0.12); const p = fumo[fumo.length - 1]; p.z = 0.5; p.vz = (7.5 + Math.random() * 2) * forza; } }
}
function passoCose(dt) { coseInMoto(dt); passoPali(dt); passoGetti(dt); }
