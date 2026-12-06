import asyncio, sys, json
from playwright.async_api import async_playwright
# alto.py pagina prefisso "x,y,a,dist,incl;..." [WxH[@dpr]]: fotografa dall'alto un punto della mappa (telecamera libera: verso a, a dist metri, inclinata di incl gradi dalla verticale)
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
        await pg.evaluate("window.__pilota = () => ({ st: 0, gas: 0, freno: 0, mano: 1 }); window.__fermo = true; window.__tutto = true; window.__noTraffico = true")
        await pg.add_style_tag(content='#cv { visibility: hidden !important }')   # senza le scritte e i tasti sopra
        for i, (x, y, a, dist, incl) in enumerate(punti):
            await pg.evaluate("(window.__guarda = [%f, %f, %f, %f], __demo.cam.a = %f, __demo.disegna(), __demo.disegna())" % (x, y, dist, incl, a)); await pg.wait_for_timeout(250)
            await pg.screenshot(path='%s_%d.png' % (pref, i))
        print('stat', json.dumps(await pg.evaluate('__demo.mondo && __demo.mondo.stat')), 'errori', errs[:4]); await b.close()
asyncio.run(main())
