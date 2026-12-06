import asyncio, sys, json
from playwright.async_api import async_playwright
# manovre.py pagina prefisso "strada,s,verso,k;x,y,angolo,distanza,inclinazione;quante foto;passi tra una foto e l'altra" ...: mette un'auto del traffico su una strada e la fotografa dall'alto mentre fa la sua manovra
async def main():
    pagina, pref = sys.argv[1], sys.argv[2]
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        pg = await (await b.new_context(viewport={'width': 620, 'height': 440}, device_scale_factor=1, is_mobile=True, has_touch=True)).new_page(); errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)[:400]))
        await pg.goto('file://' + pagina); await pg.wait_for_function('window.__demo && window.__demo.M', timeout=100000); await pg.wait_for_timeout(400)
        await pg.evaluate("window.__pilota = () => ({ st: 0, gas: 0, freno: 0, mano: 1 }); window.__fermo = true; window.__tutto = true; window.__noTraffico = false")
        await pg.add_style_tag(content='#cv { visibility: hidden !important }'); n = 0
        for scena in sys.argv[3:]:
            pezzi = scena.split(';'); auto, cam, quante, passi = pezzi[:4]; ri, s, d, k = [float(v) for v in auto.split(',')]; x, y, a, dist, incl = [float(v) for v in cam.split(',')]
            forza = [float(v) for v in pezzi[4].split(',')] if len(pezzi) > 4 and pezzi[4] else None   # "strada,dx,dy": al prossimo incrocio con quella strada svolta dalla parte che va verso (dx, dy)
            info = await pg.evaluate("(a) => { const D = __demo; D.metti(a[4] + 60, a[5] + 60, 0); D.passo(2); for (const o of D.traffico.slice()) { o.come = 'via'; } D.passo(1); const o = D.nasci(a[0], a[1], a[2], a[3]); window.__segui = o; window.__guarda = [a[4], a[5], a[7], a[8]]; D.cam.a = a[6]; return [o.x, o.y, o.a]; }", [int(ri), s, int(d), int(k), x, y, a, dist, incl])
            if len(pezzi) > 5 and pezzi[5]:   # "strada,s,verso,k,rotazione[,scarto]": un rottame fermo su quella strada (un'auto del traffico tolta dal traffico), ruotato e scostato di lato
                print('rottame', await pg.evaluate("(r) => { const D = __demo, w = D.nasci(r[0], r[1], r[2], r[3]); w.inMoto = true; D.passo(1); w.a += r[4]; w.x += -Math.sin(w.a - r[4]) * (r[5] || 0); w.y += Math.cos(w.a - r[4]) * (r[5] || 0); w.x0 = w.x; w.y0 = w.y; w.vx = w.vy = 0; w.inMoto = false; return [Math.round(w.x), Math.round(w.y), !!w.T, w.come, w.m]; }", [float(v) for v in pezzi[5].split(',')]))
            if forza:
                print('svolta forzata', await pg.evaluate("(f) => { const D = __demo, o = window.__segui, T = o.T, R = T.R, Q = D.M.strade[f[0]]; let n = null, bg = 1e9; for (const q of R._tn) { const g = (q.s - T.s) * T.dir; if (q.altra === Q && g > 0 && g < bg) { bg = g; n = q; } } if (!n) return 'nessun nodo'; const P = s => MAPPA.puntoA(Q.Ln, Math.max(0, Math.min(Q.Ln.L, s))), a = P(n.s2 + 10), b = P(n.s2 - 10), c = P(n.s2), dir = ((a.x - c.x) * f[1] + (a.y - c.y) * f[2]) >= ((b.x - c.x) * f[1] + (b.y - c.y) * f[2]) ? 1 : -1; T.piano = { n, v: { R: Q, dir, s: n.s2, w: 1 } }; return [Math.round(bg), dir, n.N.luci]; }", [int(forza[0]), forza[1], forza[2]]))
            for i in range(int(quante)):
                st = await pg.evaluate("(n) => { const D = __demo, o = window.__segui; D.passo(n); D.cam.a = window.__camA; D.disegna(); D.disegna(); return o.T ? [Math.round(o.x), Math.round(o.y), +o.a.toFixed(2), +o.T.v.toFixed(1), o.T.R.tipo, !!o.T.via] : null; }".replace('window.__camA', str(a)), int(passi))
                await pg.wait_for_timeout(120); await pg.screenshot(path='%s_%d.png' % (pref, n)); n += 1; print(i, st)
        print('errori', errs[:3]); await b.close()
asyncio.run(main())
