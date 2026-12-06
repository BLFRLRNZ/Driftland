import asyncio, sys, json
from playwright.async_api import async_playwright
# giro.py pagina giri [WxH]: guida a caso per un bel po' (cambiando auto, colore e posto ogni tanto), disegnando a ogni giro; stampa tempi, memoria dei riquadri ed errori
async def main():
    pagina, giri = sys.argv[1], int(sys.argv[2]); vw, vh = (int(q) for q in sys.argv[3].split('x')) if len(sys.argv) > 3 else (932, 430)
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        pg = await (await b.new_context(viewport={'width': vw, 'height': vh}, device_scale_factor=2, is_mobile=True, has_touch=True)).new_page(); errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)[:400])); pg.on('console', lambda m: errs.append(m.text[:300]) if m.type in ('error', 'warning') and 'ERR_' not in m.text and 'GL Driver' not in m.text else None)
        await pg.goto('file://' + pagina); await pg.wait_for_function('window.__demo && window.__demo.M', timeout=100000); await pg.wait_for_timeout(400)
        await pg.evaluate("window.__fermo = true; window.__cmd = { st: 0, gas: 1, freno: 0, mano: 0 }; window.__pilota = () => window.__cmd; window.__seme = 12345; window.__rnd = () => { let t = window.__seme += 0x6D2B79F5; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; }; window.__tt = 0; window.__mx = 0; window.__n = 0")
        fatti = 0
        while fatti < giri:
            n = min(60, giri - fatti)
            await pg.evaluate("""(n) => { const D = __demo, r = window.__rnd; for (let i = 0; i < n; i++) { const k = window.__n++;
                if (k % 25 === 0) window.__cmd = { st: r() * 2 - 1, gas: r() < 0.85 ? 1 : 0, freno: r() < 0.08 ? 1 : 0, mano: r() < 0.25 ? 1 : 0 };
                if (k % 140 === 139) { const P = D.M.partenze[Math.floor(r() * D.M.partenze.length)]; D.metti(P.x, P.y, P.a); }
                if (k % 200 === 99) { D.opt.auto = 1 - D.opt.auto; D.opt.vernice[D.opt.auto] = Math.floor(r() * 11); D.metti(D.car.x, D.car.y, D.car.a); }
                D.passo(18); const t0 = performance.now(); D.disegna(); const t = performance.now() - t0; window.__tt += t; if (t > window.__mx) window.__mx = t; } }""", n)
            fatti += n
        print('giri', fatti, 'ms medi', round(await pg.evaluate("window.__tt / window.__n"), 1), 'ms max', round(await pg.evaluate("window.__mx")), 'stat', json.dumps(await pg.evaluate("__demo.mondo && __demo.mondo.stat")), 'auto', await pg.evaluate("[Math.round(__demo.car.x), Math.round(__demo.car.y), __demo.opt.auto]"), 'punti', await pg.evaluate("__demo.G.punti"), 'rotti', await pg.evaluate("__demo.G.rotti"))
        await pg.evaluate("__demo.disegna()"); await pg.wait_for_timeout(200); await pg.screenshot(path='/tmp/is/giro.png')
        print('errori', errs[:6]); await b.close()
asyncio.run(main())
