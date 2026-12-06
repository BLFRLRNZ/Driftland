import asyncio, sys, json
from playwright.async_api import async_playwright
# prove3.py pagina: prova i tasti (menu, visuale, auto, colore), il tocco (gas e sterzo) e lo schermo in verticale; stampa quello che trova e gli errori
async def main():
    pagina = sys.argv[1]
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        ctx = await b.new_context(viewport={'width': 932, 'height': 430}, device_scale_factor=2, is_mobile=True, has_touch=True)
        pg = await ctx.new_page(); errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)[:400])); pg.on('console', lambda m: errs.append(m.text[:300]) if m.type in ('error', 'warning') and 'ERR_' not in m.text and 'GL Driver' not in m.text else None)
        await pg.goto('file://' + pagina); await pg.wait_for_function('window.__demo && window.__demo.M', timeout=100000); await pg.wait_for_timeout(1500)
        voci = lambda: pg.evaluate("[...document.querySelectorAll('#voci button')].map(b => b.textContent)")
        await pg.tap('#bmenu'); await pg.wait_for_timeout(400); v0 = await voci(); print('menu', v0[:8])
        for nome in ['VISUALE', 'VISUALE', 'VISUALE', 'FUMO', 'FUMO']:   # (auto e colore ora si scelgono nel garage della base)
            i = [k for k, t in enumerate(await voci()) if t.startswith(nome)][0]
            await pg.evaluate("i => document.querySelectorAll('#voci button')[i].click()", i); await pg.wait_for_timeout(300)
        print('dopo', (await voci())[1:4], 'opt', json.dumps(await pg.evaluate("__demo.opt")))
        await pg.screenshot(path='/tmp/is/p_menu.png')
        await pg.evaluate("document.querySelectorAll('#voci button')[0].click()"); await pg.wait_for_timeout(300)
        # il tocco: il pollice destro sul gas, il sinistro trascina per sterzare
        cdp = await ctx.new_cdp_session(pg); x0, y0 = await pg.evaluate("[__demo.car.x, __demo.car.y]")
        tp = lambda pts: [{'x': x, 'y': y, 'id': i, 'radiusX': 8, 'radiusY': 8, 'force': 1} for i, (x, y) in enumerate(pts)]
        await cdp.send('Input.dispatchTouchEvent', {'type': 'touchStart', 'touchPoints': tp([(850, 330)])}); await pg.wait_for_timeout(100)
        await cdp.send('Input.dispatchTouchEvent', {'type': 'touchMove', 'touchPoints': tp([(850, 330), (200, 300)])})
        await cdp.send('Input.dispatchTouchEvent', {'type': 'touchStart', 'touchPoints': tp([(850, 330), (200, 300)])}); await pg.wait_for_timeout(100)
        await cdp.send('Input.dispatchTouchEvent', {'type': 'touchMove', 'touchPoints': tp([(850, 330), (250, 300)])}); await pg.wait_for_timeout(2500)
        print('guida col tocco: km/h', await pg.evaluate("Math.round(__demo.car.sp * 3.6)"), 'spostata di', round(await pg.evaluate("Math.hypot(__demo.car.x - %f, __demo.car.y - %f)" % (x0, y0)), 1), 'm, sterzo', await pg.evaluate("+__demo.car.st.toFixed(2)"))
        await pg.screenshot(path='/tmp/is/p_tocco.png')
        # il pollice destro scivola dal GAS al FRENO (sterzando ancora): l'auto deve rallentare; poi sulla MANO
        v1 = await pg.evaluate("__demo.car.sp * 3.6")
        await cdp.send('Input.dispatchTouchEvent', {'type': 'touchMove', 'touchPoints': tp([(801, 272), (250, 300)])}); await pg.wait_for_timeout(700)
        fr = await pg.evaluate("[__demo.car.freno, __demo.car.gas, Math.round(__demo.car.sp * 3.6), +__demo.car.st.toFixed(2)]"); print('tasto FRENO: velocità da', round(v1), 'a', fr[2], 'km/h · freno', fr[0], 'gas', fr[1], 'sterzo', fr[3])
        for _ in range(2): await cdp.send('Input.dispatchTouchEvent', {'type': 'touchMove', 'touchPoints': tp([(757, 381), (251 + _, 300)])}); await pg.wait_for_timeout(150)   # (due volte: il tocco finto di Chrome consegna un movimento solo quando arriva il successivo)
        print('tasto MANO: freno a mano', await pg.evaluate("__demo.car.mano"))
        await cdp.send('Input.dispatchTouchEvent', {'type': 'touchEnd', 'touchPoints': []}); await pg.wait_for_timeout(200)
        # in verticale, e poi di nuovo in orizzontale
        await pg.evaluate("window.__fermo = true; window.__tutto = true; __demo.opt.visuale = 0"); await pg.set_viewport_size({'width': 430, 'height': 932}); await pg.wait_for_timeout(500)
        await pg.evaluate("(__demo.metti(1110, 1230, -1.5708), __demo.disegna(), __demo.disegna())"); await pg.wait_for_timeout(300); await pg.screenshot(path='/tmp/is/p_vert.png')
        print('tele', await pg.evaluate("[document.getElementById('gl').width, document.getElementById('gl').height, document.getElementById('cv').width, document.getElementById('cv').height]"), 'errori', errs[:6]); await b.close()
asyncio.run(main())
