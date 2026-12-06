// ===================== IL ROMBO: il suono del motore, del turbo e delle gomme =====================
// Niente campioni registrati: gli scoppi si calcolano. Per ogni motore si preparano alcuni «cicli» (pochi secondi di motore a regime fisso:
// minimo, basso, medio, alto), fatti così: ogni cilindro dà un colpo di pressione a ogni ciclo (due giri d'albero), con la sua forza e un po' di
// irregolarità; i colpi passano nelle risonanze dello scarico (due bancate con tubi diversi, per il V8), più il soffio dei gas dopo ogni scoppio.
// In gioco i cicli girano in tondo, tutti insieme e in passo tra loro (stesso numero di scoppi, stesse irregolarità): si accelera o rallenta la
// lettura per seguire i giri, e si sfuma dall'uno all'altro. Il gas apre il suono (più forte, più chiaro, più graffiante), il rilascio lo chiude.
const ROMBO = (() => {
'use strict';
const SR = 32000, K = 24;   // campioni al secondo dei cicli; quanti cicli del motore dura ognuno (uguale per tutti: così restano in passo)
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, sstep = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
function rng(seed) { let a = seed >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

// I motori. scoppi: per ogni cilindro [quando nel ciclo (0..1), bancata, forza] · regimi: i giri dei cicli preparati
//  salita, coda: forma del colpo di pressione (secondi; la coda si allunga ai bassi regimi: coda0 + coda1 × durata del ciclo)
//  tubi: risonanze dello scarico [Hz, Q, peso]; la seconda bancata le ha spostate di «scarto» e arriva con «ritardo» (secondi)
//  soffio: quanto rumore dei gas (e in che banda, e quanto dura dopo ogni scoppio, in parti di ciclo) · taglio: il silenziatore (Hz)
//  tremaA, tremaT: irregolarità tra uno scoppio e l'altro (forza; tempo, in parti di ciclo)
const MOTORI = [
  { nome: 'V8 biturbo a croce', minimo: 820, rosso: 7000, regimi: [820, 1800, 3500, 5900],
    // ordine L R R L R L L R: nella stessa bancata gli scoppi cadono a intervalli diseguali, e quello che arriva a ridosso del precedente esce più debole: è il borbottio del V8
    scoppi: [[0, 0, 0.86], [1 / 8, 1, 0.86], [2 / 8, 1, 0.6], [3 / 8, 0, 1], [4 / 8, 1, 0.86], [5 / 8, 0, 0.86], [6 / 8, 0, 0.6], [7 / 8, 1, 1]],
    salita: 0.00005, coda0: 0.00035, coda1: 0.004,
    tubi: [[92, 2.2, 0.5], [185, 2.2, 0.75], [410, 2.6, 0.85], [880, 2.4, 0.8], [1900, 2.0, 0.6], [3100, 1.6, 0.4]], diretto: 0.5, scarto: 1.09, ritardo: 0.0021,
    soffio: 1.0, soffioF: 1900, soffioQ: 0.6, soffioT: 0.045, taglio: 5200, tremaA: 0.07, tremaT: 0.0016,
    spinta: [0.9, 1.7], chiuso: 950, aperto: 5200, turbo: 1 },
  { nome: 'quattro contrapposto, scarichi diseguali', minimo: 950, rosso: 7800, regimi: [950, 2000, 3900, 6400],
    // due cilindri hanno il tubo più lungo: il loro colpo arriva un po' dopo e più debole. È il borbottio delle auto da rally
    scoppi: [[0, 0, 1], [1 / 4, 1, 0.8], [2 / 4, 0, 0.95], [3 / 4, 1, 0.76]],
    salita: 0.00004, coda0: 0.0003, coda1: 0.004,
    tubi: [[120, 2.0, 0.45], [290, 2.6, 0.85], [620, 3.0, 0.95], [1350, 2.6, 0.75], [2700, 2.0, 0.4], [4100, 1.6, 0.18]], diretto: 0.45, scarto: 1.12, ritardo: 0.0007,
    soffio: 0.9, soffioF: 2400, soffioQ: 0.6, soffioT: 0.07, taglio: 6500, tremaA: 0.06, tremaT: 0.0014,
    spinta: [1.0, 1.8], chiuso: 1100, aperto: 5400, turbo: 0 }
];

// ---------- i filtri (in tondo: la registrazione deve chiudersi su se stessa senza scatti) ----------
function coeff(tipo, f, Q) {   // filtri a due poli (le formule di sempre: «Audio EQ Cookbook»)
  const w = 2 * Math.PI * f / SR, c = Math.cos(w), al = Math.sin(w) / (2 * Q); let b0, b1, b2; const a0 = 1 + al, a1 = -2 * c, a2 = 1 - al;
  if (tipo === 'banda') { b0 = al; b1 = 0; b2 = -al; } else if (tipo === 'bassi') { b0 = (1 - c) / 2; b1 = 1 - c; b2 = (1 - c) / 2; } else { b0 = (1 + c) / 2; b1 = -(1 + c); b2 = (1 + c) / 2; }
  return [b0 / a0, b1 / a0, b2 / a0, a1 / a0, a2 / a0];
}
function filtra(x, k, y, peso) {   // y += peso × filtro(x); prima un giro di rincorsa sulla coda, così l'inizio continua la fine
  const N = x.length, [b0, b1, b2, a1, a2] = k; let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  for (let n = Math.max(0, N - 9000); n < N; n++) { const v = x[n], o = b0 * v + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2; x2 = x1; x1 = v; y2 = y1; y1 = o; }
  for (let n = 0; n < N; n++) { const v = x[n], o = b0 * v + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2; x2 = x1; x1 = v; y2 = y1; y1 = o; y[n] += peso * o; }
}
// ---------- un ciclo: K cicli del motore a un regime ----------
function ciclo(Mt, rpm, seme) {
  const Tc = 120 / rpm, N = Math.round(K * Tc * SR), nc = N / K, r = rng(seme), rr = rng(seme * 7 + 3);
  const banc = [new Float32Array(N), new Float32Array(N)], inv = new Float32Array(N);
  const tS = Mt.salita, tD = Mt.coda0 + Mt.coda1 * Tc, tN = Mt.soffioT * Tc, picco = 1 / (Math.pow(tS / tD, tS / (tD - tS)) - Math.pow(tS / tD, tD / (tD - tS)));
  for (let c = 0; c < K; c++) for (const [ph, b, forza] of Mt.scoppi) {
    const a = forza * (1 + (r() - 0.5) * 2 * Mt.tremaA), t0 = (c + ph + (r() - 0.5) * 2 * Mt.tremaT) * nc + (b ? Mt.ritardo * SR : 0), n0 = Math.ceil(t0), x = banc[b];
    for (let n = n0, fine = n0 + Math.ceil(9 * tD * SR); n < fine; n++) { const t = (n - t0) / SR; x[((n % N) + N) % N] += a * picco * (Math.exp(-t / tD) - Math.exp(-t / tS)); }   // il colpo: salita secca, coda morbida
    for (let n = n0, fine = n0 + Math.ceil(5 * tN * SR); n < fine; n++) inv[((n % N) + N) % N] += a * Math.exp(-(n - t0) / SR / tN);                                       // dietro a ogni colpo, il soffio
  }
  const out = new Float32Array(N);
  for (let b = 0; b < 2; b++) { if (b && !Mt.scoppi.some(q => q[1] === 1)) break; const x = banc[b], sc = b ? Mt.scarto : 1;
    for (let n = 0; n < N; n++) out[n] += Mt.diretto * x[n];
    for (const [f, Q, g] of Mt.tubi) filtra(x, coeff('banda', f * sc, Q), out, g * 2.2); }
  const fru = new Float32Array(N); for (let n = 0; n < N; n++) fru[n] = (rr() * 2 - 1) * inv[n];
  filtra(fru, coeff('banda', Mt.soffioF, Mt.soffioQ), out, Mt.soffio * Math.pow(rpm / Mt.minimo, 0.35));   // più giri, più soffio
  let y = new Float32Array(N); filtra(out, coeff('bassi', Mt.taglio, 0.7), y, 1);
  const z = new Float32Array(N); filtra(y, coeff('alti', 38, 0.7), z, 1);
  let e = 0; for (let n = 0; n < N; n++) e += z[n] * z[n]; const k = 0.2 / Math.sqrt(e / N || 1); for (let n = 0; n < N; n++) z[n] *= k;   // tutti allo stesso volume medio
  return { dati: z, rpm: 120 * SR * K / N };
}
const PRONTI = [];
function prepara(i) { if (!PRONTI[i]) { const Mt = MOTORI[i]; PRONTI[i] = { Mt, cicli: Mt.regimi.map(rpm => ciclo(Mt, rpm, 1234 + i * 77)) }; } return PRONTI[i]; }

// ---------- in gioco: i nodi del suono ----------
// collega(ctx, uscita, i): monta il motore i nel contesto audio dato (quello vero o uno «a tavolino» per le prove) e ritorna i comandi
function collega(ctx, uscita, i) {
  const P = prepara(i), Mt = P.Mt, t0 = ctx.currentTime + 0.03;
  const somma = ctx.createGain(), spinta = ctx.createGain(), forma = ctx.createWaveShaper(), filtro = ctx.createBiquadFilter(), vol = ctx.createGain();
  const curva = new Float32Array(1025); for (let q = 0; q < 1025; q++) { const x = q / 512 - 1; curva[q] = Math.tanh(1.7 * x) / Math.tanh(1.7); } forma.curve = curva; try { forma.oversample = '2x'; } catch (e) {}
  filtro.type = 'lowpass'; filtro.Q.value = 0.5; filtro.frequency.value = Mt.chiuso; vol.gain.value = 0; spinta.gain.value = Mt.spinta[0];
  somma.connect(spinta); spinta.connect(forma); forma.connect(filtro); filtro.connect(vol); vol.connect(uscita);
  const voci = P.cicli.map(c => { const buf = ctx.createBuffer(1, c.dati.length, SR); buf.getChannelData(0).set(c.dati); const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = buf; s.loop = true; g.gain.value = 0; s.connect(g); g.connect(somma); s.playbackRate.value = Mt.minimo / c.rpm; s.start(t0); return { s, g, rpm: c.rpm }; });
  // il limitatore: tagli dell'accensione, una quindicina al secondo
  const lfo = ctx.createOscillator(), lfoG = ctx.createGain(); lfo.type = 'square'; lfo.frequency.value = 15; lfoG.gain.value = 0; lfo.connect(lfoG); lfoG.connect(vol.gain); lfo.start(t0);
  // il turbo: un fischio sottile che sale con la pressione
  let fischio = null; if (Mt.turbo) { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'sine'; o.frequency.value = 2400; g.gain.value = 0; o.connect(g); g.connect(uscita); o.start(t0); fischio = { o, g }; }
  let spento = false, press = 0, ultT = t0, buco = 0;
  return {
    Mt,
    // rpm: giri veri · gas: 0..1 · limite: 0..1 (sul limitatore) · volume: 0..1
    suona(rpm, gas, limite, volume, quando) {
      if (spento) return; const t = quando !== undefined ? quando : ctx.currentTime, tau = 0.028;
      rpm = clamp(rpm, Mt.minimo * 0.9, Mt.rosso * 1.04); const f = clamp((rpm - Mt.minimo) / (Mt.rosso - Mt.minimo), 0, 1), lr = Math.log(rpm);
      for (let q = 0; q < voci.length; q++) { const v = voci[q]; v.s.playbackRate.setTargetAtTime(rpm / v.rpm, t, tau);
        const prima = q > 0 ? Math.log(voci[q - 1].rpm) : -1e9, qui = Math.log(v.rpm), dopo = q < voci.length - 1 ? Math.log(voci[q + 1].rpm) : 1e9;
        const w = lr <= qui ? (q === 0 ? 1 : clamp((lr - prima) / (qui - prima), 0, 1)) : (q === voci.length - 1 ? 1 : clamp((dopo - lr) / (dopo - qui), 0, 1));
        v.g.gain.setTargetAtTime(Math.pow(w, 0.8), t, tau); }
      spinta.gain.setTargetAtTime(Mt.spinta[0] + (Mt.spinta[1] - Mt.spinta[0]) * gas, t, 0.04);
      filtro.frequency.setTargetAtTime(Mt.chiuso * (1 + 0.8 * f) + (Mt.aperto * (0.55 + 0.45 * f) - Mt.chiuso) * gas, t, gas > 0.5 ? 0.035 : 0.07);
      const g = volume * (0.5 + 0.5 * gas) * (0.72 + 0.28 * f) * (1 + 1.2 * (1 - gas) * (1 - f) * (1 - f));   // a gas chiuso cala, ma al minimo deve restare ben presente
      if (t >= buco) vol.gain.setTargetAtTime(g * (1 - 0.3 * limite), t, 0.03); lfoG.gain.setTargetAtTime(g * 0.3 * limite, t, 0.02);
      if (fischio) { const dt = Math.max(0, t - ultT), vuole = gas * sstep(0.22, 0.6, f); press += (vuole - press) * (1 - Math.exp(-dt / (vuole > press ? 0.45 : 0.1)));
        fischio.o.frequency.setTargetAtTime(2400 + 5200 * press * (0.5 + 0.5 * f), t, 0.05); fischio.g.gain.setTargetAtTime(volume * 0.016 * press * press, t, 0.05); }
      ultT = t;
    },
    // la cambiata: un buco di un decimo di secondo nel suono
    cambio(quando) { if (spento) return; const t = quando !== undefined ? quando : ctx.currentTime, v = vol.gain; buco = t + 0.085; try { v.cancelScheduledValues(t); v.setTargetAtTime(0.02, t, 0.014); } catch (e) {} },
    zitto(quando) { if (spento) return; const t = quando !== undefined ? quando : ctx.currentTime; vol.gain.setTargetAtTime(0, t, 0.04); lfoG.gain.setTargetAtTime(0, t, 0.02); if (fischio) fischio.g.gain.setTargetAtTime(0, t, 0.04); },
    spegni() { if (spento) return; spento = true; const t = ctx.currentTime; vol.gain.setTargetAtTime(0, t, 0.02); for (const v of voci) { try { v.s.stop(t + 0.15); } catch (e) {} } try { lfo.stop(t + 0.15); } catch (e) {} if (fischio) { try { fischio.o.stop(t + 0.15); } catch (e) {} } }
  };
}
return { MOTORI, SR, K, ciclo, prepara, collega };
})();
if (typeof module !== 'undefined') module.exports = ROMBO;
