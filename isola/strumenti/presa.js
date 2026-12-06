// Banco di prova della guida «in presa» (senza freno a mano): quanto e quanto in fretta l'auto gira.
// uso: node presa.js [percorso di demo_auto.js]
const fs = require('fs'), vm = require('vm');
const src = fs.readFileSync(process.argv[2] || '/home/claude/drift3d/isola/src/demo_auto.js', 'utf8');
const ctx = { console, Math, Uint8Array, performance: { now: () => 0 } }; vm.createContext(ctx); vm.runInContext(src + '\nthis.PD = PD;', ctx);
const PD = ctx.PD, DT = 1 / 120, f1 = (x, n = 5) => x.toFixed(1).padStart(n), f0 = (x, n = 4) => x.toFixed(0).padStart(n);
const nuova = (P, v) => ({ P, x: 0, y: 0, vx: v, vy: 0, a: 0, w: 0, st: 0, gas: 0, freno: 0, mano: 0 });
// un passo con i comandi dati (lo sterzo arriva alla leva con la stessa prontezza del gioco)
function passo(c, inp) { c.st += Math.max(-16 * DT, Math.min(16 * DT, (inp.st || 0) - c.st)); c.gas = inp.gas || 0; c.freno = inp.freno || 0; c.mano = inp.mano || 0; return PD.passoAuto(c, c.P, c, 1, DT, 0); }
const corsa = c => Math.atan2(c.vy, c.vx), vel = c => Math.hypot(c.vx, c.vy);
// 1) colpo di sterzo: tempo per arrivare al 90% della rotazione di regime, scarto di lato dopo mezzo secondo e un secondo, di quanto ha girato la corsa dopo un secondo
function colpo(P, kmh, inp) { const c = nuova(P, kmh / 3.6); for (let i = 0; i < 60; i++) passo(c, { gas: inp.gas }); const x0 = c.x, y0 = c.y; let wmax = 0, t90 = 0, y05 = 0, y1 = 0, a1 = 0; const tr = [];
  for (let i = 1; i <= 240; i++) { passo(c, inp); tr.push(c.w); if (i === 60) y05 = c.y - y0; if (i === 120) { y1 = c.y - y0; a1 = corsa(c); } }
  const reg = Math.max(...tr.map(Math.abs)); t90 = (tr.findIndex(w => Math.abs(w) >= 0.9 * reg) + 1) * DT; return { reg, t90, y05, y1, a1, v: vel(c) * 3.6 }; }
// 2) la curva a gomito: da quella velocità, tutto sterzo (col gas, senza, o frenando): quanta strada serve in avanti perché la corsa giri di 90°, quanto di lato, in quanto tempo, a che velocità si esce
function gomito(P, kmh, inp, st = 1) { const c = nuova(P, kmh / 3.6); let t = 0; while (Math.abs(corsa(c)) < Math.PI / 2 && t < 12) { passo(c, Object.assign({ st }, inp)); t += DT; } return { avanti: c.x, lato: c.y, t, v: vel(c) * 3.6, fatto: t < 12 }; }
// 3) cambio di corsia: tutto sterzo da una parte e poi dall'altra, il tempo più breve per spostarsi di 3,5 m e tornare dritti (entro 3°)
function corsia(P, kmh) { let best = null; for (let t1 = 0.15; t1 <= 1.2; t1 += 0.025) for (let t2 = 0.1; t2 <= 1.2; t2 += 0.025) { const c = nuova(P, kmh / 3.6); let t = 0; for (; t < t1; t += DT) passo(c, { st: 1, gas: 1 }); for (; t < t1 + t2; t += DT) passo(c, { st: -1, gas: 1 }); for (let k = 0; k < 24; k++) { passo(c, { gas: 1 }); t += DT; }
    if (c.y >= 3.5 && Math.abs(corsa(c)) < 0.05 && (!best || t < best.t)) best = { t, t1, t2, y: c.y }; } return best; }
// 4) il cerchio a tutto sterzo col gas: dove si assesta (velocità e raggio) dopo 8 secondi, partendo da fermi e da 100 km/h
function cerchio(P, kmh) { const c = nuova(P, kmh / 3.6); for (let i = 0; i < 8 * 120; i++) passo(c, { st: 1, gas: 1 }); const a0 = corsa(c), x0 = c.x, y0 = c.y; let s = 0, px = c.x, py = c.y, da = 0, pa = a0; for (let i = 0; i < 60; i++) { passo(c, { st: 1, gas: 1 }); s += Math.hypot(c.x - px, c.y - py); px = c.x; py = c.y; let d = corsa(c) - pa; d = Math.atan2(Math.sin(d), Math.cos(d)); da += d; pa = corsa(c); } return { v: vel(c) * 3.6, R: s / Math.abs(da) }; }
for (const P of PD.AUTO) {
  console.log('\n=== ' + P.nome + ' ===');
  console.log('colpo di sterzo (tutto, col gas)      rotazione  al 90% in   di lato a 0,5 s  a 1 s   corsa girata in 1 s');
  for (const v of [40, 60, 90, 130, 170]) { const r = colpo(P, v, { st: 1, gas: 1 }); console.log(`  ${f0(v)} km/h`.padEnd(38), f1(r.reg * 57.3, 6) + '°/s', f1(r.t90 * 1000, 7).replace('.0', '') + ' ms', f1(r.y05, 9) + ' m', f1(r.y1, 8) + ' m', f0(r.a1 * 57.3, 8) + '°'); }
  console.log('curva a gomito (90° di corsa, tutto sterzo)   strada in avanti   di lato   tempo   uscita');
  for (const [nome, inp] of [['col gas', { gas: 1 }], ['piede alzato', {}], ['frenando', { freno: 1 }]]) for (const v of [50, 70, 90, 120, 150]) { const r = gomito(P, v, inp); console.log(`  ${nome}, da ${f0(v, 3)} km/h`.padEnd(44), r.fatto ? f1(r.avanti, 8) + ' m' + f1(r.lato, 12) + ' m' + f1(r.t, 8) + ' s' + f0(r.v, 7) + ' km/h' : '   non ce la fa (si ferma o allarga per sempre)'); }
  console.log('cambio di corsia di 3,5 m col gas');
  for (const v of [60, 90, 130]) { const r = corsia(P, v); console.log(`  ${f0(v)} km/h`.padEnd(38), r ? f1(r.t, 6) + ' s' : '  non riesce'); }
  console.log('cerchio a tutto sterzo col gas, dopo 8 s');
  for (const v of [0, 100]) { const r = cerchio(P, v); console.log(`  partendo da ${f0(v, 3)} km/h`.padEnd(38), f0(r.v, 5) + ' km/h   raggio' + f1(r.R, 7) + ' m'); }
}
