// Banco della «tenibilità»: l'auto si lascia tenere? Carica demo_auto.js e prova a tavolino le manovre in cui si rischia il testacoda.
// uso: node tenuta.js [percorso di demo_auto.js] [breve]
// Che cosa guardare. «GIRA» vuol dire che il muso ha superato i 60° rispetto alla corsa: l'auto è persa, di lì va in testacoda o si ferma di traverso: con sola leva e gas non deve succedere.
// A gas e leva tenuti il traverso deve fermarsi a un angolo (regime) e restarci senza dondolare; mollando il gas o la leva deve rientrare in un secondo circa, senza frustata dall'altra parte.
const fs = require('fs'), vm = require('vm');
const ctx = { console, Math, Uint8Array, performance: { now: () => 0 } }; vm.createContext(ctx); vm.runInContext(fs.readFileSync(process.argv[2] && process.argv[2] !== 'breve' ? process.argv[2] : __dirname + '/../src/demo_auto.js', 'utf8') + '\nthis.PD = PD;', ctx);
const PD = ctx.PD, DT = 1 / 120, breve = process.argv.includes('breve'), f = (x, n = 5, d = 1) => x.toFixed(d).padStart(n), gr = x => String(Math.round(x * 57.3)).padStart(4) + '°';
const nuova = (P, kmh) => ({ P, x: 0, y: 0, vx: kmh / 3.6, vy: 0, a: 0, w: 0, st: 0, gas: 0 }), vel = c => Math.hypot(c.vx, c.vy), corsa = c => Math.atan2(c.vy, c.vx);
const PERSA = 1.05;   // oltre i 60° di traverso l'auto è persa
const tr = q => vel(q) < 1.5 ? 0 : Math.atan2(Math.sin(q.a - corsa(q)), Math.cos(q.a - corsa(q)));
// come nel gioco: la leva dello sterzo arriva in un sedicesimo di secondo, il gas sale a 10 al secondo e scende a 14
function gira(c, inp, sec, cb) { for (let i = 0; i < Math.round(sec / DT); i++) { c.st += Math.max(-16 * DT, Math.min(16 * DT, (inp.st || 0) - c.st)); c.gas += Math.max(-14 * DT, Math.min(10 * DT, (inp.gas || 0) - c.gas));
  PD.passoAuto(c, c.P, { st: c.st, gas: c.gas, freno: inp.freno || 0, mano: inp.mano || 0 }, inp.mu || 1, DT, 0); if (cb) cb(c, i * DT); } }
// tiene i comandi per sec secondi e misura: traverso massimo, se si è girata, il traverso medio dell'ultimo secondo e quanto dondola nell'ultimo secondo e mezzo
function prova(c, inp, sec) { let bm = 0, girata = false, n = 0, s = 0, lo = 9, hi = -9, nan = false; const N = Math.round(sec / DT);
  gira(c, inp, sec, (q, t) => { const b = tr(q); if (!isFinite(q.x + q.y + q.a + q.w + q.vx)) nan = true; bm = Math.max(bm, Math.abs(b)); if (Math.abs(b) > PERSA) girata = true; if (t > sec - 1) { s += b; n++; } if (t > sec - 1.5) { lo = Math.min(lo, b); hi = Math.max(hi, b); } });
  return { bm, girata, reg: s / Math.max(1, n), osc: hi - lo, nan }; }
const cella = r => (r.nan ? ' NaN!' : r.girata ? ' GIRA' : gr(r.reg)) + '/' + gr(r.bm).trim().padStart(3) + (r.osc > 0.14 && !r.girata ? '~' : ' ');
let giri = 0, celle = 0;
for (const P of PD.AUTO) {
  console.log('\n=== ' + P.nome + ' ===');
  console.log('gas e leva tenuti per 6 s (traverso a regime / massimo; ~ = dondola; GIRA = testacoda)');
  for (const mu of [1, 0.75, 0.55]) { console.log(mu < 1 ? `  fondo ${mu}:` : '  asfalto:');
    for (const v of breve ? [50, 80] : [30, 50, 70, 90, 120]) { let riga = `   da ${f(v, 3, 0)} km/h |`;
      for (const gas of [0.6, 0.8, 1]) { riga += ` gas ${gas.toFixed(1)}:`; for (const st of [0.4, 0.7, 1]) { const r = prova(nuova(P, v), { st, gas, mu }, 6); celle++; if (r.girata) giri++; riga += cella(r); } riga += '|'; }
      console.log(riga); } }
  console.log('da fermi, gas e leva tenuti per 6 s (regime / massimo · velocità alla fine)');
  { let riga = '  '; for (const gas of [0.6, 1]) for (const st of [0.5, 1]) { const c = nuova(P, 0), r = prova(c, { st, gas }, 6); celle++; if (r.girata) giri++; riga += ` gas ${gas} leva ${st}:${cella(r)}${f(vel(c) * 3.6, 3, 0)} km/h |`; } console.log(riga); }
  console.log('dal traverso (tutto sterzo e tutto gas per 1,6 s), poi…   traverso a +0,3 / +0,6 / +1 / +1,5 / +2,5 s · massimo dall\'altra parte · velocità');
  for (const v of breve ? [60] : [45, 70, 95]) for (const [nome, dopo] of [['via il gas, leva tenuta', { st: 1 }], ['leva al centro, gas tenuto', { gas: 1 }], ['via tutto', {}], ['leva dall\'altra parte, gas tenuto', { st: -1, gas: 1 }], ['leva dall\'altra parte, via il gas', { st: -1 }], ['mezzo gas, leva tenuta', { st: 1, gas: 0.5 }], ['freno a fondo, leva tenuta', { st: 1, freno: 1 }]]) {
    const c = nuova(P, v), o = []; gira(c, { st: 1, gas: 1 }, 1.6); const b0 = tr(c), s0 = Math.sign(b0) || 1; let altra = 0, girata = false, fermo = false;
    for (const t of [0.3, 0.3, 0.4, 0.5, 1]) { gira(c, dopo, t, q => { if (vel(q) < 2) fermo = true; if (fermo) return; const b = tr(q); altra = Math.max(altra, -b * s0); if (Math.abs(b) > PERSA) girata = true; }); o.push(fermo ? '   — ' : gr(tr(c))); }
    celle++; if (girata) giri++; console.log(`  da ${f(v, 3, 0)} km/h (traverso${gr(b0)}): ${nome}`.padEnd(64), o.join(''), girata ? '  GIRA' : '  altra parte ' + gr(altra), f(vel(c) * 3.6, 5, 0) + ' km/h'); }
  console.log('freno a mano con tutto sterzo, poi gas e leva tenuti 5 s (regime / massimo)');
  for (const v of breve ? [70] : [50, 70, 100]) for (const dur of [0.4, 1.2]) { let riga = `  da ${f(v, 3, 0)} km/h, mano ${dur} s |`;
    for (const gas of [0, 0.6, 1]) for (const st of [0, 1]) { const c = nuova(P, v); gira(c, { st: 1, mano: 1 }, dur); const b0 = tr(c), r = prova(c, { st, gas }, 5); celle++; if (r.girata) giri++; riga += ` gas ${gas} leva ${st}:${gr(b0)}→${cella(r)}|`; }
    console.log(riga); }
  console.log('uno spintone che fa girare l\'auto (urto), comandi tenuti: traverso massimo e dopo 2,5 s');
  for (const v of breve ? [70] : [50, 90]) { let riga = `  a ${f(v, 3, 0)} km/h |`;
    for (const w of [1.5, 3]) for (const [nome, inp] of [['senza comandi', {}], ['tutto gas dritto', { gas: 1 }], ['gas e leva nel verso', { gas: 1, st: 1 }]]) { const c = nuova(P, v); gira(c, inp, 0.5); c.w += w; const r = prova(c, inp, 2.5); celle++; if (r.girata) giri++; riga += ` ${f(w * 57.3, 3, 0)}°/s ${nome}:${r.girata ? ' GIRA' : gr(r.bm) + '→' + gr(tr(c))} |`; }
    console.log(riga); }
  { let bm = 0, girata = false; const c = nuova(P, 80); for (const s of [1, -1, 1, -1, 1, -1, 0]) gira(c, { st: s, gas: 1 }, 0.6, q => { const b = tr(q); bm = Math.max(bm, Math.abs(b)); if (Math.abs(b) > PERSA) girata = true; }); gira(c, { gas: 1 }, 1.2); celle++; if (girata) giri++;
    console.log(`slalom a tutto gas da 80 km/h: traverso massimo${gr(bm)}${girata ? ' GIRA' : ''}, alla fine${gr(tr(c))} a ${f(vel(c) * 3.6, 3, 0)} km/h`); }
}
console.log(`\nauto persa (oltre 60° di traverso): ${giri} su ${celle} prove`);
