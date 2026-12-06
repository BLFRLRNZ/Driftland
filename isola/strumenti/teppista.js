// uso: node teppista.js [demo_auto.js] [demo_auto.js di prima, per il confronto]
// una guida «da telefono» a caso (gas quasi sempre alto, sterzate grosse, colpi di freno a mano): quanto tempo l'auto passa persa (oltre 60° di traverso) o quasi ferma di traverso
const fs = require('fs'), vm = require('vm'), DT = 1 / 120;
function carica(f) { const ctx = { console, Math, Uint8Array, performance: { now: () => 0 } }; vm.createContext(ctx); vm.runInContext(fs.readFileSync(f, 'utf8') + '\nthis.PD = PD;', ctx); return ctx.PD; }
for (const [nome, f] of [...(process.argv[3] ? [['prima', process.argv[3]]] : []), ['adesso', process.argv[2] || __dirname + '/../src/demo_auto.js']]) { const PD = carica(f);
  for (const P of PD.AUTO) { let seme = 777; const rnd = () => { seme = (seme * 1664525 + 1013904223) >>> 0; return seme / 4294967296; };
    let tot = 0, persa = 0, episodi = 0, dentro = false, sopra30 = 0, vSomma = 0, giriCompleti = 0, nan = 0;
    for (let giro = 0; giro < 40; giro++) { const c = { P, x: 0, y: 0, vx: 8 + rnd() * 20, vy: 0, a: 0, w: 0, st: 0, gas: 0 }; let inp = { st: 0, gas: 1, mano: 0, freno: 0 }, fino = 0, manoFino = 0, a0 = 0;
      for (let i = 0; i < 120 * 60; i++) { const t = i * DT;
        if (t >= fino) { const k = rnd(); inp = { st: k < 0.25 ? 0 : (rnd() < 0.5 ? -1 : 1) * (rnd() < 0.6 ? 1 : 0.4 + rnd() * 0.6), gas: rnd() < 0.75 ? 1 : rnd() < 0.5 ? 0.6 : 0, freno: 0, mano: 0 }; if (rnd() < 0.08) { inp.gas = 0; inp.freno = 1; } fino = t + 0.4 + rnd() * 1.8; if (rnd() < 0.15) manoFino = t + 0.2 + rnd() * 0.5; }
        const mano = t < manoFino ? 1 : 0;
        c.st += Math.max(-16 * DT, Math.min(16 * DT, inp.st - c.st)); c.gas += Math.max(-14 * DT, Math.min(10 * DT, (mano ? 0 : inp.gas) - c.gas));
        PD.passoAuto(c, P, { st: c.st, gas: c.gas, freno: inp.freno, mano }, 1, DT, 0);
        if (!isFinite(c.x + c.a + c.vx)) { nan++; break; }
        const V = Math.hypot(c.vx, c.vy), u = c.vx * Math.cos(c.a) + c.vy * Math.sin(c.a), b = V < 3 ? 0 : Math.abs(Math.atan2(Math.sin(c.a - Math.atan2(c.vy, c.vx)), Math.cos(c.a - Math.atan2(c.vy, c.vx))));
        tot++; vSomma += V; if (b > 0.52) sopra30++; const p = b > 1.05 && u > -1; if (p) persa++; if (p && !dentro) episodi++; dentro = p; } }
    console.log(nome.padEnd(12), P.nome.padEnd(12), `minuti ${(tot * DT / 60).toFixed(0)} · auto persa (oltre 60°): ${episodi} volte, ${(100 * persa / tot).toFixed(1)}% del tempo · oltre 30° di traverso ${(100 * sopra30 / tot).toFixed(0)}% del tempo · velocità media ${(vSomma / tot * 3.6).toFixed(0)} km/h · numeri impazziti ${nan}`); } }
