#!/usr/bin/env python3
# Mette insieme la pagina: un file solo, senza dipendenze.  build.py [uscita]
import sys, pathlib
QUI = pathlib.Path(__file__).parent; SRC = QUI / 'src'
parti = sorted(p for p in SRC.glob('*.js'))
codice = '\n'.join('// ===== %s =====\n%s' % (p.name, p.read_text(encoding='utf-8')) for p in parti)
pagina = (SRC / 'pagina.html').read_text(encoding='utf-8')
pagina = pagina.replace('/*STILE*/', (SRC / 'stile.css').read_text(encoding='utf-8')).replace('/*CORPO*/', (SRC / 'corpo.html').read_text(encoding='utf-8')).replace('/*CODICE*/', codice)
out = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else QUI / 'index.html'
out.write_text(pagina, encoding='utf-8'); print('scritto %s (%d KB)' % (out, len(pagina.encode('utf-8')) // 1024))
