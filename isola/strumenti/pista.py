import asyncio, sys, json
from playwright.async_api import async_playwright
# pista.py pagina [da:a] [auto] [alat] : un pilota automatico percorre le strade in PRESA (senza freno a mano), frenando prima delle curve,
# e riferisce per ogni strada: quanto si scosta dal centro, se esce dall'asfalto, botte, angolo di traverso massimo (deve restare piccolo), velocità.
PILOTA = r"""
window.__pista = (ri, auto, ALAT, verso) => {
  const D = __demo, M = D.M, R = M.strade[ri], Ln = R.Ln, angd = MAPPA.angd, L = Ln.L;
  // la strada ricampionata ogni 2 metri, nel verso di marcia
  const n = Math.max(4, Math.floor(L / 2) + 1), p = [], s = [], h = [];
  for (let i = 0; i < n; i++) { const sv = Math.min(L, i * 2), q = MAPPA.puntoA(Ln, verso > 0 ? sv : L - sv); p.push([q.x, q.y]); s.push(sv); h.push(verso > 0 ? q.h : q.h + Math.PI); }
  const kap = new Float64Array(n); for (let i = 1; i < n - 1; i++) kap[i] = angd(h[i + 1] - h[i - 1]) / Math.max(0.5, s[i + 1] - s[i - 1]);
  const kl = new Float64Array(n); for (let i = 0; i < n; i++) { let a = 0, c = 0; for (let j = Math.max(0, i - 2); j <= Math.min(n - 1, i + 2); j++) { a += Math.abs(kap[j]); c++; } kl[i] = a / c; }
  let rmin = 1e9; for (let i = 2; i < n - 2; i++) if (kl[i] > 1e-4) rmin = Math.min(rmin, 1 / kl[i]);
  D.opt.auto = auto; window.__noTraffico = true;
  let i0 = 0; while (i0 < n - 1 && s[i0] < 6) i0++;
  D.metti(p[i0][0], p[i0][1], h[i0]);
  const car0 = D.car, P = car0.P; let idx = i0;
  const st = { strada: ri, tipo: R.tipo, fondo: R.fondo || '', L: Math.round(L), hw: R.hw, rmin: Math.round(rmin), dev: 0, devDove: null, beta: 0, der: 0, botte: 0, botta: 0, fuori: 0, t: 0, vmax: 0, vmed: 0, fine: false, bottaDove: null };
  let mu = 1; for (let i = 5; i < n - 5; i += 8) mu = Math.min(mu, MAPPA.MU[MAPPA.fondoIn(M, p[i][0], p[i][1])] || 1); const aBr = 6.5 * mu; ALAT *= mu; st.mu = mu;   // sullo sterrato si tiene meno: il pilota lo sa
  window.__pilota = car => {
    while (idx < n - 2 && (p[idx + 1][0] - car.x) ** 2 + (p[idx + 1][1] - car.y) ** 2 <= (p[idx][0] - car.x) ** 2 + (p[idx][1] - car.y) ** 2) idx++;
    const v = car.sp, look = 4.5 + v * 0.42; let j = idx; while (j < n - 1 && s[j] - s[idx] < look) j++;
    const dx = p[j][0] - car.x, dy = p[j][1] - car.y, dd = Math.hypot(dx, dy) || 1, err = angd(Math.atan2(dy, dx) - car.a), kpp = 2 * Math.sin(err) / dd;
    // velocità consentita: per ogni punto più avanti, quella della sua curva più lo spazio per frenare
    let vt = 60; for (let k = idx; k < n && s[k] - s[idx] < 160; k++) { const vc = Math.sqrt(ALAT / Math.max(kl[k], 1e-4)), d = Math.max(0, s[k] - s[idx] - 3 - v * 0.15); vt = Math.min(vt, Math.sqrt(vc * vc + 2 * aBr * d)); }
    if (L - s[idx] < 40) vt = Math.min(vt, Math.sqrt(2 * aBr * Math.max(0, L - s[idx] - 8)) + 2);   // in fondo si rallenta
    // il gas: quanto serve per arrivare alla velocità voluta, e meno quanto più si sta curvando (se no il retrotreno parte); il freno a fondo quando si è troppo veloci
    const ay = v * v * Math.abs(kpp), uso = Math.min(1, ay / P.ayMax), freno = v > vt + 1.2 ? 1 : 0, gas = freno || v > vt - 0.4 ? 0 : Math.min(1, 0.25 + (vt - v) * 0.4) * (1 - 0.72 * uso);
    // lo sterzo: la sterzata che serve alla curva (passo per curvatura, più il margine che cresce con la spinta di lato), rispetto a quella che la leva dà a fondo a quella velocità
    const dServe = P.passo * kpp + Math.sign(kpp) * P.sterzoAlta * Math.min(1.2, ay / P.ayMax), dLim = Math.min(P.sterzoMax, P.passo * P.ayMax / Math.max(v * v, 1) + P.sterzoAlta);
    return { st: Math.max(-1, Math.min(1, dServe / dLim)), gas, freno, mano: 0 };
  };
  let dist = 0; const reg = []; window.__reg = null;
  for (let k = 0; k < 60 * 240; k++) {
    D.passo(1); const car = D.car; st.t += 1 / 60; dist += car.sp / 60;
    if (car !== car0) { st.fine = 'ripartita (acqua)'; break; }
    // scostamento dal centro: distanza dal tratto più vicino
    let best = 1e9; for (let q = Math.max(0, idx - 3); q <= Math.min(n - 2, idx + 3); q++) { const ax = p[q][0], ay = p[q][1], bx = p[q + 1][0] - ax, by = p[q + 1][1] - ay, t = Math.max(0, Math.min(1, ((car.x - ax) * bx + (car.y - ay) * by) / (bx * bx + by * by || 1))); best = Math.min(best, Math.hypot(car.x - ax - bx * t, car.y - ay - by * t)); }
    if (best > st.dev) { st.dev = best; st.devDove = [Math.round(car.x), Math.round(car.y), Math.round(car.sp * 3.6)]; }
    st.beta = Math.max(st.beta, Math.abs(car.beta)); st.der = Math.max(st.der, car.der || 0); st.vmax = Math.max(st.vmax, car.sp);
    reg.push([+car.x.toFixed(1), +car.y.toFixed(1), Math.round(car.sp * 3.6), +(car.st || 0).toFixed(2), car.gas, car.freno, Math.round(car.beta * 57), +best.toFixed(1), idx]); if (reg.length > 400) reg.shift();
    if (car.colpo > 1.2 && !window.__reg) window.__reg = reg.filter((q, i) => i % 20 === 0 || i > reg.length - 4);
    if (car.colpo > 1.2) { st.botte++; if (car.colpo > st.botta) { st.botta = car.colpo; st.bottaDove = [Math.round(car.x), Math.round(car.y)]; } }
    if (car.fuori >= 2) st.fuori += 1 / 60;
    if (L - s[idx] < 12 || idx >= n - 3) { st.fine = true; break; }
  }
  st.vmed = Math.round(dist / st.t * 3.6); st.vmax = Math.round(st.vmax * 3.6); st.dev = +st.dev.toFixed(1); st.beta = Math.round(st.beta * 57.3); st.der = +st.der.toFixed(2); st.t = Math.round(st.t); st.botta = +st.botta.toFixed(1); st.fuori = +st.fuori.toFixed(1);
  window.__pilota = null; return st;
};
"""
async def main():
    pagina = sys.argv[1]; da, a = [int(v) for v in sys.argv[2].split(':')] if len(sys.argv) > 2 else (0, 9999)
    auto = int(sys.argv[3]) if len(sys.argv) > 3 else 0; alat = float(sys.argv[4]) if len(sys.argv) > 4 else 6.5
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        pg = await (await b.new_context(viewport={'width': 932, 'height': 430}, device_scale_factor=1, is_mobile=True, has_touch=True)).new_page(); errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)[:400]))
        await pg.goto('file://' + pagina); await pg.wait_for_function('window.__demo && window.__demo.M', timeout=100000); await pg.wait_for_timeout(300)
        await pg.evaluate("window.__fermo = true"); await pg.evaluate('(() => {' + PILOTA + '})()')
        nst = await pg.evaluate("__demo.M.strade.length"); print('strade', nst, 'auto', auto, 'alat', alat)
        versi = (int(sys.argv[5]),) if len(sys.argv) > 5 else (1, -1)
        for ri in range(da, min(a, nst)):
            for verso in versi:
                r = await pg.evaluate("__pista(%d, %d, %f, %d)" % (ri, auto, alat, verso))
                lib = r['hw'] - 1.0
                if len(sys.argv) > 5: print(json.dumps(await pg.evaluate('window.__reg')))
                print(('%3d%s %-10s %-8s L%5d hw%4.1f rmin%4d | scosta %4.1f %s | traverso %2d° der %.2f | botte %d (%.1f) %s | fuori %4.1fs | v med %3d max %3d | %ds %s' % (ri, '+' if verso > 0 else '-', r['tipo'], r['fondo'], r['L'], r['hw'], min(r['rmin'], 9999), r['dev'], 'ESCE' if r['dev'] > lib else 'ok  ', r['beta'], r['der'], r['botte'], r['botta'], r['bottaDove'] or '', r['fuori'], r['vmed'], r['vmax'], r['t'], '' if r['fine'] is True else 'NON ARRIVA: ' + str(r['fine']))) + ('  @' + str(r['devDove']) if r['dev'] > lib else ''), flush=True)
        print('errori', errs[:3]); await b.close()
asyncio.run(main())
