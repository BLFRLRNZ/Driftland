import asyncio, sys
from playwright.async_api import async_playwright
# errori.py pagina [ms]: apre la pagina e stampa gli errori e i messaggi della console
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        pg = await (await b.new_context(viewport={'width': 932, 'height': 430}, device_scale_factor=2, is_mobile=True, has_touch=True)).new_page()
        pg.on('pageerror', lambda e: print('ERRORE', str(e)[:600])); pg.on('console', lambda m: print('console', m.type, m.text[:300]) if 'GL Driver' not in m.text else None)
        await pg.goto('file://' + sys.argv[1]); await pg.wait_for_timeout(int(sys.argv[2]) if len(sys.argv) > 2 else 12000)
        print('pronto', await pg.evaluate('!!(window.__demo && window.__demo.M)'), 'tempi', await pg.evaluate('JSON.stringify(window.__tempi || null)')); await b.close()
asyncio.run(main())
