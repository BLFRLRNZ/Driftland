import asyncio, sys, json, subprocess, time
from playwright.async_api import async_playwright
# sito.py cartella: prova il sito come starà in rete (garage → gioco, le scelte del garage arrivano sull'isola, i file per l'installazione ci sono)
async def main():
    cart = sys.argv[1]; srv = subprocess.Popen([sys.executable, '-m', 'http.server', '8765', '--directory', cart], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1.2)
    try:
        async with async_playwright() as p:
            b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
            pg = await (await b.new_context(viewport={'width': 932, 'height': 430}, device_scale_factor=2, is_mobile=True, has_touch=True)).new_page(); errs = []
            pg.on('pageerror', lambda e: errs.append(str(e)[:300])); pg.on('console', lambda m: errs.append(m.text[:200]) if m.type == 'error' and 'GL Driver' not in m.text else None)
            await pg.goto('http://localhost:8765/garage.html'); await pg.wait_for_function('window.__D && window.__D.pronto', timeout=90000)
            await pg.evaluate("__D.fermo = true; __D.modello(1); __D.colore(3); __D.ala(2); __D.cerchi(2); localStorage.setItem('drift3d_garage', JSON.stringify(__D.stato))"); await pg.wait_for_timeout(800)
            print('garage', json.dumps(await pg.evaluate("JSON.parse(localStorage.getItem('drift3d_garage'))")), 'tasto gioca', await pg.evaluate("!!document.querySelector('a[href=\"./\"]')"))
            await pg.screenshot(path='/tmp/is/sito_garage.png')
            await pg.click('a[href="./"]'); await pg.wait_for_function('window.__demo && window.__demo.M', timeout=100000); await pg.wait_for_timeout(500)
            await pg.evaluate("window.__fermo = true; window.__tutto = true; __demo.opt.visuale = 1; __demo.metti(1110, 1262, -1.5708); __demo.passo(20); __demo.disegna(); __demo.disegna()"); await pg.wait_for_timeout(300)
            print('gioco', await pg.title(), json.dumps(await pg.evaluate("({ auto: __demo.opt.auto, vernice: __demo.opt.vernice, sito: !!window.__SITO, sw: 'serviceWorker' in navigator })")))
            await pg.screenshot(path='/tmp/is/sito_gioco.png')
            for f in ['manifest.webmanifest', 'sw.js', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/icon-180.png', 'icons/icon-512-maskable.png']:
                r = await pg.request.get('http://localhost:8765/' + f); print(f, r.status, end=' · ')
            print(); print('errori', errs[:5]); await b.close()
    finally: srv.terminate()
asyncio.run(main())
