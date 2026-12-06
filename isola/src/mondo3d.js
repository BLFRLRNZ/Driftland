// ---------- l'isola in 3D: il terreno, i palazzi, gli alberi, i muretti, le cose; e l'auto vista da dietro ----------
// La mappa resta quella di prima (x a est, y a sud, in metri): qui diventa un mondo con l'altezza (z), guardato da una telecamera che segue l'auto.
// Nel 3D la y è capovolta (y = -y della mappa), così il mondo non esce allo specchio.
const MOD3 = [disegnoGT, disegnoFuretto];
/*@auto_npc.js@*/
const col3 = c => { if (Array.isArray(c)) return c; if (c[0] === '#') return [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)]; const m = c.match(/[\d.]+/g); return m ? [+m[0], +m[1], +m[2]] : [128, 128, 128]; };
const sc3 = (c, k) => [Math.min(255, c[0] * k), Math.min(255, c[1] * k), Math.min(255, c[2] * k)];
const mix3 = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
function seme3(x, y) { let a = (Math.imul(Math.round(x * 7), 374761393) ^ Math.imul(Math.round(y * 7), 668265263)) >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const NEBBIA = 'float nebbia(float d) { return 1.0 - exp(-d * d * uNeb.a); }';
const VS_T = `#version 300 es
layout(location=0) in vec2 aP; uniform mat4 uVP; uniform vec4 uQ, uUV; out vec2 vUV; out vec3 vW;
void main() { vec2 m = uQ.xy + aP * uQ.z; vW = vec3(m.x, -m.y, uQ.w); vUV = uUV.xy + aP * uUV.zw; gl_Position = uVP * vec4(vW, 1.0); }`;
const FS_T = `#version 300 es
precision highp float;
in vec2 vUV; in vec3 vW; uniform sampler2D uT, uNub; uniform vec3 uCam, uNubi; uniform vec4 uNeb; out vec4 oC;
${NEBBIA}
void main() { float om = 1.0 - uNubi.z * smoothstep(0.5, 0.72, texture(uNub, vW.xy / 430.0 + uNubi.xy).r);   // l'ombra delle nuvole che passano
  oC = vec4(mix(texture(uT, vUV).rgb * om, uNeb.rgb, nebbia(length(uCam - vW))), 1.0); }`;
const VS_M = `#version 300 es
layout(location=0) in vec3 aP; layout(location=1) in vec4 aN; layout(location=2) in vec4 aC;
uniform mat4 uVP, uM; out vec3 vP, vN; out vec4 vC;
void main() { vec4 w = uM * vec4(aP, 1.0); vP = w.xyz; vN = mat3(uM) * aN.xyz; vC = aC; gl_Position = uVP * w; }`;
// I MATERIALI. Il quarto numero del colore di ogni punto dice di che cosa è fatta la faccia (tutto calcolato qui, senza tessiture, tranne le insegne):
//   0 vetro liscio · 16 finestra · 24 vetrata a griglia · 32 vetrina · 40 porta · 48 serranda · 56 ringhiera   (dalla 16 in su i colori dei quattro spigoli
//   portano la posizione dentro il rettangolo, e il blu uno stile: vedi quadUV nel cantiere)
//   96 insegna (casella dell'atlante) · 104 insegna ritagliata (solo le lettere) · 128 luce · 160 vernice lucida delle auto · 176 metallo dei cerchi
//   210 ghiaia · 212 piastrelle di terrazza · 214 prato · 216 pannelli solari
//   230 coppi · 232 scandole · 234 lamiera aggraffata
//   244 lamiera ondulata · 246 doghe · 248 intonaco · 250 mattoni · 252 pietra · 254 telo a righe · 255 tinta unita
const FS_M = `#version 300 es
precision highp float;
in vec3 vP, vN; in vec4 vC; uniform vec3 uCam, uSoleD, uNubi; uniform vec4 uNeb, uAuto; uniform sampler2D uNub, uAtl; out vec4 oC;
${NEBBIA}
float h21(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
void main() {
  vec3 da = uAuto.xyz - uCam; float La = length(da); da /= La; float ta = dot(vP - uCam, da);
  if (ta < La - 2.6) { float ra = length(vP - uCam - da * ta) / (uAuto.w * ta / La);   // dentro il cono che va dalla telecamera all'auto: via (col bordo a puntini, che sfuma)
    if (ra < 1.0 && (ra < 0.86 || mod(gl_FragCoord.x + gl_FragCoord.y, 2.0) < 1.0)) discard; }
  vec3 n = normalize(vN); if (!gl_FrontFacing) n = -n;
  float om = 1.0 - uNubi.z * smoothstep(0.5, 0.72, texture(uNub, vP.xy / 430.0 + uNubi.xy).r);
  float luce = (0.66 + 0.385 * max(dot(n, uSoleD), 0.0) * (om * 0.5 + 0.5)) * (0.88 + 0.12 * smoothstep(0.0, 2.2, vP.z)) * (om * 0.5 + 0.5);   // al sole e in ombra; verso terra un po' più scuro
  int m = int(vC.a * 255.0 + 0.5); vec3 col = vC.rgb;
  // le coordinate lungo la faccia: per i muri (lungo il muro, in altezza), per i tetti (lungo la gronda, lungo la pendenza)
  vec2 tg = length(n.xy) > 0.01 ? normalize(vec2(-n.y, n.x)) : vec2(1.0, 0.0); vec2 wu = vec2(dot(vP.xy, tg), vP.z);
  float fz = fwidth(vP.z), fu = fwidth(wu.x), fxy = max(fwidth(vP.x), fwidth(vP.y));
  float rum = texture(uNub, vP.xy * 0.117).r, rmu = texture(uNub, wu * 0.043 + n.xy * 2.7).r;
  vec2 uv = vC.rg; float id = floor(vC.b * 255.0 + 0.5);
  vec2 auv = vec2((mod(id, 8.0) + uv.x) / 8.0, (floor(id / 8.0) + 1.0 - uv.y) / 32.0), adx = dFdx(auv), ady = dFdy(auv);
  if (m < 64) {
    vec3 v = normalize(uCam - vP); float fr = pow(1.0 - max(dot(n, v), 0.0), 3.0); vec3 cielo = vec3(0.70, 0.80, 0.92);
    if (m < 8) col = mix(col * luce, cielo, 0.22 + 0.55 * fr);                                   // vetro liscio
    else if (m < 20) {                                                                           // una finestra: davanzale, cornice, montanti, e dietro il vetro tende e tapparelle
      float st = mod(id, 8.0), rnd = floor(id / 8.0) / 31.0;
      vec3 tel = st < 0.5 ? vec3(0.94, 0.93, 0.89) : st < 1.5 ? vec3(0.37, 0.26, 0.18) : st < 2.5 ? vec3(0.26, 0.28, 0.31) : st < 3.5 ? vec3(0.23, 0.39, 0.28) : st < 4.5 ? vec3(0.86, 0.81, 0.69) : vec3(0.55, 0.20, 0.17);
      float bx = min(uv.x, 1.0 - uv.x), by = 1.0 - uv.y;
      if (uv.y < 0.075) col = tel * 1.05 * luce;
      else if (bx < 0.085 || by < 0.06) col = tel * luce;
      else if (abs(uv.x - 0.5) < 0.026 || abs(uv.y - 0.62) < 0.018) col = tel * 0.93 * luce;
      else { col = mix(vec3(0.13, 0.17, 0.23) * (0.8 + 0.5 * uv.y), cielo, 0.2 + 0.55 * fr);
        if (rnd < 0.3 && uv.y > 0.93 - (0.18 + rnd * 1.9)) col = vec3(0.76, 0.74, 0.68) * (0.9 + 0.1 * step(0.5, fract(uv.y * 16.0))) * luce;            // la tapparella, più o meno giù
        else if (rnd > 0.62 && abs(uv.x - 0.5) > 0.44 - (rnd - 0.62) * 0.8) col = mix(col, (rnd > 0.85 ? vec3(0.93, 0.80, 0.62) : vec3(0.92, 0.91, 0.86)) * luce, 0.82); }   // le tende ai lati
    } else if (m < 28) {                                                                         // la vetrata dei palazzi di vetro: una griglia di montanti e di solai
      float gx = fract(wu.x / 1.35), gz = fract(wu.y / 3.4), mo = step(gx, 0.06) * clamp(1.6 - fu * 5.0, 0.0, 1.0), so = step(gz, 0.11);
      col = mix(col * luce * (0.92 + 0.16 * h21(floor(vec2(wu.x / 1.35, wu.y / 3.4)))), cielo, 0.24 + 0.55 * fr); col = mix(col, vC.rgb * 0.62 * luce, max(mo * 0.75, so));
    } else if (m < 36) {                                                                         // una vetrina: cornice, tre vetri, e dentro la merce
      float st = mod(id, 8.0), rnd = floor(id / 8.0) / 31.0; float bx = min(uv.x, 1.0 - uv.x);
      vec3 tel = st < 0.5 ? vec3(0.18, 0.19, 0.21) : st < 1.5 ? vec3(0.90, 0.89, 0.85) : st < 2.5 ? vec3(0.40, 0.27, 0.18) : st < 3.5 ? vec3(0.18, 0.33, 0.26) : vec3(0.55, 0.18, 0.16);
      if (uv.y < 0.16) col = tel * 0.85 * luce; else if (bx < 0.05 || uv.y > 0.93 || abs(fract(uv.x * 3.0) - 0.5) > 0.47) col = tel * luce;
      else { vec3 dentro = vec3(0.10, 0.11, 0.13) + 0.5 * vec3(h21(vec2(floor(uv.x * 9.0), rnd)), h21(vec2(floor(uv.x * 9.0) + 7.0, rnd)), h21(vec2(floor(uv.x * 9.0) + 13.0, rnd))) * step(uv.y, 0.36 + 0.3 * h21(vec2(floor(uv.x * 9.0), rnd + 3.0)));
        col = mix(dentro, cielo, 0.16 + 0.5 * fr); }
    } else if (m < 44) {                                                                         // una porta: cornice, due specchi, la maniglia
      float st = mod(id, 8.0); float bx = min(uv.x, 1.0 - uv.x);
      vec3 legno = st < 0.5 ? vec3(0.36, 0.24, 0.16) : st < 1.5 ? vec3(0.24, 0.30, 0.22) : st < 2.5 ? vec3(0.44, 0.17, 0.15) : st < 3.5 ? vec3(0.18, 0.25, 0.33) : st < 4.5 ? vec3(0.29, 0.20, 0.14) : vec3(0.82, 0.80, 0.74);
      col = legno; if (bx < 0.1 || uv.y > 0.94) col = legno * 1.35 + 0.08; else if ((abs(uv.y - 0.3) < 0.2 || abs(uv.y - 0.72) < 0.16) && bx > 0.2) col = legno * 0.82;
      if (length((uv - vec2(0.8, 0.5)) * vec2(1.0, 2.2)) < 0.05) col = vec3(0.85, 0.75, 0.4);
      col *= luce;
    } else if (m < 52) {                                                                         // una serranda o la porta di un garage: doghe
      float st = mod(id, 8.0); vec3 c0 = st < 0.5 ? vec3(0.62, 0.65, 0.68) : st < 1.5 ? vec3(0.86, 0.85, 0.80) : st < 2.5 ? vec3(0.25, 0.42, 0.32) : st < 3.5 ? vec3(0.22, 0.35, 0.55) : vec3(0.60, 0.22, 0.18);
      float bx = min(uv.x, 1.0 - uv.x); col = c0 * (0.88 + 0.12 * step(0.35, fract(uv.y * 11.0))); if (bx < 0.035 || uv.y > 0.95) col = c0 * 0.6; col *= luce;
    } else {                                                                                    // una ringhiera di ferro: corrimano, corrente in basso e bacchette (da lontano, una retina)
      float st = mod(id, 8.0); vec3 c0 = st < 0.5 ? vec3(0.21, 0.22, 0.25) : st < 1.5 ? vec3(0.90, 0.90, 0.87) : st < 2.5 ? vec3(0.17, 0.31, 0.23) : vec3(0.36, 0.25, 0.17);
      if (uv.y < 0.9 && uv.y > 0.1) { if (fu > 0.045) { if (mod(gl_FragCoord.x + gl_FragCoord.y, 2.0) < 1.0) discard; } else if (fract(wu.x / 0.14) > 0.3) discard; }
      col = c0 * luce;
    }
  } else if (m < 120) {                                                                          // un'insegna: la sua casella nell'atlante
    vec4 t = textureGrad(uAtl, auv, adx, ady); if (m >= 100 && t.a < 0.5) discard; col = t.rgb * min(1.0, luce * 1.12);
  } else if (m < 150) col = min(vC.rgb * 1.2, vec3(1.0));                                        // le luci non prendono ombra
  else if (m < 192) {                                                                            // la vernice lucida delle auto (160) e il metallo dei cerchi (176): un velo di cielo e il riflesso del sole
    vec3 v = normalize(uCam - vP), hh = normalize(v + uSoleD); float fr = pow(1.0 - max(dot(n, v), 0.0), 4.0), lucido = m < 170 ? 1.0 : 0.0, sp = pow(max(dot(n, hh), 0.0), mix(22.0, 64.0, lucido));
    col = mix(col * luce, vec3(0.70, 0.80, 0.92), mix(0.14, 0.05, lucido) + 0.3 * fr + 0.05 * max(n.z, 0.0)) + vec3(1.0, 0.98, 0.93) * sp * mix(0.3, 0.5, lucido) * (om * 0.6 + 0.4);
  }
  else if (m < 220) {
    if (m < 211) col *= luce * (0.88 + 0.24 * rum);                                              // tetti piani: ghiaia e guaina, a chiazze
    else if (m < 213) { vec2 q = floor(vP.xy / 0.62); col *= luce * (0.9 + 0.12 * mod(q.x + q.y, 2.0)) * (0.97 + 0.06 * rum); }   // terrazza: piastrelle a scacchi
    else if (m < 215) col *= luce * (0.8 + 0.4 * rum);                                           // prato
    else { vec2 pc = length(n.xy) > 0.01 ? vec2(wu.x, dot(vP.xy, normalize(n.xy))) : vP.xy; vec2 q = fract(pc / vec2(1.05, 1.7)); float riga = max(step(q.x, 0.06), step(q.y, 0.05)) * clamp(1.5 - fxy * 5.0, 0.0, 1.0);   // pannelli solari: celle scure che specchiano
      vec3 v = normalize(uCam - vP); col = mix(col * luce * (1.0 - 0.45 * riga), vec3(0.70, 0.80, 0.92), 0.12 + 0.4 * pow(1.0 - max(dot(n, v), 0.0), 3.0)); }
  } else if (m < 243) {
    float sf = clamp(1.5 - fz * 4.0 * 2.5, 0.0, 1.0);
    if (m < 231) col *= luce * mix(1.0, 0.9 + 0.13 * step(0.45, fract(vP.z * 4.0)), sf) * (0.95 + 0.1 * rum);          // tetti a falde: le file dei coppi
    else if (m < 233) { float riga = floor(vP.z * 4.5), gz = fract(vP.z * 4.5), gx = fract(wu.x / 0.55 + 0.5 * mod(riga, 2.0)); col *= luce * mix(1.0, (0.84 + 0.2 * h21(vec2(floor(wu.x / 0.55 + 0.5 * mod(riga, 2.0)), riga))) * (1.0 - 0.16 * step(gz, 0.16)) * (1.0 - 0.1 * step(gx, 0.07)), sf); }   // scandole sfalsate
    else col *= luce * (1.0 - 0.16 * step(fract(wu.x / 0.62), 0.09) * clamp(1.5 - fu * 5.0, 0.0, 1.0));              // lamiera aggraffata: le costole lungo la pendenza
  } else if (m < 245) col *= luce * (0.88 + 0.16 * smoothstep(0.0, 0.5, abs(fract(wu.x / 0.42) - 0.5) * 2.0) * clamp(1.6 - fu * 6.0, 0.0, 1.0)) * (0.95 + 0.1 * rmu);   // lamiera ondulata
  else if (m < 247) col *= luce * (1.0 - 0.17 * step(fract(wu.y / 0.27), 0.14) * clamp(1.6 - fz * 9.0, 0.0, 1.0)) * (0.96 + 0.08 * rmu);                              // doghe di legno
  else if (m < 249) col *= luce * (0.9 + 0.2 * rmu) * (0.93 + 0.07 * smoothstep(0.0, 1.6, vP.z));                                                                 // intonaco, con le sue chiazze
  else if (m < 251) { vec2 q = wu / vec2(0.66, 0.27); q.x += 0.5 * mod(floor(q.y), 2.0); vec2 f = fract(q); float sfm = clamp(1.5 - fz * 8.0, 0.0, 1.0);
    col *= luce * mix(0.95, (0.86 + 0.22 * h21(floor(q))) * (1.0 - 0.2 * max(step(f.x, 0.07), step(f.y, 0.14))), sfm); }                                         // mattoni
  else if (m < 253) { vec2 q = wu / vec2(0.95, 0.5); q.x += 0.5 * mod(floor(q.y), 2.0); vec2 f = fract(q); float sfm = clamp(1.5 - fz * 5.0, 0.0, 1.0);
    col *= luce * mix(0.95, (0.84 + 0.24 * h21(floor(q) + 3.0)) * (1.0 - 0.24 * max(step(f.x, 0.05), step(f.y, 0.09))), sfm); }                                  // pietra a blocchi
  else if (m < 255) col = mix(col, vec3(0.95, 0.93, 0.87), step(0.5, fract(wu.x / 0.56))) * luce;                                                                 // telo a righe (le tende)
  else col *= luce;
  oC = vec4(mix(col, uNeb.rgb, nebbia(length(uCam - vP))), 1.0);
}`;
const VS_C = `#version 300 es
layout(location=0) in vec2 aP; uniform mat4 uInv; out vec3 vD;
void main() { vec2 q = aP * 2.0 - 1.0; vec4 a = uInv * vec4(q, -1.0, 1.0), b = uInv * vec4(q, 1.0, 1.0); vD = b.xyz / b.w - a.xyz / a.w; gl_Position = vec4(q, 0.9999, 1.0); }`;
const FS_C = `#version 300 es
precision highp float;
in vec3 vD; uniform vec3 uSoleD; uniform vec4 uNeb; out vec4 oC;
void main() { vec3 d = normalize(vD); float t = clamp(d.z, 0.0, 1.0), s = max(dot(d, uSoleD), 0.0);
  vec3 c = mix(uNeb.rgb, vec3(0.29, 0.53, 0.86), 1.0 - exp(-t * 4.5)) + vec3(1.0, 0.93, 0.78) * (pow(s, 220.0) * 0.9 + pow(s, 10.0) * 0.16);
  oC = vec4(c, 1.0); }`;
const VS_F = `#version 300 es
layout(location=0) in vec3 aP; layout(location=1) in vec4 aO; layout(location=2) in vec4 aC;
uniform mat4 uVP; uniform vec3 uDx, uSu; out vec2 vUV; out vec4 vC; out vec3 vW;
void main() { vW = aP + uDx * aO.x + uSu * aO.y; vUV = aO.zw; vC = aC; gl_Position = uVP * vec4(vW, 1.0); }`;
const FS_F = `#version 300 es
precision highp float;
in vec2 vUV; in vec4 vC; in vec3 vW; uniform sampler2D uT; uniform vec3 uCam; uniform vec4 uNeb; out vec4 oC;
${NEBBIA}
void main() { float d = length(uCam - vW); oC = vec4(mix(vC.rgb, uNeb.rgb, nebbia(d)), texture(uT, vUV).a * vC.a * smoothstep(1.2, 4.5, d)); }   // vicino alla telecamera il fumo si dirada, così non copre la vista`;

// la triangolazione di un poligono qualsiasi (anche con rientranze): si tagliano via le «orecchie» una alla volta
function triangola(p) {
  const n = p.length, id = []; let A = 0; for (let i = 0; i < n; i++) { const a = p[i], b = p[(i + 1) % n]; A += a[0] * b[1] - b[0] * a[1]; id.push(i); }
  if (A < 0) id.reverse();
  const out = [], cr = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]); let giri = 0;
  while (id.length > 3 && giri++ < 4000) { let fatto = false;
    for (let i = 0; i < id.length; i++) { const a = id[(i + id.length - 1) % id.length], b = id[i], c = id[(i + 1) % id.length]; if (cr(p[a], p[b], p[c]) <= 1e-9) continue;
      let dentro = false; for (const q of id) { if (q === a || q === b || q === c) continue; if (cr(p[a], p[b], p[q]) >= 0 && cr(p[b], p[c], p[q]) >= 0 && cr(p[c], p[a], p[q]) >= 0) { dentro = true; break; } }
      if (dentro) continue; out.push(a, b, c); id.splice(i, 1); fatto = true; break; }
    if (!fatto) break; }
  for (let i = 1; i + 1 < id.length; i++) out.push(id[0], id[i], id[i + 1]);
  return out;
}

function creaMondo(M, canvas) {
  const R = creaGL(canvas); if (!R) return null;
  const gl = R.gl, an = gl.getExtension('EXT_texture_filter_anisotropic'), anMax = an ? Math.min(8, gl.getParameter(an.MAX_TEXTURE_MAX_ANISOTROPY_EXT)) : 0;
  const sh = (tipo, src) => { const s = gl.createShader(tipo); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error('shader: ' + gl.getShaderInfoLog(s)); return s; };
  const prog = (vs, fs) => { const p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error('programma: ' + gl.getProgramInfoLog(p));
    const U = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); for (let i = 0; i < n; i++) { const inf = gl.getActiveUniform(p, i); U[inf.name.replace('[0]', '')] = gl.getUniformLocation(p, inf.name); } return { p, U }; };
  const pT = prog(VS_T, FS_T), pM = prog(VS_M, FS_M), pC = prog(VS_C, FS_C), pF = prog(VS_F, FS_F);
  const NEB = [0.80, 0.88, 0.95, 1 / (560 * 560)];   // il colore dell'aria lontana (e dell'orizzonte), e quanto in fretta ci si perde dentro
  const os = M.ombraSole || [0.3, 0.44], ls = Math.hypot(os[0], os[1], 1), SOLE = [-os[0] / ls, os[1] / ls, 1 / ls];   // verso il sole: all'opposto di dove cadono le ombre dipinte sul terreno
  const ID = M4.id();
  function tess(src, mip) { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    if (mip) { gl.generateMipmap(gl.TEXTURE_2D); if (an) gl.texParameterf(gl.TEXTURE_2D, an.TEXTURE_MAX_ANISOTROPY_EXT, anMax); } return t; }
  const tela = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  // una maglia del mondo sulla scheda grafica: v = numeri a dieci a dieci [x, y, z, nx, ny, nz, r, g, b, tipo], i = triangoli
  function maglia(v, i) {
    const n = v.length / 10, buf = new ArrayBuffer(n * 20), F = new Float32Array(buf), B = new Int8Array(buf), U = new Uint8Array(buf);
    for (let q = 0, o = 0; q < n; q++, o += 10) { F[q * 5] = v[o]; F[q * 5 + 1] = v[o + 1]; F[q * 5 + 2] = v[o + 2]; const b = q * 20 + 12; B[b] = v[o + 3] * 127; B[b + 1] = v[o + 4] * 127; B[b + 2] = v[o + 5] * 127; U[b + 4] = v[o + 6]; U[b + 5] = v[o + 7]; U[b + 6] = v[o + 8]; U[b + 7] = v[o + 9]; }
    const vao = gl.createVertexArray(), vb = gl.createBuffer(), ib = gl.createBuffer(); gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, buf, gl.STATIC_DRAW); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint32Array(i), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 20, 0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 4, gl.BYTE, true, 20, 12); gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 4, gl.UNSIGNED_BYTE, true, 20, 16);
    gl.bindVertexArray(null); return { vao, n: i.length, punti: n };
  }
  // Il cantiere: chi costruisce le forme. I punti si danno nelle coordinate della mappa (y a sud) e finiscono in quelle del 3D.
  function cantiere() {
    const v = [], i = [], bb = [1e9, 1e9, -1e9, -1e9, 0]; let n = 0;
    const pt = (x, y, z, nx, ny, nz, c, a) => { v.push(x, -y, z, nx, -ny, nz, c[0], c[1], c[2], a); if (x < bb[0]) bb[0] = x; if (y < bb[1]) bb[1] = y; if (x > bb[2]) bb[2] = x; if (y > bb[3]) bb[3] = y; if (z > bb[4]) bb[4] = z; return n++; };
    const giro = (a, b, c, nx, ny, nz) => { const A = a * 10, Bq = b * 10, Cq = c * 10, ux = v[Bq] - v[A], uy = v[Bq + 1] - v[A + 1], uz = v[Bq + 2] - v[A + 2], wx = v[Cq] - v[A], wy = v[Cq + 1] - v[A + 1], wz = v[Cq + 2] - v[A + 2];
      if ((uy * wz - uz * wy) * nx + (uz * wx - ux * wz) * -ny + (ux * wy - uy * wx) * nz >= 0) i.push(a, b, c); else i.push(a, c, b); };
    const K = { v, i, bb,
      tri(a, b, c, N, col, alfa = 255) { const i0 = pt(a[0], a[1], a[2], N[0], N[1], N[2], col, alfa), i1 = pt(b[0], b[1], b[2], N[0], N[1], N[2], col, alfa), i2 = pt(c[0], c[1], c[2], N[0], N[1], N[2], col, alfa); giro(i0, i1, i2, N[0], N[1], N[2]); },
      quad(a, b, c, d, N, col, alfa = 255) { const i0 = pt(a[0], a[1], a[2], N[0], N[1], N[2], col, alfa), i1 = pt(b[0], b[1], b[2], N[0], N[1], N[2], col, alfa), i2 = pt(c[0], c[1], c[2], N[0], N[1], N[2], col, alfa), i3 = pt(d[0], d[1], d[2], N[0], N[1], N[2], col, alfa); giro(i0, i1, i2, N[0], N[1], N[2]); giro(i0, i2, i3, N[0], N[1], N[2]); },
      // la normale di una faccia inclinata, calcolata dai suoi punti: quella che guarda in su
      su(a, b, c) { const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], wx = c[0] - a[0], wy = c[1] - a[1], wz = c[2] - a[2]; let nx = uy * wz - uz * wy, ny = uz * wx - ux * wz, nz = ux * wy - uy * wx; const l = Math.hypot(nx, ny, nz) || 1; if (nz < 0) { nx = -nx; ny = -ny; nz = -nz; } return [nx / l, ny / l, nz / l]; },
      // un rettangolo «a coordinate»: i colori dei quattro spigoli (a, b in basso; c, d in alto) dicono dove si è dentro il rettangolo, e k è uno stile (o la casella di un'insegna)
      quadUV(a, b, c, d, N, k, alfa, gira = false) { const u0 = gira ? 255 : 0, u1 = 255 - u0, i0 = pt(a[0], a[1], a[2], N[0], N[1], N[2], [u0, 0, k], alfa), i1 = pt(b[0], b[1], b[2], N[0], N[1], N[2], [u1, 0, k], alfa), i2 = pt(c[0], c[1], c[2], N[0], N[1], N[2], [u1, 255, k], alfa), i3 = pt(d[0], d[1], d[2], N[0], N[1], N[2], [u0, 255, k], alfa); giro(i0, i1, i2, N[0], N[1], N[2]); giro(i0, i2, i3, N[0], N[1], N[2]); },
      // aggiunge in coda tutto quello che c'è in un altro cantiere
      unisci(D) { const base = n; for (let q = 0; q < D.v.length; q++) v.push(D.v[q]); n += D.v.length / 10; for (let q = 0; q < D.i.length; q++) i.push(D.i[q] + base); bb[0] = Math.min(bb[0], D.bb[0]); bb[1] = Math.min(bb[1], D.bb[1]); bb[2] = Math.max(bb[2], D.bb[2]); bb[3] = Math.max(bb[3], D.bb[3]); bb[4] = Math.max(bb[4], D.bb[4]); },
      // forme lisce: punti [x, y, z, nx, ny, nz, colore] e triangoli a indici
      forma(P, T, alfa = 255) { const b = P.map(q => pt(q[0], q[1], q[2], q[3], q[4], q[5], q[6], alfa)); for (let k = 0; k < T.length; k += 3) { const q = P[T[k]], r = P[T[k + 1]], s = P[T[k + 2]]; giro(b[T[k]], b[T[k + 1]], b[T[k + 2]], q[3] + r[3] + s[3], q[4] + r[4] + s[4], q[5] + r[5] + s[5]); } },
      // una scatola lungo il segmento a→b, larga w, da z0 a z1
      scatola(ax, ay, bx, by, w, z0, z1, ctop, cfi, teste = true) { const dx = bx - ax, dy = by - ay, L = Math.hypot(dx, dy) || 1, ux = dx / L, uy = dy / L, nx = -uy * w / 2, ny = ux * w / 2, p = [[ax + nx, ay + ny], [bx + nx, by + ny], [bx - nx, by - ny], [ax - nx, ay - ny]], q = (k, z) => [p[k][0], p[k][1], z];
        K.quad(q(0, z1), q(1, z1), q(2, z1), q(3, z1), [0, 0, 1], ctop); K.quad(q(0, z0), q(1, z0), q(1, z1), q(0, z1), [-uy, ux, 0], cfi); K.quad(q(3, z0), q(2, z0), q(2, z1), q(3, z1), [uy, -ux, 0], cfi);
        if (teste) { K.quad(q(0, z0), q(3, z0), q(3, z1), q(0, z1), [-ux, -uy, 0], cfi); K.quad(q(1, z0), q(2, z0), q(2, z1), q(1, z1), [ux, uy, 0], cfi); } },
      // un palo o un tronco: un prisma dritto
      tronco(x, y, r, z0, z1, col, lati = 5) { for (let q = 0; q < lati; q++) { const a0 = q / lati * 2 * PI, a1 = (q + 1) / lati * 2 * PI, am = (a0 + a1) / 2; K.quad([x + Math.cos(a0) * r, y + Math.sin(a0) * r, z0], [x + Math.cos(a1) * r, y + Math.sin(a1) * r, z0], [x + Math.cos(a1) * r, y + Math.sin(a1) * r, z1], [x + Math.cos(a0) * r, y + Math.sin(a0) * r, z1], [Math.cos(am), Math.sin(am), 0], col); } } };
    return K;
  }

  // ----- il mondo fermo: palazzi, muretti e alberi, a celle di 128 metri -----
  const CH = 128, nc = Math.ceil(M.W / CH), cant = new Array(nc * nc).fill(null);
  const cella = (x, y) => { const k = clamp(Math.floor(y / CH), 0, nc - 1) * nc + clamp(Math.floor(x / CH), 0, nc - 1); return cant[k] || (cant[k] = cantiere()); };
  const mediaTr = {}, media = nome => { if (mediaTr[nome]) return mediaTr[nome]; const tr = MAPPA.trame()[nome]; if (!tr) return mediaTr[nome] = [150, 150, 150]; const c = tela(16, 16), g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(tr, 0, 0, 16, 16); const d = g.getImageData(0, 0, 16, 16).data; let r = 0, v = 0, b = 0; for (let i = 0; i < d.length; i += 4) { r += d[i]; v += d[i + 1]; b += d[i + 2]; } return mediaTr[nome] = [r / 256, v / 256, b / 256]; };
  const PORTE = ['#5a3d2a', '#3f4a3a', '#6a2f28', '#2f3f52', '#4a3524'].map(col3), FERRO = col3('#62666f');
  const TENDE = ['#c8463a', '#2f7d5a', '#d9a52f', '#2f6fb8', '#e8e2d2', '#b8552f', '#3a8f8a'].map(col3);
/*@palazzi.js@*/
  function muretto(s) {
    const S = MAPPA.MURI[s.tipo]; if (!S) return; const dx = s.bx - s.ax, dy = s.by - s.ay, L = Math.hypot(dx, dy); if (L < 0.05) return;
    const ux = dx / L, uy = dy / L, K = cella((s.ax + s.bx) / 2, (s.ay + s.by) / 2), w = S.larg / 10, h = S.alt / 10, top = col3(S.top), fi = col3(S.fianco), e = w * 0.3;
    if (s.tipo === 'guard') {   // il guardrail: la lama e i paletti
      K.scatola(s.ax - ux * 0.05, s.ay - uy * 0.05, s.bx + ux * 0.05, s.by + uy * 0.05, 0.09, 0.40, 0.74, top, fi, false);
      for (let d = 0.4; d < L; d += 3.2) K.scatola(s.ax + ux * (d - 0.05), s.ay + uy * (d - 0.05), s.ax + ux * (d + 0.05), s.ay + uy * (d + 0.05), 0.14, 0, 0.66, fi, sc3(fi, 0.8));
    } else if (s.tipo === 'scoglio') {   // gli scogli: massi irregolari
      const r = seme3(s.ax, s.ay), ox = (s.ax + s.bx) / 2, oy = (s.ay + s.by) / 2, R0 = Math.max(0.8, L * 0.62) * (0.85 + r() * 0.3), hh = 0.6 + r() * 0.9, a0 = r() * 7, B = [], Tt = [];
      for (let q = 0; q < 6; q++) { const a = a0 + q / 6 * 2 * PI; B.push([ox + Math.cos(a) * R0 * (0.8 + r() * 0.4), oy + Math.sin(a) * R0 * (0.8 + r() * 0.4), 0]); Tt.push([ox + Math.cos(a + 0.2) * R0 * (0.4 + r() * 0.25), oy + Math.sin(a + 0.2) * R0 * (0.4 + r() * 0.25), hh * (0.8 + r() * 0.4)]); }
      for (let q = 0; q < 6; q++) { const q1 = (q + 1) % 6, N = K.su(B[q], B[q1], Tt[q1]); K.quad(B[q], B[q1], Tt[q1], Tt[q], N, sc3(fi, 0.85 + r() * 0.3)); }
      const cm = [ox, oy, hh * 1.05]; for (let q = 0; q < 6; q++) K.tri(cm, Tt[q], Tt[(q + 1) % 6], K.su(cm, Tt[q], Tt[(q + 1) % 6]), sc3(top, 0.9 + r() * 0.2));
    } else if (s.tipo === 'nj') {   // le barriere di cemento, a pezzi bianchi e rossi
      const np = Math.max(1, Math.round(L / 2)), ro = col3(S.tratti || '#d8443c'), bi = col3('#deded8'), k0 = Math.round((s.ax + s.ay) / 2);
      for (let q = 0; q < np; q++) { const c = (q + k0) % 2 ? ro : bi; K.scatola(s.ax + ux * (L * q / np - (q ? 0 : e)), s.ay + uy * (L * q / np - (q ? 0 : e)), s.ax + ux * (L * (q + 1) / np + (q === np - 1 ? e : 0)), s.ay + uy * (L * (q + 1) / np + (q === np - 1 ? e : 0)), 0.5, 0, h, sc3(c, 1.04), sc3(c, 0.93), q === 0 || q === np - 1); }
    } else K.scatola(s.ax - ux * e, s.ay - uy * e, s.bx + ux * e, s.by + uy * e, w, 0, h, top, fi);
  }
  const ALB = [['#2f6a2e', '#3d8034', '#58a046'], ['#2c6230', '#397a38', '#4f9442'], ['#3a742f', '#4c8f3a', '#6aac4e'], ['#6a8a2e', '#86a63a', '#a6c050'], ['#5e7a5a', '#768f6e', '#93a888']].map(c => c.map(col3));
  // un ciuffo di foglie: una palla irregolare, più chiara in alto e più scura sotto
  function ciuffo(K, r, x, y, zc, Rr, Rz, cols, NS, AN) {
    const P = [], T = [], a0 = r() * 7, nA = AN.length;
    P.push([x, y, zc - Rz * 0.92, 0, 0, -1, sc3(cols[0], 0.72)]);
    for (let j = 0; j < nA; j++) for (let q = 0; q < NS; q++) { const a = a0 + (q + (j % 2) * 0.5) / NS * 2 * PI, th = AN[j], kk = 0.84 + r() * 0.3, cx = Math.cos(th) * Math.cos(a), cy = Math.cos(th) * Math.sin(a), cz = Math.sin(th);
      P.push([x + cx * Rr * kk, y + cy * Rr * kk, zc + cz * Rz * kk, cx, cy, cz, sc3(mix3(cols[0], cols[2], sstep(-0.9, 0.9, cz)), 0.9 + r() * 0.2)]); }
    P.push([x, y, zc + Rz * 0.98, 0, 0, 1, sc3(cols[2], 1.06)]);
    const top = P.length - 1, id = (j, q) => 1 + j * NS + (q % NS);
    for (let q = 0; q < NS; q++) { T.push(0, id(0, q), id(0, q + 1), top, id(nA - 1, q), id(nA - 1, q + 1)); for (let j = 0; j + 1 < nA; j++) T.push(id(j, q), id(j, q + 1), id(j + 1, q + 1), id(j, q), id(j + 1, q + 1), id(j + 1, q)); }
    K.forma(P, T);
  }
  function albero(o) {
    const K = cella(o.x, o.y), r = seme3(o.x, o.y), k = o.k || 0, cols = ALB[k] || ALB[0], Rr = [1.1, 1.4, 0.85, 1.0, 0.75][k] * (o.s || 1) * 1.5, ulivo = k === 4;
    const h = (ulivo ? 2.2 : 2.6) + Rr * (ulivo ? 1.3 : 1.75) + r() * 0.8, Rz = Rr * (ulivo ? 0.7 : 0.82 + r() * 0.2), zc = h - Rz;
    K.tronco(o.x, o.y, 0.09 + Rr * 0.055, 0, zc - Rz * 0.2, col3(ulivo ? '#6b5d4a' : '#5e4630'));
    ciuffo(K, r, o.x, o.y, zc, Rr, Rz, cols, 8, [-0.95, -0.3, 0.3, 0.9]);
    // due o tre ciuffi più piccoli attorno, a mezza altezza e un po' in fuori: la chioma non è più una palla sola
    const n = 2 + (r() < 0.5 ? 1 : 0), a0 = r() * 7;
    for (let q = 0; q < n; q++) { const a = a0 + q / n * 2 * PI + (r() - 0.5) * 0.8, d = Rr * (0.55 + r() * 0.2), rr = Rr * (0.5 + r() * 0.18); ciuffo(K, r, o.x + Math.cos(a) * d, o.y + Math.sin(a) * d, zc + Rz * (-0.15 + r() * 0.45), rr, rr * 0.85, cols, 6, [-0.8, 0, 0.8]); }
  }
  const PIN = ['#1f4d30', '#27603a', '#33743f'].map(col3);
  function pino(o) {
    const K = cella(o.x, o.y), r = seme3(o.x, o.y), s = o.s || 1, Rr = 1.55 * s * 1.3, h = (5.4 + r() * 2.2) * (0.8 + 0.3 * s), NS = 7, a0 = r() * 7;
    K.tronco(o.x, o.y, 0.13, 0, 1.5, col3('#4f3a28'));
    for (let t = 0; t < 3; t++) { const zb = 1.0 + t * (h - 1.0) * 0.27, zt = t === 2 ? h : zb + (h - 1.0) * 0.5, rb = Rr * (1 - t * 0.27), P = [], T = [], sl = Math.atan2(rb, zt - zb), cn = Math.cos(sl), sn = Math.sin(sl);
      for (let q = 0; q < NS; q++) { const a = a0 + t + q / NS * 2 * PI, kk = 0.9 + r() * 0.2; P.push([o.x + Math.cos(a) * rb * kk, o.y + Math.sin(a) * rb * kk, zb, Math.cos(a) * cn, Math.sin(a) * cn, sn, sc3(PIN[t], 0.82 + r() * 0.16)]); }
      P.push([o.x, o.y, zt, 0, 0, 1, sc3(PIN[t], 1.25)]);
      for (let q = 0; q < NS; q++) { T.push(q, (q + 1) % NS, NS); K.tri([o.x, o.y, zb + 0.2], P[q], P[(q + 1) % NS], [0, 0, -1], sc3(PIN[0], 0.6)); }
      K.forma(P, T); }
  }
  function palma(o) {
    const K = cella(o.x, o.y), r = seme3(o.x, o.y), s = o.s || 1, h = (o.h || 7) * (0.85 + 0.2 * s), c0 = col3('#3e8c3e'), c1 = col3('#5ca848');
    K.tronco(o.x, o.y, 0.15, 0, h, col3('#8a6a44'));
    for (let q = 0; q < 9; q++) { const a = q / 9 * 2 * PI + r(), L = (2.3 + r() * 0.7) * s, ca = Math.cos(a), sa = Math.sin(a), w = 0.34 * s, tx = -sa * w, ty = ca * w;
      const A0 = [o.x - tx * 0.4, o.y - ty * 0.4, h], A1 = [o.x + tx * 0.4, o.y + ty * 0.4, h], B0 = [o.x + ca * L * 0.55 - tx, o.y + sa * L * 0.55 - ty, h + 0.3 * s], B1 = [o.x + ca * L * 0.55 + tx, o.y + sa * L * 0.55 + ty, h + 0.3 * s], Cc = [o.x + ca * L, o.y + sa * L, h - 0.8 * s];
      const n1 = K.su(A0, A1, B1), n2 = K.su(B0, B1, Cc);
      for (const sg of [1, -1]) { K.quad(A0, A1, B1, B0, n1.map(v => v * sg), sg > 0 ? c1 : c0); K.tri(B0, B1, Cc, n2.map(v => v * sg), sg > 0 ? c1 : c0); } }
  }
  for (const e of M.edifici) for (const P of e.parti) parte(P, e);
  traLeCase();
  for (const s of M.muri) muretto(s);
  let texBase3 = null;
  if (M.base) { const b = M.base, K = cella(b.cx, b.cy), N = [b.nx, b.ny, 0], GI = col3('#ffd23f'), at = (u, z, o) => [b.x + b.tx * u + b.nx * o, b.y + b.ty * u + b.ny * o, z], hw = b.larg / 2, za = b.alto;
    for (let q = 0; q < 12; q++) K.quad(at(-hw, q * za / 12, 0.06), at(hw, q * za / 12, 0.06), at(hw, (q + 1) * za / 12, 0.06), at(-hw, (q + 1) * za / 12, 0.06), N, col3(q % 2 ? '#8b9199' : '#777d85'));   // la serranda, a doghe
    K.quad(at(-hw - 0.3, 0, 0.09), at(-hw, 0, 0.09), at(-hw, za + 0.3, 0.09), at(-hw - 0.3, za + 0.3, 0.09), N, GI); K.quad(at(hw, 0, 0.09), at(hw + 0.3, 0, 0.09), at(hw + 0.3, za + 0.3, 0.09), at(hw, za + 0.3, 0.09), N, GI); K.quad(at(-hw, za, 0.09), at(hw, za, 0.09), at(hw, za + 0.3, 0.09), at(-hw, za + 0.3, 0.09), N, GI);
    const p = b.poli, n = p.length; for (let i = 0; i < n; i++) { const a = p[i], c = p[(i + 1) % n], L = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1; let wx = (c[1] - a[1]) / L, wy = -(c[0] - a[0]) / L; if ((a[0] - b.cx) * wx + (a[1] - b.cy) * wy < 0) { wx = -wx; wy = -wy; }
      K.quad([a[0] + wx * 0.07, a[1] + wy * 0.07, b.alt - 1.15], [c[0] + wx * 0.07, c[1] + wy * 0.07, b.alt - 1.15], [c[0] + wx * 0.07, c[1] + wy * 0.07, b.alt - 0.5], [a[0] + wx * 0.07, a[1] + wy * 0.07, b.alt - 0.5], [wx, wy, 0], GI); }   // la fascia gialla tutt'intorno
    // la scritta sul tetto, che si legge arrivando dalla strada
    const cv = tela(512, 512), g = cv.getContext('2d'); g.fillStyle = '#20232a'; g.fillRect(0, 0, 512, 512); g.translate(256, 256); g.rotate(Math.atan2(-b.nx, b.ny));
    g.strokeStyle = '#ffd23f'; g.lineWidth = 10; g.strokeRect(-236, -150, 472, 300); g.fillStyle = '#ffd23f'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = 'italic 800 76px system-ui, -apple-system, "Segoe UI", Roboto, Arial, sans-serif'; g.fillText('DRIFTLAND', 0, -22); g.font = '700 34px system-ui, -apple-system, "Segoe UI", Roboto, Arial, sans-serif'; g.fillStyle = '#e8e6e0'; g.fillText('G A R A G E', 0, 62);
    texBase3 = tess(cv, true); }
  const nEd = cant.map(K => K ? K.i.length : 0);
  cantD.forEach((Dq, k) => { if (Dq && Dq.i.length) (cant[k] || (cant[k] = cantiere())).unisci(Dq); cantD[k] = null; });   // i dettagli dei palazzi: dopo i volumi, così da lontano non si disegnano
  for (const o of M.alti) { if (o.t === 'albero') albero(o); else if (o.t === 'pino') pino(o); else if (o.t === 'palma') palma(o); }
  const celle = []; let nTri = 0;
  cant.forEach((K, k) => { if (!K || !K.i.length) return; const g = maglia(K.v, K.i), b = K.bb; nTri += K.i.length / 3; celle.push({ vao: g.vao, nEd: nEd[k], nTot: g.n, cx: (b[0] + b[2]) / 2, cy: (b[1] + b[3]) / 2, rad: Math.hypot(b[2] - b[0], b[3] - b[1], b[4]) / 2, alta: b[4] / 2 }); cant[k] = null; });

  // ----- i pali: lampioni, semafori e gli altri -----
  const GR = col3('#4f545c'), PALI = {};
  { const lamp = acceso => { const K = cantiere(); K.tronco(0, 0, 0.07, 0, 7, GR, 4); K.scatola(0, 0, 1.7, 0, 0.07, 6.92, 7.0, GR, GR); K.scatola(1.15, 0, 2.05, 0, 0.44, 6.86, 7.02, col3('#3c4048'), col3('#3c4048'));
      K.quad([1.28, -0.14, 6.855], [1.92, -0.14, 6.855], [1.92, 0.14, 6.855], [1.28, 0.14, 6.855], [0, 0, -1], col3(acceso ? '#fff3c4' : '#57534a'), acceso ? 128 : 255); return maglia(K.v, K.i); };
    PALI.lampione = lamp(1); PALI.lampioneGiu = lamp(0);   // abbattuto, si spegne
    let K;
    PALI.sem = [0, 1, 2, 3].map(acceso => { const K = cantiere(); K.tronco(0, 0, 0.07, 0, 4.0, GR, 4); K.scatola(-0.16, 0, 0.16, 0, 0.32, 4.0, 5.05, col3('#2a2c30'), col3('#2a2c30'));
      for (const sx of [1, -1]) [['#ff4a3c', 4.75, '#4a1c18'], ['#ffd030', 4.5, '#4a3c12'], ['#4fe06a', 4.25, '#163a1e']].forEach(([c, z, spento], q) => K.quad([sx * 0.165, -0.1, z - 0.1], [sx * 0.165, 0.1, z - 0.1], [sx * 0.165, 0.1, z + 0.1], [sx * 0.165, -0.1, z + 0.1], [sx, 0, 0], col3(q === acceso ? c : spento), q === acceso ? 128 : 255));
      return maglia(K.v, K.i); });   // 0 rosso, 1 giallo, 2 verde, 3 spento (abbattuto)
    PALI.semaforo = PALI.sem[0];
    K = cantiere(); K.tronco(0, 0, 0.05, 0, 2.6, col3('#7c8088'), 4); K.scatola(-0.03, 0, 0.03, 0, 0.9, 1.9, 2.8, col3('#2f6fd8'), col3('#2f6fd8')); PALI.cartello = maglia(K.v, K.i);
    K = cantiere(); K.tronco(0, 0, 0.045, 0, 2.0, col3('#8a8e96'), 4); K.scatola(-0.03, 0, 0.03, 0, 0.72, 1.95, 2.67, col3('#d2342c'), col3('#d2342c')); K.scatola(-0.04, 0, 0.04, 0, 0.5, 2.24, 2.38, col3('#f4f0e6'), col3('#f4f0e6')); PALI.stop = maglia(K.v, K.i);
    K = cantiere(); K.tronco(0, 0, 0.05, 0, 2.9, col3('#2c2e33'), 4); K.scatola(-0.13, 0, 0.13, 0, 0.26, 2.9, 3.24, col3('#3a3c42'), col3('#2c2e33')); K.scatola(-0.19, 0, 0.19, 0, 0.38, 3.24, 3.31, col3('#2c2e33'), col3('#2c2e33'));
    for (const [nx, ny] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const tx = -ny, ty = nx, c = 0.136, w = 0.1; K.quad([nx * c - tx * w, ny * c - ty * w, 2.95], [nx * c + tx * w, ny * c + ty * w, 2.95], [nx * c + tx * w, ny * c + ty * w, 3.2], [nx * c - tx * w, ny * c - ty * w, 3.2], [nx, ny, 0], col3('#ffd98a'), 128); }
    PALI.lanterna = maglia(K.v, K.i);   // la lanterna dei vicoli del borgo
    K = cantiere(); K.tronco(0, 0, 0.06, 0, 9, col3('#cfd3d8'), 4); [['#3a9a4a', 0.1], ['#f4f0e6', 0.7], ['#d83a34', 1.3]].forEach(([c, x]) => K.scatola(x, 0, x + 0.6, 0, 0.04, 7.6, 8.6, col3(c), col3(c))); PALI.bandiera = maglia(K.v, K.i);
    K = cantiere(); K.tronco(0, 0, 0.05, 0, 6, col3('#cfd3d8'), 4); for (let q = 0; q < 5; q++) K.scatola(0.2 + q * 0.5, 0, 0.7 + q * 0.5, 0, 0.5 - q * 0.07, 5.45 + q * 0.035, 5.95 - q * 0.035, col3(q % 2 ? '#f4f0e6' : '#f07a28'), col3(q % 2 ? '#e4e0d6' : '#e06a18')); PALI.manica = maglia(K.v, K.i); }

  // ----- i gabbiani -----
  const UCC = (() => { const B = col3('#f2f2ee'), G2 = col3('#b9bec6'), N2 = col3('#3a3d44'); let K = cantiere();
    K.scatola(-0.3, 0, 0.3, 0, 0.15, -0.05, 0.08, B, G2); K.scatola(0.3, 0, 0.42, 0, 0.06, -0.01, 0.04, col3('#e8b030'), col3('#e8b030')); K.scatola(-0.42, 0, -0.3, 0, 0.1, -0.02, 0.03, B, G2); const corpo = maglia(K.v, K.i);
    K = cantiere(); for (const sg of [1, -1]) { K.quad([0.13, 0.05, 0.03], [-0.15, 0.05, 0.03], [-0.2, 0.62, 0.03], [0.06, 0.62, 0.03], [0, 0, sg], B); K.quad([0.06, 0.62, 0.03], [-0.2, 0.62, 0.03], [-0.24, 0.98, 0.03], [-0.08, 0.98, 0.03], [0, 0, sg], sg > 0 ? N2 : G2); }
    return { corpo, ala: maglia(K.v, K.i), lista: Array.from({ length: 12 }, (_, i) => ({ cx: 0, cy: 0, ok: false, R: 6 + (i * 7 % 11), w: (0.42 + (i % 5) * 0.06) * (i % 2 ? 1 : -1), f: i * 1.7, z: 5.5 + (i * 5 % 7) * 0.5 })) }; })();   // volano bassi (sotto la telecamera alta), in tondo
  // ----- le cose piccole (auto in sosta, panchine, coni…): dai cubetti della mappa si ricava una figura liscia -----
  const MV = new Map();
  function magliaCubetti(m) {
    let g = MV.get(m); if (g !== undefined) return g;
    if (!m || !m.v) { MV.set(m, null); return null; }
    const pal = m.pal, pz = (m.passo || 1) * 0.1, gr = m.NX * m.NY * m.NZ > 5000 ? 2 : 1, NX = Math.ceil(m.NX / gr), NY = Math.ceil(m.NY / gr), NZ = m.NZ, lato = 0.1 * gr; let v = m.v;
    if (gr > 1) { v = new Uint8Array(NX * NY * NZ); for (let k = 0; k < NZ; k++) for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) { let c = 0, n = 0; for (let b = 0; b < 2; b++) for (let a = 0; a < 2; a++) { const x = i * 2 + a, y = j * 2 + b; if (x < m.NX && y < m.NY) { const o = m.v[(k * m.NY + y) * m.NX + x]; if (o) { n++; if (!c) c = o; } } } if (n >= 2) v[(k * NY + j) * NX + i] = c; } }
    const occ = (i, j, k) => (i >= 0 && i < NX && j >= 0 && j < NY && k >= 0 && k < NZ) ? v[(k * NY + j) * NX + i] : 0;
    const rete = reteSuperficie((x, y, z) => occ(Math.round(x), Math.round(y), Math.round(z)) ? -0.5 : 0.5, [-1, NX, -1, NY, -1, NZ], 1), Pq = rete.P, np = Pq.length / 3, pos = new Float32Array(np * 3), nor = new Float32Array(np * 3), idx = [];
    for (let q = 0; q < np; q++) { pos[q * 3] = (Pq[q * 3] - (NX - 1) / 2) * lato; pos[q * 3 + 1] = -(Pq[q * 3 + 1] - (NY - 1) / 2) * lato; pos[q * 3 + 2] = (Pq[q * 3 + 2] + 0.5) * pz; }
    for (let t = 0; t < rete.T.length; t += 3) { let a = rete.T[t], b = rete.T[t + 1], c = rete.T[t + 2];
      const ux = pos[b * 3] - pos[a * 3], uy = pos[b * 3 + 1] - pos[a * 3 + 1], uz = pos[b * 3 + 2] - pos[a * 3 + 2], wx = pos[c * 3] - pos[a * 3], wy = pos[c * 3 + 1] - pos[a * 3 + 1], wz = pos[c * 3 + 2] - pos[a * 3 + 2];
      let nx = uy * wz - uz * wy, ny = uz * wx - ux * wz, nz = ux * wy - uy * wx; const l = Math.hypot(nx, ny, nz); if (l < 1e-12) continue;
      // da che parte è il fuori? un passo lungo la normale (tornando agli indici dei cubetti) non deve cadere nel pieno
      const dl = Math.hypot(nx / lato, ny / lato, nz / pz), gx = (Pq[a * 3] + Pq[b * 3] + Pq[c * 3]) / 3 + nx / lato / dl * 0.6, gy = (Pq[a * 3 + 1] + Pq[b * 3 + 1] + Pq[c * 3 + 1]) / 3 - ny / lato / dl * 0.6, gz = (Pq[a * 3 + 2] + Pq[b * 3 + 2] + Pq[c * 3 + 2]) / 3 + nz / pz / dl * 0.6;
      if (occ(Math.round(gx), Math.round(gy), Math.round(gz))) { const tt = b; b = c; c = tt; nx = -nx; ny = -ny; nz = -nz; }
      for (const q of [a, b, c]) { nor[q * 3] += nx; nor[q * 3 + 1] += ny; nor[q * 3 + 2] += nz; } idx.push(a, b, c); }
    const out = [];
    for (let q = 0; q < np; q++) { const l = Math.hypot(nor[q * 3], nor[q * 3 + 1], nor[q * 3 + 2]) || 1, x = Pq[q * 3], y = Pq[q * 3 + 1], z = Pq[q * 3 + 2]; let best = 1e9, c = null, kz = 0;
      for (let d = 0; d < 8; d++) { const i = Math.floor(x) + (d & 1), j = Math.floor(y) + (d >> 1 & 1), k = Math.floor(z) + (d >> 2), o = occ(i, j, k); if (!o) continue; const dd = (i - x) ** 2 + (j - y) ** 2 + (k - z) ** 2 - k * 0.01; if (dd < best) { best = dd; c = pal[o]; kz = k; } }
      const lu = 0.9 + 0.12 * kz / Math.max(1, NZ - 1), cc = c ? [Math.min(255, c[0] * lu), Math.min(255, c[1] * lu), Math.min(255, c[2] * lu)] : [128, 128, 128];
      out.push(pos[q * 3], pos[q * 3 + 1], pos[q * 3 + 2], nor[q * 3] / l, nor[q * 3 + 1] / l, nor[q * 3 + 2] / l, cc[0], cc[1], cc[2], 255); }
    g = idx.length ? maglia(out, idx) : null; MV.set(m, g); return g;
  }

  // le auto degli altri non vengono dai cubetti: sono costruite a facce (auto_npc.js), una figura per sagoma e colore, fatta la prima volta che serve
  // le auto degli altri: una maglia per ogni variante (sei modelli per dodici colori), fatta la prima volta che serve; le altre si preparano una per fotogramma,
  // così entrando in un parcheggio pieno non c'è mai da costruirne tante tutte insieme
  const MA = new Map(), N_AUTO = MAPPA.AUTO_STILI.length * MAPPA.AUTO_COL.length; let maPronte = 0;
  function magliaAuto(k) { k = ((k | 0) % N_AUTO + N_AUTO) % N_AUTO; let g = MA.get(k); if (g) return g; const t0 = performance.now(), q = AUTO_NPC.geom(k, MAPPA.AUTO_STILI, MAPPA.AUTO_COL); g = maglia(q.v, q.i); MA.set(k, g); stat.msAuto = (stat.msAuto || 0) + performance.now() - t0; stat.triAuto = q.tri; return g; }

  // ----- il terreno: la mappa dipinta, a più misure (fina vicino, larga lontano) -----
  const quadro = (() => { const vao = gl.createVertexArray(), vb = gl.createBuffer(), ib = gl.createBuffer(); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 1, 1, 0, 1]), gl.STATIC_DRAW);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array([0, 1, 2, 0, 2, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 8, 0); gl.bindVertexArray(null); return { vao }; })();
  const TM = MAPPA.TM, BD = MAPPA.BD, PX0 = MAPPA.TS * MAPPA.RQ + 2 * BD, PXL = 512, MG = 8, R0 = 52;
  const LIV = [{ lato: 204.8, r: 470, max: 12, t: new Map() }, { lato: 102.4, r: 225, max: 12, t: new Map() }, { lato: 51.2, r: 108, max: 12, t: new Map() }];
  const texNubi = (() => {   // un rumore morbido che si ripete: le chiazze d'ombra delle nuvole
    const n = 256, c = tela(n, n), g = c.getContext('2d'), d = g.createImageData(n, n), h = (i, j, P, s) => { let q = Math.imul(((i % P) + P) % P, 374761393) + Math.imul(((j % P) + P) % P, 668265263) + Math.imul(s, 1274126177) | 0; q = Math.imul(q ^ q >>> 13, 1274126177); return ((q ^ q >>> 16) >>> 0) / 4294967296; };
    const ru = (x, y, P, s) => { const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, u = xf * xf * (3 - 2 * xf), w = yf * yf * (3 - 2 * yf); return lerp(lerp(h(xi, yi, P, s), h(xi + 1, yi, P, s), u), lerp(h(xi, yi + 1, P, s), h(xi + 1, yi + 1, P, s), u), w); };
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const k = ru(x / n * 4, y / n * 4, 4, 1) * 0.55 + ru(x / n * 8, y / n * 8, 8, 2) * 0.3 + ru(x / n * 16, y / n * 16, 16, 3) * 0.15, o = (y * n + x) * 4; d.data[o] = d.data[o + 1] = d.data[o + 2] = k * 255; d.data[o + 3] = 255; }
    g.putImageData(d, 0, 0); const t = tess(c, true); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.REPEAT); return t; })();
  const texMare = (() => { const c = tela(2, 2), g = c.getContext('2d'); g.fillStyle = '#2a6f9e'; g.fillRect(0, 0, 2, 2); return tess(c, false); })();
  const tB = performance.now(), cvBase = MAPPA.dipingi(M, 0, 0, M.W, 2048), texBase = tess(cvBase, true), tempoBase = performance.now() - tB; cvBase.width = cvBase.height = 0;
  M.maxR = 40;
  // ----- quadrati liberi: l'ombra dell'auto e il fumo -----
  const QMAX = 180, qBuf = new Float32Array(QMAX * 44), qVb = gl.createBuffer(), qVao = (() => { const vao = gl.createVertexArray(), ib = gl.createBuffer(), I = new Uint16Array(QMAX * 6); for (let q = 0; q < QMAX; q++) I.set([q * 4, q * 4 + 1, q * 4 + 2, q * 4, q * 4 + 2, q * 4 + 3], q * 6);
    gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, qVb); gl.bufferData(gl.ARRAY_BUFFER, qBuf.byteLength, gl.DYNAMIC_DRAW); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, I, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 44, 0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 44, 12); gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 4, gl.FLOAT, false, 44, 28); gl.bindVertexArray(null); return vao; })();
  const metti4 = (n, x, y, z, a, b, c, al) => { const E = [[-a, -b, 0, 1], [a, -b, 1, 1], [a, b, 1, 0], [-a, b, 0, 0]]; for (let k = 0; k < 4; k++) qBuf.set([x, y, z, E[k][0], E[k][1], E[k][2], E[k][3], c[0] / 255, c[1] / 255, c[2] / 255, al], (n * 4 + k) * 11); };
  const texFumo = (() => { const n = 64, c = tela(n, n), g = c.getContext('2d'), gr = g.createRadialGradient(n / 2, n / 2, n * 0.04, n / 2, n / 2, n / 2); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.5, 'rgba(255,255,255,0.7)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, n, n); return tess(c, false); })();
  const texOmbra = (() => { const c = tela(128, 64), g = c.getContext('2d'); g.shadowColor = '#000'; g.shadowBlur = 7; g.shadowOffsetX = 300; g.fillStyle = '#000'; g.beginPath(); g.roundRect(12 - 300, 10, 104, 44, 13); g.fill(); return tess(c, false); })();

  // ----- l'auto -----
  const auto3 = {}, mats = [], vern = { tipo: 0, col: [0.5, 0.5, 0.5], par: [0.5, 0.6, 1, 0], linee: true }; mats[K.VERNICE] = vern;
  // gli stop: di solito a luce di posizione, forti quando si frena (col tasto, tirando indietro la leva o col freno a mano)
  const stopM = { tipo: 5, col: MATERIALI[K.STOP].col, par: Array.from(MATERIALI[K.STOP].par) }, stopPieno = stopM.par[3]; mats[K.STOP] = stopM; let stopL = 0;
  const corpi3 = [];
  // l'auto q coi pezzi scelti (ala: quale alettone; cer: quale disegno di cerchi, -1 quello di serie). La carrozzeria si fa una volta per modello, i pezzi una volta per scelta.
  function prep(q, ala = 1, cer = -1) {
    const chiave = q + ':' + ala + ':' + cer; if (auto3[chiave]) return auto3[chiave];
    let Cq = corpi3[q]; if (!Cq) { const D = MOD3[q](), c = carrozzeria(D, 0.022); Cq = corpi3[q] = { D, c, geo: R.carica(c.m), extra: { linee: { S: tratti(D.linee.S, 28), T: tratti(D.linee.T, 16), F: tratti(D.linee.F, 12) }, perK: D.perK } }; }
    const D = Cq.D, na = D.ali ? D.ali.length : 3, ru = ruota(D.rr, D.lg, D.rc, cer >= 0 && cer < CERCHI.length ? cer : (D.cerchio || 0));
    return auto3[chiave] = { D, geo: Cq.geo, pezzi: R.carica(D.parti(Cq.c.ctx, { ala: ((ala % na) + na) % na })), gira: R.carica(ru.gira), ferma: R.carica(ru.ferma), extra: Cq.extra,
      exR: { perK: { [K.GOMMA]: { el: [ru.R, ru.w / 2 - 0.03, 0, 0] }, [K.DISCO]: { el: [ru.rd[0] + 0.012, ru.rd[1] - 0.004, 0, 0] } } },
      ruote: [[D.assi[0], -D.carr, 0], [D.assi[0], D.carr, 0], [D.assi[1], -D.carr, 1], [D.assi[1], D.carr, 1]] };
  }
  // Le visuali. incl: di quanti gradi la telecamera è inclinata rispetto alla verticale sopra l'auto; dist: quanto è lontana; campo: l'angolo di vista;
  // avanti e mira: il punto che guarda (tanti metri davanti all'auto, a quell'altezza); corsa: di quanto guarda più avanti quando si va forte.
  const VISUALI = [{ nome: "DALL'ALTO", incl: 41, dist: 24, campo: 40, avanti: 5.5, mira: 0.5, corsa: 5 }, { nome: 'MEDIA', incl: 57, dist: 15.5, campo: 43, avanti: 4.5, mira: 0.6, corsa: 4 }, { nome: 'DA DIETRO', incl: 74.9, dist: 6.73, campo: 46, avanti: 2.0, mira: 0.9, corsa: 0 }];
  let tick = 0, giroA = 0, giroP = 0, tempo = 0; const LISTA = [], stat = { celle: 0, cose: 0, pali: 0, dipinti: 0 };
  function disegna(S) {
    tick++; M.tick++; if (maPronte < N_AUTO) magliaAuto(maPronte++);
    const car = S.car, w = canvas.width, h = canvas.height, asp = w / h, fx = Math.cos(S.camA), fy = Math.sin(S.camA), CAM = S.guarda && S.guarda.length > 2 ? Object.assign({}, VISUALI[0], { dist: S.guarda[2], incl: S.guarda[3], avanti: 0, corsa: 0 }) : VISUALI[S.visuale || 0] || VISUALI[0], inc = CAM.incl * PI / 180, dietro = CAM.dist * Math.sin(inc), gx = S.guarda ? S.guarda[0] : car.x, gy = S.guarda ? S.guarda[1] : car.y, gsp = S.guarda ? 0 : car.sp,   // (nelle prove la telecamera può guardare un punto fisso)
      ex = gx - fx * dietro, ey = gy - fy * dietro, eye = [ex, -ey, CAM.dist * Math.cos(inc)], av = CAM.avanti + CAM.corsa * sstep(8, 35, gsp);
    let fov = (CAM.campo + (CAM.corsa ? 3 : 7) * sstep(10, 40, gsp)) * PI / 180; if (asp < 1.2) fov = Math.min(1.45, 2 * Math.atan(Math.tan(fov / 2) * 1.2 / asp));
    const tgt = [gx + fx * av, -(gy + fy * av), CAM.mira], VPm = M4.mul(M4.prosp(fov, asp, 0.4, 3000), M4.guarda(eye, tgt, [0, 0, 1])), inv = M4.inv(VPm);
    // cosa si vede: una palla (centro x, y della mappa, a mezza altezza z, raggio r) contro i lati del campo visivo
    const piani = []; for (const [i, sg] of [[0, 1], [0, -1], [1, 1], [1, -1], [2, 1]]) { const a = VPm[3] + sg * VPm[i], b = VPm[7] + sg * VPm[4 + i], c = VPm[11] + sg * VPm[8 + i], d = VPm[15] + sg * VPm[12 + i], l = Math.hypot(a, b, c) || 1; piani.push(a / l, b / l, c / l, d / l); }
    const vede = (x, y, r, z = 0) => { for (let k = 0; k < 20; k += 4) if (piani[k] * x - piani[k + 1] * y + piani[k + 2] * z + piani[k + 3] < -r) return false; return true; };
    tempo += S.dt || 0; const nubi = [tempo * 0.011, tempo * 0.004, 0.2];   // le nuvole vanno col vento
    gl.viewport(0, 0, w, h); gl.disable(gl.BLEND); gl.depthMask(true); gl.clearColor(NEB[0], NEB[1], NEB[2], 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    // il cielo
    gl.disable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE); gl.bindVertexArray(quadro.vao);
    gl.useProgram(pC.p); gl.uniformMatrix4fv(pC.U.uInv, false, inv); gl.uniform3fv(pC.U.uSoleD, SOLE); gl.uniform4fv(pC.U.uNeb, NEB); gl.drawElements(gl.TRIANGLES, 6, gl.UNSIGNED_SHORT, 0);
    // il terreno, dal più largo al più fino (ognuno copre il precedente dove c'è)
    gl.useProgram(pT.p); gl.uniformMatrix4fv(pT.U.uVP, false, VPm); gl.uniform3fv(pT.U.uCam, eye); gl.uniform4fv(pT.U.uNeb, NEB); gl.uniform1i(pT.U.uT, 0); gl.uniform1i(pT.U.uNub, 1); gl.uniform3fv(pT.U.uNubi, nubi); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, texNubi); gl.activeTexture(gl.TEXTURE0);
    const pezzo = (tex, x0, y0, lato, u0, du, z = 0) => { gl.bindTexture(gl.TEXTURE_2D, tex); gl.uniform4f(pT.U.uQ, x0, y0, lato, z); gl.uniform4f(pT.U.uUV, u0, u0, du, du); gl.drawElements(gl.TRIANGLES, 6, gl.UNSIGNED_SHORT, 0); };
    pezzo(texMare, -12000, -12000, 26048, 0, 1); pezzo(texBase, 0, 0, M.W, 0, 1);
    const daFare = [], t0 = performance.now();
    for (let li = 0; li < LIV.length; li++) { const Lv = LIV[li], la = Lv.lato, n = Math.ceil(M.W / la);
      for (let ty = Math.max(0, Math.floor((ey - Lv.r) / la)); ty <= Math.min(n - 1, Math.floor((ey + Lv.r) / la)); ty++) for (let tx = Math.max(0, Math.floor((ex - Lv.r) / la)); tx <= Math.min(n - 1, Math.floor((ex + Lv.r) / la)); tx++) {
        const d = Math.hypot(clamp(ex, tx * la, (tx + 1) * la) - ex, clamp(ey, ty * la, (ty + 1) * la) - ey); if (d > Lv.r || !vede((tx + 0.5) * la, (ty + 0.5) * la, la * 0.71)) continue;
        const key = ty * n + tx, t = Lv.t.get(key); if (!t) { daFare.push({ li, tx, ty, key, d: d / Lv.r }); continue; }
        t.uso = tick; pezzo(t.tex, tx * la, ty * la, la, MG / PXL, 1 - 2 * MG / PXL); } }
    const NT = M.NT;
    for (let ty = Math.max(0, Math.floor((ey - R0) / TM)); ty <= Math.min(NT - 1, Math.floor((ey + R0) / TM)); ty++) for (let tx = Math.max(0, Math.floor((ex - R0) / TM)); tx <= Math.min(NT - 1, Math.floor((ex + R0) / TM)); tx++) {
      const d = Math.hypot(clamp(ex, tx * TM, (tx + 1) * TM) - ex, clamp(ey, ty * TM, (ty + 1) * TM) - ey); if (d > R0 || !vede((tx + 0.5) * TM, (ty + 0.5) * TM, TM * 0.71)) continue;
      const key = ty * NT + tx, t = M.cache.get(key); if (!t) { daFare.push({ li: 3, tx, ty, key, d: d / R0 }); continue; }
      t.uso = M.tick;
      if (!t.tex) { t.tex = tess(t.cv, true); t.libera = () => gl.deleteTexture(t.tex); t.sporco = false; }
      else if (t.sporco) { gl.bindTexture(gl.TEXTURE_2D, t.tex); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, gl.RGBA, gl.UNSIGNED_BYTE, t.cv); gl.generateMipmap(gl.TEXTURE_2D); t.sporco = false; }
      pezzo(t.tex, tx * TM, ty * TM, TM, BD / PX0, 1 - 2 * BD / PX0); }
    // i pezzi che mancano si dipingono un po' per volta, dai più vicini
    daFare.sort((a, b) => a.d - b.d); const lim = S.tutto ? 1e9 : 7;
    for (const q of daFare) { if (performance.now() - t0 > lim) break; stat.dipinti++;
      if (q.li === 3) { MAPPA.riquadro(M, q.tx, q.ty); continue; }
      const Lv = LIV[q.li], la = Lv.lato, cvx = MAPPA.dipingi(M, q.tx * la, q.ty * la, la, PXL, la * MG / (PXL - 2 * MG)); Lv.t.set(q.key, { tex: tess(cvx, true), uso: tick }); cvx.width = cvx.height = 0;
      if (Lv.t.size > Lv.max) { let vk = -1, vu = 1e18; for (const [k, r] of Lv.t) if (r.uso < vu) { vu = r.uso; vk = k; } gl.deleteTexture(Lv.t.get(vk).tex); Lv.t.delete(vk); } }
    // l'ombra dell'auto, a terra
    const A = prep(S.auto, S.ala, S.cerchi), D = A.D, ca = Math.cos(car.a), sa = Math.sin(car.a), fumi = (dx, su, tex, n) => { gl.useProgram(pF.p); gl.uniformMatrix4fv(pF.U.uVP, false, VPm); gl.uniform3fv(pF.U.uDx, dx); gl.uniform3fv(pF.U.uSu, su); gl.uniform3fv(pF.U.uCam, eye); gl.uniform4fv(pF.U.uNeb, NEB); gl.uniform1i(pF.U.uT, 0);
      gl.bindTexture(gl.TEXTURE_2D, tex); gl.bindVertexArray(qVao); gl.bindBuffer(gl.ARRAY_BUFFER, qVb); gl.bufferSubData(gl.ARRAY_BUFFER, 0, qBuf.subarray(0, n * 44)); gl.drawElements(gl.TRIANGLES, n * 6, gl.UNSIGNED_SHORT, 0); };
    gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    const mx = (D.xF + D.xR) / 2; metti4(0, car.x + ca * mx + os[0] * 0.5, -(car.y + sa * mx + os[1] * 0.5), 0.02, (D.xF - D.xR) / 2 + 0.7, D.largMax + 0.55, [0, 0, 0], 0.7); fumi([ca, -sa, 0], [sa, ca, 0], texOmbra, 1);
    { let n = 0; for (const u of UCC.lista) if (u.ok && u.x !== undefined) metti4(n++, u.x + os[0] * u.zz, -(u.y + os[1] * u.zz), 0.02, 0.7, 0.7, [0, 0, 0], 0.3); if (n) fumi([1, 0, 0], [0, 1, 0], texFumo, n); }
    // le ombre delle auto del traffico e di quelle spostate dal loro posto (le auto in sosta hanno già la loro, dipinta a terra)
    for (const o of MAPPA.coseVicine(M, ex + fx * 70, ey + fy * 70, 86, LISTA)) { if (o.t !== 'auto' || !(o.T || o.inMoto || Math.abs(o.x - o.x0) + Math.abs(o.y - o.y0) > 0.6) || !vede(o.x, o.y, 4)) continue;
      const SA = MAPPA.AUTO_STILI[MAPPA.stileAuto(o.k || 0)], co = Math.cos(o.a || 0), so = Math.sin(o.a || 0); metti4(0, o.x + os[0] * 0.45, -(o.y + os[1] * 0.45), 0.02, SA.L / 2 + 0.55, SA.W / 2 + 0.45, [0, 0, 0], 0.62 * (1 - Math.min(0.7, (o.z || 0) * 0.3))); fumi([co, -so, 0], [so, co, 0], texOmbra, 1); }
    // il mondo fermo
    gl.disable(gl.BLEND); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LESS); gl.enable(gl.CULL_FACE); gl.cullFace(gl.BACK); gl.frontFace(gl.CCW);
    gl.useProgram(pM.p); gl.uniformMatrix4fv(pM.U.uVP, false, VPm); gl.uniformMatrix4fv(pM.U.uM, false, ID); gl.uniform3fv(pM.U.uCam, eye); gl.uniform3fv(pM.U.uSoleD, SOLE); gl.uniform4fv(pM.U.uNeb, NEB); gl.uniform1i(pM.U.uNub, 1); gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, ATL.tex); gl.uniform1i(pM.U.uAtl, 2); gl.activeTexture(gl.TEXTURE0); gl.uniform3fv(pM.U.uNubi, nubi); if (S.guarda && S.guarda.length > 2) gl.uniform4f(pM.U.uAuto, gx, -gy, 0.7, 0.01); else gl.uniform4f(pM.U.uAuto, car.x, -car.y, 0.7, Math.max(3.0, CAM.dist * 0.2));   // (la telecamera libera delle prove non taglia i palazzi)
    stat.celle = 0; for (const c of celle) { const d = Math.hypot(c.cx - ex, c.cy - ey) - c.rad; if (d > 950 || !vede(c.cx, c.cy, c.rad, c.alta)) continue; stat.celle++; gl.bindVertexArray(c.vao); gl.drawElements(gl.TRIANGLES, d > 430 ? c.nEd : c.nTot, gl.UNSIGNED_INT, 0); }
    // la scritta sul tetto della base
    if (texBase3 && vede(M.base.cx, M.base.cy, 14, 6)) { const b = M.base, tb = (eye[2] - b.alt) / (eye[2] - 0.7), ix = ex + (car.x - ex) * tb, iy = ey + (car.y - ey) * tb;
      if (eye[2] > b.alt && Math.abs(ix - b.cx) < b.lato / 2 + 3 && Math.abs(iy - b.cy) < b.lato / 2 + 3) { /* la scritta coprirebbe l'auto: non si disegna, e il tetto sotto si apre da solo */ } else {
      gl.disable(gl.CULL_FACE); gl.useProgram(pT.p); gl.bindVertexArray(quadro.vao); pezzo(texBase3, b.cx - b.lato / 2, b.cy - b.lato / 2, b.lato, 0, 1, b.alt + 0.04); gl.enable(gl.CULL_FACE); gl.useProgram(pM.p); } }
    // i pali: in piedi, storti dopo una botta leggera, mentre cadono (ruotano attorno al piede), a terra o appoggiati a un muro
    stat.pali = 0; for (const o of MAPPA.altiVicini(M, ex + fx * 120, ey + fy * 120, 150)) { if (!o.C || !o.C.palo || !vede(o.x, o.y, o.giu ? 9 : 5, 3.5)) continue; let g = PALI[o.t] || PALI.cartello; stat.pali++;
      if (o.giu) g = o.t === 'semaforo' ? PALI.sem[3] : o.t === 'lampione' ? PALI.lampioneGiu : g;
      else if (o.t === 'semaforo') { const tq = ((S.t !== undefined ? S.t : tempo) + ((Math.round(((o.a || 0) - PI * 1.25) / (PI / 2)) & 1) ? 8 : 0)) % 16; g = PALI.sem[tq < 6.5 ? 2 : tq < 8 ? 1 : 0]; }   // verde, giallo, rosso: a turno le due direzioni dell'incrocio
      const c = o.cade, pn = o.pende; let mat;
      if (c) { let u = Math.min(1, Math.max(0, c.th / 1.5708)); u = u * u * (3 - 2 * u); mat = M4.di(M4.tras(o.x, -o.y, 0.02 + 0.07 * Math.sin(c.th)), M4.rotZ(-c.dir), M4.rotY(c.th), M4.rotZ(c.r0 + (c.r1 - c.r0) * u)); }
      else if (o.giu) mat = M4.di(M4.tras(o.x, -o.y, 0.09), M4.rotZ(-o.giuA), M4.rotY(PI / 2));
      else if (pn) mat = M4.di(M4.tras(o.x, -o.y, 0), M4.rotZ(-pn[0]), M4.rotY(pn[1]), M4.rotZ(pn[0] - (o.a || 0)));
      else mat = M4.mul(M4.tras(o.x, -o.y, 0), M4.rotZ(-(o.a || 0)));
      gl.uniformMatrix4fv(pM.U.uM, false, mat); gl.bindVertexArray(g.vao); gl.drawElements(gl.TRIANGLES, g.n, gl.UNSIGNED_INT, 0); }
    // le cose piccole
    const O = MAPPA.modelli(); stat.cose = 0;
    for (const o of MAPPA.coseVicine(M, ex + fx * 70, ey + fy * 70, 86, LISTA)) { if (!vede(o.x, o.y, 3)) continue;
      const g = o.t === 'auto' ? magliaAuto(o.k || 0) : magliaCubetti(MAPPA.modelloDi(O, o)); if (!g) continue; stat.cose++;
      let mat;   // in piedi; oppure in volo, a ruzzolare, sdraiato su un fianco, a rotolare (i barili)
      if (o.rib) { const F = o.F, h = F ? F.h : 1, lg = F ? F.larg : 0.5, zc = (o.z || 0) + Math.abs(Math.cos(o.rib)) * h / 2 + Math.abs(Math.sin(o.rib)) * lg / 2;
        mat = M4.di(M4.tras(o.x, -o.y, zc), M4.rotZ(-o.ribA), M4.rotY(o.rib), M4.rotZ(o.ribA - (o.a || 0) + (o.psi || 0)), M4.tras(0, 0, -h / 2)); }
      else mat = M4.mul(M4.tras(o.x, -o.y, o.z || 0), M4.rotZ(-(o.a || 0)));
      gl.uniformMatrix4fv(pM.U.uM, false, mat); gl.bindVertexArray(g.vao); gl.drawElements(gl.TRIANGLES, g.n, gl.UNSIGNED_INT, 0); }
    // i gabbiani
    gl.disable(gl.CULL_FACE); stat.uccelli = 0;
    for (const u of UCC.lista) { if (!u.ok || Math.hypot(u.cx - car.x, u.cy - car.y) > 62) { const a = S.camA + ((u.f * 0.3636 % 1) * 2 - 1) * 0.7, d = (u.ok ? 24 : 2) + (u.f * 0.2247 % 1) * 16; u.cx = car.x + Math.cos(a) * d; u.cy = car.y + Math.sin(a) * d; u.ok = true; }
      const th = u.f + tempo * u.w, x = u.cx + Math.cos(th) * u.R, y = u.cy + Math.sin(th) * u.R, z = u.z + Math.sin(tempo * 0.7 + u.f) * 0.6, h = th + (u.w > 0 ? PI / 2 : -PI / 2), al = Math.sin(tempo * 8.5 + u.f * 3) * 0.55 + 0.12; u.x = x; u.y = y; u.zz = z;
      if (S.spia) (stat.ucc = stat.ucc || []).push([Math.round(x - car.x), Math.round(y - car.y), +z.toFixed(1), vede(x, y, 2, z)]);
      if (!vede(x, y, 2, z)) continue; stat.uccelli = (stat.uccelli || 0) + 1; const Mu = M4.di(M4.tras(x, -y, z), M4.rotZ(-h), M4.scala(1.0, 1.0, 1.0));
      gl.uniformMatrix4fv(pM.U.uM, false, Mu); gl.bindVertexArray(UCC.corpo.vao); gl.drawElements(gl.TRIANGLES, UCC.corpo.n, gl.UNSIGNED_INT, 0); gl.bindVertexArray(UCC.ala.vao);
      for (const sg of [1, -1]) { gl.uniformMatrix4fv(pM.U.uM, false, M4.di(Mu, M4.scala(1, sg, 1), M4.rotX(al))); gl.drawElements(gl.TRIANGLES, UCC.ala.n, gl.UNSIGNED_INT, 0); } }
    gl.enable(gl.CULL_FACE);
    // l'auto: carrozzeria (che si corica un po' in curva), pezzi e ruote che girano
    const v = VERNICI[S.vernice % VERNICI.length]; vern.col = v[1]; vern.par[1] = v[2];
    stopL += ((car.freno || car.mano ? 1 : 0) - stopL) * Math.min(1, (S.dt || 0) * 20 + (S.dt ? 0 : 1)); stopM.par[3] = stopPieno * (0.34 + 0.9 * stopL);
    R.vp = VPm; R.cam = eye; R.sole = [SOLE[0], SOLE[1], SOLE[2], 1]; R.esp = 1.0;
    giroA += car.u * S.dt / D.rr; giroP += (car.mano ? 0 : car.u * (1 + 0.6 * Math.min(1, Math.abs(car.slip || 0)))) * S.dt / D.rr;
    const Mc = M4.mul(M4.tras(car.x, -car.y, 0), M4.rotZ(-car.a)), Mb = M4.di(Mc, M4.rotX(-(car.rollio === undefined ? clamp(car.w * car.u * 0.0032, -0.055, 0.055) : car.rollio)), M4.rotY(car.becco || 0));   // la carrozzeria si corica in curva e beccheggia (le ruote restano a terra)
    R.disegna(A.geo, Mb, mats, A.extra, false); R.disegna(A.pezzi, Mb, mats, null, false);
    D.assi.forEach((xa, i) => [1, -1].forEach(lato => { const Mr = M4.di(Mc, M4.tras(xa, lato * D.carr, D.rr), M4.rotZ((i ? -(car.sterzoVis || 0) : 0) + (lato < 0 ? PI : 0)), M4.rotX(-0.035));
      R.disegna(A.gira, M4.mul(Mr, M4.rotY((i ? giroA : giroP) * lato)), mats, A.exR, false); R.disegna(A.ferma, M4.mul(Mr, M4.rotY(lato < 0 ? (i ? 0.25 : PI - 0.25) : (i ? PI - 0.25 : 0.25))), mats, null, false); }));
    // il fumo delle gomme, la polvere
    const fu = S.fumo || [];
    if (fu.length) { const dx = tgt[0] - eye[0], dy = tgt[1] - eye[1], dz = tgt[2] - eye[2], dl = Math.hypot(dx, dy, dz), rl = Math.hypot(dx, dy) || 1, rx = dy / rl, ry = -dx / rl, su = [ry * dz / dl, -rx * dz / dl, (rx * dy - ry * dx) / dl]; let n = 0;
      for (const p of fu) { if (n >= QMAX) break; const q = p.l / p.max; const rr = Math.min(1.7, p.r * 1.15); metti4(n++, p.x, -p.y, p.z !== undefined ? p.z : 0.12 + p.l * 0.55 + rr * 0.55, rr, rr, col3(p.col), Math.min(1, (p.a || 0.45) * (1 - q * q) * 0.42)); }
      gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.enable(gl.DEPTH_TEST); gl.depthMask(false); gl.disable(gl.CULL_FACE); fumi([rx, ry, 0], su, texFumo, n); gl.depthMask(true); gl.disable(gl.BLEND); }
    gl.bindVertexArray(null); stat.liv = LIV.map(l => l.t.size); stat.riq = M.cache.size; stat.modelli = MV.size;
  }
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); setTimeout(() => location.reload(), 300); });
  return { disegna, ruote: (q, ala, cer) => prep(q, ala, cer).ruote, VERNICI, stat, VISUALI, info: { triangoli: nTri, celle: celle.length, base: Math.round(tempoBase) } };
}
