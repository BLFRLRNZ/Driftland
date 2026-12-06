import asyncio, sys, json
from playwright.async_api import async_playwright
# traffico.py pagina prefisso: lascia girare il traffico, poi mette chi gioca dietro a un'auto del traffico e fotografa (dall'alto e da dietro)
async def main():
    pagina, pref = sys.argv[1], sys.argv[2]
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        pg = await (await b.new_context(viewport={'width': 932, 'height': 430}, device_scale_factor=2, is_mobile=True, has_touch=True)).new_page(); errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)[:400]))
        await pg.goto('file://' + pagina); await pg.wait_for_function('window.__demo && window.__demo.M', timeout=100000); await pg.wait_for_timeout(400)
        await pg.evaluate("window.__fermo = true; window.__tutto = true; window.__pilota = () => ({ st: 0, gas: 0, freno: 0, mano: 1 }); __demo.metti(1110, 1230, -1.5708); __demo.passo(1500)")
        if 'fermi' in sys.argv:   # si cerca un momento in cui qualcuno è fermo al semaforo
            await pg.evaluate("window.__fermi = true; for (let k = 0; k < 3000 && !__demo.traffico.some(o => o.T && o.T.v < 0.3 && Math.hypot(o.x - __demo.car.x, o.y - __demo.car.y) > 25); k++) __demo.passo(1)")
        for i, vis in enumerate([0, 1] if 'fermi' in sys.argv else [0, 2]):
            info = await pg.evaluate("""(vis) => { const D = __demo, T = D.traffico.filter(o => o.T && (window.__fermi ? o.T.v < 0.3 && Math.hypot(o.x - D.car.x, o.y - D.car.y) > 25 : o.T.v > 5)); if (!T.length) return null; const o = T[%d %% T.length]; D.opt.visuale = vis; D.metti(o.x - Math.cos(o.a) * 13 + Math.sin(o.a) * 0.5, o.y - Math.sin(o.a) * 13 - Math.cos(o.a) * 0.5, o.a); D.passo(window.__fermi ? 1 : 8); D.disegna(); D.disegna(); return [Math.round(o.x), Math.round(o.y), o.T.R.tipo, D.traffico.length]; }""" % (i * 3), vis)
            await pg.wait_for_timeout(250); await pg.screenshot(path='%s_%d.png' % (pref, i)); print(i, info)
        # e uno scontro: chi gioca parte a tutto gas contro l'auto davanti
        r = await pg.evaluate("""(() => { const D = __demo; window.__pilota = () => ({ st: 0, gas: 1, freno: 0, mano: 0 }); const n0 = D.traffico.length, r0 = D.G.rotti; D.passo(240); D.disegna(); D.disegna(); return { traffico: [n0, D.traffico.length], rotti: [r0, D.G.rotti], kmh: Math.round(D.car.sp * 3.6) }; })()""")
        await pg.wait_for_timeout(250); await pg.screenshot(path=pref + '_urto.png'); print('urto', json.dumps(r), 'errori', errs[:4]); await b.close()
asyncio.run(main())
