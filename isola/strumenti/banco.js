// Banco di prova della guida: carica demo_auto.js e fa manovre a tavolino (niente mappa, asfalto ovunque).
// uso: node banco.js [percorso di demo_auto.js]
const fs = require('fs'), vm = require('vm');
const src = fs.readFileSync(process.argv[2] || '/home/claude/drift3d/isola/src/demo_auto.js', 'utf8');
const ctx = { console, Math, Uint8Array, performance: { now: () => 0 } }; vm.createContext(ctx); vm.runInContext(src + '\nthis.PD = PD;', ctx);
const PD = ctx.PD, kmh = v => (v * 3.6).toFixed(0).padStart(4), g2 = x => (x * 57.3).toFixed(0).padStart(4);
function nuova(P, v) { return { P, x: 0, y: 0, vx: v, vy: 0, a: 0, w: 0, st: 0, gas: 0, freno: 0, mano: 0 }; }
// fasi: [[secondi, {st, gas, freno, mano}], …]; ritorna la traccia
function prova(P, v0, fasi, mu = 1) {
  const c = nuova(P, v0), dt = 1 / 120, tr = []; let t = 0;
  for (const [dur, inp] of fasi) { const n = Math.round(dur / dt);
    for (let i = 0; i < n; i++) { const tgt = inp.st || 0; c.st += Math.max(-16 * dt, Math.min(16 * dt, tgt - c.st)); c.gas = inp.gas || 0; c.freno = inp.freno || 0; c.mano = inp.mano || 0;
      const beta = PD.passoAuto(c, P, c, mu, dt, 0); t += dt; const sp = Math.hypot(c.vx, c.vy);
      tr.push({ t, sp, beta, w: c.w, x: c.x, y: c.y, a: c.a, der: c.der || 0, corsa: Math.atan2(c.vy, c.vx) }); } }
  return tr;
}
const fine = tr => tr[tr.length - 1];
function riga(nome, tr, da = 0) {   // riassunto: velocità finale, angolo di derapata massimo e finale, raggio della corsa negli ultimi 0,5 s
  const f = fine(tr), seg = tr.filter(q => q.t >= da), bmax = Math.max(...seg.map(q => Math.abs(q.beta)));
  const n = Math.min(60, tr.length - 1), a = tr[tr.length - 1 - n], dth = ((f.corsa - a.corsa + Math.PI * 3) % (Math.PI * 2)) - Math.PI, ds = tr.slice(-n).reduce((s, q, i, l) => s + (i ? Math.hypot(q.x - l[i - 1].x, q.y - l[i - 1].y) : 0), 0);
  const R = Math.abs(dth) > 1e-3 ? ds / Math.abs(dth) : Infinity;
  console.log(nome.padEnd(46), 'v', kmh(f.sp), 'km/h  beta max', g2(bmax), '° fine', g2(f.beta), '°  raggio', (R > 999 ? '   ∞' : R.toFixed(0).padStart(4)), 'm  alat', (R > 999 ? 0 : f.sp * f.sp / R).toFixed(1).padStart(5), ' der', (f.der || 0).toFixed(2));
}
for (const P of PD.AUTO) {
  console.log('\n=== ' + P.nome + ' ===');
  for (const v of [40, 70, 100, 140]) for (const st of [0.3, 0.6, 1]) riga(`curva col gas: ${v} km/h, sterzo ${st}`, prova(P, v / 3.6, [[4, { st, gas: 1 }]]));
  for (const v of [40, 80, 120]) riga(`curva senza gas: ${v} km/h, sterzo 1`, prova(P, v / 3.6, [[2.5, { st: 1 }]]));
  for (const v of [80, 120]) riga(`frenata in curva: ${v} km/h, sterzo 1`, prova(P, v / 3.6, [[2, { st: 1, freno: 1 }]]));
  riga('da fermo: gas e tutto sterzo (6 s)', prova(P, 0, [[6, { st: 1, gas: 1 }]]));
  riga('slalom col gas a 90 km/h', prova(P, 25, [[0.6, { st: 1, gas: 1 }], [0.6, { st: -1, gas: 1 }], [0.6, { st: 1, gas: 1 }], [0.6, { st: -1, gas: 1 }]]));
  console.log('-- derapata voluta --');
  for (const v of [50, 80, 120]) { const tr = prova(P, v / 3.6, [[0.6, { gas: 1 }], [0.45, { st: 1, mano: 1 }], [3, { st: 0.7, gas: 1 }]]); riga(`freno a mano a ${v}, poi gas e sterzo 0.7`, tr, 1.05);
    const tr2 = prova(P, v / 3.6, [[0.6, { gas: 1 }], [0.45, { st: 1, mano: 1 }], [2, { st: 0.7, gas: 1 }], [1.5, { st: 0, gas: 1 }]]); riga(`  … poi sterzo dritto col gas (1,5 s)`, tr2, 3.05 + 1.2);
    const tr3 = prova(P, v / 3.6, [[0.6, { gas: 1 }], [0.45, { st: 1, mano: 1 }], [2, { st: 0.7, gas: 1 }], [1.0, { st: 0.5 }]]); riga(`  … poi via il gas, sterzo 0.5 (1 s)`, tr3, 3.05 + 0.8);
    const tr4 = prova(P, v / 3.6, [[0.6, { gas: 1 }], [0.45, { st: 1, mano: 1 }], [2, { st: 0.7, gas: 1 }], [2.2, { st: -0.8, gas: 1 }]]); riga(`  … poi cambio: sterzo -0.8 col gas (2,2 s)`, tr4, 3.05 + 1.2); }
  for (const st of [0.3, 0.5, 0.75, 1]) { const tr = prova(P, 22, [[0.45, { st: 1, mano: 1 }], [5, { st, gas: 1 }]]); riga(`derapata tenuta, leva ${st}`, tr, 3); }
}
console.log('\n=== ENTRATE COL FRENO A MANO (GT e Furetto): durata del colpo × velocità × leva dopo ===');
for (const P of PD.AUTO) for (const v of [50, 80, 120, 150]) for (const dur of [0.25, 0.5]) for (const st of [0.7, 1]) {
  const tr = prova(P, v / 3.6, [[0.4, { gas: 1 }], [dur, { st: 1, mano: 1 }], [3, { st, gas: 1 }]]); riga(`${P.nome.slice(0, 4)} ${v} km/h, mano ${dur}s, leva ${st}`, tr, 0.4 + dur + 2);
}
console.log('\n=== CAMBIO DI DIREZIONE ===');
for (const P of PD.AUTO) for (const v of [60, 90, 130]) { const tr = prova(P, v / 3.6, [[0.4, { gas: 1 }], [0.5, { st: 1, mano: 1 }], [2, { st: 0.8, gas: 1 }], [2.5, { st: -0.9, gas: 1 }]]); riga(`${P.nome.slice(0, 4)} ${v}: derapata, poi leva -0.9`, tr, 2.9 + 1.5); }
console.log('\n=== USCITE ===');
for (const P of PD.AUTO) for (const v of [60, 100]) {
  const base = [[0.4, { gas: 1 }], [0.5, { st: 1, mano: 1 }], [2, { st: 0.8, gas: 1 }]];
  for (const [nome, fase] of [['leva al centro, gas', { st: 0, gas: 1 }], ['leva 0.3, gas', { st: 0.3, gas: 1 }], ['via il gas, leva 0.8', { st: 0.8 }], ['controsterzo -0.5, gas', { st: -0.5, gas: 1 }], ['freno, leva 0.5', { st: 0.5, freno: 1 }]]) {
    const tr = prova(P, v / 3.6, [...base, [1.2, fase]]), i0 = tr.findIndex(q => q.t >= 2.9), dopo = tr.slice(i0), tFine = dopo.find(q => Math.abs(q.beta) < 0.12); 
    console.log(`${P.nome.slice(0, 4)} ${v}: ${nome}`.padEnd(40), 'in presa dopo', tFine ? (tFine.t - 2.9).toFixed(2) + ' s' : ' MAI (in 1,2 s)', ' beta fine', g2(fine(tr).beta), '° v', kmh(fine(tr).sp)); }
}
