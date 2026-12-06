import asyncio, sys, json
from playwright.async_api import async_playwright
# urti.py pagina prefisso [scene] : prove d'urto sulla pista dell'aeroporto (spiazzo libero). Per ogni scena mette degli oggetti davanti all'auto,
# la lancia a una certa velocità, registra che cosa succede (velocità, cadute, voli, giri) e scatta delle foto.
PREP = r"""
(() => {
  const D = __demo, M = D.M; window.__fermo = true; window.__noTraffico = true; window.__tutto = true;
  window.__agg = (t, x, y, a, k) => { const C = MAPPA.COSE[t], o = { t, x, y, a: a || 0, C, r: C.r, come: C.come, m: C.m, k: k || 0, x0: x, y0: y };
    if (C.alto) { M.alti.push(o); M.grigliaAlti[Math.floor(y / M.CA) * M.an + Math.floor(x / M.CA)].push(o); } else { M.cose.push(o); MAPPA.rifaiGrigliaCose(M); } return o; };
  window.__scena = (auto, kmh, dx, cose, opz) => {   // l'auto parte da (564 + dx, 770) verso sud; cose: [[tipo, x relativa, distanza, angolo, k], …]
    opz = opz || {}; D.opt.auto = auto; D.opt.visuale = opz.vis === undefined ? 1 : opz.vis; D.metti(564 + dx, 770, Math.PI / 2); window.__pilota = () => ({ st: 0, gas: 0, freno: 0, mano: 1 }); D.passo(330); /* (passa la scritta del luogo) */ const car = D.car, v = kmh / 3.6; car.vx = 0; car.vy = v; car.sp = v; car.u = v;
    window.__og = cose.map(q => __agg(q[0], 564 + q[1], 770 + q[2], q[3] || 0, q[4] || 0));
    window.__pilota = () => ({ st: opz.st || 0, gas: opz.gas === undefined ? 1 : opz.gas, freno: 0, mano: 0 }); D.cam.x = car.x; D.cam.y = car.y;
    window.__reg = { car: [], og: __og.map(() => []) }; window.__guarda = opz.guarda === 0 ? null : [564 + (opz.gx || 0), 770 + (opz.gy !== undefined ? opz.gy : cose[0][2] + 4)]; D.cam.a = Math.PI / 2; return true; };
  window.__avanti = n => { const D = __demo, R = __reg; for (let k = 0; k < n; k++) { D.passo(1); const c = D.car; R.car.push([+c.x.toFixed(2), +c.y.toFixed(2), +(c.sp * 3.6).toFixed(1), +c.a.toFixed(3), +c.w.toFixed(2)]);
      __og.forEach((o, i) => R.og[i].push([+o.x.toFixed(2), +o.y.toFixed(2), +(o.z || 0).toFixed(2), +(Math.hypot(o.vx || 0, o.vy || 0) * 3.6).toFixed(1), +(o.a || 0).toFixed(2), +(o.rib || 0).toFixed(2), o.cade ? +o.cade.th.toFixed(3) : (o.pende ? -o.pende[1] : 0), o.inMoto ? 1 : 0, o.come === 'nessuno' ? 1 : 0])); }
    return R.car.length; };
  window.__finoUrto = max => { const D = __demo; for (let k = 0; k < max; k++) { __avanti(1); if (__og.some(o => o.giu || o.inMoto || o.pende || (o.z > 0))) return __reg.car.length; } return -1; };
  window.__esito = () => { const R = __reg, n = R.car.length, f = R.car[n - 1]; return { auto: { inizio: R.car[0], fine: f, vmin: Math.min(...R.car.map(q => q[2])), giroMax: Math.max(...R.car.map(q => Math.abs(q[4]))) },
    og: __og.map((o, i) => { const r = R.og[i], l = r[r.length - 1], p = r[0]; let tCaduta = null; if (o.cade) { const k = r.findIndex(q => q[6] >= o.cade.max - 0.01); tCaduta = k >= 0 ? +(k / 60).toFixed(2) : null; }
      return { t: o.t, spostato: +Math.hypot(l[0] - (o.x0), l[1] - (o.y0)).toFixed(1), zMax: Math.max(...r.map(q => q[2])), vMax: Math.max(...r.map(q => q[3])), aFine: l[4], ribFine: l[5], giu: !!o.giu, cade: o.cade ? { dir: +(o.cade.dir * 57.3).toFixed(0), max: +(o.cade.max * 57.3).toFixed(0), th: +(o.cade.th * 57.3).toFixed(0), n: o.cade.n, fermo: o.cade.fermo, tCaduta } : null, pende: o.pende ? o.pende.map(v => +(v * 57.3).toFixed(0)) : null, inMoto: !!o.inMoto, affondato: o.come === 'nessuno', nan: [o.x, o.y, o.a, o.vx || 0, o.rib || 0].some(v => !isFinite(v)) }; }),
    inMovimento: D.M.cose.filter(o => o.inMoto).length, rotti: D.G.rotti }; };
})()
"""
SCENE = {
  # nome: (auto, km/h, dx, cose, opzioni, passi totali, foto ai passi, descrizione)
  'lampione60':   (0, 60, 0, [['lampione', 0, 30]], {}, 300, [3, 14, 26, 40, 60, 130], 'lampione preso in pieno a 60 km/h'),
  'lampione12':   (0, 15, 0, [['lampione', 0, 4.6]], {'gas': 0, 'gy': 6}, 240, [60], 'lampione toccato piano (gas chiuso): deve reggere e restare storto'),
  'lampione110s': (0, 110, 0, [['lampione', 0.85, 40]], {}, 260, [3, 14, 26, 40, 60, 130], 'lampione preso di spigolo a 110 km/h'),
  'stop45':       (1, 45, 0, [['stop', 0.2, 25], ['cartello', -0.5, 32]], {}, 300, [4, 14, 28, 50, 100, 160], 'cartelli a 45 km/h (Furetto)'),
  'semaforo80':   (0, 80, 0, [['semaforo', -0.4, 35]], {}, 300, [3, 14, 26, 40, 60, 130], 'semaforo a 80 km/h'),
  'leggeri70':    (0, 70, 0, [['cono', -0.6, 30], ['cono', 0.5, 31], ['sedia', 0, 33], ['tavolino', 0.6, 35], ['cassa', -0.7, 36], ['cestino', 0.2, 38], ['panchina', -0.3, 41, 0.3], ['bici', 0.7, 43, 1.2], ['vaso', 0, 45], ['transenna', 0.3, 47, 1.57]], {}, 360, [6, 18, 32, 50, 80, 200], 'oggetti leggeri a 70 km/h'),
  'auto70':       (0, 70, 0, [['auto', 0, 35, 1.5708, 3]], {'gas': 0, 'gy': 45}, 360, [2, 14, 30, 60, 110, 220], 'tamponamento in asse a 70 km/h (gas chiuso)'),
  'autoSpigolo':  (0, 80, 0, [['auto', 1.3, 35, 1.5708, 7]], {'gy': 45}, 360, [2, 14, 30, 60, 110, 220], 'auto presa di spigolo a 80 km/h'),
  'autoFianco':   (0, 60, 0, [['auto', 1.2, 30, 0, 11]], {'gy': 40}, 360, [2, 14, 30, 60, 110, 220], 'auto presa nel fianco (di traverso) a 60 km/h'),
  'catena':       (0, 90, 0, [['auto', 0, 30, 1.5708, 2], ['auto', 0.3, 37, 1.5708, 9], ['lampione', 0.2, 47], ['cono', 1.5, 34], ['barile', -1.4, 41]], {'gy': 46}, 420, [2, 14, 30, 60, 120, 300], 'a 90 km/h contro due auto in fila, un lampione dietro, un cono e un barile ai lati'),
  'barile50':     (0, 50, 0, [['barile', 0.3, 25], ['bidone', -0.6, 28], ['gomme', 0.9, 31]], {'gy': 40}, 420, [4, 20, 45, 90, 160, 300], 'barile, bidone e gomme a 50 km/h'),
  'jersey50':     (0, 50, 0, [['newjersey', 0, 25, 0], ['cassonetto', 2.6, 27, 0.4], ['balla', -2.4, 27], ['fioriera', 0.9, 31, 0.2]], {'gy': 36}, 360, [4, 20, 45, 90, 160, 250], 'new jersey, cassonetto, balla e fioriera a 50 km/h'),
  'mercato':      (0, 60, 0, [['bancarella', 0.4, 28, 0, 1], ['bancarella', -3.2, 33, 3.14, 3], ['cassaFrutta', 1.2, 26], ['steccato', 0, 40, 0], ['steccato', 2.08, 40, 0], ['steccato', -2.08, 40, 0], ['lanterna', 0.9, 46]], {'gy': 36}, 360, [3, 12, 24, 40, 70, 200], 'bancarelle, steccato e lanterna a 60 km/h'),
  'idrante':      (0, 55, 0, [['idrante', 0.3, 25], ['posta', -0.6, 30]], {'gy': 32}, 400, [4, 20, 45, 90, 160, 280], 'idrante e cassetta della posta a 55 km/h'),
}
async def main():
    pagina, pref = sys.argv[1], sys.argv[2]; quali = sys.argv[3].split(',') if len(sys.argv) > 3 else list(SCENE)
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox', '--use-gl=swiftshader', '--enable-unsafe-swiftshader'])
        for nome in quali:
            auto, kmh, dx, cose, opz, passi, foto, desc = SCENE[nome]
            pg = await (await b.new_context(viewport={'width': 760, 'height': 430}, device_scale_factor=1, is_mobile=True, has_touch=True)).new_page(); errs = []
            pg.on('pageerror', lambda e: errs.append(str(e)[:300]))
            await pg.goto('file://' + pagina); await pg.wait_for_function('window.__demo && window.__demo.M', timeout=100000); await pg.wait_for_timeout(200); await pg.evaluate(PREP)
            await pg.evaluate("__scena(%d, %f, %f, %s, %s)" % (auto, kmh, dx, json.dumps(cose), json.dumps(opz)))
            urto = await pg.evaluate("__finoUrto(%d)" % passi); fatti = urto if urto > 0 else passi; vurto = await pg.evaluate("__reg.car[Math.max(0, __reg.car.length - 2)][2]")
            for k, f in enumerate(foto):
                if urto < 0: break
                await pg.evaluate("__avanti(%d)" % (urto + f - fatti)); fatti = urto + f
                await pg.evaluate("(() => { __demo.disegna(); __demo.disegna(); })()"); await pg.screenshot(path='%s_%s_%d.png' % (pref, nome, k))
            if passi > fatti: await pg.evaluate("__avanti(%d)" % (passi - fatti))
            r = await pg.evaluate("__esito()"); a = r['auto']
            print('\n== %s: %s · urto al passo %d a %.0f km/h' % (nome, desc, urto, vurto)); print('   auto: %.0f → %.0f km/h (minimo %.0f), giro massimo %.2f rad/s, fine a %.1f m dalla partenza · in moto alla fine: %d · errori %s' % (a['inizio'][2], a['fine'][2], a['vmin'], a['giroMax'], ((a['fine'][0] - a['inizio'][0]) ** 2 + (a['fine'][1] - a['inizio'][1]) ** 2) ** 0.5, r['inMovimento'], errs[:2]))
            for o in r['og']: print('   ' + json.dumps(o, ensure_ascii=False))
            await pg.close()
        await b.close()
asyncio.run(main())
