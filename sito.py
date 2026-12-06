#!/usr/bin/env python3
# Costruisce il sito di Driftland nella cartella principale: index.html (il gioco, sull'isola) e garage.html (il garage),
# pronti per GitHub Pages e per essere installati sul telefono a tutto schermo.   python3 sito.py
import subprocess, sys, pathlib, tempfile
QUI = pathlib.Path(__file__).parent
TESTA = '''<link rel="manifest" href="manifest.webmanifest">
<meta name="mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent"><meta name="apple-mobile-web-app-title" content="Driftland">
<link rel="apple-touch-icon" href="icons/icon-180.png"><link rel="icon" type="image/png" href="icons/icon-192.png">
<script>window.__SITO = true;</script>
'''
CODA = '''<script>if ('serviceWorker' in navigator) addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));</script>
'''
GIOCA = '''<a href="./" style="position:fixed;z-index:50;right:calc(env(safe-area-inset-right,0px) + 14px);top:calc(env(safe-area-inset-top,0px) + 46px);font:800 14px/1 system-ui,-apple-system,'Segoe UI',Roboto,Arial,sans-serif;letter-spacing:.1em;color:#14161c;background:#ffd23f;padding:14px 22px;border-radius:999px;text-decoration:none;box-shadow:0 4px 18px rgba(0,0,0,.45)">GIOCA &#9654;</a>
'''
def costruisci(script, uscita, extra=''):
    with tempfile.TemporaryDirectory() as d:
        tmp = pathlib.Path(d) / 'p.html'; subprocess.run([sys.executable, str(script), str(tmp)], check=True, stdout=subprocess.DEVNULL)
        s = tmp.read_text(encoding='utf-8')
    assert s.count('</head>') == 1 and s.count('</body>') == 1
    s = s.replace('</head>', TESTA + '</head>').replace('</body>', extra + CODA + '</body>')
    (QUI / uscita).write_text(s, encoding='utf-8'); print('scritto %s (%d KB)' % (uscita, len(s.encode('utf-8')) // 1024))
costruisci(QUI / 'isola' / 'build.py', 'index.html')
costruisci(QUI / 'build.py', 'garage.html', GIOCA)
