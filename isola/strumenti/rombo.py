# rombo.py: misura i cicli scritti da rombo.js (/tmp/rombo/m{motore}_c{ciclo}.f32): armoniche, bande, centro dello spettro
import numpy as np, sys, glob
SR = 32000; K = 24
REG = [[820, 1800, 3500, 5900], [950, 2000, 3900, 6400]]; NOMI = ['V8', 'I4']; NCIL = [8, 4]
for m in (0, 1):
    for k in range(4):
        x = np.fromfile('/tmp/rombo/m%d_c%d.f32' % (m, k), dtype=np.float32).astype(np.float64); N = len(x)
        rpm = 120 * SR * K / N; fc = rpm / 120          # frequenza del ciclo (due giri)
        X = np.abs(np.fft.rfft(x)) / N * 2; f = np.fft.rfftfreq(N, 1 / SR); P = X ** 2
        tot = P.sum(); bande = [(0, 150), (150, 500), (500, 1500), (1500, 4000), (4000, 16000)]
        bb = ' '.join('%3d%%' % round(100 * P[(f >= a) & (f < b)].sum() / tot) for a, b in bande)
        cen = (f * P).sum() / tot
        # ordini: la riga h·K dello spettro è l'armonica h del ciclo (la registrazione dura K cicli esatti)
        arm = [(h, X[h * K]) for h in range(1, 200) if h * K < len(X)]; top = sorted(arm, key=lambda q: -q[1])[:8]
        ea = sum(X[h * K] ** 2 for h, _ in arm) / 2 / (x ** 2).mean() * 1.0
        mezzi = sum(X[h * K] ** 2 for h, _ in arm if h % NCIL[m] != 0) / max(1e-12, sum(X[h * K] ** 2 for h, _ in arm))
        print('%s %5d rpm | ciclo %5.1f Hz, scoppi %5.1f Hz | bande <150 %s (150-500, 0.5-1.5k, 1.5-4k, >4k) | centro %4d Hz | parte periodica %2d%% | fuori dagli ordini di scoppio %2d%% | più forti: %s' % (
            NOMI[m], rpm, fc, fc * NCIL[m], bb, cen, round(100 * ea), round(100 * mezzi), ' '.join('%d(%dHz)' % (h, round(h * fc)) for h, _ in top)))
