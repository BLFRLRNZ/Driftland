#!/usr/bin/env python3
# Mette insieme la pagina dell'isola: build.py [uscita]. I pezzi /*@nome@*/ dello scheletro vengono sostituiti dai file di src/ (e ../src/ per quelli dell'auto).
import sys, re, pathlib
QUI = pathlib.Path(__file__).parent; SRC = QUI / 'src'
def pezzo(m):
    n = m.group(1)
    if n.startswith('auto:'): return '\n'.join((QUI.parent / 'src' / f).read_text(encoding='utf-8') for f in n[5:].split(','))
    return re.sub(SEGNO, pezzo, (SRC / n).read_text(encoding='utf-8'))   # un pezzo può includerne altri (demo.js include fisica.js)
SEGNO = r'/\*@([\w.:,]+)@\*/'
pagina = re.sub(SEGNO, pezzo, (SRC / 'pagina.html').read_text(encoding='utf-8'))
out = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else QUI / 'index.html'
out.write_text(pagina, encoding='utf-8'); print('scritto %s (%d KB)' % (out, len(pagina.encode('utf-8')) // 1024))
