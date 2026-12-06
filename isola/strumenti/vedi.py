import asyncio, sys, json
from playwright.async_api import async_playwright
# vedi.py pagina prefisso "x,y,a;x,y,a;..." [WxH[@dpr]] [carta]: mette l'auto in quei punti e fotografa; con «carta» fotografa anche la carta grande
async def main():
    pagina, pref, punti = sys.argv[1], sys.argv[2], [[float(v) for v in p.split(',')] for p in sys.argv[3].split(';') if p]
    vw, vh, dpr = 932, 430, 2
    for a in sys.argv[4:]:
        if 'x' in a and a[0].isdigit():
            if '@' in a: a, d = a.split('@'); dpr = float(d)
            vw, vh = [int(q) for q in a.split('x')]
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        ctx = await b.new_context(viewport={'width': vw, 'height': vh}, device_scale_factor=dpr, is_mobile=True, has_touch=True)
        pg = await ctx.new_page(); errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)[:400])); pg.on('console', lambda m: errs.append(m.text[:300]) if m.type == 'error' and 'ERR_' not in m.text and 'GL Driver' not in m.text else None)
        await pg.goto('file://' + pagina); await pg.wait_for_function('window.__demo && window.__demo.M', timeout=100000); await pg.wait_for_timeout(600)
        print('tempi', json.dumps(await pg.evaluate('window.__tempi || null')), 'mondo', json.dumps(await pg.evaluate("(M => ({ W: M.W, luoghi: M.luoghi && M.luoghi.length, cose: M.cose && M.cose.length, alti: M.alti && M.alti.length, strade: M.strade && M.strade.length, partenza: M.partenza }))(__demo.M)")))
        await pg.evaluate("window.__pilota = () => ({ st: 0, gas: 0, freno: 0, mano: 1 })")
        tre = await pg.evaluate("!!__demo.mondo")
        vis = [int(q[4:]) for q in sys.argv[4:] if q.startswith('vis=')]
        if tre and vis: await pg.evaluate("__demo.opt.visuale = %d" % vis[0])
        if tre: await pg.evaluate("window.__fermo = true; window.__tutto = true"); await pg.wait_for_timeout(300); print('3D', json.dumps(await pg.evaluate("__demo.mondo.info")))
        for i, (x, y, a) in enumerate(punti):
            await pg.evaluate(("(__demo.saltaA(%f, %f), __demo.passo(30))" % (x, y)) if a == 9 else ("(__demo.metti(%f, %f, %f), __demo.passo(30))" % (x, y, a)))   # angolo 9: sulla strada più vicina
            if tre: await pg.evaluate("(__demo.disegna(), __demo.disegna())"); await pg.wait_for_timeout(250)
            else: await pg.wait_for_timeout(900)
            await pg.screenshot(path='%s_%d.png' % (pref, i))
        if 'carta' in sys.argv: await pg.evaluate("__demo.apriCarta()"); await pg.wait_for_timeout(500); await pg.screenshot(path=pref + '_carta.png')
        print('ms di disegno', await pg.evaluate('window.__ms && Math.round(window.__ms * 10) / 10'), 'stat', json.dumps(await pg.evaluate('__demo.mondo && __demo.mondo.stat')), 'errori', errs[:4]); await b.close()
asyncio.run(main())
