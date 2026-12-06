import asyncio, sys, json, base64
from playwright.async_api import async_playwright
# figure.py pagina uscita.png "q,col;q,col;..." [direzioni]: il foglio delle figure delle auto (viste dall'alto), su fondo d'asfalto e di erba
async def main():
    pagina, out, quali = sys.argv[1], sys.argv[2], [[int(v) for v in p.split(',')] for p in sys.argv[3].split(';') if p]
    dirs = [int(v) for v in sys.argv[4].split(',')] if len(sys.argv) > 4 else [0, 4, 8, 12, 16, 20, 24, 28]
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        pg = await (await b.new_context(viewport={'width': 900, 'height': 500})).new_page(); errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)[:400]))
        await pg.goto('file://' + pagina); await pg.wait_for_function('window.__demo && window.__demo.M', timeout=100000)
        url = await pg.evaluate("""([quali, dirs]) => { const L = AUTO3D.LATO, cv = document.createElement('canvas'); cv.width = L * dirs.length; cv.height = L * quali.length; const g = cv.getContext('2d');
          quali.forEach(([q, col], r) => { g.fillStyle = r % 2 ? '#5aa045' : '#3c3e45'; g.fillRect(0, r * L, cv.width, L); dirs.forEach((d, i) => g.drawImage(AUTO3D.figura(q, col, d), i * L, r * L)); });
          return cv.toDataURL('image/png'); }""", [quali, dirs])
        open(out, 'wb').write(base64.b64decode(url.split(',')[1])); print('errori', errs[:3]); await b.close()
asyncio.run(main())
