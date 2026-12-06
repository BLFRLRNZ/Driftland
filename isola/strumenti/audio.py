import asyncio, sys, json
from playwright.async_api import async_playwright
# audio.py pagina: accende l'audio vero (senza gesto, con l'opzione di Chrome), guida un po' e controlla che il motore suoni senza errori
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox', '--autoplay-policy=no-user-gesture-required'])
        pg = await (await b.new_context(viewport={'width': 932, 'height': 430}, device_scale_factor=1, is_mobile=True, has_touch=True)).new_page(); errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)[:400])); pg.on('console', lambda m: errs.append(m.text[:300]) if m.type in ('error', 'warning') and 'ERR_' not in m.text and 'GL Driver' not in m.text and 'WebGL' not in m.text else None)
        await pg.goto('file://' + sys.argv[1]); await pg.wait_for_function('window.__demo && window.__demo.M', timeout=100000); await pg.wait_for_timeout(300)
        await pg.evaluate("window.__fermo = true; window.__noTraffico = true; PD.audioUnlock()"); await pg.wait_for_timeout(500)
        print('audio acceso:', await pg.evaluate("PD.aok() + ' stato ' + (PD.actx && PD.actx.state) + ' sr ' + (PD.actx && PD.actx.sampleRate)"))
        await pg.evaluate("__demo.metti(1110, 1300, -1.5708); window.__cmd = { st: 0, gas: 1, freno: 0, mano: 0 }; window.__pilota = () => window.__cmd")
        for nome, cmd, n in [('gas', '{ st: 0, gas: 1, freno: 0, mano: 0 }', 200), ('mano', '{ st: 1, gas: 0, freno: 0, mano: 1 }', 25), ('derapata', '{ st: 0.8, gas: 1, freno: 0, mano: 0 }', 60), ('rilascio', '{ st: 0, gas: 0, freno: 0, mano: 0 }', 60), ('freno', '{ st: 0, gas: 0, freno: 1, mano: 0 }', 120)]:
            r = await pg.evaluate("(async () => { window.__cmd = %s; const v = []; for (let k = 0; k < %d; k++) { __demo.passo(1); if (k %% 20 === 19) { const c = __demo.car; v.push([Math.round(c.sp * 3.6), c.marcia, +c.rpm.toFixed(2), c.limite, +c.slip.toFixed(2)]); } await new Promise(r => setTimeout(r, 4)); } return v; })()" % (cmd, n))
            print(nome, json.dumps(r))
        print('motore montato:', await pg.evaluate("!!__demo.mot + ' gomme ' + !!__demo.gom + ' tempo audio ' + PD.actx.currentTime.toFixed(2)"))
        # cambio d'auto: il motore dell'altra
        print('altra auto:', await pg.evaluate("(() => { __demo.opt.auto = 1; __demo.metti(1110, 1300, -1.5708); __demo.passo(30); return __demo.mot && __demo.mot.i; })()"))
        print('errori', errs[:5]); await b.close()
asyncio.run(main())
