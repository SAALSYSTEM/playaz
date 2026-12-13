#!/usr/bin/env python3
"""Plumpsglas: Tierbilder und Hintergrund aus vorhandenen PlaySaal-Grafiken zusammenstellen.

Aufruf: python3 tools/plumpsglas-assets.py   (braucht Pillow und numpy)
- Die 11 Tiere der Kette und der Regenbogen stammen aus den ChatGPT-Originalen anderer Spiele
  (Ab in den Stall, Krümel, Tiertrumpf, Sternenpups). Sprite-Blätter: eine Spalte ausschneiden.
- Jedes Tier wird auf den Inhalt zugeschnitten und auf höchstens 360 px gebracht: public/spiele/plumpsglas/img/<id>.webp
- Hintergrund: Ausschnitt der Krümel-Küche (Fenster und Spüle), weichgezeichnet und aufgehellt.
- Kachel und Teilen-Vorschau: liegen design/plumpsglas/kachel.png bzw. social-preview.png vor (von ChatGPT),
  werden sie umgewandelt. Sonst entsteht ein Platzhalter aus den Tierbildern.
"""
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageEnhance, ImageFont

ROOT = Path(__file__).resolve().parent.parent
DESIGN = ROOT / 'design'
OUT = ROOT / 'public' / 'spiele' / 'plumpsglas' / 'img'
BILDER = ROOT / 'public' / 'bilder'
EIGEN = DESIGN / 'plumpsglas'

# id -> (Quelle relativ zu design/, Spalte, Spaltenzahl) – Spalte None = ganzes Bild
TIERE = {
    'kueken': ('ab-in-den-stall/tiere.png', 0, 6),
    'kruemel': ('kruemel/kruemel-a.png', 0, 8),
    'frosch': ('tiertrumpf/frosch.png', None, 1),
    'hase': ('tiertrumpf/hase.png', None, 1),
    'katze': ('tiertrumpf/katze.png', None, 1),
    'fuchs': ('tiertrumpf/fiete.png', None, 1),
    'ferkel': ('ab-in-den-stall/tiere.png', 1, 6),
    'panda': ('tiertrumpf/panda.png', None, 1),
    'loewe': ('tiertrumpf/loewe.png', None, 1),
    'elefant': ('tiertrumpf/elefant.png', None, 1),
    'einhorn': ('sternenpups/einhorn.png', None, 1),
    'regenbogen': ('sternenpups/regenbogen.png', None, 1),
    'kruemel-jubel': ('kruemel/kruemel-a.png', 5, 8),
}


def trim(im):
    a = np.array(im)[..., 3]
    ys, xs = np.where(a > 12)
    if not len(xs):
        return im
    return im.crop((int(xs.min()), int(ys.min()), int(xs.max()) + 1, int(ys.max()) + 1))


def fit(im, size):
    im = im.copy()
    im.thumbnail((size, size), Image.LANCZOS)
    return im


def tier(src, spalte, n):
    im = Image.open(DESIGN / src).convert('RGBA')
    if spalte is not None:
        w = im.width / n
        im = im.crop((round(spalte * w), 0, round((spalte + 1) * w), im.height))
    return trim(im)


def hintergrund():
    im = Image.open(DESIGN / 'kruemel' / 'kueche-hintergrund.png').convert('RGB')
    h = im.height
    x0 = 400  # Fenster und Spüle in der Mitte
    im = im.crop((x0, 0, x0 + int(h * 0.75), h)).resize((540, 720), Image.LANCZOS)
    im = im.filter(ImageFilter.GaussianBlur(7))
    im = ImageEnhance.Brightness(im).enhance(1.06)
    im = ImageEnhance.Color(im).enhance(0.85)
    im.save(OUT / 'kueche.webp', 'WEBP', quality=72, method=6)


def glas(d, box, rim=14):
    x0, y0, x1, y1 = box
    d.rounded_rectangle(box, radius=48, fill=(235, 248, 255, 120), outline=(255, 255, 255, 235), width=8)
    d.rounded_rectangle((x0 - 14, y0 - rim, x1 + 14, y0 + rim), radius=rim, fill=(255, 146, 0, 255))


def kugel(bg, img, cx, cy, r, farbe):
    lay = Image.new('RGBA', bg.size)
    d = ImageDraw.Draw(lay)
    d.ellipse((cx - r, cy - r, cx + r, cy + r), fill=farbe, outline=(255, 255, 255, 255), width=max(3, r // 18))
    t = fit(img, int(r * 1.72))
    m = Image.new('L', bg.size)
    ImageDraw.Draw(m).ellipse((cx - r + 2, cy - r + 2, cx + r - 2, cy + r - 2), fill=255)
    tl = Image.new('RGBA', bg.size)
    tl.paste(t, (cx - t.width // 2, cy - t.height // 2), t)
    tl.putalpha(Image.fromarray(np.minimum(np.array(tl)[..., 3], np.array(m))))
    lay.alpha_composite(tl)
    bg.alpha_composite(lay)


FARBEN = {'kueken': '#FFE58A', 'kruemel': '#FFD3B8', 'frosch': '#C4EEA3', 'hase': '#FBD6EA', 'katze': '#FFD4A3',
          'fuchs': '#FFBE8F', 'ferkel': '#FFC9D6', 'panda': '#E2EAF1', 'loewe': '#FFDE96', 'elefant': '#CFDDF4', 'einhorn': '#EBDCFF'}


def platzhalter(bilder):
    """Vorläufige Kachel/Vorschau, bis die ChatGPT-Bilder da sind."""
    bg0 = Image.open(OUT / 'kueche.webp').convert('RGBA')
    for name, (w, h) in (('kachel', (720, 720)), ('og', (1200, 630))):
        bg = bg0.resize((w, int(w * bg0.height / bg0.width))).crop((0, 0, w, h)) if w > h else bg0.resize((w, int(w * 4 / 3))).crop((0, 0, w, h))
        d = ImageDraw.Draw(bg, 'RGBA')
        if name == 'kachel':
            box = (120, 170, 600, 690)
            glas(d, box)
            plan = [('einhorn', 360, 545, 125), ('panda', 205, 610, 72), ('loewe', 505, 600, 82), ('hase', 250, 465, 50),
                    ('katze', 470, 470, 56), ('kruemel', 330, 395, 34), ('frosch', 405, 410, 40), ('kueken', 360, 92, 46)]
        else:
            box = (720, 150, 1110, 620)
            glas(d, box)
            plan = [('elefant', 915, 505, 110), ('panda', 790, 575, 58), ('loewe', 1040, 570, 62), ('katze', 820, 445, 50),
                    ('hase', 1010, 430, 46), ('frosch', 905, 360, 38), ('kueken', 915, 80, 44)]
        for tid, cx, cy, r in plan:
            kugel(bg, bilder[tid], cx, cy, r, FARBEN[tid])
        if name == 'og':
            try:
                f = ImageFont.truetype(str(ROOT / 'public' / 'assets' / 'fonts' / 'fredoka-latin-700-normal.woff2'), 120)
            except OSError:
                f = ImageFont.load_default(size=120)
            d = ImageDraw.Draw(bg)
            d.text((70, 200), 'Plumpsglas', font=f, fill=(255, 138, 0), stroke_width=10, stroke_fill=(255, 255, 255))
            d.text((78, 350), 'Zwei gleiche plumpsen zusammen.', font=f.font_variant(size=44), fill=(17, 18, 26), stroke_width=4, stroke_fill=(255, 255, 255))
            bg.convert('RGB').save(BILDER / 'plumpsglas-og.jpg', 'JPEG', quality=86)
        else:
            bg.save(BILDER / 'plumpsglas.webp', 'WEBP', quality=84, method=6)


def kachel_von(k):
    Image.open(k).convert('RGB').resize((720, 720), Image.LANCZOS).save(BILDER / 'plumpsglas.webp', 'WEBP', quality=84, method=6)


def og_von(s):
    im = Image.open(s).convert('RGB')
    r = max(1200 / im.width, 630 / im.height)
    im = im.resize((round(im.width * r), round(im.height * r)), Image.LANCZOS)
    x, y = (im.width - 1200) // 2, (im.height - 630) // 2
    im.crop((x, y, x + 1200, y + 630)).save(BILDER / 'plumpsglas-og.jpg', 'JPEG', quality=86)


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    bilder = {}
    for tid, (src, sp, n) in TIERE.items():
        im = tier(src, sp, n)
        bilder[tid] = im
        fit(im, 640 if tid == 'regenbogen' else 360).save(OUT / f'{tid}.webp', 'WEBP', quality=84, method=6)
    hintergrund()
    k, s = EIGEN / 'kachel.png', EIGEN / 'social-preview.png'
    if not (k.exists() and s.exists()):
        platzhalter(bilder)
    if k.exists():
        kachel_von(k)
    if s.exists():
        og_von(s)


if __name__ == '__main__':
    main()
