// ---------- il disegno: WebGL 2, senza librerie e senza immagini (tutto calcolato) ----------
// I materiali. tipo: 0 vernice, 1 vetro, 2 opaco, 3 metallo, 4 faro, 5 fanale, 6 griglia, 7 gomma, 8 disco del freno, 9 carbonio.
const K = { VERNICE: 0, VETRO: 1, NERO: 2, LUCIDO: 3, FARO: 4, STOP: 5, GRIGLIA: 6, SOTTO: 7, CROMO: 8, CARBONIO: 9, GOMMA: 10, CERCHIO: 11, BORDO: 12, DISCO: 13, PINZA: 14, ACC: 15, SCURO: 16, FRECCIA: 17 };
const MATERIALI = [];
MATERIALI[K.VERNICE] = { tipo: 0, col: [0.8, 0.8, 0.8], par: [0.5, 0.6, 1, 0], linee: true };
MATERIALI[K.VETRO] = { tipo: 1, col: [0.012, 0.016, 0.02], par: [0, 0, 1, 0] };
MATERIALI[K.NERO] = { tipo: 2, col: [0.016, 0.016, 0.018], par: [0.55, 0, 0.35, 0] };       // plastica nera satinata
MATERIALI[K.LUCIDO] = { tipo: 2, col: [0.006, 0.006, 0.007], par: [0.03, 0, 1, 0] };          // nero lucido: cornici dei vetri
MATERIALI[K.FARO] = { tipo: 4, col: [1, 1, 1], par: [0.012, 0, 1, 7] };
MATERIALI[K.STOP] = { tipo: 5, col: [1.0, 0.03, 0.02], par: [0.014, 0, 1, 5] };
MATERIALI[K.GRIGLIA] = { tipo: 6, col: [0.03, 0.03, 0.033], par: [0.016, 0, 1, 0] };
MATERIALI[K.SOTTO] = { tipo: 2, col: [0.008, 0.008, 0.009], par: [0.9, 0, 0.05, 0], dueFacce: true };
MATERIALI[K.CROMO] = { tipo: 3, col: [0.86, 0.87, 0.9], par: [0.06, 1, 1, 0] };
MATERIALI[K.CARBONIO] = { tipo: 9, col: [0.02, 0.02, 0.022], par: [0.03, 0, 1, 0] };
MATERIALI[K.GOMMA] = { tipo: 7, col: [0.02, 0.02, 0.021], par: [0.7, 0, 1, 0] };
MATERIALI[K.CERCHIO] = { tipo: 3, col: [0.62, 0.63, 0.66], par: [0.22, 1, 1, 0] };
MATERIALI[K.BORDO] = { tipo: 3, col: [0.8, 0.81, 0.84], par: [0.07, 1, 1, 0] };
MATERIALI[K.DISCO] = { tipo: 8, col: [0.5, 0.5, 0.52], par: [0.3, 1, 1, 0] };
MATERIALI[K.PINZA] = { tipo: 0, col: [0.75, 0.04, 0.03], par: [0.5, 0, 0.8, 0] };
MATERIALI[K.ACC] = { tipo: 0, col: [0.75, 0.04, 0.03], par: [0.5, 0, 1, 0] };
MATERIALI[K.SCURO] = { tipo: 3, col: [0.09, 0.09, 0.1], par: [0.3, 1, 1, 0] };                 // metallo brunito
MATERIALI[K.FRECCIA] = { tipo: 5, col: [1.0, 0.35, 0.02], par: [0.5, 0, 1, 1.2] };

const VS_AUTO = `#version 300 es
layout(location=0) in vec3 aP; layout(location=1) in vec3 aN; layout(location=2) in float aO;
uniform mat4 uVP, uM; uniform float uRifl;
out vec3 vP, vO, vN, vNo; out float vAO;
void main() { vec4 w = uM * vec4(aP, 1.0); vP = w.xyz; vO = aP; vN = mat3(uM) * aN; vNo = aN; vAO = aO; if (uRifl > 0.5) w.z = -w.z; gl_Position = uVP * w; }`;

const FS_COMUNE = `
float pan(vec2 p, vec2 c, vec2 h, float e) { vec2 q = abs(p - c) - h; return (1.0 - smoothstep(-e, e, q.x)) * (1.0 - smoothstep(-e, e, q.y)); }
// Lo studio in cui sta l'auto, visto in una direzione d: soffitto scuro con grandi luci a pannello, una fascia chiara alle pareti, pavimento scuro.
// r (ruvidezza) sfuma i bordi delle luci: 0 = specchio.
uniform vec4 uSole;   // all'aperto (w = 1): la direzione del sole; nello studio w = 0
vec3 cielo(vec3 d, float r) {   // il cielo di giorno: chiaro all'orizzonte, blu in alto, il sole e il suo alone; sotto, il chiarore del terreno
  vec3 c = mix(vec3(0.66, 0.77, 0.92), vec3(0.17, 0.35, 0.74), pow(clamp(d.z, 0.0, 1.0), 0.55)) * 1.45;
  float s = max(dot(d, uSole.xyz), 0.0);
  c += vec3(1.0, 0.95, 0.86) * (pow(s, 700.0 / (1.0 + r * 160.0)) * 9.0 / (1.0 + r * 26.0) + pow(s, 9.0) * 0.45);
  return mix(vec3(0.21, 0.20, 0.18), c, smoothstep(-0.04 - r * 0.5, 0.04 + r * 0.5, d.z));
}
vec3 amb(vec3 d, float r) {
  if (uSole.w > 0.5) return cielo(d, r);
  float e = 0.10 + r * 3.0;
  vec3 c = mix(vec3(0.045, 0.05, 0.06), vec3(0.10, 0.11, 0.13), smoothstep(-0.2, 1.0, d.z));
  vec2 p = d.xy / max(d.z, 0.05) * 3.0; float su = smoothstep(0.0, 0.08, d.z);
  c += su * vec3(1.0, 0.985, 0.96) * 8.0 * pan(p, vec2(0.0, 0.0), vec2(6.0, 0.85), e);
  c += su * vec3(0.94, 0.97, 1.0) * 4.5 * (pan(p, vec2(0.0, 3.6), vec2(5.0, 0.5), e) + pan(p, vec2(0.0, -3.6), vec2(5.0, 0.5), e));
  c += su * vec3(1.0, 0.98, 0.95) * 5.0 * (pan(p, vec2(9.5, 0.0), vec2(0.9, 2.6), e) + pan(p, vec2(-9.5, 0.0), vec2(0.9, 2.6), e));
  float h = smoothstep(0.015 - r * 0.15, 0.07 + r * 0.25, d.z) * (1.0 - smoothstep(0.13, 0.24 + r * 0.5, d.z));
  c += vec3(0.80, 0.86, 1.0) * 1.1 * h;
  vec3 pav = vec3(0.030, 0.032, 0.037) + vec3(0.05, 0.052, 0.058) * exp(-1.6 * length(d.xy) / max(-d.z, 0.03));
  return mix(pav, c, smoothstep(-0.02 - r * 0.5, 0.02 + r * 0.5, d.z));
}
vec3 diff(vec3 n) { float u = n.z * 0.5 + 0.5;
  if (uSole.w > 0.5) return mix(vec3(0.10, 0.10, 0.09), vec3(0.30, 0.36, 0.46), u) + vec3(1.0, 0.96, 0.88) * 0.85 * max(dot(n, uSole.xyz), 0.0);
  return mix(vec3(0.04, 0.042, 0.05), vec3(0.40, 0.42, 0.46), u * u) + vec3(1.0, 0.97, 0.93) * 0.42 * pow(max(n.z, 0.0), 1.6); }
vec3 aces(vec3 x) { return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0); }
float dseg(vec2 p, vec4 s) { vec2 pa = p - s.xy, ba = s.zw - s.xy; float h = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-9), 0.0, 1.0); return length(pa - ba * h); }
`;
const FS_AUTO = `#version 300 es
precision highp float;
in vec3 vP, vO, vN, vNo; in float vAO;
uniform vec3 uCam, uCol; uniform vec4 uPar; uniform int uTipo, uNS, uNT, uNF; uniform vec4 uLS[28], uLT[16], uLF[12], uEl[8]; uniform float uRifl, uEsp;
out vec4 oC;
` + FS_COMUNE + `
void main() {
  vec3 n = normalize(vN), v = normalize(uCam - vP); if (!gl_FrontFacing) n = -n;
  float nv = max(dot(n, v), 0.0), fr = pow(1.0 - nv, 5.0), ao = mix(0.30, 1.0, vAO); vec3 r = reflect(-v, n), col;
  if (uTipo == 0) {          // vernice: il colore sotto, le scaglie di metallo, e sopra il trasparente che fa da specchio
    float taglio = mix(1.0, 0.5, uPar.y * (1.0 - nv) * (1.0 - nv));
    vec3 sotto = uCol * diff(n) * taglio * ao + uCol * amb(r, uPar.x) * 0.5 * uPar.y * ao;
    float F = 0.045 + 0.955 * fr;
    col = sotto * (1.0 - F) + amb(r, 0.012) * F * uPar.z * mix(0.45, 1.0, ao);
    float d = 1.0; vec3 no = normalize(vNo);
    if (abs(no.y) > 0.42) { vec2 q = vO.xz; for (int i = 0; i < uNS; i++) d = min(d, dseg(q, uLS[i])); }
    if (no.z > 0.5) { vec2 q = vec2(vO.x, abs(vO.y)); for (int i = 0; i < uNT; i++) d = min(d, dseg(q, uLT[i])); }
    if (abs(no.x) > 0.5) { vec2 q = vec2(abs(vO.y), vO.z); for (int i = 0; i < uNF; i++) d = min(d, dseg(q, uLF[i])); }
    float w = fwidth(d) * 0.75; col = mix(col, vec3(0.006), (1.0 - smoothstep(0.0019 - w, 0.0019 + w, d)) * 0.94 * step(d, 0.5));
  } else if (uTipo == 1) {   // vetro scuro
    float F = 0.065 + 0.935 * fr; col = uCol * diff(n) + amb(r, 0.008) * F * 0.62;
  } else if (uTipo == 2) {   // plastica, gomma liscia, nero lucido
    float F = 0.04 + 0.96 * fr; col = uCol * diff(n) * ao + amb(r, uPar.x) * F * uPar.z * ao;
  } else if (uTipo == 3) {   // metallo
    vec3 F = uCol + (1.0 - uCol) * fr; col = amb(r, uPar.x) * F * mix(0.4, 1.0, ao) + uCol * diff(n) * 0.25 * uPar.x * ao;
  } else if (uTipo == 4) {   // faro: l'interno scuro, i proiettori, la firma di luce, e il vetro sopra
    vec2 q = vec2(abs(vO.y), vO.z); vec3 lc = vec3(0.012) + amb(r, 0.35) * 0.12;
    for (int i = 0; i < 8; i++) { vec4 e = uEl[i]; if (e.z <= 0.0) continue; float dd = length(q - e.xy);
      lc = mix(lc, vec3(0.30, 0.31, 0.33) * (0.4 + diff(n)), (1.0 - smoothstep(e.z * 0.92, e.z, dd)) * smoothstep(e.z * 0.60, e.z * 0.70, dd));
      lc += vec3(0.82, 0.90, 1.0) * e.w * (1.0 - smoothstep(e.z * 0.35, e.z * 0.62, dd)); }
    float d = 1.0; for (int i = 0; i < uNS; i++) d = min(d, dseg(q, uLS[i]));
    lc += vec3(1.0, 0.985, 0.95) * uPar.w * (1.0 - smoothstep(uPar.x * 0.55, uPar.x, d));
    col = lc + amb(r, 0.008) * (0.05 + 0.95 * fr);
  } else if (uTipo == 5) {   // fanale: rosso (o arancio), con i tratti accesi
    vec2 q = vec2(abs(vO.y), vO.z); float d = 1.0; for (int i = 0; i < uNS; i++) d = min(d, dseg(q, uLS[i]));
    float riga = 1.0 - smoothstep(uPar.x * 0.5, uPar.x, d), righine = 0.8 + 0.2 * sin(q.x * 520.0);
    col = uCol * (0.07 * diff(n) + uPar.w * riga * righine) + amb(r, 0.012) * (0.05 + 0.95 * fr);
  } else if (uTipo == 6) {   // griglia a nido d'ape
    vec2 q = vec2(vO.y, vO.z) / uPar.x, s = vec2(1.0, 1.7320508), a = mod(q, s) - s * 0.5, b = mod(q - s * 0.5, s) - s * 0.5, g = dot(a, a) < dot(b, b) ? a : b; g = abs(g);
    float bordo = 0.5 - max(dot(g, vec2(0.5, 0.8660254)), g.x), fino = clamp(fwidth(q.x) * 1.5, 0.0, 1.0), maglia = mix(1.0 - smoothstep(0.07, 0.12, bordo), 0.32, fino);
    col = mix(vec3(0.003), uCol * diff(n) * 2.2 + amb(r, 0.4) * 0.05, maglia) * ao;
  } else if (uTipo == 7) {   // gomma: fianco liscio, battistrada con scanalature e tasselli
    float rho = length(vO.xz), th = atan(vO.z, vO.x), t = vO.y, R = uEl[0].x, lb = uEl[0].y;
    float batt = smoothstep(R - 0.016, R - 0.006, rho);
    float g1 = min(min(abs(t - lb * 0.27), abs(t + lb * 0.27)), min(abs(t - lb * 0.68), abs(t + lb * 0.68)));
    float sc = (1.0 - smoothstep(0.0045, 0.0075, g1)) * batt;
    float tas = (1.0 - smoothstep(0.06, 0.10, abs(fract(th * 9.5493 + sign(t) * 0.25 + abs(t) * 3.0) - 0.5))) * smoothstep(lb * 0.72, lb * 0.80, abs(t)) * batt;
    float sca = max(sc, tas);
    float filo = (1.0 - smoothstep(0.0, 0.0025, abs(rho - R * 0.80))) * (1.0 - batt);
    vec3 alb = uCol * (1.0 - 0.8 * sca) * (1.0 + 0.6 * filo);
    float F = 0.04 + 0.96 * fr; col = alb * diff(n) * 1.6 * ao + amb(r, mix(0.35, 0.75, batt)) * F * mix(0.55, 0.10, batt) * (1.0 - sca) * ao;
  } else if (uTipo == 8) {   // disco del freno: metallo spazzolato, con le feritoie
    float rho = length(vO.xz), th = atan(vO.z, vO.x); float spaz = 0.86 + 0.14 * sin(rho * 1700.0);
    float fer = 1.0 - smoothstep(0.012, 0.022, abs(fract(th * 1.9099 + rho * 4.5) - 0.5)); fer *= smoothstep(uEl[0].x, uEl[0].x + 0.006, rho) * (1.0 - smoothstep(uEl[0].y - 0.006, uEl[0].y, rho));
    vec3 F = uCol + (1.0 - uCol) * fr; col = (amb(r, 0.28) * F * spaz + uCol * diff(n) * 0.12) * (1.0 - 0.85 * fer) * ao;
  } else {                   // carbonio: la trama a spina sotto il trasparente
    vec3 no = abs(normalize(vNo)); vec2 q = (no.z > 0.6 ? vO.xy : no.y > 0.6 ? vO.xz : vO.yz) * 210.0; vec2 c = floor(q), f = fract(q);
    float tw = mod(c.x + c.y, 4.0) < 2.0 ? 1.0 : 0.0, filo = mix(sin(f.x * 3.14159), sin(f.y * 3.14159), tw), lon = clamp(fwidth(q.x), 0.0, 1.0);
    vec3 alb = uCol * (0.6 + 1.6 * mix(filo * (0.5 + tw), 0.6, lon));
    float F = 0.045 + 0.955 * fr; col = alb * diff(n) * ao * (1.0 - F) + amb(r, 0.02) * F * mix(0.45, 1.0, ao);
  }
  if (uRifl > 0.5) col *= exp(-max(vP.z, 0.0) * 1.5);
  oC = vec4(pow(aces(col * uEsp), vec3(0.4545)), 1.0);
}`;
const VS_PAV = `#version 300 es
layout(location=0) in vec3 aP; uniform mat4 uVP; out vec3 vP; void main() { vP = aP; gl_Position = uVP * vec4(aP, 1.0); }`;
const FS_PAV = `#version 300 es
precision highp float;
in vec3 vP; uniform vec3 uCam; uniform vec4 uOmbra, uRu[4]; uniform float uGiro; out vec4 oC;
void main() {
  vec2 p = vP.xy; float d = length(p); vec3 v = normalize(uCam - vP);
  // l'ombra sotto l'auto: morbida attorno alla sagoma, più fitta sotto le ruote
  vec2 q = abs(p - vec2(uOmbra.z, 0.0)) - vec2(uOmbra.x - 0.45, uOmbra.y - 0.40); float sd = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - 0.40;
  float om = 1.0 - 0.80 * (1.0 - smoothstep(-0.30, 0.55, sd)) - 0.14 * (1.0 - smoothstep(-0.05, 1.6, sd));
  for (int i = 0; i < 4; i++) { vec2 w = (p - uRu[i].xy) / vec2(uRu[i].z, uRu[i].w); om *= 1.0 - 0.75 * (1.0 - smoothstep(0.35, 1.5, length(w))); }
  float lontano = smoothstep(4.5, 13.0, d);
  vec3 base = mix(vec3(0.115, 0.118, 0.128), vec3(0.058, 0.060, 0.068), smoothstep(1.0, 7.0, d));
  // la pedana: un anello chiaro appena accennato, con le tacche
  float an = 1.0 - smoothstep(0.0, 0.018, abs(d - 3.35)); float a = atan(p.y, p.x) + uGiro; float tac = (1.0 - smoothstep(0.03, 0.05, abs(fract(a * 3.8197) - 0.5) * 2.0 * 0.26)) * (1.0 - smoothstep(0.0, 0.07, abs(d - 3.2)));
  base += vec3(0.05) * an + vec3(0.03) * tac * step(3.13, d);
  vec3 col = mix(base * om, vec3(0.036, 0.038, 0.045), lontano);
  float fres = pow(1.0 - max(v.z, 0.0), 4.0), rifl = (0.30 + 0.45 * fres) * (1.0 - lontano);
  oC = vec4(col, 1.0 - rifl);
}`;
const VS_SFONDO = `#version 300 es
layout(location=0) in vec3 aP; uniform mat4 uInv; out vec3 vD; void main() { vec4 a = uInv * vec4(aP.xy, -1.0, 1.0), b = uInv * vec4(aP.xy, 1.0, 1.0); vD = b.xyz / b.w - a.xyz / a.w; gl_Position = vec4(aP.xy, 0.999, 1.0); }`;
const FS_SFONDO = `#version 300 es
precision highp float;
in vec3 vD; out vec4 oC;
void main() { vec3 d = normalize(vD); float t = max(d.z, 0.0); vec3 c = mix(vec3(0.036, 0.038, 0.045), vec3(0.062, 0.066, 0.078), smoothstep(0.0, 0.55, t)) * (1.0 - 0.3 * smoothstep(0.5, 1.0, t));
  oC = vec4(c, 1.0); }`;

function creaGL(canvas, opz = {}) {   // opz.alpha: la tela resta trasparente dove non si disegna (serve per posare l'auto sopra un altro disegno)
  const gl = canvas.getContext('webgl2', { antialias: true, alpha: !!opz.alpha, powerPreference: 'high-performance' }); if (!gl) return null;
  const sh = (tipo, src) => { const s = gl.createShader(tipo); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error('shader: ' + gl.getShaderInfoLog(s)); return s; };
  const prog = (vs, fs) => { const p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error('programma: ' + gl.getProgramInfoLog(p));
    const U = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); for (let i = 0; i < n; i++) { const inf = gl.getActiveUniform(p, i), nome = inf.name.replace('[0]', ''); U[nome] = gl.getUniformLocation(p, inf.name); } return { p, U }; };
  const pAuto = prog(VS_AUTO, FS_AUTO), pPav = prog(VS_PAV, FS_PAV), pSf = prog(VS_SFONDO, FS_SFONDO);
  // una maglia sulla scheda grafica: punti [posizione, normale, ombra], triangoli raggruppati per materiale
  function carica(m) {
    const n = m.O.length, nT = m.K.length, V = new Float32Array(n * 7), ord = Array.from({ length: nT }, (_, i) => i).filter(t => m.K[t] >= 0).sort((a, b) => m.K[a] - m.K[b]), I = new Uint32Array(ord.length * 3), gruppi = [];
    for (let i = 0; i < n; i++) { V[i * 7] = m.P[i * 3]; V[i * 7 + 1] = m.P[i * 3 + 1]; V[i * 7 + 2] = m.P[i * 3 + 2]; V[i * 7 + 3] = m.N[i * 3]; V[i * 7 + 4] = m.N[i * 3 + 1]; V[i * 7 + 5] = m.N[i * 3 + 2]; V[i * 7 + 6] = m.O[i]; }
    ord.forEach((t, q) => { I[q * 3] = m.T[t * 3]; I[q * 3 + 1] = m.T[t * 3 + 1]; I[q * 3 + 2] = m.T[t * 3 + 2]; const k = m.K[t], g = gruppi[gruppi.length - 1]; if (g && g.k === k) g.n += 3; else gruppi.push({ k, da: q * 3, n: 3 }); });
    const vao = gl.createVertexArray(), vb = gl.createBuffer(), ib = gl.createBuffer(); gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, V, gl.STATIC_DRAW); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, I, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 28, 0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 28, 12); gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 1, gl.FLOAT, false, 28, 24);
    gl.bindVertexArray(null);
    return { vao, vb, ib, gruppi, punti: n, triangoli: ord.length, libera() { gl.deleteBuffer(vb); gl.deleteBuffer(ib); gl.deleteVertexArray(vao); } };
  }
  const quad = carica({ P: [-1, -1, 0, 3, -1, 0, -1, 3, 0], N: [0, 0, 1, 0, 0, 1, 0, 0, 1], O: [1, 1, 1], G: [0, 0, 0], T: [0, 1, 2], K: [0] });
  const pav = (() => { const m = nuovaMaglia(), R = 16, n = 48; vtx(m, 0, 0, 0, 0, 0, 1); for (let i = 0; i <= n; i++) vtx(m, Math.cos(i / n * 2 * PI) * R, Math.sin(i / n * 2 * PI) * R, 0, 0, 0, 1); for (let i = 1; i <= n; i++) tri(m, 0, i, i + 1, 0); return carica(m); })();
  const zero4 = new Float32Array(4), buf = n => new Float32Array(n * 4);
  const S = { gl, carica, vp: null, cam: [0, 0, 0], esp: 1.0, sole: [0, 0, 1, 0],
    inizio(w, h, VP, inv, cam, trasparente) {
      gl.viewport(0, 0, w, h); gl.disable(gl.BLEND); gl.depthMask(true); if (trasparente) gl.clearColor(0, 0, 0, 0); else gl.clearColor(0.036, 0.038, 0.045, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      S.vp = VP; S.cam = cam;
      if (inv) { gl.disable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE); gl.useProgram(pSf.p); gl.uniformMatrix4fv(pSf.U.uInv, false, inv); gl.bindVertexArray(quad.vao); gl.drawElements(gl.TRIANGLES, 3, gl.UNSIGNED_INT, 0); }
      gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.enable(gl.CULL_FACE); gl.cullFace(gl.BACK);
    },
    // geo: maglia caricata; M: dove sta; mats: materiali (per indice K); extra: { linee: {S, T, F}, perK: { [k]: { S: [...], el: [...] } } }; rifl: è il riflesso sul pavimento
    disegna(geo, M, mats, extra, rifl) {
      const U = pAuto.U; gl.useProgram(pAuto.p); gl.uniformMatrix4fv(U.uVP, false, S.vp); gl.uniformMatrix4fv(U.uM, false, M);
      gl.uniform3f(U.uCam, S.cam[0], S.cam[1], rifl ? -S.cam[2] : S.cam[2]); gl.uniform1f(U.uRifl, rifl ? 1 : 0); gl.uniform1f(U.uEsp, S.esp); gl.uniform4fv(U.uSole, S.sole);
      const det = M[0] * (M[5] * M[10] - M[6] * M[9]) - M[4] * (M[1] * M[10] - M[2] * M[9]) + M[8] * (M[1] * M[6] - M[2] * M[5]);
      gl.frontFace((det < 0) !== !!rifl ? gl.CW : gl.CCW); gl.bindVertexArray(geo.vao);
      for (const g of geo.gruppi) {
        const mt = mats[g.k] || MATERIALI[g.k] || MATERIALI[K.NERO], ex = extra && extra.perK && extra.perK[g.k];
        gl.uniform1i(U.uTipo, mt.tipo); gl.uniform3fv(U.uCol, mt.col); gl.uniform4fv(U.uPar, mt.par);
        let nS = 0, nT = 0, nF = 0;
        if (mt.linee && extra && extra.linee) { const L = extra.linee; nS = L.S.length / 4; nT = L.T.length / 4; nF = L.F.length / 4; if (nS) gl.uniform4fv(U.uLS, L.S); if (nT) gl.uniform4fv(U.uLT, L.T); if (nF) gl.uniform4fv(U.uLF, L.F); }
        if (ex && ex.S) { nS = ex.S.length / 4; gl.uniform4fv(U.uLS, ex.S); }
        gl.uniform1i(U.uNS, nS); gl.uniform1i(U.uNT, nT); gl.uniform1i(U.uNF, nF);
        if (mt.tipo === 4 || mt.tipo === 7 || mt.tipo === 8) { const e = buf(8); if (ex && ex.el) e.set(ex.el); gl.uniform4fv(U.uEl, e); }
        if (mt.dueFacce) gl.disable(gl.CULL_FACE); else gl.enable(gl.CULL_FACE);
        gl.drawElements(gl.TRIANGLES, g.n, gl.UNSIGNED_INT, g.da * 4);
      }
    },
    pavimento(ombra, ruote, giro) {
      const U = pPav.U; gl.useProgram(pPav.p); gl.uniformMatrix4fv(U.uVP, false, S.vp); gl.uniform3fv(U.uCam, S.cam); gl.uniform4fv(U.uOmbra, ombra); gl.uniform4fv(U.uRu, ruote); gl.uniform1f(U.uGiro, giro || 0);
      gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.frontFace(gl.CCW); gl.disable(gl.CULL_FACE); gl.bindVertexArray(pav.vao); gl.drawElements(gl.TRIANGLES, pav.triangoli * 3, gl.UNSIGNED_INT, 0); gl.disable(gl.BLEND); gl.enable(gl.CULL_FACE);
    }
  };
  return S;
}
