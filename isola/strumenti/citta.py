import asyncio, sys, json
from playwright.async_api import async_playwright
# citta.py pagina [secondi]: una guida «da teppista» in città senza disegnare: gas quasi sempre, sterzate a caso, freno a mano ogni tanto, col traffico.
# Controlla che la fisica regga: niente errori, niente numeri impazziti, quante cose si muovono al massimo, quanto costa un passo.
async def main():
    pagina = sys.argv[1]; sec = int(sys.argv[2]) if len(sys.argv) > 2 else 120
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        pg = await (await b.new_context(viewport={'width': 932, 'height': 430}, device_scale_factor=1, is_mobile=True, has_touch=True)).new_page(); errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)[:400]))
        await pg.goto('file://' + pagina); await pg.wait_for_function('window.__demo && window.__demo.M', timeout=100000); await pg.wait_for_timeout(300)
        r = await pg.evaluate("""(sec) => { const D = __demo, M = D.M, angd = MAPPA.angd; window.__fermo = true;
          // il pilota segue le strade di città ondeggiando da un marciapiede all'altro (auto in sosta, pali, tavolini, idranti…) senza frenare per gli ostacoli
          const strade = M.strade.filter(R => (R.tipo === 'viale' || R.tipo === 'strada') && R.fondo !== 'sterrato' && R.Ln.L > 150 && R.hw >= 4.5).slice(0, 14);
          const st0 = { strade: strade.length, maxMoto: 0, nan: 0, tMax: 0, tTot: 0, passi: 0, vMaxCosa: 0, zMax: 0, bloccato: 0 }; const visti = new Set();
          for (const R of strade) { const Ln = R.Ln, L = Ln.L; let s0 = 8; const q0 = MAPPA.puntoA(Ln, s0); D.metti(q0.x, q0.y, q0.h); let fermoDa = 0;
            window.__pilota = car => { // punto più vicino lungo la strada (ricerca locale)
              let best = 1e9, bs = s0; for (let ds = -6; ds <= 30; ds += 2) { const q = MAPPA.puntoA(Ln, Math.max(0, Math.min(L, s0 + ds))), d = (q.x - car.x) ** 2 + (q.y - car.y) ** 2; if (d < best) { best = d; bs = Math.max(0, Math.min(L, s0 + ds)); } } s0 = bs;
              const sa = Math.min(L, s0 + 7 + car.sp * 0.4), q = MAPPA.puntoA(Ln, sa), off = (R.hw + 0.9) * Math.sin(sa / 21), tx = q.x - Math.sin(q.h) * off, ty = q.y + Math.cos(q.h) * off;
              const err = angd(Math.atan2(ty - car.y, tx - car.x) - car.a), vt = 19; return { st: Math.max(-1, Math.min(1, err * 2.2)), gas: car.sp < vt ? 1 : 0, freno: 0, mano: 0 }; };
            for (let k = 0; k < sec * 60 / strade.length && s0 < L - 12; k++) { const t0 = performance.now(); D.passo(1); const dt = performance.now() - t0; st0.tTot += dt; st0.tMax = Math.max(st0.tMax, dt); st0.passi++;
              const c = D.car; if (c.sp < 1) { if (++fermoDa > 150) { st0.bloccato++; break; } } else fermoDa = 0;
              if (k % 4 === 0) { let nm = 0; for (const o of M.cose) { if (!o.inMoto) continue; nm++; const v = Math.hypot(o.vx, o.vy); if (!isFinite(o.x + o.y + o.a + v + (o.rib || 0) + (o.z || 0))) st0.nan++; st0.vMaxCosa = Math.max(st0.vMaxCosa, v); st0.zMax = Math.max(st0.zMax, o.z || 0); visti.add(o); }
                st0.maxMoto = Math.max(st0.maxMoto, nm); if (!isFinite(c.x + c.y + c.a + c.vx + c.vy + c.w)) st0.nan++; } } }
          window.__pilota = () => ({ st: 0, gas: 0, freno: 1, mano: 0 }); D.passo(420);   // tutto si deve fermare
          st0.caduti = M.alti.filter(o => o.cade).length; st0.appoggiati = M.alti.filter(o => o.cade && o.cade.max < 1.5).length; st0.storti = M.alti.filter(o => o.pende).length; st0.mossi = visti.size; st0.ancoraInMoto = M.cose.filter(o => o.inMoto).length; st0.punti = D.G.rotti;
          const per = {}; for (const o of visti) per[o.t] = (per[o.t] || 0) + 1; st0.perTipo = per;
          st0.msPasso = +(st0.tTot / st0.passi).toFixed(3); st0.tMax = +st0.tMax.toFixed(1); st0.vMaxCosa = +(st0.vMaxCosa * 3.6).toFixed(0); st0.zMax = +st0.zMax.toFixed(2); delete st0.tTot;
          st0.paliNonFermi = M.alti.filter(o => o.cade && !o.cade.fermo).length; st0.posatiMale = [...visti].filter(o => !o.inMoto && o.rib && Math.abs(Math.sin(o.rib * 2)) > 0.01).length; st0.inAriaFermi = [...visti].filter(o => !o.inMoto && o.z > 0.01).length;
          st0.dentroMuri = [...visti].filter(o => { const mv = MAPPA.muroVicino(M, o.x, o.y); return mv && mv.d < -0.35; }).length; st0.lontani = [...visti].filter(o => Math.hypot(o.x - o.x0, o.y - o.y0) > 60).length;
          return st0; }""", sec)
        print(json.dumps(r)); print('errori', errs[:4]); await b.close()
asyncio.run(main())
