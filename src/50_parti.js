// ---------- i pezzi che si aggiungono alla carrozzeria: specchietti, scarichi, lama, estrattore, alettoni ----------
// Ogni funzione aggiunge il suo pezzo alla maglia m. I pezzi doppi (uno per lato) si fanno a sinistra e si specchiano con doppio().
const doppio = (m, pezzo) => { unisci(m, pezzo); unisci(m, pezzo, M4.scala(1, -1, 1)); };
// Specchietto: guscio tondeggiante tagliato dietro (lì sta lo specchio), su un braccetto che parte dalla porta. p: attacco sulla porta [x, y, z].
function specchietto(p, opt = {}) {
  const [px, py, pz] = p, cx = px - 0.035, cy = py + 0.135, cz = pz + 0.075, a = 0.075, b = 0.105, c = 0.062, xf = cx - 0.045;
  const seg = (x, y, z, ax, ay, az, bx, by, bz, r) => { const vx = bx - ax, vy = by - ay, vz = bz - az, t = clamp(((x - ax) * vx + (y - ay) * vy + (z - az) * vz) / (vx * vx + vy * vy + vz * vz), 0, 1); return Math.hypot(x - ax - vx * t, y - ay - vy * t, (z - az - vz * t) * 1.9) - r; };
  const guscio = (x, y, z) => (Math.pow(Math.pow(Math.abs((x - cx) / a), 2.6) + Math.pow(Math.abs((y - cy) / b), 2.6) + Math.pow(Math.abs((z - cz) / c), 2.6), 1 / 2.6) - 1) * c;
  const f = (x, y, z) => smin(smax(guscio(x, y, z), xf - x, 0.012), seg(x, y, z, px + 0.01, py - 0.03, pz + 0.005, cx + 0.01, cy - 0.05, cz - 0.045, 0.02), 0.02);
  let m = reteSuperficie(f, [cx - 0.11, cx + 0.12, py - 0.05, cy + 0.13, pz - 0.04, cz + 0.09], 0.0075); proietta(m, f);
  for (let t = 0; t < m.K.length; t++) m.K[t] = opt.k === undefined ? K.VERNICE : opt.k;
  dividi(m, (x, y, z) => Math.max(x - xf - 0.004, guscio(x, y, z) + 0.011), K.CROMO, null, f);   // lo specchio
  return m;
}
// Scarico: un tubo con il bordo arrotondato, lucido fuori e nero dentro. Sta lungo x, con la bocca verso dietro. sy schiaccia (bocca ovale).
function scarico(x, y, z, r, lun, sy = 1) {
  const t = nuovaMaglia();
  tornio(t, profilo([[r - 0.012, lun], [r - 0.012, 0.02], [r - 0.011, 0.004], [r - 0.007, 0], [r - 0.003, 0.003], [r, 0.012], [r, lun]], 3), 28, K.CROMO);
  for (let q = 0; q < t.K.length; q++) { const i = t.T[q * 3], j = t.T[q * 3 + 1]; if (Math.hypot(t.P[i * 3], t.P[i * 3 + 2]) < r - 0.009 && Math.hypot(t.P[j * 3], t.P[j * 3 + 2]) < r - 0.009) t.K[q] = K.SOTTO; }
  tornio(t, [[0.0001, lun * 0.8], [r - 0.012, lun * 0.8]], 16, K.SOTTO);
  return unisci(nuovaMaglia(), t, M4.di(M4.tras(x, y, z), M4.scala(1, sy, 1), M4.rotZ(-PI / 2)));
}
// Lama davanti: una lastra piatta sotto il paraurti, che ne segue la pianta e sporge un poco. bordo(y) = dove arriva il paraurti a quell'altezza.
function lama(bordo, z, sporge, xDietro, yMax, k = K.CARBONIO) {
  const m = nuovaMaglia();
  lastra(m, (u, v) => smax(smax(u - bordo(Math.abs(v)) - sporge, xDietro - u, 0.01), Math.abs(v) - yMax, 0.05), xDietro - 0.02, bordo(0) + sporge + 0.02, -yMax - 0.02, yMax + 0.02, 0.02, 0.014, (u, v, w) => [u, v, z + w], k, k);
  return m;
}
// Pinne dell'estrattore: lamelle verticali sotto la coda. sotto(x) = altezza del fondo.
function pinne(sotto, x0, x1, ys, zGiu, k = K.NERO) {
  const m = nuovaMaglia();
  for (const y of ys) lastra(m, (u, v) => smax(smax(v - sotto(u) - 0.012, zGiu + (u - x0) * 0.12 - v, 0.008), Math.max(x0 - u, u - x1), 0.01), x0 - 0.02, x1 + 0.02, zGiu - 0.02, sotto(x0) + 0.03, 0.012, 0.012, (u, v, w) => [u, y + 0.006 + w, v], k, k);
  return m;
}
// Alettone: una pala a profilo d'ala (rovesciato, per spingere giù), due paratie ai lati e due sostegni.
// P: { x, z (centro della pala), largo (mezza larghezza), corda, inc (inclinazione), base(x, y) altezza del baule sotto i sostegni, ySost, kPala, kParatia }
function alettone(P) {
  const m = nuovaMaglia(), ci = Math.cos(P.inc), si = Math.sin(P.inc), kp = P.kPala === undefined ? K.CARBONIO : P.kPala, ke = P.kParatia === undefined ? K.CARBONIO : P.kParatia;
  const sez = c => 5 * 0.11 * (0.2969 * Math.sqrt(c) - 0.126 * c - 0.3516 * c * c + 0.2843 * c * c * c - 0.1015 * c * c * c * c);
  const pala = (u, v) => { const y = (v * 2 - 1) * P.largo, q = Math.abs(y) / P.largo, corda = P.corda * (1 - 0.14 * q * q), sopra = u < 0.5, c = clamp(sopra ? 1 - 2 * u : 2 * u - 1, 0, 1);
    const xl = (0.5 - c) * corda, zl = (-0.07 * 4 * c * (1 - c) + (sopra ? 1 : -1) * sez(c)) * corda;   // xl: lungo la corda (il bordo d'attacco sta davanti)
    return [P.x + xl * ci + zl * si - 0.02 * q * q, y, P.z - xl * si + zl * ci + 0.012 * q * q]; };
  let v0 = m.O.length, t0 = m.K.length; superficie(m, pala, 44, 26, kp, false); versoFuori(m, v0, t0);
  for (const s of [1, -1]) {
    // le paratie ai lati
    lastra(m, (u, v) => rettTondo(u, v, P.x - 0.01, P.z + 0.012, P.corda * 0.62, 0.085, 0.03), P.x - P.corda, P.x + P.corda, P.z - 0.12, P.z + 0.14, 0.012, 0.008, (u, v, w) => [u, s * (P.largo + 0.012 + w), v], ke, K.NERO);
    // i sostegni: due lame che dal baule salgono alla pala
    const y = s * P.ySost, zb = P.base(P.x + 0.06, Math.abs(y)) - 0.02, zt = P.z - 0.012;
    lastra(m, (u, v) => { const t = clamp((v - zb) / (zt - zb), 0, 1), xc = P.x + 0.07 - 0.07 * t, hw = 0.075 - 0.035 * t; return smax(Math.abs(u - xc) - hw, Math.max(zb - v, v - zt), 0.012); }, P.x - 0.12, P.x + 0.2, zb - 0.01, zt + 0.01, 0.011, 0.012, (u, v, w) => [u, y + 0.006 + w, v], K.NERO, K.NERO);
  }
  return m;
}
// Spoiler a labbro: una lama che sale dal baule (o dal tetto) verso il filo dietro. bordo(y) = x del filo dietro; alto(x, y) = altezza della carrozzeria.
function labbro(bordo, alto, yMax, lungo, sale, k = K.VERNICE) {
  const m = nuovaMaglia();
  const f = (u, v) => { const y = (v * 2 - 1) * yMax, ay = Math.abs(y), q = ay / yMax, sopra = u < 0.5, t = sopra ? u * 2 : 2 - u * 2, L = lungo * (1 - 0.4 * q * q * q), x = bordo(ay) + L * (1 - t) - 0.012 * t, chiude = 1 - Math.pow(q, 8);
    const su = sale * Math.pow(t, 1.6) * (1 - 0.25 * q * q) * chiude, base = alto(Math.max(x, bordo(ay) + 0.01), ay);
    return [x, y, base + (sopra ? su + 0.004 * chiude : su * 0.72 - (0.006 + 0.012 * t) * chiude)]; };
  const v0 = m.O.length, t0 = m.K.length; superficie(m, f, 26, 34, k, false); versoFuori(m, v0, t0);
  return m;
}
