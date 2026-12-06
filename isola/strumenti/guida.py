import asyncio, sys, json
from playwright.async_api import async_playwright
# guida.py pagina prefisso "x,y,a" "fase;fase;…" [WxH[@dpr]] [vis=N] [lato=dist,incl[,angolo]]: mette l'auto e la fa guidare; ogni fase è «passi|st|gas|mano[|freno]» (poi fotografa), e stampa tempi ed errori
async def main():
    pagina, pref, (x, y, a), fasi = sys.argv[1], sys.argv[2], [float(v) for v in sys.argv[3].split(',')], [f.split('|') for f in sys.argv[4].split(';') if f]
    vw, vh, dpr = 932, 430, 2; vis = [int(q[4:]) for q in sys.argv[5:] if q.startswith('vis=')]; lato = [[float(v) for v in q[5:].split(',')] for q in sys.argv[5:] if q.startswith('lato=')]; lato = (lato[0] + [1.5708])[:3] if lato else None   # lato=distanza,inclinazione[,angolo rispetto al muso]
    for q in sys.argv[5:]:
        if 'x' in q and q[0].isdigit():
            if '@' in q: q, d = q.split('@'); dpr = float(d)
            vw, vh = [int(k) for k in q.split('x')]
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        pg = await (await b.new_context(viewport={'width': vw, 'height': vh}, device_scale_factor=dpr, is_mobile=True, has_touch=True)).new_page(); errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)[:400])); pg.on('console', lambda m: errs.append(m.text[:300]) if m.type == 'error' and 'ERR_' not in m.text and 'GL Driver' not in m.text else None)
        await pg.goto('file://' + pagina); await pg.wait_for_function('window.__demo && window.__demo.M', timeout=100000); await pg.wait_for_timeout(400)
        await pg.evaluate("window.__fermo = true; window.__tutto = true; window.__cmd = { st: 0, gas: 0, freno: 0, mano: 0 }; window.__pilota = () => window.__cmd")
        if vis: await pg.evaluate("__demo.opt.visuale = %d" % vis[0])
        if lato: await pg.add_style_tag(content='#cv { visibility: hidden !important }')
        await pg.evaluate("__demo.metti(%f, %f, %f)" % (x, y, a))
        for i, f in enumerate(fasi):
            n, st, gas, mano = int(f[0]), float(f[1]), float(f[2]), float(f[3]); freno = float(f[4]) if len(f) > 4 else 0
            await pg.evaluate("(window.__cmd = { st: %f, gas: %f, freno: %f, mano: %f }, __demo.passo(%d))" % (st, gas, freno, mano, n))
            if lato: await pg.evaluate("(q) => { const D = __demo, c = D.car; window.__guarda = [c.x, c.y, q[0], q[1]]; D.cam.a = c.a + q[2]; }", lato)   # telecamera libera puntata sull'auto, di fianco (o dall'angolo dato)
            t = await pg.evaluate("(() => { __demo.disegna(); const t0 = performance.now(); __demo.disegna(); return performance.now() - t0; })()"); await pg.wait_for_timeout(200)
            await pg.screenshot(path='%s_%d.png' % (pref, i))
            print(i, 'km/h', await pg.evaluate("Math.round(__demo.car.sp * 3.6)"), 'beta', await pg.evaluate("+__demo.car.beta.toFixed(2)"), 'fumo', await pg.evaluate("__demo.fumo.length"), 'ms', round(t), 'stat', json.dumps(await pg.evaluate("__demo.mondo && __demo.mondo.stat")))
        print('errori', errs[:4]); await b.close()
asyncio.run(main())
