import asyncio, sys, base64
from playwright.async_api import async_playwright
# carta.py pagina uscita.png x0 y0 lato [ppm]: un pezzo della carta dell'isola (il terreno vero, con sopra le piante dei palazzi e gli alberi), visto dritto dall'alto
async def main():
    pagina, out, x0, y0, lato = sys.argv[1], sys.argv[2], float(sys.argv[3]), float(sys.argv[4]), float(sys.argv[5]); ppm = float(sys.argv[6]) if len(sys.argv) > 6 else 4
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        pg = await (await b.new_context(viewport={'width': 900, 'height': 500})).new_page(); errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)[:400]))
        await pg.goto('file://' + pagina); await pg.wait_for_function('window.__demo && window.__demo.M', timeout=100000)
        url = await pg.evaluate("""([x0, y0, lato, ppm]) => { const M = __demo.M, px = Math.round(lato * ppm), cv = MAPPA.dipingi(M, x0, y0, lato, px), g = cv.getContext('2d'); g.setTransform(ppm, 0, 0, ppm, -x0 * ppm, -y0 * ppm);
          for (const e of M.edifici) for (const P of e.parti) { g.beginPath(); P.p.forEach((q, i) => i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1])); g.closePath(); g.fillStyle = P.tetto === 'falde' || P.tetto === 'capanna' ? (P.st.coltegole || '#b55d3e') : (P.st.coltetto || P.st.muro || '#ccc'); g.fill(); g.strokeStyle = 'rgba(0,0,0,0.5)'; g.lineWidth = 0.25; g.stroke(); }
          for (const o of M.alti) { g.beginPath(); g.arc(o.x, o.y, o.C && o.C.palo ? 0.5 : 1.6, 0, 7); g.fillStyle = o.t === 'semaforo' ? '#ff3030' : o.C && o.C.palo ? '#ffe060' : 'rgba(40,110,40,0.85)'; g.fill(); }
          for (const o of M.cose) { g.fillStyle = '#ff00ff'; g.fillRect(o.x - 0.4, o.y - 0.4, 0.8, 0.8); }
          return cv.toDataURL('image/png'); }""", [x0, y0, lato, ppm])
        open(out, 'wb').write(base64.b64decode(url.split(',')[1])); print('errori', errs[:3]); await b.close()
asyncio.run(main())
