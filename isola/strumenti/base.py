import asyncio, sys, json
from playwright.async_api import async_playwright
# base.py pagina prefisso: fotografa la base, entra nel garage fermandosi davanti alla serranda, cambia auto e colore, esce; stampa quello che trova
async def main():
    pagina, pref = sys.argv[1], sys.argv[2]
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        pg = await (await b.new_context(viewport={'width': 932, 'height': 430}, device_scale_factor=2, is_mobile=True, has_touch=True)).new_page(); errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)[:400])); pg.on('console', lambda m: errs.append(m.text[:300]) if m.type in ('error', 'warning') and 'ERR_' not in m.text and 'GL Driver' not in m.text else None)
        await pg.goto('file://' + pagina); await pg.wait_for_function('window.__demo && window.__demo.M', timeout=100000); await pg.wait_for_timeout(400)
        await pg.evaluate("window.__fermo = true; window.__tutto = true; window.__cmd = { st: 0, gas: 0, freno: 0, mano: 1 }; window.__pilota = () => window.__cmd")
        for i, vis in enumerate([0, 1]):
            await pg.evaluate("(vis) => { const D = __demo, p = D.M.partenze.find(q => q.nome === 'LA BASE'); D.opt.visuale = vis; D.metti(p.x + 9, p.y, p.a); D.passo(5); D.disegna(); D.disegna(); }", vis); await pg.wait_for_timeout(250); await pg.screenshot(path='%s_%d.png' % (pref, i))
        # si entra: l'auto ferma sul piazzale
        await pg.evaluate("(() => { const D = __demo, z = D.M.base.zona; D.opt.visuale = 0; D.metti(z[0], z[1], Math.PI); window.__fermo = false; D.passo(3); })()")
        print('dentro', await pg.evaluate("__demo.inGarage"), 'visibile', await pg.evaluate("!document.getElementById('garage').hidden"))
        await pg.wait_for_function('window.__D && window.__D.pronto', timeout=90000); await pg.wait_for_timeout(1200); await pg.evaluate("__D.fermo = true; __D.ridisegna()"); await pg.wait_for_timeout(300); await pg.screenshot(path=pref + '_garage.png')
        r = lambda sel: "document.getElementById('garage').shadowRoot.querySelector('%s')" % sel
        await pg.evaluate(r('#dopo') + ".click()"); await pg.wait_for_function('window.__D.pronto', timeout=90000); await pg.wait_for_timeout(600)
        await pg.evaluate(r('#colori button:nth-child(7)') + ".click()"); await pg.evaluate(r('#bAla') + ".click()"); await pg.wait_for_timeout(400)
        print('scelte', json.dumps(await pg.evaluate("__D.stato")), 'tasto esci', await pg.evaluate("!!" + r('#esci')))
        await pg.evaluate("window.__fermo = true"); await pg.evaluate(r('#esci') + ".click()"); await pg.wait_for_timeout(300)
        print('fuori', json.dumps(await pg.evaluate("({ inGarage: __demo.inGarage, nascosto: document.getElementById('garage').hidden, auto: __demo.opt.auto, vernice: __demo.opt.vernice, pos: [Math.round(__demo.car.x), Math.round(__demo.car.y)], a: +__demo.car.a.toFixed(2) })")))
        await pg.evaluate("(__demo.passo(2), __demo.disegna(), __demo.disegna())"); await pg.wait_for_timeout(300); await pg.screenshot(path=pref + '_uscita.png')
        # fermi sul piazzale appena usciti: non deve rientrare; allontanandosi e tornando, sì
        a = await pg.evaluate("(__demo.passo(120), __demo.inGarage)")
        c = await pg.evaluate("(() => { const D = __demo, z = D.M.base.zona; D.metti(z[0] + 30, z[1], Math.PI); D.passo(10); D.metti(z[0], z[1], Math.PI); D.passo(3); return D.inGarage; })()")
        print('rientra subito', a, '· rientra dopo essersi allontanato', c, '· errori', errs[:5]); await b.close()
asyncio.run(main())
