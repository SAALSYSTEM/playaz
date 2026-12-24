#!/usr/bin/env python3
"""Schneeballschlacht: ChatGPT-Bilder aus design/schneeballschlacht/ fürs Spiel aufbereiten.

Aufruf: python3 tools/schneeballschlacht-assets.py   (Pillow, numpy, scipy)
- schneidet die Bögen in einzelne Bilder (img/*.webp) und trägt sie in bilder.js ein
- legt die vier Posen jedes Tiers nebeneinander in ein Bild, am Kopf ausgerichtet, damit beim Wechsel nichts zappelt
- verlängert die eigene Mauer nach unten
- löst den Schriftzug aus dem Vorschaubild
- setzt den Schneemann im Weg aus Teilen der Schneemann-Werkstatt zusammen
- Kachel (720 x 720) und Teilen-Vorschau (1200 x 630) nach public/bilder/
"""
import json
import re
from pathlib import Path

import numpy as np
from PIL import Image
from scipy import ndimage as nd
from scipy.signal import fftconvolve

ROOT = Path(__file__).resolve().parent.parent
SRC, ZIEL, BILDER = ROOT / 'design/schneeballschlacht', ROOT / 'public/spiele/schneeballschlacht', ROOT / 'public/bilder'
IMG = ZIEL / 'img'
FERTIG, TIERE = {}, {}
RAND = 6


def lies(datei):
    im = np.array(Image.open(SRC / f'sb-{datei}.png').convert('RGBA'))
    im[im[..., 3] < 6] = 0
    return im


def bogen(datei, sp, ze):
    """Zerlegt einen Bogen: Jedes zusammenhängende Teil gehört in die Zelle, in der sein Schwerpunkt liegt."""
    im = lies(datei)
    h, w = im.shape[:2]
    nr, n = nd.label(im[..., 3] > 24)
    felder = [np.zeros((h, w), bool) for _ in range(sp * ze)]
    for i, (cy, cx) in enumerate(nd.center_of_mass(nr > 0, nr, range(1, n + 1)), 1):
        felder[min(ze - 1, int(cy / h * ze)) * sp + min(sp - 1, int(cx / w * sp))] |= nr == i
    aus = []
    for f in felder:
        f = nd.binary_dilation(f, iterations=3)
        ys, xs = np.where(f)
        t = im.copy()
        t[~f] = 0
        aus.append(t[max(0, ys.min()):ys.max() + 1, max(0, xs.min()):xs.max() + 1])
    return aus


def klein(a, breite=None, hoehe=None):
    k = breite / a.shape[1] if breite else hoehe / a.shape[0]
    f = a.astype(np.float32)
    f[..., :3] *= f[..., 3:] / 255
    groesse = (max(1, round(a.shape[1] * k)), max(1, round(a.shape[0] * k)))
    g = np.stack([np.array(Image.fromarray(f[..., c], 'F').resize(groesse, Image.LANCZOS)) for c in range(4)], -1)
    al = np.clip(g[..., 3:], 0, 255)
    g[..., :3] = np.where(al > 0.5, g[..., :3] * 255 / np.maximum(al, 0.5), 0)
    g[..., 3:] = al
    return np.clip(g, 0, 255).round().astype(np.uint8)


def schreib(name, a, q=86):
    Image.fromarray(a).save(IMG / f'{name}.webp', 'WEBP', quality=q, method=6)
    FERTIG[name] = f'{name}.webp'


def kopf(a):
    """Oberer Teil als Graubild auf festem Grund, zum Vergleichen der Posen."""
    g = a[..., :3].mean(-1) * (a[..., 3] / 255) + 128 * (1 - a[..., 3] / 255)
    return g - 128


def tier(name, posen):
    """Vier Posen in ein Bild. Waagerecht bestimmt der Kopf (Ohren, Mütze) die Lage, unten der gerade Schnitt an der Hüfte."""
    h0 = max(p.shape[0] for p in posen)
    voll = [np.pad(p, ((h0 - p.shape[0], 0), (0, 0), (0, 0))) for p in posen]
    vor = kopf(voll[0])[:int(h0 * .42)]
    lage = [0]
    for p in voll[1:]:
        k = fftconvolve(kopf(p)[:int(h0 * .42)], vor[::-1, ::-1], mode='full')
        zeile = k[vor.shape[0] - 9:vor.shape[0] + 8].max(0)          # kleine Höhenabweichung erlaubt
        lage.append(vor.shape[1] - 1 - int(zeile.argmax()))
    links = max(lage)
    breite = max(links - l + p.shape[1] for l, p in zip(lage, voll)) + 2 * RAND
    streifen = np.zeros((h0 + RAND, breite * 4, 4), np.uint8)
    for i, (l, p) in enumerate(zip(lage, voll)):
        x = i * breite + RAND + links - l
        streifen[RAND:, x:x + p.shape[1]] = p
    a = voll[0][..., 3][:int(h0 * .5)] > 128
    mitte = RAND + links + float(np.where(a.any(0))[0].mean())
    schreib(f'tier-{name}', streifen, 88)
    TIERE[name] = {'w': breite, 'h': h0 + RAND, 'x': round(mitte)}


def schriftzug():
    """Der Titel hat eine dunkelblaue Außenlinie: alles Blaue, was sie umschließt oder was außerhalb liegt, ist Hintergrund."""
    im = np.array(Image.open(SRC / 'sb-social.png').convert('RGB'))[104:390, 14:576].astype(np.float32)
    dunkel = (im[..., 0] < 90) & (im[..., 1] < 105) & (im[..., 2] < 185)
    nr, n = nd.label(~dunkel)
    blau = nd.mean(im[..., 2] - im[..., 0], nr, range(1, n + 1))
    maske = ~np.isin(nr, 1 + np.where(blau > 60)[0])
    nr, n = nd.label(nd.binary_opening(maske, iterations=1))
    maske = np.isin(nr, 1 + np.where(nd.sum(maske, nr, range(1, n + 1)) > 900)[0])
    alpha = np.clip(nd.gaussian_filter(maske.astype(np.float32), .9) * 1.15 - .05, 0, 1)
    rgb = im.copy()
    saum = alpha < .97
    rgb[saum] = np.array([1, 28, 96])                                     # Saum in der Farbe der Außenlinie
    a = np.concatenate([rgb, alpha[..., None] * 255], -1).round().clip(0, 255).astype(np.uint8)
    zeilen, spalten = np.where(maske.any(1))[0], np.where(maske.any(0))[0]
    return a[max(0, zeilen.min() - 3):zeilen.max() + 4, max(0, spalten.min() - 3):spalten.max() + 4]


def schneemann():
    """Schneemann im Weg, mit Kochtopf als Helm: aus den Teilen der Schneemann-Werkstatt. Rumpf und Kopf getrennt, damit der Kopf herunterfallen kann."""
    teile = {f.stem: f for f in (ROOT / 'design/schneemann-werkstatt/sprites').rglob('*.png')}

    def leg(flaeche, name, x, y, breite, dreh=0):
        im = Image.open(teile[name]).convert('RGBA')
        im = im.crop(im.getbbox())
        im = im.resize((breite, round(im.height * breite / im.width)), Image.LANCZOS)
        if dreh:
            im = im.rotate(dreh, Image.BICUBIC, expand=True)
        flaeche.alpha_composite(im, (round(x - im.width / 2), round(y - im.height / 2)))
    rumpf = Image.new('RGBA', (680, 360))
    leg(rumpf, 'astarm_links', 118, 120, 170, -14)
    leg(rumpf, 'astarm_rechts', 562, 120, 170, 14)
    leg(rumpf, 'schneekugel_bauch', 340, 190, 330)
    leg(rumpf, 'knoepfe_dreiergruppe', 340, 215, 38)
    leg(rumpf, 'ringelschal_rot', 340, 92, 205)
    kopf_ = Image.new('RGBA', (320, 330))
    leg(kopf_, 'schneekugel_kopf', 160, 200, 230)
    leg(kopf_, 'kohleaugen_paar', 160, 190, 104)
    leg(kopf_, 'kohlemund', 160, 252, 104)
    leg(kopf_, 'moehrennase', 176, 220, 84)
    leg(kopf_, 'kochtopf_hut', 160, 82, 250, 4)
    for name, im in [('mann-rumpf', rumpf), ('mann-kopf', kopf_)]:
        schreib(name, np.array(im.crop(im.getbbox())), 86)


def main():
    IMG.mkdir(parents=True, exist_ok=True)
    for alt in IMG.glob('*.webp'):
        alt.unlink()
    namen = ['hase', 'fuchs', 'pinguin', 'hoernchen', 'eule', 'baer']
    zellen = bogen('tiere-1', 4, 2) + bogen('tiere-2', 4, 2) + bogen('tiere-3', 4, 2)
    for i, n in enumerate(namen):
        tier(n, zellen[i * 4:i * 4 + 4])
    for n, a in zip(namen, bogen('jubel', 3, 2)):
        schreib(f'jubel-{n}', klein(a, hoehe=400))
    for n, a in zip(['hand-formt', 'hand-ball', 'hand-leer', 'hand-riese'], bogen('haende', 2, 2)):
        schreib(n, a)
    for n, a in zip(['ball', 'riesenball', 'eisball', 'koeder', 'schaufel', 'kakao', 'schlitten', 'dachschnee', 'hund'], bogen('dinge', 3, 3)):
        schreib(n, klein(a, breite=round(a.shape[1] * .75)))
    for i, a in enumerate(bogen('klatscher', 2, 2), 1):
        schreib(f'klatscher-{i}', klein(a, breite=600), 84)

    m = lies('mauern')
    vorn = m[:480]
    ys, xs = np.where(vorn[..., 3] > 24)
    schreib('mauer', vorn[ys.min():ys.max() + 1, xs.min():xs.max() + 1], 88)
    eigen = m[520:]
    ys, _ = np.where(eigen[..., 3] > 24)
    eigen = eigen[ys.min():]
    # Nach unten verlängern: der letzte Streifen der angeschnittenen Steinreihe wird in die Länge gezogen und läuft ins Dunkle
    band = eigen[-46:]
    zeilen = np.clip(45 - np.arange(260) * (46 / 260), 0, 45)        # vom Rand aus rückwärts, damit keine Kante entsteht
    oben, anteil = zeilen.astype(int), (zeilen % 1)[:, None, None]
    zug = band[oben] * (1 - anteil) + band[np.minimum(45, oben + 1)] * anteil
    lang = np.concatenate([eigen.astype(np.float32), zug], 0)
    y = np.arange(lang.shape[0])[:, None, None]
    dunkler = np.clip((y - eigen.shape[0] * .7) / (lang.shape[0] - eigen.shape[0] * .7), 0, 1) * .42
    lang[..., :3] = lang[..., :3] * (1 - dunkler) + np.array([84, 116, 200]) * dunkler
    schreib('schanze', lang.round().astype(np.uint8), 86)

    for n in ['wald', 'eisburg']:
        Image.open(SRC / f'sb-{n}.png').convert('RGB').save(IMG / f'{n}.webp', 'WEBP', quality=82, method=6)
        FERTIG[n] = f'{n}.webp'
    schreib('titel', schriftzug(), 92)
    schneemann()

    Image.open(SRC / 'sb-kachel.png').convert('RGB').resize((720, 720), Image.LANCZOS).save(BILDER / 'schneeballschlacht.webp', 'WEBP', quality=84, method=6)
    Image.open(SRC / 'sb-social.png').convert('RGB').save(BILDER / 'schneeballschlacht-og.jpg', quality=86, optimize=True, progressive=True)

    js = ZIEL / 'bilder.js'
    if js.exists():
        t = js.read_text('utf-8')
        t = re.sub(r'export const FERTIG = \{.*?\};', lambda _: 'export const FERTIG = ' + json.dumps(FERTIG, ensure_ascii=False).replace('"', "'") + ';', t, count=1, flags=re.S)
        t = re.sub(r'export const TIERE = \{.*?\};', lambda _: 'export const TIERE = ' + json.dumps(TIERE, ensure_ascii=False).replace('"', "'") + ';', t, count=1, flags=re.S)
        js.write_text(t, 'utf-8')
    summe = sum(f.stat().st_size for f in IMG.glob('*.webp'))
    print(f'{len(FERTIG)} Bilder, {summe // 1024} KB', TIERE)


if __name__ == '__main__':
    main()
