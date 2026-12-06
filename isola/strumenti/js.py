import asyncio, sys, json
from playwright.async_api import async_playwright
# js.py pagina "espressione js" [WxH]: apre la pagina e stampa il valore dell'espressione
async def main():
    pagina, expr = sys.argv[1], sys.argv[2]; vw, vh = (int(q) for q in sys.argv[3].split('x')) if len(sys.argv) > 3 else (932, 430)
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        pg = await (await b.new_context(viewport={'width': vw, 'height': vh}, device_scale_factor=2, is_mobile=True, has_touch=True)).new_page(); errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)[:400]))
        await pg.goto('file://' + pagina); await pg.wait_for_function('window.__demo && window.__demo.M', timeout=100000); await pg.wait_for_timeout(400)
        print(json.dumps(await pg.evaluate(expr), ensure_ascii=False)); print('errori', errs[:3]) if errs else None; await b.close()
asyncio.run(main())
