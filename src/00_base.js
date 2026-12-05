// ---------- numeri, curve e matrici ----------
const PI = Math.PI, clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t;
const sstep = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
// Massimo e minimo «morbidi»: dove a e b si incontrano, lo spigolo viene raccordato su una larghezza k.
const smax = (a, b, k) => { const d = a - b, h = k - (d < 0 ? -d : d); return h > 0 ? (a > b ? a : b) + h * h * 0.25 / k : (a > b ? a : b); };
const smin = (a, b, k) => -smax(-a, -b, k);
const gobba = (x, c, s) => { const t = (x - c) / s; return Math.exp(-t * t); };                 // una campana attorno a c, larga s
const rettTondo = (u, v, cu, cv, hu, hv, r) => { const a = Math.abs(u - cu) - hu + r, b = Math.abs(v - cv) - hv + r; return Math.hypot(Math.max(a, 0), Math.max(b, 0)) + Math.min(Math.max(a, b), 0) - r; };   // distanza da un rettangolo con gli angoli tondi

// Una curva per punti [x, valore]: passa dai punti senza gobbe in più, poi viene lisciata (liscia: metri) perché la curvatura non faccia scalini.
// Fuori dai punti resta costante. Si legge da una tabella fitta, quindi è svelta.
function curva(pts, liscia = 0.03) {
  pts = pts.slice().sort((a, b) => a[0] - b[0]);
  const n = pts.length, x0 = pts[0][0], x1 = pts[n - 1][0], passo = 0.002, N = Math.ceil((x1 - x0) / passo) + 1; let a = new Float32Array(N);
  const h = [], d = [], m = new Array(n);
  for (let i = 0; i < n - 1; i++) { h[i] = pts[i + 1][0] - pts[i][0]; d[i] = (pts[i + 1][1] - pts[i][1]) / h[i]; }
  m[0] = d[0]; m[n - 1] = d[n - 2];
  for (let i = 1; i < n - 1; i++) m[i] = d[i - 1] * d[i] <= 0 ? 0 : 3 * (h[i - 1] + h[i]) / ((2 * h[i] + h[i - 1]) / d[i - 1] + (h[i] + 2 * h[i - 1]) / d[i]);
  for (let s = 0, i = 0; s < N; s++) {
    const x = Math.min(x1, x0 + s * passo); while (i < n - 2 && x > pts[i + 1][0]) i++;
    const t = (x - pts[i][0]) / h[i], t2 = t * t, t3 = t2 * t;
    a[s] = (2 * t3 - 3 * t2 + 1) * pts[i][1] + (t3 - 2 * t2 + t) * h[i] * m[i] + (-2 * t3 + 3 * t2) * pts[i + 1][1] + (t3 - t2) * h[i] * m[i + 1];
  }
  const r = Math.round(liscia / passo);
  if (r > 0) for (let p = 0; p < 3; p++) {   // tre medie mobili di fila fanno quasi una campana
    const b = new Float32Array(N); let s = 0; const at = i => a[i < 0 ? 0 : i >= N ? N - 1 : i];
    for (let i = -r; i <= r; i++) s += at(i);
    for (let i = 0; i < N; i++) { b[i] = s / (2 * r + 1); s += at(i + r + 1) - at(i - r); }
    a = b;
  }
  const f = x => { const q = (x - x0) / passo; if (q <= 0) return a[0]; if (q >= N - 1) return a[N - 1]; const i = q | 0; return a[i] + (a[i + 1] - a[i]) * (q - i); };
  f.d = x => (f(x + 0.004) - f(x - 0.004)) / 0.008;   // la pendenza
  return f;
}
// Una superficie data come altezza su un piano (u, v), messa in tabella: v() la legge, n() dà 1/√(1 + pendenza²), che serve a misurare le distanze
// per davvero anche dove la superficie è ripida.
function campo2(fn, u0, u1, v0, v1, p) {
  const nu = Math.ceil((u1 - u0) / p) + 2, nv = Math.ceil((v1 - v0) / p) + 2, a = new Float32Array(nu * nv), nn = new Float32Array(nu * nv), ip = 1 / p, mu = nu - 1.0001, mv = nv - 1.0001;
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) a[j * nu + i] = fn(u0 + i * p, v0 + j * p);
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
    const i0 = i > 0 ? i - 1 : i, i1 = i < nu - 1 ? i + 1 : i, j0 = j > 0 ? j - 1 : j, j1 = j < nv - 1 ? j + 1 : j;
    const du = (a[j * nu + i1] - a[j * nu + i0]) / ((i1 - i0) * p), dv = (a[j1 * nu + i] - a[j0 * nu + i]) / ((j1 - j0) * p);
    nn[j * nu + i] = 1 / Math.sqrt(1 + du * du + dv * dv);
  }
  const leggi = arr => (u, v) => {
    let fu = (u - u0) * ip, fv = (v - v0) * ip; fu = fu < 0 ? 0 : fu > mu ? mu : fu; fv = fv < 0 ? 0 : fv > mv ? mv : fv;
    const i = fu | 0, j = fv | 0, q = j * nu + i; fu -= i; fv -= j;
    const b0 = arr[q] + (arr[q + 1] - arr[q]) * fu, b1 = arr[q + nu] + (arr[q + nu + 1] - arr[q + nu]) * fu; return b0 + (b1 - b0) * fv;
  };
  return { v: leggi(a), n: leggi(nn) };
}

// matrici 4×4 per colonne, come le vuole WebGL
const M4 = {
  id: () => new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]),
  mul(a, b) { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3]; return o; },
  prosp(fovy, asp, n, f) { const t = 1 / Math.tan(fovy / 2), o = new Float32Array(16); o[0] = t / asp; o[5] = t; o[10] = (f + n) / (n - f); o[11] = -1; o[14] = 2 * f * n / (n - f); return o; },
  orto(hw, hh, n, f) { const o = new Float32Array(16); o[0] = 1 / hw; o[5] = 1 / hh; o[10] = 2 / (n - f); o[14] = (f + n) / (n - f); o[15] = 1; return o; },
  guarda(e, c, su) {
    let zx = e[0] - c[0], zy = e[1] - c[1], zz = e[2] - c[2], l = Math.hypot(zx, zy, zz); zx /= l; zy /= l; zz /= l;
    let xx = su[1] * zz - su[2] * zy, xy = su[2] * zx - su[0] * zz, xz = su[0] * zy - su[1] * zx; l = Math.hypot(xx, xy, xz); xx /= l; xy /= l; xz /= l;
    const yx = zy * xz - zz * xy, yy = zz * xx - zx * xz, yz = zx * xy - zy * xx;
    return new Float32Array([xx, yx, zx, 0, xy, yy, zy, 0, xz, yz, zz, 0, -(xx * e[0] + xy * e[1] + xz * e[2]), -(yx * e[0] + yy * e[1] + yz * e[2]), -(zx * e[0] + zy * e[1] + zz * e[2]), 1]);
  },
  tras(x, y, z) { const o = M4.id(); o[12] = x; o[13] = y; o[14] = z; return o; },
  scala(x, y, z) { const o = M4.id(); o[0] = x; o[5] = y; o[10] = z; return o; },
  rotX(a) { const o = M4.id(), c = Math.cos(a), s = Math.sin(a); o[5] = c; o[6] = s; o[9] = -s; o[10] = c; return o; },
  rotY(a) { const o = M4.id(), c = Math.cos(a), s = Math.sin(a); o[0] = c; o[2] = -s; o[8] = s; o[10] = c; return o; },
  rotZ(a) { const o = M4.id(), c = Math.cos(a), s = Math.sin(a); o[0] = c; o[1] = s; o[4] = -s; o[5] = c; return o; },
  di(...ms) { return ms.reduce((a, b) => M4.mul(a, b)); },
  inv(m) {
    const o = new Float32Array(16), a = m[0], b = m[1], c = m[2], d = m[3], e = m[4], f = m[5], g = m[6], h = m[7], i = m[8], j = m[9], k = m[10], l = m[11], n = m[12], p = m[13], q = m[14], r = m[15];
    const b00 = a * f - b * e, b01 = a * g - c * e, b02 = a * h - d * e, b03 = b * g - c * f, b04 = b * h - d * f, b05 = c * h - d * g, b06 = i * p - j * n, b07 = i * q - k * n, b08 = i * r - l * n, b09 = j * q - k * p, b10 = j * r - l * p, b11 = k * r - l * q;
    const det = 1 / (b00 * b11 - b01 * b10 + b02 * b09 + b03 * b08 - b04 * b07 + b05 * b06);
    o[0] = (f * b11 - g * b10 + h * b09) * det; o[1] = (c * b10 - b * b11 - d * b09) * det; o[2] = (p * b05 - q * b04 + r * b03) * det; o[3] = (k * b04 - j * b05 - l * b03) * det;
    o[4] = (g * b08 - e * b11 - h * b07) * det; o[5] = (a * b11 - c * b08 + d * b07) * det; o[6] = (q * b02 - n * b05 - r * b01) * det; o[7] = (i * b05 - k * b02 + l * b01) * det;
    o[8] = (e * b10 - f * b08 + h * b06) * det; o[9] = (b * b08 - a * b10 - d * b06) * det; o[10] = (n * b04 - p * b02 + r * b00) * det; o[11] = (j * b02 - i * b04 - l * b00) * det;
    o[12] = (f * b07 - e * b09 - g * b06) * det; o[13] = (a * b09 - b * b07 + c * b06) * det; o[14] = (p * b01 - n * b03 - q * b00) * det; o[15] = (i * b03 - j * b01 + k * b00) * det;
    return o;
  }
};
