// Banco di prova della guida: carica demo_auto.js e fa manovre a tavolino (niente mappa, asfalto ovunque).
// uso: node banco.js [percorso di demo_auto.js]
// Che cosa guardare: in presa l'auto deve rispondere svelta e restare composta (slalom, rilascio, frenata in curva); col gas a fondo e tanto sterzo, a bassa e media velocità,
// il retrotreno deve partire e fermarsi a un angolo (non girarsi: per quello c'è tenuta.js); col freno a mano la coda parte subito; lasciando la leva o alzando il gas deve rientrare da sola.
const fs = require('fs'), vm = require('vm');
const ctx = { console, Math, Uint8Array, performance: { now: () => 0 } }; vm.createContext(ctx); vm.runInContext(fs.readFileSync(process.argv[2] || __dirname + '/../src/demo_auto.js', 'utf8') + '\nthis.PD = PD;', ctx);
const PD = ctx.PD, DT = 1 / 120, f = (x, n = 5, d = 1) => x.toFixed(d).padStart(n), gr = x => String(Math.round(x * 57.3)).padStart(5) + '°';
const nuova = (P, kmh) => ({ P, x: 0, y: 0, vx: kmh / 3.6, vy: 0, a: 0, w: 0, st: 0 }), vel = c => Math.hypot(c.vx, c.vy), corsa = c => Math.atan2(c.vy, c.vx);
const tr = q => vel(q) < 0.5 ? 0 : Math.atan2(Math.sin(q.a - corsa(q)), Math.cos(q.a - corsa(q)));   // l'angolo di traverso (muso rispetto alla corsa)
function gira(c, inp, sec, cb) { for (let i = 0; i < Math.round(sec / DT); i++) { c.st += Math.max(-16 * DT, Math.min(16 * DT, (inp.st || 0) - c.st)); PD.passoAuto(c, c.P, { st: c.st, gas: inp.gas || 0, freno: inp.freno || 0, mano: inp.mano || 0 }, inp.mu || 1, DT, 0); if (cb) cb(c, i * DT); } }
for (const P of PD.AUTO) {
  console.log('\n=== ' + P.nome + ' ===');
  { const c = nuova(P, 0); let t = 0; while (vel(c) < 27.78 && t < 30) { gira(c, { gas: 1 }, DT); t += DT; } gira(c, { gas: 1 }, 25); const d = nuova(P, 100); let xm = 0; gira(d, { freno: 1 }, 6, q => { xm = Math.max(xm, q.x); });
    console.log(`in linea retta: 0-100 in ${f(t, 4)} s · massima ${f(vel(c) * 3.6, 3, 0)} km/h · frenata da 100: ${f(xm, 4)} m`); }
  console.log('colpo di sterzo (tutto, gas 0,5):     giro massimo   a regime   di lato a regime   traverso   spostata dopo 0,5 s / 1 s');
  for (const v of [40, 60, 90, 130, 170]) { const c = nuova(P, v); gira(c, { gas: 0.5 }, 0.3); const y0 = c.y; let wm = 0, y05 = 0, y1 = 0; gira(c, { st: 1, gas: 0.5 }, 2.5, (q, t) => { wm = Math.max(wm, Math.abs(q.w)); if (Math.abs(t - 0.5) < DT / 2) y05 = q.y - y0; if (Math.abs(t - 1) < DT / 2) y1 = q.y - y0; });
    console.log(`  ${f(v, 3, 0)} km/h`.padEnd(36), f(wm * 57.3, 8, 0) + '°/s', f(c.w * 57.3, 8, 0) + '°/s', f(c.w * vel(c), 10) + ' m/s²', gr(tr(c)).padStart(11), f(y05, 10) + ' m', f(y1, 5) + ' m'); }
  console.log('tutto sterzo e gas costante, da varie velocità: traverso a 0,5 / 1 / 1,5 / 2 / 3 s · di quanto si è girato il muso · velocità alla fine');
  for (const gas of [0, 0.5, 0.7, 0.85, 1]) for (const v of gas < 0.6 ? [60] : [40, 70, 110]) { const c = nuova(P, v), o = []; for (const t of [0.5, 0.5, 0.5, 0.5, 1]) { gira(c, { st: 1, gas }, t); o.push(gr(tr(c))); }
    console.log(`  gas ${gas.toFixed(2)}, da ${f(v, 3, 0)} km/h`.padEnd(30), o.join(''), '  muso ' + gr(c.a), f(vel(c) * 3.6, 6, 0) + ' km/h'); }
  console.log('curva a gomito (90° di corsa, tutto sterzo):  in avanti   di lato   tempo   uscita   traverso massimo');
  for (const [nome, inp] of [['gas 0,5', { gas: 0.5 }], ['piede alzato', {}], ['freno a metà', { freno: 0.5 }], ['freno a fondo', { freno: 1 }]]) for (const v of [50, 90, 120]) { const c = nuova(P, v); let t = 0, bm = 0; while (Math.abs(corsa(c)) < Math.PI / 2 && t < 12 && vel(c) > 0.5) { gira(c, Object.assign({ st: 1 }, inp), DT); t += DT; bm = Math.max(bm, Math.abs(tr(c))); }
    console.log(`  ${nome}, da ${f(v, 3, 0)} km/h`.padEnd(40), f(c.x, 8) + ' m', f(c.y, 7) + ' m', f(t, 6) + ' s', f(vel(c) * 3.6, 5, 0) + ' km/h', gr(bm).padStart(10)); }
  console.log('in curva a tutto sterzo e gas 0,4 per 2 s a 70 km/h, poi…  traverso a +0,5 / +1 / +1,5 / +2,5 s · velocità');
  for (const [nome, dopo] of [['gas a fondo', { st: 1, gas: 1 }], ['via il gas', { st: 1 }], ['freno a fondo', { st: 1, freno: 1 }], ['gas a fondo, leva al centro', { gas: 1 }]]) { const c = nuova(P, 70), o = []; gira(c, { st: 1, gas: 0.4 }, 2); for (const t of [0.5, 0.5, 0.5, 1]) { gira(c, dopo, t); o.push(gr(tr(c))); }
    console.log(`  ${nome}`.padEnd(40), o.join(''), f(vel(c) * 3.6, 6, 0) + ' km/h'); }
  { const c = nuova(P, 70), o = []; gira(c, { st: 1, gas: 0.4 }, 2); gira(c, { st: 1, gas: 1 }, 0.7); o.push(gr(tr(c))); for (const t of [0.3, 0.5, 1]) { gira(c, { gas: 0.3 }, t); o.push(gr(tr(c))); } console.log('  gas a fondo 0,7 s, poi leva al centro e gas 0,3'.padEnd(40), o.join(''), f(vel(c) * 3.6, 6, 0) + ' km/h   (la ripresa)'); }
  for (const v of [90, 140]) { const c = nuova(P, v); let bm = 0, wm = 0; for (const s of [1, -1, 1, -1, 0]) gira(c, { st: s, gas: 0.5 }, 0.55, q => { bm = Math.max(bm, Math.abs(tr(q))); wm = Math.max(wm, Math.abs(q.w)); }); gira(c, { gas: 0.5 }, 1); console.log(`slalom a ${v} km/h (gas 0,5): traverso massimo${gr(bm)}, giro massimo ${f(wm * 57.3, 4, 0)}°/s, alla fine${gr(tr(c))}`); }
  console.log('freno a mano 0,4 s a 70 km/h con tutto sterzo, poi gas e leva costanti: traverso a 1 / 2 / 3 / 4 s (e velocità alla fine)');
  for (const gas of [0, 0.5, 0.7, 1]) { let riga = '  gas ' + gas.toFixed(1) + ' |'; for (const st of [-0.3, 0, 0.3, 0.7]) { const c = nuova(P, 70), o = []; gira(c, { st: 1, mano: 1 }, 0.4); for (let k = 0; k < 4; k++) { gira(c, { gas, st }, k ? 1 : 0.6); o.push(gr(tr(c))); } riga += ' leva ' + String(st).padStart(4) + ':' + o.join('') + f(vel(c) * 3.6, 4, 0) + ' km/h |'; } console.log(riga); }
  { const c = nuova(P, 15); gira(c, { st: 1, gas: 0.12 }, 4); const d = nuova(P, 0); gira(d, { freno: 1 }, 3); const e = nuova(P, 0); gira(e, { st: 1, gas: 1 }, 4); const g = nuova(P, 0); gira(g, { st: 1, gas: 0.5 }, 6);
    console.log(`a passo d'uomo, tutto sterzo: raggio ${f(vel(c) / Math.abs(c.w), 4)} m · retromarcia dopo 3 s: ${f(vel(d) * 3.6, 3, 0)} km/h · da fermi con tutto sterzo: a tutto gas dopo 4 s muso girato di ${gr(e.a).trim()} a ${f(vel(e) * 3.6, 2, 0)} km/h; a mezzo gas dopo 6 s ${f(vel(g) * 3.6, 2, 0)} km/h su ${f(vel(g) / Math.abs(g.w), 4)} m di raggio`); }
  for (const [nome, mu] of [['erba (0,55)', 0.55], ['bagnato (0,75)', 0.75]]) { const c = nuova(P, 60); let bm = 0, nan = false; gira(c, { st: 1, gas: 0.4, mu }, 2.5, q => { bm = Math.max(bm, Math.abs(tr(q))); if (!isFinite(q.x + q.y + q.a + q.w)) nan = true; }); gira(c, { st: -1, gas: 0.4, mu }, 1.5, q => { bm = Math.max(bm, Math.abs(tr(q))); }); console.log(`su ${nome}: tutto sterzo a 60 km/h e poi dall'altra parte, gas 0,4: traverso massimo${gr(bm)}${nan ? ' NUMERI IMPAZZITI!' : ''}`); }
}
