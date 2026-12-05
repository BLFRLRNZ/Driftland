// ---------- il garage: la scena, la telecamera, le scelte ----------
const canvas = document.getElementById('c'), $ = id => document.getElementById(id), R = creaGL(canvas);
const MODELLI = [disegnoGT, disegnoFuretto];
// le vernici: [nome, colore (in luce lineare), quanto è metallizzata]
const VERNICI = [['Bianco perla', [0.80, 0.81, 0.82], 0.25], ['Argento', [0.50, 0.52, 0.55], 0.9], ['Grigio canna', [0.085, 0.092, 0.105], 0.9], ['Nero', [0.012, 0.012, 0.014], 0.5], ['Rosso', [0.52, 0.016, 0.016], 0.3],
  ['Arancio', [0.86, 0.19, 0.01], 0.4], ['Giallo', [0.86, 0.56, 0.02], 0.3], ['Verde', [0.02, 0.20, 0.075], 0.6], ['Blu', [0.014, 0.075, 0.40], 0.7], ['Viola', [0.15, 0.03, 0.34], 0.7], ['Celeste', [0.23, 0.50, 0.72], 0.5]];
const LS = 'drift3d_garage', stato = Object.assign({ modello: 0, colori: [4, 8], ala: [1, 1], cerchi: [0, 1] }, (() => { try { return JSON.parse(localStorage.getItem(LS)) || {}; } catch (e) { return {}; } })());
stato.modello = clamp(stato.modello | 0, 0, MODELLI.length - 1);
for (const k of ['colori', 'ala', 'cerchi']) { if (!Array.isArray(stato[k])) stato[k] = [0, 0]; for (let i = 0; i < MODELLI.length; i++) stato[k][i] = Math.max(0, stato[k][i] | 0); }
const salva = () => { try { localStorage.setItem(LS, JSON.stringify(stato)); } catch (e) {} };

const cam = { az: 0.72, el: 0.17, dist: 6.6, zoom: 1, bers: [-0.05, 0, 0.5], fov: 28, orto: 0, fissa: false };
const corpi = [];                       // le carrozzerie già costruite (la forma si calcola una volta sola per auto)
let auto = null, oggetti = [], pezzi = null, ruote = null, sterzo = 0.30, fermo = false, scalaDisegno = 1, tocco = 0, ultimo = 0, lento = 0, svelto = 0;
const ombra = new Float32Array([2.3, 1.0, 0, 0]), ombreRuote = new Float32Array(16), vernice = { tipo: 0, col: [0.5, 0.5, 0.5], par: [0.5, 0.6, 1, 0], linee: true }, mats = [];
mats[K.VERNICE] = vernice;

function montaAuto() {   // la carrozzeria (da memoria, se c'è già) e poi pezzi e ruote
  const q = stato.modello;
  if (!corpi[q]) { const D = MODELLI[q](), t0 = performance.now(), c = carrozzeria(D, 0.02); corpi[q] = { D, c, geo: R.carica(c.m), punti: c.m.O.length, triangoli: c.m.K.length, ms: Math.round(performance.now() - t0) }; c.m = null; c.ctx.m = null; }
  auto = corpi[q]; const D = auto.D;
  stato.colori[q] = Math.min(stato.colori[q], VERNICI.length - 1); stato.ala[q] = Math.min(stato.ala[q], D.ali.length - 1); stato.cerchi[q] = Math.min(stato.cerchi[q], CERCHI.length - 1);
  ombra[0] = (D.xF - D.xR) / 2; ombra[1] = D.largMax; ombra[2] = (D.xF + D.xR) / 2; cam.bers = [(D.xF + D.xR) / 2 + 0.05, 0, D.alt * 0.40];
  D.assi.forEach((xa, i) => [1, -1].forEach((s, j) => ombreRuote.set([xa, s * D.carr, D.rr * 0.9, D.lg * 0.9], (i * 2 + j) * 4)));
  montaPezzi(); montaRuote(); colora(); scrivi();
}
function montaPezzi() { if (pezzi) pezzi.libera(); pezzi = R.carica(auto.D.parti(auto.c.ctx, { ala: stato.ala[stato.modello] })); componi(); }
function montaRuote() {
  if (ruote) { ruote.gira.libera(); ruote.ferma.libera(); }
  const D = auto.D, ru = ruota(D.rr, D.lg, D.rc, stato.cerchi[stato.modello]);
  ruote = { gira: R.carica(ru.gira), ferma: R.carica(ru.ferma), extra: { perK: { [K.GOMMA]: { el: [ru.R, ru.w / 2 - 0.03, 0, 0] }, [K.DISCO]: { el: [ru.rd[0] + 0.012, ru.rd[1] - 0.004, 0, 0] } } } };
  componi();
}
function componi() {   // l'elenco delle cose da disegnare
  if (!auto || !pezzi || !ruote) return; const D = auto.D;
  oggetti = [{ geo: auto.geo, M: M4.id(), extra: { linee: D._linee || (D._linee = { S: tratti(D.linee.S, 28), T: tratti(D.linee.T, 16), F: tratti(D.linee.F, 12) }), perK: D.perK } }, { geo: pezzi, M: M4.id() }];
  D.assi.forEach((xa, i) => [1, -1].forEach(lato => {   // le ruote: una maglia sola, disegnata quattro volte (a destra girata di mezzo giro)
    const Mr = M4.di(M4.tras(xa, lato * D.carr, D.rr), M4.rotZ((i ? sterzo : 0) + (lato < 0 ? PI : 0)), M4.rotX(-0.035));
    oggetti.push({ geo: ruote.gira, M: M4.mul(Mr, M4.rotY(i * 1.3 + lato)), extra: ruote.extra }, { geo: ruote.ferma, M: M4.mul(Mr, M4.rotY(lato < 0 ? (i ? 0.25 : PI - 0.25) : (i ? PI - 0.25 : 0.25))) });
  }));
}
function colora() { const v = VERNICI[stato.colori[stato.modello]]; vernice.col = v[1]; vernice.par[1] = v[2]; }

// ---- quello che si legge e si tocca ----
const sRGB = c => 'rgb(' + c.map(v => Math.round(255 * Math.pow(clamp(v * 1.25, 0, 1), 1 / 2.2))).join(',') + ')';
const minuscolo = s => s.charAt(0) + s.slice(1).toLowerCase();
function scrivi() {
  const q = stato.modello, D = auto.D;
  $('conta').textContent = (q + 1) + ' / ' + MODELLI.length; $('nome').textContent = D.nome; $('sotto').textContent = D.sotto;
  $('bAla').lastElementChild.textContent = minuscolo(D.ali[stato.ala[q]]); $('bCerchi').lastElementChild.textContent = minuscolo(CERCHI[stato.cerchi[q]].nome);
  [...$('colori').children].forEach((b, i) => b.classList.toggle('sel', i === stato.colori[q]));
}
function conAttesa(f) { $('attesa').classList.remove('via'); setTimeout(() => { try { f(); } finally { $('attesa').classList.add('via'); __D.pronto = true; } }, 40); }
function cambiaModello(d) { stato.modello = (stato.modello + d + MODELLI.length) % MODELLI.length; salva(); __D.pronto = false; if (corpi[stato.modello]) { montaAuto(); __D.pronto = true; } else conAttesa(montaAuto); }
function interfaccia() {
  VERNICI.forEach((v, i) => { const b = document.createElement('button'); b.style.background = sRGB(v[1]); b.title = v[0]; b.setAttribute('aria-label', v[0]); b.onclick = () => { stato.colori[stato.modello] = i; colora(); scrivi(); salva(); }; $('colori').appendChild(b); });
  $('prima').onclick = () => cambiaModello(-1); $('dopo').onclick = () => cambiaModello(1);
  $('bAla').onclick = () => { const q = stato.modello; stato.ala[q] = (stato.ala[q] + 1) % auto.D.ali.length; montaPezzi(); scrivi(); salva(); };
  $('bCerchi').onclick = () => { const q = stato.modello; stato.cerchi[q] = (stato.cerchi[q] + 1) % CERCHI.length; montaRuote(); scrivi(); salva(); };
  // il dito: uno gira attorno all'auto, due avvicinano e allontanano
  const dita = new Map(); let pizzico = 0;
  const giu = e => { dita.set(e.pointerId, [e.clientX, e.clientY]); try { canvas.setPointerCapture(e.pointerId); } catch (x) {} tocco = performance.now(); $('aiuto').style.opacity = 0; if (dita.size === 2) { const [a, b] = [...dita.values()]; pizzico = Math.hypot(a[0] - b[0], a[1] - b[1]); } };
  const muovi = e => { const p = dita.get(e.pointerId); if (!p) return; const dx = e.clientX - p[0], dy = e.clientY - p[1]; p[0] = e.clientX; p[1] = e.clientY; tocco = performance.now();
    if (dita.size === 1) { cam.az -= dx * 0.0075; cam.el = clamp(cam.el + dy * 0.005, 0.03, 1.25); }
    else if (dita.size === 2) { const [a, b] = [...dita.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pizzico > 0 && d > 0) cam.zoom = clamp(cam.zoom * pizzico / d, 0.62, 1.9); pizzico = d; } };
  const su = e => { dita.delete(e.pointerId); pizzico = 0; };
  canvas.addEventListener('pointerdown', giu); canvas.addEventListener('pointermove', muovi); canvas.addEventListener('pointerup', su); canvas.addEventListener('pointercancel', su);
  canvas.addEventListener('wheel', e => { cam.zoom = clamp(cam.zoom * Math.exp(e.deltaY * 0.001), 0.62, 1.9); tocco = performance.now(); e.preventDefault(); }, { passive: false });
  addEventListener('keydown', e => { if (e.key === 'ArrowLeft') cambiaModello(-1); else if (e.key === 'ArrowRight') cambiaModello(1); });
}

function misure() {
  const dpr = Math.min(window.devicePixelRatio || 1, 3) * scalaDisegno, w = Math.max(2, Math.round(canvas.clientWidth * dpr)), h = Math.max(2, Math.round(canvas.clientHeight * dpr));
  if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
}
function fotogramma(ms) {
  misure();
  const w = canvas.width, h = canvas.height, asp = w / h, dt = Math.min(0.1, (ms - ultimo) / 1000 || 0); ultimo = ms;
  if (!fermo) {
    if (performance.now() - tocco > 2500) cam.az += dt * 0.13;                       // lasciata stare, l'auto gira piano da sola
    // se il telefono fatica, si disegna a meno punti; se va liscio, si torna su
    if (dt > 0.030) { if (++lento > 20 && scalaDisegno > 0.55) { scalaDisegno *= 0.85; lento = 0; } svelto = 0; } else if (dt < 0.019) { lento = 0; if (++svelto > 240 && scalaDisegno < 1) { scalaDisegno = Math.min(1, scalaDisegno * 1.1); svelto = 0; } }
  }
  // la telecamera: in orizzontale l'auto riempie la larghezza; in verticale l'obiettivo si allarga per farcela stare
  let fov = cam.fov * PI / 180, dist = cam.dist;
  if (!cam.orto && !cam.fissa && auto) { const vuole = 0.47; if (Math.atan(Math.tan(fov / 2) * asp) < vuole) fov = Math.min(1.25, 2 * Math.atan(Math.tan(vuole) / asp));
    const L = (auto.D.xF - auto.D.xR) / 2 + 0.7; dist = Math.max(L / Math.tan(Math.atan(Math.tan(fov / 2) * asp)), 1.95 / Math.tan(fov / 2)) * cam.zoom; }
  const ce = Math.cos(cam.el), occhio = [cam.bers[0] + dist * ce * Math.cos(cam.az), cam.bers[1] + dist * ce * Math.sin(cam.az), cam.bers[2] + dist * Math.sin(cam.el)];
  const V = M4.guarda(occhio, cam.bers, [0, 0, 1]), Pm = cam.orto ? M4.orto(cam.orto * asp, cam.orto, 0.1, 80) : M4.prosp(fov, asp, 0.3, 80); if (!cam.orto && !cam.fissa) Pm[9] = asp > 1 ? -0.16 : 0.04;   // l'auto un po' più su (o più giù, in verticale) del centro: sotto ci sono le scritte
  const VP = M4.mul(Pm, V);
  R.inizio(w, h, VP, cam.orto ? null : M4.inv(VP), occhio);
  if (!cam.orto) { for (const o of oggetti) R.disegna(o.geo, o.M, mats, o.extra, true); R.pavimento(ombra, ombreRuote, 0); }
  for (const o of oggetti) R.disegna(o.geo, o.M, mats, o.extra, false);
  if (!fermo) requestAnimationFrame(fotogramma);
}
const __D = window.__D = { cam, R, K, MATERIALI, VERNICI, CERCHI, stato, pronto: false, get auto() { return auto; }, get oggetti() { return oggetti; }, get scala() { return scalaDisegno; },
  ridisegna: () => fotogramma(performance.now()), set fermo(v) { const era = fermo; fermo = v; if (era && !v) requestAnimationFrame(fotogramma); }, set sterzo(v) { sterzo = v; componi(); },
  modello(q) { stato.modello = q; montaAuto(); return { punti: auto.punti, triangoli: auto.triangoli, ms: auto.ms }; }, colore(i) { stato.colori[stato.modello] = i; colora(); scrivi(); },
  ala(i) { stato.ala[stato.modello] = i; montaPezzi(); scrivi(); }, cerchi(i) { stato.cerchi[stato.modello] = i; montaRuote(); scrivi(); } };
if (!R) { $('attesa').innerHTML = '<div style="padding:2em;text-align:center;line-height:1.5">Questo telefono (o questo browser) non sa disegnare in 3D:<br>manca WebGL 2.</div>'; __D.pronto = true; }
else {
  canvas.addEventListener('webglcontextlost', e => e.preventDefault()); canvas.addEventListener('webglcontextrestored', () => location.reload());   // se il telefono si riprende la scheda grafica, si riparte puliti
  interfaccia(); conAttesa(() => { montaAuto(); requestAnimationFrame(fotogramma); });
}
