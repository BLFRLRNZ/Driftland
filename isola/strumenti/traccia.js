const fs = require('fs'), vm = require('vm');
const src = fs.readFileSync('/home/claude/drift3d/isola/src/demo_auto.js', 'utf8');
const ctx = { console, Math, Uint8Array }; vm.createContext(ctx); vm.runInContext(src + '\nthis.PD = PD;', ctx);
const PD = ctx.PD, P = PD.AUTO[+process.argv[2] || 0], v0 = (+process.argv[3] || 120) / 3.6, fasi = JSON.parse(process.argv[4]);
const c = { P, x: 0, y: 0, vx: v0, vy: 0, a: 0, w: 0, st: 0, gas: 0, freno: 0, mano: 0 }, dt = 1 / 120; let t = 0, k = 0;
for (const [dur, inp] of fasi) for (let i = 0; i < Math.round(dur / dt); i++) { c.st += Math.max(-16 * dt, Math.min(16 * dt, (inp.st || 0) - c.st)); c.gas = inp.gas || 0; c.freno = inp.freno || 0; c.mano = inp.mano || 0;
  const b = PD.passoAuto(c, P, c, 1, dt, 0); t += dt; if (k++ % 12 === 0) console.log(t.toFixed(2), 'v', (Math.hypot(c.vx, c.vy) * 3.6).toFixed(0), 'beta', (b * 57.3).toFixed(1), 'w', c.w.toFixed(2), 'der', c.der.toFixed(2), 'st', c.st.toFixed(2), c.mano ? 'MANO' : c.gas ? 'gas' : ''); }
