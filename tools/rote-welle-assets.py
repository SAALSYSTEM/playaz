#!/usr/bin/env python3
"""Rote Welle: ChatGPT-Bilder (design/rote-welle/) für das Spiel aufbereiten.

Aufruf: python3 tools/rote-welle-assets.py   (Pillow, numpy)
- kreuzung.png  -> public/spiele/rote-welle/img/kreuzung.webp (Hintergrund, Weltkoordinaten = Bildpunkte 941 x 1672)
- fahrzeuge.png -> 5 Sprites (Geschenkwagen, Schneepflug, Lichterbus, Tannenauto, Schlitten), Front nach oben
- deko.png      -> 6 Sprites (Schneemann, Geschenke, Tanne, Schneewolke, Stern, Zuckerstange)
- kachel.png / social-preview.png -> public/bilder/rote-welle.webp und rote-welle-og.jpg
Die Größen der Fahrzeuge (Breite/Länge) stehen in engine.js; das Skript gibt sie zum Abgleich aus.
"""
from pathlib import Path
import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
D = ROOT / 'design' / 'rote-welle'
OUT = ROOT / 'public' / 'spiele' / 'rote-welle' / 'img'
BILDER = ROOT / 'public' / 'bilder'


def teile(im, namen):
    """Bild an leeren Spalten (Alpha) in Stücke zerlegen und zuschneiden."""
    a = np.array(im)[..., 3] > 16
    leer = ~a.any(axis=0)
    stuecke, s = [], None
    for x, l in enumerate(leer):
        if not l and s is None:
            s = x
        if l and s is not None:
            if x - s > 30:
                stuecke.append((s, x))
            s = None
    if s is not None:
        stuecke.append((s, im.width))
    assert len(stuecke) == len(namen), (len(stuecke), namen)
    out = {}
    for (x0, x1), n in zip(stuecke, namen):
        t = im.crop((x0, 0, x1, im.height))
        ys = np.where((np.array(t)[..., 3] > 16).any(axis=1))[0]
        out[n] = t.crop((0, int(ys.min()), t.width, int(ys.max()) + 1))
    return out


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    Image.open(D / 'kreuzung.png').convert('RGB').save(OUT / 'kreuzung.webp', 'WEBP', quality=80, method=6)
    fz = teile(Image.open(D / 'fahrzeuge.png').convert('RGBA'), ['geschenk', 'pflug', 'bus', 'tanne', 'schlitten'])
    for n, t in fz.items():
        t.thumbnail((200, 520), Image.LANCZOS)
        t.save(OUT / f'{n}.webp', 'WEBP', quality=86, method=6)
        print(n, t.size, 'Länge bei Breite 66:', round(66 * t.height / t.width))
    for n, t in teile(Image.open(D / 'deko.png').convert('RGBA'), ['schneemann', 'geschenke', 'baum', 'wolke', 'stern', 'zuckerstange']).items():
        t.thumbnail((256, 256), Image.LANCZOS)
        t.save(OUT / f'{n}.webp', 'WEBP', quality=86, method=6)
    Image.open(D / 'kachel.png').convert('RGB').resize((720, 720), Image.LANCZOS).save(BILDER / 'rote-welle.webp', 'WEBP', quality=84, method=6)
    im = Image.open(D / 'social-preview.png').convert('RGB')
    r = max(1200 / im.width, 630 / im.height)
    im = im.resize((round(im.width * r), round(im.height * r)), Image.LANCZOS)
    x, y = (im.width - 1200) // 2, (im.height - 630) // 2
    im.crop((x, y, x + 1200, y + 630)).save(BILDER / 'rote-welle-og.jpg', 'JPEG', quality=86)


if __name__ == '__main__':
    main()
