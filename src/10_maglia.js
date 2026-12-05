// ---------- maglie di triangoli e modi per costruirle ----------
// P posizioni, N normali, O ombra propria (1 = in piena luce), G etichetta del punto, T triangoli, K materiale di ogni triangolo (-1 = da buttare)
const nuovaMaglia = () => ({ P: [], N: [], O: [], G: [], T: [], K: [] });
const vtx = (m, x, y, z, nx, ny, nz, o = 1, g = 0) => { m.P.push(x, y, z); m.N.push(nx, ny, nz); m.O.push(o); m.G.push(g); return m.O.length - 1; };
const tri = (m, a, b, c, k) => { m.T.push(a, b, c); m.K.push(k); };

// La superficie f = 0 di una funzione dello spazio (f < 0 dentro), su una griglia di passo h: un punto per ogni casella attraversata dalla superficie,
// e un quadrilatero per ogni spigolo della griglia che la buca. Dà maglie regolari e senza tabelle. B = [x0, x1, y0, y1, z0, z1].
function reteSuperficie(f, B, h) {
  const nx = Math.ceil((B[1] - B[0]) / h) + 2, ny = Math.ceil((B[3] - B[2]) / h) + 2, nz = Math.ceil((B[5] - B[4]) / h) + 2, x0 = B[0], y0 = B[2], z0 = B[4];
  const F = new Float32Array(nx * ny * nz); let q = 0;
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) F[q++] = f(x0 + i * h, y0 + j * h, z0 + k * h);
  const cx = nx - 1, cy = ny - 1, cz = nz - 1, id = new Int32Array(cx * cy * cz).fill(-1), m = nuovaMaglia(), sy = nx, sz = nx * ny;
  const co = [0, 1, sy, sy + 1, sz, sz + 1, sz + sy, sz + sy + 1], dx = [0, 1, 0, 1, 0, 1, 0, 1], dy = [0, 0, 1, 1, 0, 0, 1, 1], dz = [0, 0, 0, 0, 1, 1, 1, 1];
  const E = [0, 1, 2, 3, 4, 5, 6, 7, 0, 2, 1, 3, 4, 6, 5, 7, 0, 4, 1, 5, 2, 6, 3, 7], v = new Float32Array(8);
  for (let k = 0; k < cz; k++) for (let j = 0; j < cy; j++) for (let i = 0; i < cx; i++) {
    const b = k * sz + j * sy + i; let neg = 0; for (let c = 0; c < 8; c++) { v[c] = F[b + co[c]]; if (v[c] < 0) neg++; }
    if (neg === 0 || neg === 8) continue;
    let px = 0, py = 0, pz = 0, n = 0;
    for (let e = 0; e < 24; e += 2) { const a = E[e], c = E[e + 1], va = v[a], vc = v[c]; if ((va < 0) === (vc < 0)) continue; const t = va / (va - vc); px += dx[a] + (dx[c] - dx[a]) * t; py += dy[a] + (dy[c] - dy[a]) * t; pz += dz[a] + (dz[c] - dz[a]) * t; n++; }
    id[(k * cy + j) * cx + i] = vtx(m, x0 + (i + px / n) * h, y0 + (j + py / n) * h, z0 + (k + pz / n) * h, 0, 0, 1);
  }
  const C = (i, j, k) => id[(k * cy + j) * cx + i], P = m.P, d2 = (a, b) => { const x = P[a * 3] - P[b * 3], y = P[a * 3 + 1] - P[b * 3 + 1], z = P[a * 3 + 2] - P[b * 3 + 2]; return x * x + y * y + z * z; };
  const quad = (a, b, c, d, gira) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; if (gira) { const t = b; b = d; d = t; } if (d2(a, c) <= d2(b, d)) { tri(m, a, b, c, 0); tri(m, a, c, d, 0); } else { tri(m, a, b, d, 0); tri(m, b, c, d, 0); } };
  for (let k = 1; k < cz; k++) for (let j = 1; j < cy; j++) for (let i = 0; i < cx; i++) { const b = k * sz + j * sy + i, fa = F[b], fb = F[b + 1]; if ((fa < 0) !== (fb < 0)) quad(C(i, j - 1, k - 1), C(i, j, k - 1), C(i, j, k), C(i, j - 1, k), fa >= 0); }
  for (let k = 1; k < cz; k++) for (let j = 0; j < cy; j++) for (let i = 1; i < cx; i++) { const b = k * sz + j * sy + i, fa = F[b], fb = F[b + sy]; if ((fa < 0) !== (fb < 0)) quad(C(i - 1, j, k - 1), C(i - 1, j, k), C(i, j, k), C(i, j, k - 1), fa >= 0); }
  for (let k = 0; k < cz; k++) for (let j = 1; j < cy; j++) for (let i = 1; i < cx; i++) { const b = k * sz + j * sy + i, fa = F[b], fb = F[b + sz]; if ((fa < 0) !== (fb < 0)) quad(C(i - 1, j - 1, k), C(i, j - 1, k), C(i, j, k), C(i - 1, j, k), fa >= 0); }
  m.h = h; return m;
}
// Riporta i punti proprio sulla superficie f = 0 (due passi lungo la pendenza) e ne prende la normale dalla pendenza: così la luce scorre liscia
// anche se i triangoli sono larghi due centimetri.
function proietta(m, f, da = 0, giri = 2) {
  const P = m.P, N = m.N, n = m.O.length, e = 0.0015, lim = (m.h || 0.02) * 0.7;
  for (let i = da; i < n; i++) {
    let x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2], gx = 0, gy = 0, gz = 1;
    for (let g = 0; g <= giri; g++) {
      gx = f(x + e, y, z) - f(x - e, y, z); gy = f(x, y + e, z) - f(x, y - e, z); gz = f(x, y, z + e) - f(x, y, z - e);
      if (g === giri) break;
      const l2 = gx * gx + gy * gy + gz * gz || 1e-12; let s = f(x, y, z) * 2 * e / l2; const sl = Math.abs(s) * Math.sqrt(l2); if (sl > lim) s *= lim / sl;
      x -= s * gx; y -= s * gy; z -= s * gz;
    }
    const E = 0.009; gx = f(x + E, y, z) - f(x - E, y, z); gy = f(x, y + E, z) - f(x, y - E, z); gz = f(x, y, z + E) - f(x, y, z - E);   // la normale si prende un po' più larga: viene più liscia
    const l = Math.hypot(gx, gy, gz) || 1; P[i * 3] = x; P[i * 3 + 1] = y; P[i * 3 + 2] = z; N[i * 3] = gx / l; N[i * 3 + 1] = gy / l; N[i * 3 + 2] = gz / l;
  }
}
// Ombra propria: quanto c'è di pieno poco lontano, guardando lungo la normale (rientranze e angoli stretti vengono più scuri).
function occlusione(m, f, da = 0) {
  const P = m.P, N = m.N, n = m.O.length, D = [0.035, 0.5, 0.09, 0.3, 0.2, 0.2];
  for (let i = da; i < n; i++) { let o = 0; for (let q = 0; q < 6; q += 2) { const d = D[q]; o += D[q + 1] * clamp((d * 0.86 - f(P[i * 3] + N[i * 3] * d, P[i * 3 + 1] + N[i * 3 + 1] * d, P[i * 3 + 2] + N[i * 3 + 2] * d)) / d, 0, 1); } m.O[i] = 1 - o; }
}
// Taglia i triangoli lungo la linea g = 0: quelli (o i pezzi) dove g < 0 prendono il materiale kd (-1: buttati). scelta(k, t) dice quali toccare.
// Con f, i punti nuovi vengono riportati sulla superficie. Il taglio è netto: segue la curva, non la maglia.
function dividi(m, g, kd, scelta, f) {
  const P = m.P, N = m.N, nT = m.K.length, val = new Map(), fatti = new Map();
  const G = i => { let v = val.get(i); if (v === undefined) { v = g(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]); val.set(i, v); } return v; };
  const taglio = (a, b) => {
    const key = a < b ? a * 4194304 + b : b * 4194304 + a; let c = fatti.get(key); if (c !== undefined) return c;
    const ga = G(a), gb = G(b); let lo = 0, hi = 1, glo = ga, t = ga / (ga - gb), x, y, z;
    for (let it = 0; it < 5; it++) {
      x = lerp(P[a * 3], P[b * 3], t); y = lerp(P[a * 3 + 1], P[b * 3 + 1], t); z = lerp(P[a * 3 + 2], P[b * 3 + 2], t);
      const gv = g(x, y, z); if (Math.abs(gv) < 2e-5 || it === 4) break;
      if ((gv < 0) === (glo < 0)) { lo = t; glo = gv; } else hi = t; t = (lo + hi) / 2;
    }
    let nx = lerp(N[a * 3], N[b * 3], t), ny = lerp(N[a * 3 + 1], N[b * 3 + 1], t), nz = lerp(N[a * 3 + 2], N[b * 3 + 2], t); const l = Math.hypot(nx, ny, nz) || 1;
    c = vtx(m, x, y, z, nx / l, ny / l, nz / l, lerp(m.O[a], m.O[b], t), m.G[a]); if (f) proietta(m, f, c, 1);
    val.set(c, 0); fatti.set(key, c); return c;
  };
  for (let t = 0; t < nT; t++) {
    const k0 = m.K[t]; if (k0 < 0 || (scelta && !scelta(k0, t))) continue;
    const a = m.T[t * 3], b = m.T[t * 3 + 1], c = m.T[t * 3 + 2], ia = G(a) < 0, ib = G(b) < 0, ic = G(c) < 0, n = ia + ib + ic;
    if (n === 3) { m.K[t] = kd; continue; } if (n === 0) continue;
    const solo = n === 1; let p = a, q = b, r = c; if (ia !== solo) { if (ib === solo) { p = b; q = c; r = a; } else { p = c; q = a; r = b; } }
    const pq = taglio(p, q), pr = taglio(p, r), kS = solo ? kd : k0, kA = solo ? k0 : kd;
    m.T[t * 3] = p; m.T[t * 3 + 1] = pq; m.T[t * 3 + 2] = pr; m.K[t] = kS; tri(m, pq, q, r, kA); tri(m, pq, r, pr, kA);
  }
}
// butta i triangoli segnati -1 e i punti rimasti senza triangoli
function pulisci(m) {
  const n = m.O.length, usa = new Int32Array(n).fill(-1), o = nuovaMaglia();
  for (let t = 0; t < m.K.length; t++) { if (m.K[t] < 0) continue; const q = [0, 0, 0]; for (let e = 0; e < 3; e++) { const i = m.T[t * 3 + e]; if (usa[i] < 0) usa[i] = vtx(o, m.P[i * 3], m.P[i * 3 + 1], m.P[i * 3 + 2], m.N[i * 3], m.N[i * 3 + 1], m.N[i * 3 + 2], m.O[i], m.G[i]); q[e] = usa[i]; } tri(o, q[0], q[1], q[2], m.K[t]); }
  o.h = m.h; return o;
}
// La maglia copre solo y ≥ 0: aggiunge l'altra metà specchiata; i punti sul piano di mezzo restano in comune, così non si vede la giuntura.
function specchia(m) {
  const P = m.P, N = m.N, n = m.O.length, nT = m.K.length, map = new Int32Array(n);
  for (let i = 0; i < n; i++) {
    if (Math.abs(P[i * 3 + 1]) < 2e-4) { P[i * 3 + 1] = 0; const l = Math.hypot(N[i * 3], N[i * 3 + 2]) || 1; N[i * 3] /= l; N[i * 3 + 1] = 0; N[i * 3 + 2] /= l; map[i] = i; }
    else map[i] = vtx(m, P[i * 3], -P[i * 3 + 1], P[i * 3 + 2], N[i * 3], -N[i * 3 + 1], N[i * 3 + 2], m.O[i], m.G[i]);
  }
  for (let t = 0; t < nT; t++) tri(m, map[m.T[t * 3]], map[m.T[t * 3 + 2]], map[m.T[t * 3 + 1]], m.K[t]);
}
// gira i triangoli (da daT in poi) che guardano dalla parte opposta alle normali dei loro punti
function orienta(m, daT = 0) {
  const P = m.P, N = m.N;
  for (let t = daT; t < m.K.length; t++) {
    const a = m.T[t * 3] * 3, b = m.T[t * 3 + 1] * 3, c = m.T[t * 3 + 2] * 3, ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2];
    const gx = uy * vz - uz * vy, gy = uz * vx - ux * vz, gz = ux * vy - uy * vx;
    if (gx * (N[a] + N[b] + N[c]) + gy * (N[a + 1] + N[b + 1] + N[c + 1]) + gz * (N[a + 2] + N[b + 2] + N[c + 2]) < 0) { const s = m.T[t * 3 + 1]; m.T[t * 3 + 1] = m.T[t * 3 + 2]; m.T[t * 3 + 2] = s; }
  }
}
// Per i pezzi chiusi appena aggiunti (punti da daV, triangoli da daT): se le normali guardano verso il centro del pezzo, gira tutto.
function versoFuori(m, daV, daT) {
  const P = m.P, N = m.N, n = m.O.length; let cx = 0, cy = 0, cz = 0, s = 0;
  for (let i = daV; i < n; i++) { cx += P[i * 3]; cy += P[i * 3 + 1]; cz += P[i * 3 + 2]; } cx /= n - daV; cy /= n - daV; cz /= n - daV;
  for (let i = daV; i < n; i++) s += (P[i * 3] - cx) * N[i * 3] + (P[i * 3 + 1] - cy) * N[i * 3 + 1] + (P[i * 3 + 2] - cz) * N[i * 3 + 2];
  if (s >= 0) return;
  for (let i = daV * 3; i < n * 3; i++) N[i] = -N[i];
  for (let t = daT; t < m.K.length; t++) { const q = m.T[t * 3 + 1]; m.T[t * 3 + 1] = m.T[t * 3 + 2]; m.T[t * 3 + 2] = q; }
}
// Una superficie data punto per punto: fn(u, v) → [x, y, z] con u e v da 0 a 1. Le normali vengono dalle due direzioni della superficie.
function superficie(m, fn, nu, nv, k, inv) {
  const base = m.O.length, e = 2e-4, s = inv ? -1 : 1;
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
    const u = i / nu, v = j / nv, p = fn(u, v), a = fn(u - e, v), b = fn(u + e, v), c = fn(u, v - e), d = fn(u, v + e);
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = d[0] - c[0], vy = d[1] - c[1], vz = d[2] - c[2];
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = Math.hypot(nx, ny, nz) || 1;
    vtx(m, p[0], p[1], p[2], s * nx / l, s * ny / l, s * nz / l);
  }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = base + j * (nu + 1) + i, b = a + 1, c = a + nu + 1, d = c + 1; if (inv) { tri(m, a, d, b, k); tri(m, a, c, d, k); } else { tri(m, a, b, d, k); tri(m, a, d, c, k); } }
}
// Il tornio: un profilo di punti [raggio, posizione lungo l'asse] fatto girare attorno all'asse y. Per uno spigolo vivo il punto va scritto due volte.
// Camminando lungo il profilo (raggio verso destra, asse verso l'alto) il fuori sta a destra.
function tornio(m, prof, seg, k) {
  const n = prof.length, nor = [], uguali = (a, b) => Math.abs(a[0] - b[0]) < 1e-7 && Math.abs(a[1] - b[1]) < 1e-7, base = m.O.length, daT = m.K.length;
  for (let i = 0; i < n; i++) { const a = prof[i], p = i > 0 && !uguali(prof[i - 1], a) ? prof[i - 1] : a, q = i < n - 1 && !uguali(prof[i + 1], a) ? prof[i + 1] : a, tr = q[0] - p[0], ty = q[1] - p[1], l = Math.hypot(tr, ty) || 1; nor.push([ty / l, -tr / l]); }
  for (let s = 0; s <= seg; s++) { const th = s / seg * 2 * PI, c = Math.cos(th), sn = Math.sin(th); for (let i = 0; i < n; i++) vtx(m, prof[i][0] * c, prof[i][1], prof[i][0] * sn, nor[i][0] * c, nor[i][1], nor[i][0] * sn); }
  for (let s = 0; s < seg; s++) for (let i = 0; i < n - 1; i++) { if (uguali(prof[i], prof[i + 1])) continue; const a = base + s * n + i, b = a + 1, c = a + n, d = c + 1; if (prof[i][0] > 1e-6) tri(m, a, c, b, k); if (prof[i + 1][0] > 1e-6) tri(m, b, c, d, k); }
  orienta(m, daT);
}
// Una lastra: la sagoma è g(u, v) < 0 nel piano, e pos(u, v, w) la mette nello spazio (w = 0 la faccia davanti, w = -sp quella dietro).
// Fa le due facce e i fianchi lungo il bordo. k materiale delle facce, kf dei fianchi.
function lastra(m, g, U0, U1, V0, V1, passo, sp, pos, k, kf = k, soloDavanti) {
  const t = nuovaMaglia(), nu = Math.max(1, Math.round((U1 - U0) / passo)), nv = Math.max(1, Math.round((V1 - V0) / passo));
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) vtx(t, U0 + (U1 - U0) * i / nu, V0 + (V1 - V0) * j / nv, 0, 0, 0, 1);
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + 1, c = a + nu + 1, d = c + 1; if ((i + j) & 1) { tri(t, a, b, d, 0); tri(t, a, d, c, 0); } else { tri(t, a, b, c, 0); tri(t, b, d, c, 0); } }
  dividi(t, (u, v) => g(u, v), 1);
  const e = 2e-4, daT = m.K.length, F = new Map(), R = new Map(), TP = t.P;
  const punto = (i, w, s, mp) => { let q = mp.get(i); if (q !== undefined) return q; const u = TP[i * 3], v = TP[i * 3 + 1], p = pos(u, v, w), a = pos(u - e, v, w), b = pos(u + e, v, w), c = pos(u, v - e, w), d = pos(u, v + e, w);
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = d[0] - c[0], vy = d[1] - c[1], vz = d[2] - c[2]; let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = Math.hypot(nx, ny, nz) || 1;
    // la normale deve guardare verso w crescente per la faccia davanti
    const o = pos(u, v, w + 1e-3), dir = (o[0] - p[0]) * nx + (o[1] - p[1]) * ny + (o[2] - p[2]) * nz < 0 ? -1 : 1;
    q = vtx(m, p[0], p[1], p[2], s * dir * nx / l, s * dir * ny / l, s * dir * nz / l); mp.set(i, q); return q; };
  const lati = new Map();
  for (let q = 0; q < t.K.length; q++) { if (t.K[q] !== 1) continue; const a = t.T[q * 3], b = t.T[q * 3 + 1], c = t.T[q * 3 + 2];
    tri(m, punto(a, 0, 1, F), punto(b, 0, 1, F), punto(c, 0, 1, F), k); if (sp > 0 && !soloDavanti) tri(m, punto(a, -sp, -1, R), punto(c, -sp, -1, R), punto(b, -sp, -1, R), k);
    for (const [p, r, o] of [[a, b, c], [b, c, a], [c, a, b]]) lati.set(p + ',' + r, [p, r, o]); }
  orienta(m, daT);
  if (sp > 0) {   // i fianchi: uno per ogni spigolo di bordo (quello che non ha il suo gemello girato)
    const bordo = [], perPunto = new Map();
    for (const [key, [p, r, o]] of lati) { if (lati.has(r + ',' + p)) continue;
      const A = pos(TP[p * 3], TP[p * 3 + 1], 0), B = pos(TP[r * 3], TP[r * 3 + 1], 0), A2 = pos(TP[p * 3], TP[p * 3 + 1], -sp), B2 = pos(TP[r * 3], TP[r * 3 + 1], -sp), Cc = pos(TP[o * 3], TP[o * 3 + 1], 0);
      const ex = B[0] - A[0], ey = B[1] - A[1], ez = B[2] - A[2], wx = A2[0] - A[0], wy = A2[1] - A[1], wz = A2[2] - A[2]; let nx = ey * wz - ez * wy, ny = ez * wx - ex * wz, nz = ex * wy - ey * wx; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
      if ((Cc[0] - A[0]) * nx + (Cc[1] - A[1]) * ny + (Cc[2] - A[2]) * nz > 0) { nx = -nx; ny = -ny; nz = -nz; }
      const b = { p, r, A, B, A2, B2, n: [nx, ny, nz] }; bordo.push(b); for (const i of [p, r]) { if (!perPunto.has(i)) perPunto.set(i, []); perPunto.get(i).push(b); } }
    const daF = m.K.length;
    for (const b of bordo) { const nn = i => { let [x, y, z] = b.n; for (const o of perPunto.get(i)) if (o !== b && o.n[0] * x + o.n[1] * y + o.n[2] * z > 0.7) { x += o.n[0]; y += o.n[1]; z += o.n[2]; } const l = Math.hypot(x, y, z) || 1; return [x / l, y / l, z / l]; }, np = nn(b.p), nr = nn(b.r);
      const a = vtx(m, b.A[0], b.A[1], b.A[2], np[0], np[1], np[2]), c = vtx(m, b.B[0], b.B[1], b.B[2], nr[0], nr[1], nr[2]), d = vtx(m, b.B2[0], b.B2[1], b.B2[2], nr[0], nr[1], nr[2]), f = vtx(m, b.A2[0], b.A2[1], b.A2[2], np[0], np[1], np[2]);
      tri(m, a, c, d, kf); tri(m, a, d, f, kf); }
    orienta(m, daF);
  }
}
// aggiunge a dst una copia di src spostata con la matrice M (se M specchia, i triangoli vengono girati)
function unisci(dst, src, M, kmap) {
  const base = dst.O.length, P = src.P, N = src.N, n = src.O.length; M = M || M4.id();
  const det = M[0] * (M[5] * M[10] - M[6] * M[9]) - M[4] * (M[1] * M[10] - M[2] * M[9]) + M[8] * (M[1] * M[6] - M[2] * M[5]), sg = det < 0 ? -1 : 1;
  for (let i = 0; i < n; i++) { const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2], a = N[i * 3], b = N[i * 3 + 1], c = N[i * 3 + 2];
    let nx = M[0] * a + M[4] * b + M[8] * c, ny = M[1] * a + M[5] * b + M[9] * c, nz = M[2] * a + M[6] * b + M[10] * c; const l = Math.hypot(nx, ny, nz) || 1;
    vtx(dst, M[0] * x + M[4] * y + M[8] * z + M[12], M[1] * x + M[5] * y + M[9] * z + M[13], M[2] * x + M[6] * y + M[10] * z + M[14], nx / l, ny / l, nz / l, src.O[i], src.G[i]); }
  for (let t = 0; t < src.K.length; t++) { const k = kmap ? kmap(src.K[t]) : src.K[t]; if (sg > 0) tri(dst, base + src.T[t * 3], base + src.T[t * 3 + 1], base + src.T[t * 3 + 2], k); else tri(dst, base + src.T[t * 3], base + src.T[t * 3 + 2], base + src.T[t * 3 + 1], k); }
  return dst;
}
