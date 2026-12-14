# Uygulama ikonlarını ve açılış ekranını üretir: python3 scripts/ikonlar.py
import os, cairosvg, tarfile, io
from PIL import Image
KOK = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
BORDO = '#6b1426'
# 108x108 adaptive ikon ön yüzü (güvenli alan ortadaki 66x66)
ON = f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 108 108">
<rect x="29" y="33" width="50" height="46" rx="7" fill="#fff"/>
<rect x="29" y="33" width="50" height="12" rx="7" fill="#f1c9d1"/><rect x="29" y="39" width="50" height="6" fill="#f1c9d1"/>
<rect x="38" y="28" width="5" height="11" rx="2.5" fill="#fff"/><rect x="65" y="28" width="5" height="11" rx="2.5" fill="#fff"/>
<g fill="none" stroke="{BORDO}" stroke-width="3.6" stroke-linecap="round">
<circle cx="45" cy="58" r="5"/><circle cx="45" cy="70" r="5"/>
<path d="M49 61.5 69 52M49 66.5 69 76"/></g></svg>'''
TAM = f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 108 108"><rect width="108" height="108" fill="{BORDO}"/>' + ON.split('>',1)[1].replace('</svg>','') + '</svg>'
YUVARLAK = TAM.replace(f'<rect width="108" height="108" fill="{BORDO}"/>', f'<circle cx="54" cy="54" r="54" fill="{BORDO}"/>')

def png(svg, w, h=None):
    return Image.open(io.BytesIO(cairosvg.svg2png(bytestring=svg.encode(), output_width=w, output_height=h or w)))

res = os.path.join(KOK, 'resources', 'android', 'res')
tpl = os.path.join(KOK, 'node_modules', '@capacitor', 'cli', 'assets', 'android-template.tar.gz')
with tarfile.open(tpl) as t:
    for m in t.getmembers():
        if not m.name.endswith('.png'): continue
        yol = m.name.split('app/src/main/res/')[-1]
        boy = Image.open(t.extractfile(m)).size
        hedef = os.path.join(res, yol); os.makedirs(os.path.dirname(hedef), exist_ok=True)
        ad = os.path.basename(yol)
        if ad == 'ic_launcher_foreground.png': im = png(ON, boy[0])
        elif ad == 'ic_launcher_round.png': im = png(YUVARLAK, boy[0])
        elif ad == 'ic_launcher.png':
            k = int(boy[0] * 108 / 72)  # eski ikonlarda kenar boşluğunu kırp
            im = png(TAM, k).crop(((k - boy[0]) // 2,) * 2 + ((k + boy[0]) // 2,) * 2)
        elif ad == 'splash.png':
            im = Image.new('RGB', boy, BORDO)
            s = int(min(boy) * 0.45); lg = png(ON.replace('viewBox="0 0 108 108"', 'viewBox="24 24 60 60"'), s)
            im.paste(lg, ((boy[0] - s) // 2, (boy[1] - s) // 2), lg)
        else: continue
        im.save(hedef)
os.makedirs(os.path.join(res, 'values'), exist_ok=True)
open(os.path.join(res, 'values', 'ic_launcher_background.xml'), 'w').write(f'<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <color name="ic_launcher_background">{BORDO.upper()}</color>\n</resources>\n')
os.makedirs(os.path.join(KOK, 'public'), exist_ok=True)
png(YUVARLAK, 192).save(os.path.join(KOK, 'public', 'favicon.png'))
png(TAM, 512).save(os.path.join(KOK, 'resources', 'ikon-512.png'))
print('tamam')
