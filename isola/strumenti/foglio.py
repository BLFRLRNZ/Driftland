import sys
from PIL import Image
# foglio.py prefisso n colonne uscita [larghezza]: mette in un foglio le foto prefisso_0..n-1
pref, n, col, out = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]), sys.argv[4]; larg = int(sys.argv[5]) if len(sys.argv) > 5 else 2400
ims = [Image.open('%s_%d.png' % (pref, i)).convert('RGB') for i in range(n)]; w = (larg - 8 * (col - 1)) // col; h = round(w * ims[0].height / ims[0].width); righe = (n + col - 1) // col
o = Image.new('RGB', (larg, righe * h + 8 * (righe - 1)), (16, 16, 18))
for i, im in enumerate(ims): o.paste(im.resize((w, h), Image.LANCZOS), ((i % col) * (w + 8), (i // col) * (h + 8)))
o.save(out)
