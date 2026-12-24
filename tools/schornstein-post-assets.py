#!/usr/bin/env python3
"""Schornstein-Post: ChatGPT-Bilder aus design/schornstein-post/ fürs Spiel aufbereiten.

Aufruf: python3 tools/schornstein-post-assets.py   (Pillow, numpy, scipy)
- schneidet die Bögen in einzelne Bilder (img/*.webp) und trägt sie in bilder.js ein
- rechnet zu jedem beleuchteten Haus die dunkle Fassung (gleiche Umrisse, deshalb deckungsgleich)
- misst Schornsteinöffnung und Dachkante und schreibt masse.js
- Kachel (720 x 720) und Teilen-Vorschau (1200 x 630) nach public/bilder/
"""
import json
import re
from pathlib import Path

import numpy as np
from PIL import Image
from scipy import ndimage as nd

ROOT = Path(__file__).resolve().parent.parent
SRC, ZIEL, BILDER = ROOT / 'design/schornstein-post', ROOT / 'public/spiele/schornstein-post', ROOT / 'public/bilder'
IMG = ZIEL / 'img'
FERTIG, MASSE = {}, {}


def bogen(datei, sp, ze):
    """Motive eines Bogens: zusammenhängende Flächen dem Feld zuordnen, in dem ihr Schwerpunkt liegt, dann eng beschneiden."""
    im = np.array(Image.open(SRC / f'sp-{datei}.png').convert('RGBA'))
    h, w = im.shape[:2]
    im[im[..., 3] < 6] = 0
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
    im = Image.fromarray(a) if isinstance(a, np.ndarray) else a
    k = breite / im.width if breite else hoehe / im.height
    # mit vormultipliziertem Alpha verkleinern, sonst entstehen dunkle Säume
    f = np.array(im).astype(np.float32)
    f[..., :3] *= f[..., 3:] / 255
    groesse = (max(1, round(im.width * k)), max(1, round(im.height * k)))
    g = np.stack([np.array(Image.fromarray(f[..., c], 'F').resize(groesse, Image.LANCZOS)) for c in range(4)], -1)
    al = np.clip(g[..., 3:], 0, 255)
    g[..., :3] = np.where(al > 0.5, g[..., :3] * 255 / np.maximum(al, 0.5), 0)
    g[..., 3:] = al
    return Image.fromarray(np.clip(g, 0, 255).round().astype(np.uint8), 'RGBA')


def schreib(name, im, q=86):
    im.save(IMG / f'{name}.webp', 'WEBP', quality=q, method=6)
    FERTIG[name] = f'{name}.webp'


def dunkel(im):
    """Haus bei ausgeschaltetem Licht: nachtblau, Fenster und Lämpchen aus."""
    a = np.array(im).astype(np.float32) / 255
    rgb, al = a[..., :3], a[..., 3:]
    mx, mn = rgb.max(-1), rgb.min(-1)
    s = (mx - mn) / np.maximum(mx, 1e-4)
    r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]
    gelb = np.clip((r - 0.72) / 0.14, 0, 1) * np.clip((g - 0.5) / 0.16, 0, 1) * np.clip((s - 0.5) / 0.16, 0, 1) * np.clip((g - b - 0.2) / 0.12, 0, 1)
    gelb = nd.gaussian_filter(gelb, 0.8)[..., None]
    grau = (rgb @ np.array([0.30, 0.55, 0.15]))[..., None]
    nacht = (0.72 * grau + 0.28 * rgb) * np.array([0.40, 0.48, 0.86]) + np.array([0.028, 0.035, 0.095])
    fenster = np.array([0.075, 0.09, 0.22]) + grau * np.array([0.05, 0.07, 0.13])
    out = np.clip(nacht * (1 - gelb) + fenster * gelb, 0, 1)
    return Image.fromarray((np.concatenate([out, al], -1) * 255).round().astype(np.uint8), 'RGBA')


def loch(a, oben=0.16, unten=0.0):
    """Dunkle Öffnung in den oberen Bildzeilen suchen: Mitte x, Mitte y, halbe Breite (Bildpunkte)."""
    h, w = a.shape[:2]
    z = a[int(h * unten):int(h * oben)].astype(int)
    m = (z[..., 3] > 200) & (z[..., :3].max(-1) < 74)
    m = nd.binary_opening(m, iterations=2)
    nr, n = nd.label(m)
    if not n:
        raise SystemExit('Öffnung nicht gefunden')
    groesse = nd.sum(m, nr, range(1, n + 1))
    ys, xs = np.where(nr == 1 + int(np.argmax(groesse)))
    return (xs.min() + xs.max()) / 2, int(h * unten) + (ys.min() + ys.max()) / 2, (xs.max() - xs.min()) / 2


def masse(name, a, breite, sr=None, **kw):
    h, w = a.shape[:2]
    k = breite / w
    x, y, r = loch(a, **kw)
    voll = a[..., 3] > 128
    top = np.where(voll.any(0), voll.argmax(0), h).astype(float)
    # Schornstein aus der Dachkante herausnehmen: Kappe samt Rand überbrücken
    kappe = np.where(top < y + 0.045 * h)[0]
    kappe = kappe[np.abs(kappe - x) < 0.42 * w]
    l, re_ = max(0, kappe.min() - 3), min(w - 1, kappe.max() + 3)
    xs = np.arange(w)
    aussen = ((xs < l) | (xs > re_)) & (xs > 0.03 * w) & (xs < 0.97 * w)      # ganz außen fällt die Kante steil ab: dort den Nachbarwert nehmen
    top = np.interp(xs, xs[aussen], top[aussen])
    profil = [round((h - top[min(w - 1, int(i / 16 * (w - 1)))]) * k) for i in range(17)]
    MASSE[name] = dict(w=round(breite), h=round(h * k), sx=round(x * k), sy=round((h - y) * k), sr=sr or round(r * k), profil=profil)
    return k


HAEUSER = {'dorf': (160, 182, 164), 'markt': (142, 178, 150), 'stadt': (150, 172, 178), 'nordpol': (168, 176, 166)}


def main():
    IMG.mkdir(parents=True, exist_ok=True)
    for alt in IMG.glob('*.webp'):
        alt.unlink()
    schreib('schlitten', klein(bogen('schlitten', 1, 1)[0], breite=360), 88)
    # Zugtiere: beide Laufbilder in gleicher Höhe und an der Nase ausgerichtet
    z = bogen('zugtiere', 3, 2)
    for i, t in enumerate(('rentier', 'einhorn', 'dino')):
        for j, name in ((i, f'tier-{t}'), (i + 3, f'tier-{t}-b')):
            b, h = max(z[i].shape[1], z[i + 3].shape[1]), max(z[i].shape[0], z[i + 3].shape[0])
            f = np.zeros((h, b, 4), np.uint8)
            f[0:z[j].shape[0], b - z[j].shape[1]:b] = z[j]          # Kopf oben rechts bleibt an derselben Stelle
            schreib(name, klein(f, breite=250), 88)
    for name, a in zip(('g-rot', 'g-blau', 'g-gruen', 'g-gold', 'zimt', 'glocke'), bogen('geschenke', 3, 2)):
        schreib(name, klein(a, breite=190) if a.shape[1] > a.shape[0] else klein(a, hoehe=190), 88)
    for name, a, h in zip(('katze', 'katze-froh', 'mann', 'elster-a', 'elster-b', 'wolke'), bogen('stoerenfriede', 3, 2), (170, 170, 250, 150, 150, 170)):
        schreib(name, klein(a, hoehe=h), 88)
    lok, wichtel, ballon = bogen('unterwegs', 3, 1)
    masse('lok', lok, 138, oben=0.2)
    masse('wichtel', wichtel, 122, oben=0.5, unten=0.12)
    schreib('lok', klein(lok, breite=330), 88)
    schreib('wichtel', klein(wichtel, breite=300), 88)
    schreib('ballon', klein(ballon, hoehe=300), 88)
    schreib('baum', klein(bogen('baum', 1, 1)[0], hoehe=1000), 84)
    for welt, breiten in HAEUSER.items():
        for i, (a, b) in enumerate(zip(bogen(f'haeuser-{welt}', 3, 1), breiten), 1):
            masse(f'{welt}-{i}', a, b)
            im = klein(a, breite=round(b * 2.3))
            schreib(f'haus-{welt}-{i}', im, 84)
            schreib(f'haus-{welt}-{i}-dunkel', dunkel(im), 80)
        Image.open(SRC / f'sp-himmel-{welt}.png').convert('RGB').save(IMG / f'himmel-{welt}.webp', 'WEBP', quality=80, method=6)
        FERTIG[f'himmel-{welt}'] = f'himmel-{welt}.webp'

    zeilen = ',\n'.join(f"  '{n}': {{ w: {m['w']}, h: {m['h']}, sx: {m['sx']}, sy: {m['sy']}, sr: {m['sr']}, profil: {json.dumps(m['profil'])} }}" for n, m in MASSE.items())
    (ZIEL / 'masse.js').write_text(f'''// Maße der Häuser und fahrenden Ziele in Welteinheiten, aus den Bildern gemessen von tools/schornstein-post-assets.py (nicht von Hand ändern).
// w, h = Breite und Höhe, sx = Mitte der Öffnung von links, sy = Höhe der Öffnung über dem Boden, sr = halbe Öffnung,
// profil = Dachkante ohne Schornstein, 17 Stützstellen von links nach rechts.
export const MASSE = {{
{zeilen}
}};
''', encoding='utf8')
    p = ZIEL / 'bilder.js'
    s = p.read_text(encoding='utf8')
    s = re.sub(r'export const FERTIG = \{.*?\};', lambda _: 'export const FERTIG = ' + json.dumps(FERTIG, separators=(', ', ': ')).replace('"', "'") + ';', s, count=1, flags=re.S)
    p.write_text(s, encoding='utf8')
    Image.open(SRC / 'sp-kachel.png').convert('RGB').resize((720, 720), Image.LANCZOS).save(BILDER / 'schornstein-post.webp', 'WEBP', quality=84, method=6)
    Image.open(SRC / 'sp-social.png').convert('RGB').resize((1200, 630), Image.LANCZOS).save(BILDER / 'schornstein-post-og.jpg', 'JPEG', quality=87, optimize=True, progressive=True)
    kb = sum(f.stat().st_size for f in IMG.glob('*.webp')) // 1024
    print(f'{len(FERTIG)} Bilder, {kb} KB')
    for n, m in MASSE.items():
        print(n.ljust(10), {k: v for k, v in m.items() if k != 'profil'}, m['profil'])


if __name__ == '__main__':
    main()
