#!/usr/bin/env python3
"""Schneemann-Werkstatt: ChatGPT-Bilder aus design/schneemann-werkstatt/ fürs Spiel aufbereiten.

Aufruf: python3 tools/schneemann-werkstatt-assets.py   (braucht Pillow)
Schreibt public/spiele/schneemann-werkstatt/img/*.webp + manifest.json sowie Kachel (720 x 720)
und Teilen-Vorschau (1200 x 630) nach public/bilder/.

Wichtig: Alle Teile werden mit DEMSELBEN Faktor verkleinert (FAKTOR), damit Hüte, Schals und Gesicht
weiter genau zu den Schneekugeln passen (ChatGPT hat alles auf Kugelbreiten 320/240/176 px abgestimmt).
Das Spiel rechnet mit diesem Faktor zurück (FAKTOR in game.js).
"""
import json
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / 'design' / 'schneemann-werkstatt'
OUT = ROOT / 'public' / 'spiele' / 'schneemann-werkstatt' / 'img'
BILDER = ROOT / 'public' / 'bilder'
FAKTOR = 0.75


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    manifest = {}
    for f in sorted((SRC / 'sprites').glob('*/*.png')):
        img = Image.open(f).convert('RGBA')
        w, h = round(img.width * FAKTOR), round(img.height * FAKTOR)
        img.resize((w, h), Image.LANCZOS).save(OUT / f'{f.stem}.webp', 'WEBP', quality=88, method=6)
        manifest[f.stem] = [img.width, img.height]
    bg = Image.open(SRC / 'dorfplatz.png').convert('RGB')
    bg.save(OUT / 'dorfplatz.webp', 'WEBP', quality=80, method=6)
    manifest['dorfplatz'] = [bg.width, bg.height]
    (OUT / 'manifest.json').write_text(json.dumps(manifest, separators=(',', ':')))

    BILDER.mkdir(parents=True, exist_ok=True)
    Image.open(SRC / 'kachel.png').convert('RGB').resize((720, 720), Image.LANCZOS) \
        .save(BILDER / 'schneemann-werkstatt.webp', 'WEBP', quality=84, method=6)
    # 3:2 -> 1200 x 630: auf 1200 Breite skalieren, oben wenig abschneiden (Zylinder bleibt ganz)
    so = Image.open(SRC / 'social.png').convert('RGB')
    so = so.resize((1200, round(so.height * 1200 / so.width)), Image.LANCZOS)
    top = 28
    so.crop((0, top, 1200, top + 630)).save(BILDER / 'schneemann-werkstatt-og.jpg', 'JPEG', quality=86, optimize=True, progressive=True)
    print(f'{len(manifest)} Bilder, Kachel und Teilen-Vorschau geschrieben')


if __name__ == '__main__':
    main()
