#!/usr/bin/env python3
"""Mau-Mau: ChatGPT-Bilder aus design/mau-mau/ fürs Spiel aufbereiten.

Aufruf: python3 tools/mau-mau-assets.py [Ordner]   (Pillow, numpy, scipy)
- je Farbe sechs Kartenmotive (Bube, Dame, König, Ass, Sieben, Acht), alle gleich groß auf 2:3 gesetzt
- sechs Katzen, Kartenrücken, Spielmatte, Titelbild und Schriftzug
- Kachel (720 x 720) und Teilen-Vorschau (1200 x 630) nach public/bilder/
"""
import sys
from pathlib import Path

import numpy as np
from PIL import Image
from scipy import ndimage as nd

ROOT = Path(__file__).resolve().parent.parent
SRC = Path(sys.argv[1]) if len(sys.argv) > 1 else ROOT / 'design/mau-mau'
IMG, BILDER = ROOT / 'public/spiele/mau-mau/img', ROOT / 'public/bilder'
FARBEN, MOTIVE = ('herz', 'karo', 'pik', 'kreuz'), ('b', 'd', 'k', 'a', '7', '8')
MB, MH = 340, 510                                                         # Kartenmotiv, 2:3


def klein(a, breite, hoehe):
    """Verkleinern mit vormultipliziertem Alpha, sonst entstehen dunkle oder helle Säume."""
    f = a.astype(np.float32)
    f[..., :3] *= f[..., 3:] / 255
    g = np.stack([np.array(Image.fromarray(f[..., c], 'F').resize((breite, hoehe), Image.LANCZOS)) for c in range(4)], -1)
    al = np.clip(g[..., 3:], 0, 255)
    g[..., :3] = np.where(al > .5, g[..., :3] * 255 / np.maximum(al, .5), 0)
    g[..., 3:] = al
    return np.clip(g, 0, 255).round().astype(np.uint8)


def schreib(name, a, q=84):
    Image.fromarray(a).save(IMG / f'{name}.webp', 'WEBP', quality=q, method=6)


def felder(name, sp, ze):
    """Schneidet einen Bogen in Motive. Ragt etwas über die Feldgrenze, bleibt es bei dem Feld, in dem sein Schwerpunkt liegt."""
    im = np.array(Image.open(SRC / f'mm-{name}.png').convert('RGBA'))
    im[im[..., 3] < 8] = 0
    h, b = im.shape[0] / ze, im.shape[1] / sp
    nr, n = nd.label(im[..., 3] > 30, np.ones((3, 3)))
    mitte = nd.center_of_mass(nr > 0, nr, range(1, n + 1))
    feld = np.zeros(n + 1, int)
    for i, (y, x) in enumerate(mitte, 1):
        feld[i] = 1 + int(y // h) * sp + int(x // b)
    karte = feld[nr]
    weich = nd.grey_dilation(karte, size=(5, 5))                          # weiche Kanten gehören zum Motiv daneben
    karte = np.where(karte > 0, karte, weich)
    teile = []
    for i in range(1, sp * ze + 1):
        a = im.copy()
        a[karte != i] = 0
        ys, xs = np.where(a[..., 3] > 12)
        if not len(ys):
            raise SystemExit(f'mm-{name}.png: Feld {i} ist leer')
        teile.append(a[ys.min():ys.max() + 1, xs.min():xs.max() + 1])
    return teile


def setze(a, breite, hoehe, unten=False, rand=4):
    """Motiv so groß wie möglich und mittig (oder unten stehend) auf eine leere Fläche."""
    m = min((breite - 2 * rand) / a.shape[1], (hoehe - 2 * rand) / a.shape[0])
    k = klein(a, max(1, round(a.shape[1] * m)), max(1, round(a.shape[0] * m)))
    f = np.zeros((hoehe, breite, 4), np.uint8)
    x, y = (breite - k.shape[1]) // 2, hoehe - rand - k.shape[0] if unten else (hoehe - k.shape[0]) // 2
    f[y:y + k.shape[0], x:x + k.shape[1]] = k
    return f


def schriftzug():
    """Helle Buchstaben und Katzenohren aus dem Vorschaubild lösen und mit einer eigenen dunklen Kontur versehen. Doppelt so groß gerechnet."""
    im = Image.open(SRC / 'mm-social.png').convert('RGB').crop((22, 158, 506, 340))
    im = im.resize((im.width * 2, im.height * 2), Image.LANCZOS)
    a = np.array(im).astype(np.float32)
    hell = nd.gaussian_filter(np.clip((a.max(-1) - 95) / 60, 0, 1), .8)
    nr, n = nd.label(hell > .4)
    gross, stelle = nd.sum(hell > .4, nr, range(1, n + 1)), nd.find_objects(nr)
    # rechts beginnt schon das Bild, unten die zweite Zeile: Was dort anstößt, gehört nicht zum Schriftzug
    gut = [i + 1 for i in range(n) if gross[i] > 120 and stelle[i][1].stop < hell.shape[1] - 2 and stelle[i][0].stop < hell.shape[0] - 2]
    maske = np.isin(nr, gut)
    deck = hell * nd.binary_dilation(maske, iterations=3)
    kontur = np.clip(15 - nd.distance_transform_edt(~maske), 0, 1)
    loch, m = nd.label(kontur < .5)                                        # winzige Löcher zwischen den Buchstaben schließen
    kontur[np.isin(loch, 1 + np.where(nd.sum(loch > 0, loch, range(1, m + 1)) < 900)[0])] = 1
    grund = np.array([20, 14, 20], np.float32)
    rgb, al = grund + (a - grund) * deck[..., None], np.maximum(kontur, deck) * 255
    f = np.concatenate([rgb, al[..., None]], -1).clip(0, 255).round().astype(np.uint8)
    ys, xs = np.where(f[..., 3] > 12)
    schreib('titel', f[ys.min():ys.max() + 1, xs.min():xs.max() + 1], 88)


def main():
    IMG.mkdir(parents=True, exist_ok=True)
    for f in FARBEN:
        for m, a in zip(MOTIVE, felder(f, 3, 2)):
            schreib(f'{f}-{m}', setze(a, MB, MH, unten=m in 'bdk'), 84)
    for i, a in enumerate(felder('katze', 3, 2), 1):
        schreib(f'katze-{i}', setze(a, 400, 400), 86)
    schriftzug()
    Image.open(SRC / 'mm-rueckseite.png').convert('RGB').resize((400, 600), Image.LANCZOS).save(IMG / 'ruecken.webp', 'WEBP', quality=82, method=6)
    Image.open(SRC / 'mm-tisch.png').convert('RGB').resize((1080, 1920), Image.LANCZOS).save(IMG / 'matte.webp', 'WEBP', quality=68, method=6)
    kachel = Image.open(SRC / 'mm-kachel.png').convert('RGB')
    kachel.resize((1024, 1024), Image.LANCZOS).save(IMG / 'titelbild.webp', 'WEBP', quality=80, method=6)
    kachel.resize((720, 720), Image.LANCZOS).save(BILDER / 'mau-mau.webp', 'WEBP', quality=82, method=6)
    Image.open(SRC / 'mm-social.png').convert('RGB').resize((1200, 630), Image.LANCZOS).save(BILDER / 'mau-mau-og.jpg', quality=86, optimize=True, progressive=True)
    for f in sorted(IMG.glob('*.webp')) + [BILDER / 'mau-mau.webp', BILDER / 'mau-mau-og.jpg']:
        print(f'{f.name:20s} {Image.open(f).size}  {f.stat().st_size // 1024} KB')


if __name__ == '__main__':
    main()
