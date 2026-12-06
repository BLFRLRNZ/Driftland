// rombo.js: prepara i cicli dei motori (suono.js) fuori dal gioco e li scrive come file .f32 (più i tempi), per misurarli con rombo.py
const fs = require('fs'), R = require('/home/claude/drift3d/isola/src/suono.js');
for (let i = 0; i < R.MOTORI.length; i++) { const t0 = process.hrtime.bigint(), P = R.prepara(i), ms = Number(process.hrtime.bigint() - t0) / 1e6;
  console.log(R.MOTORI[i].nome, '· preparato in', ms.toFixed(0), 'ms');
  P.cicli.forEach((c, k) => { fs.writeFileSync(`/tmp/rombo/m${i}_c${k}.f32`, Buffer.from(c.dati.buffer)); let pk = 0; for (const v of c.dati) pk = Math.max(pk, Math.abs(v)); const N = c.dati.length;
    console.log('  ciclo', k, 'rpm', c.rpm.toFixed(1), 'campioni', N, 'durata', (N / R.SR).toFixed(2), 's  picco', pk.toFixed(2), ' giunzione', Math.abs(c.dati[0] - c.dati[N - 1]).toFixed(4), 'passo tipico', (c.dati.reduce((s, v, n) => s + (n ? Math.abs(v - c.dati[n - 1]) : 0), 0) / N).toFixed(4)); }); }
