import asyncio, sys, json, base64, wave
import numpy as np
from playwright.async_api import async_playwright
# suono.py pagina motore uscita.wav : fa suonare il motore «a tavolino» (OfflineAudioContext) lungo un copione (minimo, tirata con le cambiate,
# rilascio, frenata, derapata al limitatore, minimo), salva il risultato e ne misura livelli, scatti e spettro per fase.
COPIONE = r"""
async (i) => {
  const sr = 44100, dur = 17, off = new OfflineAudioContext(1, sr * dur, sr), m = ROMBO.collega(off, off.destination, i), Mt = m.Mt;
  const MARCE = [0, 9, 16, 24, 33, 43, 60], pot = i ? 88 : 150, spinta = i ? 5.3 : 6.6; let u = 0, mg = 1, rpm = 0.12, t = 0.05; const reg = [], cambi = [];
  for (let k = 0; k < 60 * (dur - 0.1); k++, t += 1 / 60) {
    const fase = t < 1.2 ? 'minimo' : t < 8.2 ? 'tirata' : t < 9.6 ? 'rilascio' : t < 11 ? 'frenata' : t < 13.6 ? 'derapata' : 'fine';
    const gas = fase === 'tirata' || fase === 'derapata' ? 1 : 0, slip = fase === 'derapata' ? 1 : 0;
    const a = gas ? Math.min(spinta, pot / Math.max(u, 3)) - 0.0012 * u * u - 0.25 : fase === 'frenata' ? -10 : fase === 'fine' ? -6 : -1.3 - 0.0012 * u * u;
    if (fase === 'derapata') u += (15 - u) * 0.02; else u = Math.max(0, u + a / 60);
    const mg0 = mg; while (mg < 6 && u > MARCE[mg] * 0.985) mg++; while (mg > 1 && u < MARCE[mg - 1] * 0.78) mg--;
    let giri = u / MARCE[mg]; if (gas && mg === 1 && giri < 0.4) giri = 0.4; if (gas && slip) giri = Math.max(giri, 0.95 + 0.04 * Math.sin(t * 33));
    const limite = gas && slip && rpm > 0.9 ? 1 : 0;
    if (mg !== mg0 && mg > mg0 && gas) { m.cambio(t); cambi.push(+t.toFixed(2)); }
    rpm += (Math.max(0.115, Math.min(1, giri)) - rpm) * Math.min(1, (1 / 60) * (giri > rpm ? (gas ? 9 : 6) : 7));
    m.suona(Math.max(Mt.minimo, rpm * Mt.rosso), gas, limite, 0.34, t);
    if (k % 6 === 0) reg.push([+t.toFixed(2), fase, Math.round(u * 3.6), mg, Math.round(Math.max(Mt.minimo, rpm * Mt.rosso)), gas, limite]);
  }
  const buf = await off.startRendering(), x = buf.getChannelData(0), b = new Int16Array(x.length); let pk = 0;
  for (let n = 0; n < x.length; n++) { pk = Math.max(pk, Math.abs(x[n])); b[n] = Math.max(-32767, Math.min(32767, Math.round(x[n] * 32767))); }
  const u8 = new Uint8Array(b.buffer); let s = ''; for (let n = 0; n < u8.length; n += 32768) s += String.fromCharCode.apply(null, u8.subarray(n, n + 32768));
  return { sr, pk, reg, cambi, dati: btoa(s) };
}
"""
async def main():
    pagina, mot, out = sys.argv[1], int(sys.argv[2]), sys.argv[3]
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        pg = await (await b.new_context(viewport={'width': 932, 'height': 430})).new_page(); errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)[:400]))
        await pg.goto('file://' + pagina); await pg.wait_for_function('window.__demo && window.__demo.M', timeout=100000); await pg.evaluate("window.__fermo = true")
        r = await pg.evaluate('(' + COPIONE + ')(%d)' % mot); await b.close()
    x = np.frombuffer(base64.b64decode(r['dati']), dtype=np.int16).astype(np.float64) / 32767; sr = r['sr']
    with wave.open(out, 'wb') as w: w.setnchannels(1); w.setsampwidth(2); w.setframerate(sr); w.writeframes((x * 32767).astype(np.int16).tobytes())
    print('picco %.2f · cambiate a' % r['pk'], r['cambi'], '· errori', errs[:2])
    fasi = {}
    for t, fase, kmh, mg, rpm, gas, lim in r['reg']: fasi.setdefault(fase, []).append((t, kmh, mg, rpm))
    for fase, v in fasi.items():
        a, bq = int(v[0][0] * sr), int(v[-1][0] * sr); seg = x[a:bq]; rms = np.sqrt((seg ** 2).mean())
        X = np.abs(np.fft.rfft(seg * np.hanning(len(seg)))) ** 2; f = np.fft.rfftfreq(len(seg), 1 / sr); tot = X.sum()
        bande = ' '.join('%2d%%' % round(100 * X[(f >= lo) & (f < hi)].sum() / tot) for lo, hi in [(0, 150), (150, 500), (500, 1500), (1500, 4000), (4000, 22050)])
        print('%-9s %5.1f–%5.1f s  rpm %5d→%5d  marcia %d→%d  km/h %3d→%3d | rms %.3f (%5.1f dB) picco %.2f | bande %s | centro %4d Hz' % (fase, v[0][0], v[-1][0], v[0][3], v[-1][3], v[0][2], v[-1][2], v[0][1], v[-1][1], rms, 20 * np.log10(rms + 1e-9), np.abs(seg).max(), bande, (f * X).sum() / tot))
    # scatti: un salto tra due campioni molto più grande dei più grandi lì intorno (i colpi degli scoppi si ripetono, uno scatto no)
    d = np.abs(np.diff(x)); n = int(sr * 0.004); mx = np.array([d[k:k + n].max() for k in range(0, len(d) - n, n)]); righe = []
    for k in range(6, len(mx) - 6):
        vic = np.concatenate([mx[k - 6:k - 1], mx[k + 2:k + 7]]); 
        if mx[k] > 3.0 * np.percentile(vic, 80) and mx[k] > 0.05: righe.append((round(k * n / sr, 3), round(float(mx[k]), 3), round(float(np.percentile(vic, 80)), 3)))
    print('scatti sospetti [tempo, salto, salti vicini]:', righe[:10], '(totale %d)' % len(righe))
    # l'inviluppo ogni 50 ms durante la tirata (per vedere buchi alle sfumature tra i cicli)
    env = [np.sqrt((x[int(t * sr):int((t + 0.05) * sr)] ** 2).mean()) for t in np.arange(1.2, 8.2, 0.05)]
    print('inviluppo tirata (dB, ogni 0,25 s):', ' '.join('%.0f' % (20 * np.log10(e + 1e-9)) for e in env[::5]))
    try:
        import matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt
        from scipy import signal
        f, tt, S = signal.spectrogram(x, sr, nperseg=4096, noverlap=3584); fig, ax = plt.subplots(2, 1, figsize=(13, 7), gridspec_kw={'height_ratios': [3, 1]})
        ax[0].pcolormesh(tt, f, 10 * np.log10(S + 1e-12), vmin=-95, vmax=-35, shading='auto', cmap='magma'); ax[0].set_ylim(0, 3000); ax[0].set_ylabel('Hz')
        ax[1].plot(np.arange(len(x)) / sr, x, lw=0.3); ax[1].set_xlim(0, len(x) / sr); ax[1].set_ylim(-1, 1); plt.tight_layout(); plt.savefig(out.replace('.wav', '.png'), dpi=70)
    except Exception as e: print('niente figura:', e)
asyncio.run(main())
