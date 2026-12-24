#!/usr/bin/env python3
"""Ausgestochen!: ChatGPT-Bilder aus design/ausgestochen/ fürs Spiel aufbereiten.

Aufruf: python3 tools/ausgestochen-assets.py   (Pillow, numpy, scipy)
- schneidet die Bögen in einzelne Bilder (img/*.webp) und trägt sie in bilder.js ein
- rechnet zu jedem gebackenen Plätzchen die rohe Fassung aus Teig (gleicher Umriss)
- schreibt formen.js: Umriss jeder Form als Vieleck in Welteinheiten, gemessen am Plätzchenbild
- Kachel (720 x 720) und Teilen-Vorschau (1200 x 630) nach public/bilder/
"""
import json
import re
from pathlib import Path

import numpy as np
from PIL import Image
from scipy import ndimage as nd

ROOT = Path(__file__).resolve().parent.parent
SRC, ZIEL, BILDER = ROOT / 'design/ausgestochen', ROOT / 'public/spiele/ausgestochen', ROOT / 'public/bilder'
IMG = ZIEL / 'img'
HOEHE = 92            # so hoch ist eine 433 Bildpunkte hohe Form im Spiel (Welteinheiten)
E = HOEHE / 433       # Einheiten je Bildpunkt
FERTIG, FORMEN = {}, {}
NAMEN = [('stern', 'Stern'), ('herz', 'Herz'), ('tanne', 'Tanne'), ('mond', 'Mond'), ('glocke', 'Glocke'), ('mann', 'Lebkuchenmann'), ('faeustling', 'Fäustling'), ('rentier', 'Rentier'), ('flocke', 'Schneeflocke'),
         ('haus', 'Haus'), ('geschenk', 'Geschenk'), ('stange', 'Zuckerstange'), ('stiefel', 'Stiefel'), ('engel', 'Engel'), ('pferd', 'Schaukelpferd'), ('katze', 'Katze'), ('pilz', 'Pilz'), ('krone', 'Krone')]


def bogen(datei, sp, ze):
    im = np.array(Image.open(SRC / f'au-{datei}.png').convert('RGBA'))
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
    k = breite / a.shape[1] if breite else hoehe / a.shape[0]
    f = a.astype(np.float32)
    f[..., :3] *= f[..., 3:] / 255
    groesse = (max(1, round(a.shape[1] * k)), max(1, round(a.shape[0] * k)))
    g = np.stack([np.array(Image.fromarray(f[..., c], 'F').resize(groesse, Image.LANCZOS)) for c in range(4)], -1)
    al = np.clip(g[..., 3:], 0, 255)
    g[..., :3] = np.where(al > 0.5, g[..., :3] * 255 / np.maximum(al, 0.5), 0)
    g[..., 3:] = al
    return Image.fromarray(np.clip(g, 0, 255).round().astype(np.uint8), 'RGBA')


def schreib(name, im, q=86):
    im.save(IMG / f'{name}.webp', 'WEBP', quality=q, method=6)
    FERTIG[name] = f'{name}.webp'


def roh(a, teig):
    """Rohes Plätzchen: Teigfläche mit weichem, hellem Rand im Umriss des gebackenen."""
    h, w = a.shape[:2]
    al = a[..., 3:].astype(np.float32) / 255
    innen = nd.distance_transform_edt(a[..., 3] > 128)[..., None]
    t = teig[:h, :w].astype(np.float32)
    rand = np.clip(innen / 20, 0, 1)
    gy, gx = np.gradient(nd.gaussian_filter(np.minimum(innen[..., 0], 22), 3))
    licht = np.clip(-(gx + gy) * 0.5, -1, 1)[..., None]         # Licht von links oben
    f = t * (0.93 + 0.07 * rand) + licht * -26 * (1 - rand) ** 0.5
    return np.concatenate([np.clip(f, 0, 255), al * 255], -1).round().astype(np.uint8)


def umriss(maske):
    """Außenkante als Punktfolge (Moore-Nachbarschaft), danach auf wenige Punkte vereinfacht (Douglas-Peucker)."""
    m = np.pad(maske, 2)
    y0, x0 = np.argwhere(m)[0]
    ringe = [(0, -1), (-1, -1), (-1, 0), (-1, 1), (0, 1), (1, 1), (1, 0), (1, -1)]
    p, zurueck, punkte = (y0, x0), 0, []
    while True:
        punkte.append(p)
        for i in range(1, 9):
            d = (zurueck + i) % 8
            q = (p[0] + ringe[d][0], p[1] + ringe[d][1])
            if m[q]:
                vor = (zurueck + i - 1) % 8
                r = (p[0] + ringe[vor][0], p[1] + ringe[vor][1])
                p = q
                zurueck = ringe.index((r[0] - p[0], r[1] - p[1]))
                break
        if p == (y0, x0) and len(punkte) > 2:
            break
    pkt = np.array(punkte, float)[:, ::-1] - 2
    pkt = np.stack([nd.gaussian_filter1d(pkt[:, i], 3, mode='wrap') for i in (0, 1)], 1)

    def dp(a):
        if len(a) < 3:
            return a
        s, e = a[0], a[-1]
        n = np.array([-(e - s)[1], (e - s)[0]])
        ln = np.hypot(*n)
        d = np.abs((a - s) @ n) / ln if ln > 1e-6 else np.hypot(*(a - s).T)
        i = int(d.argmax())
        if d[i] < 1.7:
            return np.array([s, e])
        return np.concatenate([dp(a[:i + 1])[:-1], dp(a[i:])])
    h = len(pkt) // 2
    return np.concatenate([dp(pkt[:h + 1])[:-1], dp(np.concatenate([pkt[h:], pkt[:1]]))[:-1]])


def main():
    IMG.mkdir(parents=True, exist_ok=True)
    for alt in IMG.glob('*.webp'):
        alt.unlink()
    teig = np.array(Image.open(SRC / 'au-teig.png').convert('RGB'))
    Image.fromarray(teig).resize((512, 512), Image.LANCZOS).save(IMG / 'teig.webp', 'WEBP', quality=82, method=6)
    FERTIG['teig'] = 'teig.webp'
    for (ident, name), a in zip(NAMEN, bogen('formen-1', 3, 3) + bogen('formen-2', 3, 3)):
        m = a[..., 3] > 128
        cy, cx = nd.center_of_mass(m)
        ecken = (umriss(m) - [cx, cy]) * E
        h, w = m.shape
        FORMEN[ident] = dict(name=name, flaeche=round(float(m.sum()) * E * E), bild=[round(-cx * E, 2), round(-cy * E, 2), round(w * E, 2), round(h * E, 2)], ecken=[round(float(v), 1) for v in ecken.ravel()])
        schreib(f'keks-{ident}', klein(a, hoehe=round(h * 0.86)), 86)
        schreib(f'roh-{ident}', klein(roh(a, teig), hoehe=round(h * 0.6)), 80)
    holz, handschuh, dose_offen, dose = bogen('werkzeug', 2, 2)
    for n, a, kw in (('nudelholz', holz, dict(breite=640)), ('handschuh', handschuh, dict(hoehe=260)), ('dose-offen', dose_offen, dict(breite=420)), ('dose', dose, dict(breite=400))):
        schreib(n, klein(a, **kw), 86)
    schreib('blech', klein(bogen('blech', 1, 1)[0], breite=720), 82)
    schreib('ofen', klein(bogen('ofen', 1, 1)[0], breite=820), 84)
    for n, a in zip(('guss-weiss', 'guss-rosa', 'guss-gruen', 'streu-bunt', 'streu-perlen', 'streu-schoko', 'mandel', 'kirsche', 'linse'), bogen('deko', 3, 3)):
        schreib(n, klein(a, hoehe=220 if n[0] in 'gs' else 150), 86)
    for n, a, h in zip(('wichtel-winkt', 'wichtel-jubelt', 'wichtel-stern', 'katze-kopf', 'pfote', 'katze-keks'), bogen('figuren', 3, 2), (430, 430, 430, 300, 170, 330)):
        schreib(n, klein(a, hoehe=h), 86)
    for n in ('tisch', 'kueche'):
        Image.open(SRC / f'au-{n}.png').convert('RGB').resize((900, 1600), Image.LANCZOS).save(IMG / f'{n}.webp', 'WEBP', quality=78, method=6)
        FERTIG[n] = f'{n}.webp'

    zeilen = ',\n'.join(f"  '{i}': {{ name: '{f['name']}', flaeche: {f['flaeche']}, bild: {json.dumps(f['bild'])}, ecken: {json.dumps(f['ecken'])} }}" for i, f in FORMEN.items())
    (ZIEL / 'formen.js').write_text(f'''// Umrisse der Plätzchenformen in Welteinheiten, gemessen von tools/ausgestochen-assets.py (nicht von Hand ändern).
// ecken = x, y, x, y … um den Schwerpunkt; bild = x, y, Breite, Höhe des Plätzchenbilds relativ zum Schwerpunkt.
export const FORMEN = {{
{zeilen}
}};
''', encoding='utf8')
    (ZIEL / 'bilder.js').write_text('''// Ausgestochen! – Bilder laden. FERTIG schreibt tools/ausgestochen-assets.py (Name -> Datei in img/).
export const FERTIG = ''' + json.dumps(FERTIG, separators=(', ', ': ')).replace('"', "'") + ''';
// Kundschaft aus der Schneemann-Werkstatt
const FREMD = {
  hase: '../schneemann-werkstatt/img/hase_muetzchen.webp', fuchs: '../schneemann-werkstatt/img/fuchs_schal.webp', pinguin: '../schneemann-werkstatt/img/pinguin_ohrenschuetzer.webp',
  baer: '../schneemann-werkstatt/img/eisbaer_bommelmuetze.webp', hoernchen: '../schneemann-werkstatt/img/eichhoernchen_handschuhe.webp', eule: '../schneemann-werkstatt/img/eule_schal.webp'
};
const lager = new Map();
export const adresse = (name) => new URL(FERTIG[name] ? './img/' + FERTIG[name] : FREMD[name], import.meta.url).href;
// Liefert { q, w, h, fertig }: q ist erst nach dem Laden zeichenbar, fertig ist das Versprechen dazu
export function bild(name) {
  let b = lager.get(name);
  if (b) return b;
  const im = new Image(); im.decoding = 'async'; im.src = adresse(name);
  b = { q: null, w: 1, h: 1, fertig: null };
  b.fertig = im.decode().then(() => { b.q = im; b.w = im.naturalWidth; b.h = im.naturalHeight; }).catch(() => { lager.delete(name); });
  lager.set(name, b);
  return b;
}
export const lade = (namen, ms = 9000) => Promise.race([Promise.all(namen.map((n) => bild(n).fertig)), new Promise((r) => setTimeout(r, ms))]);
''', encoding='utf8')
    Image.open(SRC / 'au-kachel.png').convert('RGB').resize((720, 720), Image.LANCZOS).save(BILDER / 'ausgestochen.webp', 'WEBP', quality=84, method=6)
    Image.open(SRC / 'au-social.png').convert('RGB').resize((1200, 630), Image.LANCZOS).save(BILDER / 'ausgestochen-og.jpg', 'JPEG', quality=87, optimize=True, progressive=True)
    print(f'{len(FERTIG)} Bilder, {sum(f.stat().st_size for f in IMG.glob("*.webp")) // 1024} KB')
    for i, f in FORMEN.items():
        print(i.ljust(11), 'Fläche', f['flaeche'], 'Ecken', len(f['ecken']) // 2, 'Bild', f['bild'])


if __name__ == '__main__':
    main()
