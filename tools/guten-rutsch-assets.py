#!/usr/bin/env python3
"""Guten Rutsch!: ChatGPT-Bilder aus design/guten-rutsch/ fürs Spiel aufbereiten.

Aufruf: python3 tools/guten-rutsch-assets.py [Quellordner]   (Pillow, numpy, scipy)
- schneidet die Bögen in einzelne Bilder (img/*.webp) und trägt sie mit ihrem Seitenverhältnis in bilder.js ein
- setzt alle Haltungen einer Figur auf gleiche Größe und denselben Sitzpunkt
- schneidet Häuser an ihren Seitenwänden ab, damit sie lückenlos nebeneinanderstehen
- misst die Durchfahrt im Stadttor (im Spiel immer 8,6 m breit)
- Kachel (720 x 720) und Teilen-Vorschau (1200 x 630) nach public/bilder/
Fehlende Bögen werden übersprungen, dafür zeichnet das Spiel weiter seine Platzhalter.
"""
import json
import re
import sys
from pathlib import Path

import numpy as np
from PIL import Image
from scipy import ndimage as nd

ROOT = Path(__file__).resolve().parent.parent
SRC = Path(sys.argv[1]) if len(sys.argv) > 1 else ROOT / 'design/guten-rutsch'
ZIEL, BILDER = ROOT / 'public/spiele/guten-rutsch', ROOT / 'public/bilder'
IMG = ZIEL / 'img'
FERTIG, FEHLT = {}, []
HOCH, TOR = 1.0, dict(breite=17.2, ansatz=0.42)
SITZHOEHE = 340                                                 # Bildpunkte vom Fuß bis zum Bommel der sitzenden Figur


def da(datei):
    p = SRC / f'gr-{datei}.png'
    if not p.exists():
        FEHLT.append(p.name)
    return p.exists()


def lade(datei):
    im = np.array(Image.open(SRC / f'gr-{datei}.png').convert('RGBA'))
    im[im[..., 3] < 8] = 0
    return im


def rahmen(a, schwelle=40):
    ys, xs = np.where(a[..., 3] > schwelle)
    return a[ys.min():ys.max() + 1, xs.min():xs.max() + 1]


def bogen(datei, sp, ze):
    """Motive eines Bogens: zusammenhängende Flächen dem Feld zuordnen, in dem ihr Schwerpunkt liegt. Winzige Krümel fallen weg."""
    im = lade(datei)
    h, w = im.shape[:2]
    nr, n = nd.label(im[..., 3] > 24)
    ids = np.arange(1, n + 1)
    mitte, gross = np.array(nd.center_of_mass(nr > 0, nr, ids)), nd.sum(nr > 0, nr, ids)
    feld = np.minimum(ze - 1, (mitte[:, 0] / h * ze).astype(int)) * sp + np.minimum(sp - 1, (mitte[:, 1] / w * sp).astype(int))
    karte = np.concatenate([[-1], np.where(gross > 24, feld, -1)])[nr]
    felder = [karte == k for k in range(sp * ze)]
    aus = []
    for k, f in enumerate(felder):
        if f.sum() < 400:
            raise SystemExit(f'gr-{datei}.png: Feld {k + 1} ist leer')
        t = im.copy()
        t[~nd.binary_dilation(f, iterations=2)] = 0
        aus.append(rahmen(t, 24))
    return aus


def groesse(a, breite=None, hoehe=None):
    """Mit vormultipliziertem Alpha verkleinern, sonst entstehen dunkle Säume."""
    k = breite / a.shape[1] if breite else hoehe / a.shape[0]
    f = a.astype(np.float32)
    f[..., :3] *= f[..., 3:] / 255
    neu = (max(1, round(a.shape[1] * k)), max(1, round(a.shape[0] * k)))
    g = np.stack([np.array(Image.fromarray(f[..., c]).resize(neu, Image.LANCZOS)) for c in range(4)], -1)
    al = np.clip(g[..., 3:], 0, 255)
    g[..., :3] = np.where(al > 0.5, g[..., :3] * 255 / np.maximum(al, 0.5), 0)
    g[..., 3:] = al
    return np.clip(g, 0, 255).round().astype(np.uint8)


def schreib(name, a, q=84):
    """Randfarben in den durchsichtigen Bereich ziehen: Die Grafikkarte mischt dort mit, sonst entstünden dunkle Kanten."""
    leer = a[..., 3] < 40
    if leer.any() and not leer.all():
        y, x = nd.distance_transform_edt(leer, return_distances=False, return_indices=True)
        a = a.copy()
        a[..., :3] = a[y, x, :3]
    Image.fromarray(a).save(IMG / f'{name}.webp', 'WEBP', quality=q, alpha_quality=80, method=4, exact=True)
    FERTIG[name] = round(a.shape[1] / a.shape[0], 4)


def fussmitte(a):
    """Waagerechte Mitte der unteren Hälfte (Körper, nicht Flossen oder Schal)."""
    u = a[int(a.shape[0] * 0.62):, :, 3] > 100
    xs = np.where(u.sum(0) > u.shape[0] * 0.35)[0]
    return (xs.min() + xs.max()) / 2 if len(xs) else a.shape[1] / 2


def figuren():
    """Alle Haltungen auf Bilder gleicher Höhe, gleicher Maßstab, Sitzpunkt unten in der Mitte."""
    global HOCH
    teile = {}
    if da('pitter'):
        b = bogen('pitter', 3, 2)
        k = SITZHOEHE / b[0].shape[0]
        teile |= {f'pitter_{n}': groesse(a, hoehe=a.shape[0] * k) for n, a in zip(('sitz', 'kurve', 'flug', 'bauch', 'purzel', 'blick'), b)}
    if da('jecke'):
        b = bogen('jecke', 4, 2)
        for i, n in enumerate(('clown', 'gardist', 'biene', 'cowboy')):
            k = SITZHOEHE * (1.05 if n in ('biene', 'gardist') else 1.0) / b[i].shape[0]
            teile |= {f'jeck_{n}-sitz': groesse(b[i], hoehe=b[i].shape[0] * k), f'jeck_{n}-flug': groesse(b[i + 4], hoehe=b[i + 4].shape[0] * k)}
    if not teile:
        return
    hoch = max(a.shape[0] for a in teile.values()) + 22
    HOCH = round(hoch / (SITZHOEHE / 0.91), 3)
    for n, a in teile.items():
        mitte = a.shape[1] / 2 if n.endswith(('purzel', 'bauch', 'flug')) else fussmitte(a)
        halb = int(np.ceil(max(mitte, a.shape[1] - mitte))) + 6
        f = np.zeros((hoch, halb * 2, 4), np.uint8)
        y = (hoch - a.shape[0]) // 2 if n.endswith('purzel') else hoch - a.shape[0] - 16
        x = round(halb - mitte)
        f[y:y + a.shape[0], x:x + a.shape[1]] = a
        schreib(n, f, 86)


def haus(a, hoehe):
    """Überstehende Dachkanten seitlich abschneiden, Unterkante begradigen, Seitenränder deckend machen."""
    voll = a[..., 3] > 128
    h, w = voll.shape
    unten = max(y for y in range(h) if voll[y].mean() > 0.6)
    z = voll[int(h * 0.45):int(h * 0.92)]
    links = int(np.median([np.argmax(r) for r in z if r.any()]))
    rechts = int(np.median([w - 1 - np.argmax(r[::-1]) for r in z if r.any()]))
    a = groesse(a[:unten + 1, links:rechts + 1], hoehe=hoehe)
    for s in (slice(0, 4), slice(-4, None)):                    # Lücken an der Wand schließen
        innen = a[:, 5:6] if s.start == 0 else a[:, -6:-5]
        loch = (a[:, s, 3] < 250) & (innen[..., 3] > 200)
        a[:, s][loch] = np.broadcast_to(innen, a[:, s].shape)[loch]
    return a


def durchfahrt(a):
    """Breite der Öffnung im Tor und Höhe des Bogenansatzes, beides im Verhältnis zum Bild."""
    h, w = a.shape[:2]
    leer = a[..., 3] < 60
    m = w // 2
    if not leer[int(h * 0.85), m]:
        raise SystemExit('gr-wahrzeichen.png: Die Durchfahrt im Stadttor ist nicht durchsichtig')
    b = []
    for y in range(int(h * 0.72), int(h * 0.96)):
        r = leer[y]
        x0, x1 = m, m
        while x0 > 0 and r[x0 - 1]:
            x0 -= 1
        while x1 < w - 1 and r[x1 + 1]:
            x1 += 1
        b.append((x1 - x0 + 1, (x0 + x1) / 2))
    breite = float(np.median([q[0] for q in b]))
    mitte = float(np.median([q[1] for q in b]))
    y = int(h * 0.85)
    while y > 0 and leer[y, int(mitte)]:
        y -= 1
    return breite / w, mitte / w, (h - y) / h


def main():
    global TOR
    IMG.mkdir(parents=True, exist_ok=True)
    BILDER.mkdir(parents=True, exist_ok=True)
    for alt in IMG.glob('*.webp'):
        alt.unlink()
    figuren()
    if da('pitter-vorn'):
        for n, a in zip(('blitz', 'jubel', 'weg', 'winkt'), bogen('pitter-vorn', 2, 2)):
            schreib(f'vorn_{n}', groesse(a, hoehe=560), 86)
    if da('schlitten'):
        for n, a in zip(('holz', 'blech', 'reifen', 'reibekuchen', 'wanne', 'sofa'), bogen('schlitten', 3, 2)):
            schreib(n, groesse(a, breite=420), 86)
    if da('sachen'):
        for n, a in zip(('kam0', 'kam1', 'kam2', 'gold', 'strauss', 'schirm', 'seife', 'ring', 'schwein'), bogen('sachen', 3, 3)):
            schreib(n, groesse(a, breite=210) if a.shape[1] > a.shape[0] else groesse(a, hoehe=210), 86)
    if da('hindernisse'):
        for n, a in zip(('mann', 'tonnen', 'roller', 'baum', 'bake', 'saeule', 'auto-rot', 'auto-tuerkis', 'auto-taxi'), bogen('hindernisse', 3, 3)):
            schreib(n, groesse(a, breite=380) if a.shape[1] > a.shape[0] else groesse(a, hoehe=440))
    if da('strasse'):
        for n, a, h in zip(('laterne', 'blitzer', 'bude', 'tanne', 'gondel', 'heinzel'), bogen('strasse', 3, 2), (470, 400, 440, 470, 400, 330)):
            schreib(n, groesse(a, hoehe=h))
    if da('fahrzeuge'):
        im = lade('fahrzeuge')
        h, w = im.shape[:2]
        seite, unten = im[:h // 2], im[h // 2:]
        schreib('bahn-seite', groesse(rahmen(seite), breite=1100))
        for n, t, b in (('bahn-heck', unten[:, :w // 2], 400), ('pflug', unten[:, w // 2:], 680)):
            nr, _ = nd.label(t[..., 3] > 40)
            g = np.bincount(nr.ravel())[1:]
            t = t.copy()
            t[~nd.binary_dilation(np.isin(nr, 1 + np.where(g > g.max() * 0.02)[0]), iterations=2)] = 0
            schreib(n, groesse(rahmen(t), breite=b))
    if da('haeuser-ehrenfeld'):
        for i, a in enumerate(bogen('haeuser-ehrenfeld', 4, 1), 1):
            schreib(f'haus-e{i}', haus(a, 940), 80)
    if da('haeuser-altstadt'):
        for i, a in enumerate(bogen('haeuser-altstadt', 5, 1), 1):
            schreib(f'haus-a{i}', haus(a, 900), 80)
    if da('wahrzeichen'):
        tor, martin, helios, rad = bogen('wahrzeichen', 2, 2)
        q, mitte, oben = durchfahrt(tor)
        w = tor.shape[1]                                        # Durchfahrt genau in die Bildmitte rücken
        halb = int(min(mitte, 1 - mitte) * w)
        tor = tor[:, int(mitte * w) - halb:int(mitte * w) + halb]
        q *= w / tor.shape[1]
        breite = 8.6 / q
        TOR = dict(breite=round(breite, 2), ansatz=round(max(0.05, oben - 4.3 / (breite * tor.shape[0] / tor.shape[1])), 3))
        schreib('tor', groesse(tor, breite=900))
        schreib('martin', groesse(martin, hoehe=760))
        schreib('helios', groesse(helios, hoehe=760))
        schreib('rad', groesse(rad, hoehe=600), 80)
    if da('dom'):
        schreib('dom', groesse(rahmen(lade('dom')), hoehe=1360), 78)
    if da('schloesser'):
        a = rahmen(lade('schloesser'))
        schreib('schloesser', groesse(a, breite=1024), 80)
    if da('himmel'):
        Image.open(SRC / 'gr-himmel.png').convert('RGB').resize((1536, 1024), Image.LANCZOS).save(IMG / 'himmel.webp', 'WEBP', quality=84, method=6)
        FERTIG['himmel'] = 1.5
    if da('kachel'):
        Image.open(SRC / 'gr-kachel.png').convert('RGB').resize((720, 720), Image.LANCZOS).save(BILDER / 'guten-rutsch.webp', 'WEBP', quality=84, method=6)
    if da('social'):
        Image.open(SRC / 'gr-social.png').convert('RGB').resize((1200, 630), Image.LANCZOS).save(BILDER / 'guten-rutsch-og.jpg', 'JPEG', quality=87, optimize=True, progressive=True)

    p = ZIEL / 'bilder.js'
    s = p.read_text(encoding='utf8')
    liste = json.dumps(FERTIG, separators=(', ', ': ')).replace('"', "'")
    s = re.sub(r'export const FERTIG = \{.*?\};', lambda _: f'export const FERTIG = {liste};', s, count=1, flags=re.S)
    s = re.sub(r'export const FIGUR_HOCH = .*?;', lambda _: f"export const FIGUR_HOCH = {HOCH}, TOR = {{ breite: {TOR['breite']}, ansatz: {TOR['ansatz']} }};", s, count=1)
    p.write_text(s, encoding='utf8')
    print(f"{len(FERTIG)} Bilder, {sum(f.stat().st_size for f in IMG.glob('*.webp')) // 1024} KB, Figurenhöhe {HOCH}, Tor {TOR}")
    if FEHLT:
        print('Noch nicht da:', ', '.join(FEHLT))


if __name__ == '__main__':
    main()
