#!/usr/bin/env python3
"""Kleine Fassungen der Kachelbilder fürs Handy: python3 tools/kacheln-klein.py, danach node tools/seo.mjs
Liest die Bilder der Startseite und schreibt public/bilder/klein/<name>-<sha1>.webp (kürzere Seite 480 px).
Der Fingerabdruck gehört zum Original: Nach einem Bildtausch einfach neu laufen lassen, alte Fassungen werden gelöscht."""
import hashlib, os, re
from PIL import Image

PUB = os.path.join(os.path.dirname(__file__), '..', 'public')
ZIEL = os.path.join(PUB, 'bilder', 'klein')
os.makedirs(ZIEL, exist_ok=True)
soll, vor, nach = set(), 0, 0
html = open(os.path.join(PUB, 'index.html'), encoding='utf8').read()
for src in sorted(set(re.findall(r'<li class="kachel"[^>]*>.*?<img src="(/bilder/[^"?]+\.(?:webp|jpg))', html))):
    f = PUB + src
    im = Image.open(f)
    if getattr(im, 'n_frames', 1) > 1:   # bewegte Kacheln bleiben, wie sie sind
        continue
    name = f"{os.path.splitext(os.path.basename(f))[0]}-{hashlib.sha1(open(f, 'rb').read()).hexdigest()[:8]}.webp"
    aus = os.path.join(ZIEL, name)
    if not os.path.exists(aus):
        im = im.convert('RGB'); k = min(1, 480 / min(im.size))
        im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS).save(aus, 'WEBP', quality=78, method=6)
    if os.path.getsize(aus) > .85 * os.path.getsize(f):   # lohnt nicht
        os.remove(aus); continue
    soll.add(name); vor += os.path.getsize(f); nach += os.path.getsize(aus)
for alt in set(os.listdir(ZIEL)) - soll:
    os.remove(os.path.join(ZIEL, alt))
print(f'{len(soll)} Bilder: {vor // 1024} KB -> {nach // 1024} KB')
