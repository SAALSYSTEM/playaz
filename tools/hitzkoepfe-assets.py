#!/usr/bin/env python3
"""Hitzköpfe: ChatGPT-Bilder aus design/hitzkoepfe/ fürs Spiel aufbereiten.

Aufruf: python3 tools/hitzkoepfe-assets.py   (Pillow, numpy, scipy)
- je Figur ein Streifen mit vier Posen (steht, jubelt, fliegt raus, kocht), Fuß in jeder Zelle an derselben Stelle, dazu ein Kopfbild
- schneidet Becher, Würfelseite, Häuschen, Wecker, Roboter, Wurfsachen und Klatscher aus
- löst den Schriftzug aus dem Vorschaubild
- Kachel (720 x 720) und Teilen-Vorschau (1200 x 630) nach public/bilder/
Die Klänge schneidet tools/hitzkoepfe-klang.py.
"""
from pathlib import Path

import numpy as np
from PIL import Image
from scipy import ndimage as nd

ROOT = Path(__file__).resolve().parent.parent
SRC, IMG, BILDER = ROOT / 'design/hitzkoepfe', ROOT / 'public/spiele/hitzkoepfe/img', ROOT / 'public/bilder'
FIGUREN = [('rot', 'blau'), ('gelb', 'gruen'), ('orange', 'lila'), ('tuerkis', 'pink'), ('weiss', 'schwarz')]
ZB, ZH, FUSS_X, FUSS_Y = 336, 384, 168, 376                              # Zelle im Streifen und Lage des Fußes darin (auch in bilder.js)


def lies(name):
    im = np.array(Image.open(SRC / f'hk-{name}.png').convert('RGBA'))
    im[im[..., 3] < 6] = 0
    return im


def klein(a, breite):
    """Verkleinern mit vormultipliziertem Alpha, sonst entstehen dunkle oder helle Säume."""
    f = a.astype(np.float32)
    f[..., :3] *= f[..., 3:] / 255
    groesse = (breite, max(1, round(a.shape[0] * breite / a.shape[1])))
    g = np.stack([np.array(Image.fromarray(f[..., c], 'F').resize(groesse, Image.LANCZOS)) for c in range(4)], -1)
    al = np.clip(g[..., 3:], 0, 255)
    g[..., :3] = np.where(al > .5, g[..., :3] * 255 / np.maximum(al, .5), 0)
    g[..., 3:] = al
    return np.clip(g, 0, 255).round().astype(np.uint8)


def schreib(name, a, q=84):
    Image.fromarray(a).save(IMG / f'{name}.webp', 'WEBP', quality=q, method=6)


def zelle(im, sp, ze, i):
    h, b = im.shape[0] // ze, im.shape[1] // sp
    return im[i // sp * h:(i // sp + 1) * h, i % sp * b:(i % sp + 1) * b]


def rahmen(a, rand=4):
    ys, xs = np.where(a[..., 3] > 12)
    return a[max(0, ys.min() - rand):ys.max() + rand + 1, max(0, xs.min() - rand):xs.max() + rand + 1]


def figur(im, reihe, name):
    streifen = np.zeros((ZH, ZB * 4, 4), np.uint8)
    for p in range(4):
        z = zelle(im, 4, 2, reihe * 4 + p)
        nr, n = nd.label(z[..., 3] > 40)
        gross = nr == 1 + int(np.argmax(nd.sum(z[..., 3] > 40, nr, range(1, n + 1))))
        ys, xs = np.where(gross)
        if p == 2:                                                        # fliegt: an der Körpermitte ausrichten, darum dreht das Spiel
            fx, fy = (xs.min() + xs.max()) / 2, ys.max()
        else:
            f = xs[ys > ys.max() - 30]
            fx, fy = (f.min() + f.max()) / 2, ys.max()
        q = rahmen(z, 2)
        yy, xx = np.where(z[..., 3] > 12)
        x = round(p * ZB + FUSS_X + max(0, xx.min() - 2) - fx)
        y = round(FUSS_Y + max(0, yy.min() - 2) - fy)
        x = min(max(x, p * ZB), (p + 1) * ZB - q.shape[1])
        streifen[y:y + q.shape[0], x:x + q.shape[1]] = q[:ZH - y]
        if p == 0:                                                        # Kopfbild: Hut bis Kinn, quadratisch
            r = rahmen(z, 0)
            k = r[:int(r.shape[0] * .665)]
            g = max(k.shape[:2]) + 6
            quadrat = np.zeros((g, g, 4), np.uint8)
            oy, ox = (g - k.shape[0]) // 2, (g - k.shape[1]) // 2
            quadrat[oy:oy + k.shape[0], ox:ox + k.shape[1]] = k
            schreib(f'kopf-{name}', klein(quadrat, 144), 86)
    schreib(f'figur-{name}', streifen, 82)


def schriftzug():
    """Helle Buchstaben und Dampf herauslösen und mit einer eigenen dunklen Kontur versehen. Doppelt so groß gerechnet."""
    im = Image.open(SRC / 'hk-social.png').convert('RGB').crop((6, 130, 502, 346))
    im = im.resize((im.width * 2, im.height * 2), Image.LANCZOS)
    a = np.array(im).astype(np.float32)
    hell = nd.gaussian_filter(np.clip((a.max(-1) - 105) / 60, 0, 1), .8)
    nr, n = nd.label(hell > .4)
    gross = nd.sum(hell > .4, nr, range(1, n + 1))
    stelle = nd.find_objects(nr)
    # rechts am Rand beginnt schon das Bild: Was dort anstößt, gehört nicht zum Schriftzug
    gut = [i + 1 for i in range(n) if gross[i] > 120 and stelle[i][1].stop < hell.shape[1] - 2]
    maske = np.isin(nr, gut)
    deck = hell * nd.binary_dilation(maske, iterations=3)
    blau = nd.mean(a[..., 2], nr, range(1, n + 1))
    dampf = np.isin(nr, [i for i in gut if blau[i - 1] > 120])             # die Dampfwolken bekommen nur eine dünne Kontur
    kontur = np.clip(17 - nd.distance_transform_edt(~(maske & ~dampf)), 0, 1)
    kontur = np.maximum(kontur, np.clip(5 - nd.distance_transform_edt(~dampf), 0, 1))
    loch, m = nd.label(kontur < .5)                                        # winzige Löcher zwischen den Buchstaben schließen
    kontur[np.isin(loch, 1 + np.where(nd.sum(loch > 0, loch, range(1, m + 1)) < 900)[0])] = 1
    grund = np.array([34, 9, 8], np.float32)
    rgb = grund + (a - grund) * deck[..., None]
    al = np.maximum(kontur, deck) * 255
    schreib('titel', rahmen(np.concatenate([rgb, al[..., None]], -1).clip(0, 255).round().astype(np.uint8), 2), 88)


def main():
    IMG.mkdir(parents=True, exist_ok=True)
    for alt in IMG.glob('*.webp'):
        alt.unlink()
    for i, paar in enumerate(FIGUREN, 1):
        im = lies(f'figuren-{i}')
        for r, name in enumerate(paar):
            figur(im, r, name)
    d = lies('dinge')
    for i, (name, breite) in enumerate([('becher', 330), ('becher-leer', 330), ('wuerfel', 220), ('haus', 200), ('wecker', 200),
                                        ('roboter', 120), ('tomate', 200), ('torte', 200), ('blumen', 200)]):
        schreib(name, klein(rahmen(zelle(d, 3, 3, i)), breite), 86)
    k = lies('klatscher')
    for i in range(4):
        schreib(f'klatscher-{i + 1}', klein(rahmen(zelle(k, 2, 2, i)), 600), 78)
    schriftzug()
    for name, q in (('tisch', 66), ('stube', 74)):
        Image.open(SRC / f'hk-{name}.png').convert('RGB').save(IMG / f'{name}.webp', 'WEBP', quality=q, method=6)
    kachel = Image.open(SRC / 'hk-kachel.png').convert('RGB')
    kachel.save(IMG / 'titelbild.webp', 'WEBP', quality=80, method=6)
    kachel.resize((720, 720), Image.LANCZOS).save(BILDER / 'hitzkoepfe.webp', 'WEBP', quality=82, method=6)
    Image.open(SRC / 'hk-social.png').convert('RGB').save(BILDER / 'hitzkoepfe-og.jpg', quality=86, optimize=True, progressive=True)
    for f in sorted(IMG.glob('*.webp')) + [BILDER / 'hitzkoepfe.webp', BILDER / 'hitzkoepfe-og.jpg']:
        print(f'{f.name:24s} {Image.open(f).size}  {f.stat().st_size // 1024} KB')


if __name__ == '__main__':
    main()
