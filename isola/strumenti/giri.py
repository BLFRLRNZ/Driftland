import asyncio, sys, json
from playwright.async_api import async_playwright
# giri.py pagina [minuti]: lascia girare il traffico per un po' di minuti di gioco (senza disegnare) e controlla ogni auto a ogni passo:
# non deve mai andare all'indietro, né girarsi a scatti, né saltare da un punto all'altro; deve stare sull'asfalto e sulla sua destra.
# Conta anche svolte, inversioni a U, cambi di strada, auto troppo vicine tra loro, e su che tipi di strada stanno.
JS = r"""
(minuti) => { const D = __demo, M = D.M; window.__fermo = true; window.__pilota = () => ({ st: 0, gas: 0, freno: 0, mano: 1 });
  const posti = [[1085, 985], [1330, 1255], [905, 1410], [560, 1445], [1500, 1100], [1110, 1160], [1110, 1060], [1180, 760]]; let ip = 0; D.metti(posti[0][0], posti[0][1], 0);
  const R = { passi: 0, auto: 0, indietro: 0, scatti: 0, salti: 0, fuoriAsfalto: 0, contromano: 0, vicine: 0, bloccate: 0, stalli: 0, maxFermo: 0, aggiri: 0, rottami: 0, svolte: 0, inversioni: 0, cambiStrada: 0, maxGiro: 0, maxSalto: 0, esempi: [], perStrada: {}, ferme: 0, vMedia: 0 };
  const nuovi = [], rottami = !window.__senzaRottami;
  const prima = new Map(), ids = new Set(), viste = new Set(), nota = (...q) => { if (R.esempi.length < 14) R.esempi.push(q); };
  for (let t = 0; t < minuti * 3600; t++) { if (t % 2700 === 2699) { ip = (ip + 1) % posti.length; D.metti(posti[ip][0], posti[ip][1], 0); }
    D.passo(1); R.passi++;
    for (const o of nuovi) if (!o.T) { o.inMoto = false; o.vx = o.vy = 0; o.a += (Math.random() - 0.5) * 1.6; } nuovi.length = 0;   // (i rottami seminati: fermi, un po' di traverso)
    const T = D.traffico;
    if (rottami && t % 1500 === 700) { const c = T.filter(o => o.T && !o.T.via && Math.hypot(o.x - D.car.x, o.y - D.car.y) > 40 && Math.hypot(o.x - D.car.x, o.y - D.car.y) < 190); if (c.length) { const o = c[(Math.random() * c.length) | 0]; o.inMoto = true; nuovi.push(o); R.rottami++; } }
    for (const o of T) { if (!o.T) continue; const p = prima.get(o.id); ids.add(o.id);
      if (p && p.t === t - 1) { const dx = o.x - p.x, dy = o.y - p.y, d = Math.hypot(dx, dy), av = dx * Math.cos(o.a) + dy * Math.sin(o.a), da = Math.abs(MAPPA.angd(o.a - p.a)) * 60;
        if (d > 0.02 && av < -0.01) { R.indietro++; nota('indietro', Math.round(o.x), Math.round(o.y), +av.toFixed(3), o.T.R.tipo, !!o.T.via); }
        if (da > 2.4) { R.scatti++; nota('scatto', Math.round(o.x), Math.round(o.y), +da.toFixed(2), o.T.R.tipo, !!o.T.via, p.via); }
        if (d > 0.6) { R.salti++; nota('salto', Math.round(o.x), Math.round(o.y), +d.toFixed(2), o.T.R.tipo, !!o.T.via, p.via); }
        if (da > R.maxGiro) R.maxGiro = da; if (d > R.maxSalto) R.maxSalto = d;
        if (p.R !== o.T.R) R.cambiStrada++; if (!p.via && o.T.via) { if (o.T.via.N) R.svolte++; else R.inversioni++; } }
      const f = MAPPA.fondoIn(M, o.x, o.y), qq = MAPPA.puntoA(o.T.R.Ln, o.T.s), dentroStrada = !o.T.via && Math.abs(-(o.x - qq.x) * Math.sin(qq.h) + (o.y - qq.y) * Math.cos(qq.h)) < o.T.R.hw - 0.8;   // (dove un vicolo o una piazza dipingono sopra la corsia, il fondo cambia ma la strada c'è)
      if (f !== 1 && f !== 2 && !(f === 7 && dentroStrada)) { R.fuoriAsfalto++; nota('fuori', Math.round(o.x), Math.round(o.y), f, o.T.R.tipo, !!o.T.via); }
      if (!o.T.via && !o.T.R._unico) { const q = MAPPA.puntoA(o.T.R.Ln, o.T.s), lat = -(o.x - q.x) * Math.sin(q.h) + (o.y - q.y) * Math.cos(q.h); if (lat * o.T.dir < 0.5) { R.contromano++; nota('contromano', Math.round(o.x), Math.round(o.y), +lat.toFixed(2), o.T.R.tipo, o.T.dir); } }
      if (o.T.via && o.T.via.giro && !(p && p.via)) R.aggiri++;
      if (o.T.v < 0.3) R.ferme++; R.auto++; R.vMedia += o.T.v;
      if (o.T.fermo > R.maxFermo) R.maxFermo = +o.T.fermo.toFixed(1);
      if (o.T.fermo > 6 && !(p && p.fermo > 6)) { R.bloccate++; const q = o.T.blocco; nota('bloccata', t, Math.round(o.x), Math.round(o.y), +o.a.toFixed(2), M.strade.indexOf(o.T.R), o.T.dir, o.T.via ? 'via' : '-', q ? [Math.round(q.x), Math.round(q.y), +q.a.toFixed(2), q.T ? +q.T.fermo.toFixed(1) : 'rottame'] : 'nessuna auto davanti'); }
      if (o.T.ignora && o.T.ignoraFino > D.G.tempo && !(p && p.ignora)) { R.stalli++; nota('stallo sciolto', t, Math.round(o.x), Math.round(o.y)); }
      R.perStrada[o.T.R.tipo] = (R.perStrada[o.T.R.tipo] || 0) + 1;
      prima.set(o.id, { x: o.x, y: o.y, a: o.a, R: o.T.R, via: !!o.T.via, t, fermo: o.T.fermo, ignora: !!(o.T.ignora && o.T.ignoraFino > D.G.tempo) }); }
    for (let i = 0; i < T.length; i++) for (let j = i + 1; j < T.length; j++) if (T[i].T && T[j].T && Math.hypot(T[i].x - T[j].x, T[i].y - T[j].y) < 2.3) { R.vicine++; const k = T[i].id + '-' + T[j].id;
      if (!viste.has(k)) { viste.add(k); const d = o => [Math.round(o.x), Math.round(o.y), +o.a.toFixed(2), +o.T.v.toFixed(1), M.strade.indexOf(o.T.R), o.T.dir, +o.T.s.toFixed(0), o.T.via ? (o.T.via.N ? 'svolta' : 'via') : '-', +o.T.fermo.toFixed(1)]; nota('vicine', t, d(T[i]), d(T[j])); } }
  }
  R.diverse = ids.size; R.vMedia = +(R.vMedia / Math.max(1, R.auto) * 3.6).toFixed(1); R.maxGiro = +R.maxGiro.toFixed(2); R.maxSalto = +R.maxSalto.toFixed(2); R.fermePerc = +(R.ferme / Math.max(1, R.auto) * 100).toFixed(1); return R; }
"""
async def main():
    pagina = sys.argv[1]; minuti = float(sys.argv[2]) if len(sys.argv) > 2 else 6
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        pg = await (await b.new_context(viewport={'width': 932, 'height': 430}, device_scale_factor=1, is_mobile=True, has_touch=True)).new_page(); errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)[:400]))
        await pg.goto('file://' + pagina); await pg.wait_for_function('window.__demo && window.__demo.M', timeout=100000); await pg.wait_for_timeout(400)
        r = await pg.evaluate('(%s)(%f)' % (JS, minuti)); es = r.pop('esempi')
        print(json.dumps(r, ensure_ascii=False)); [print('  ', e) for e in es]; print('errori', errs[:4]); await b.close()
asyncio.run(main())
