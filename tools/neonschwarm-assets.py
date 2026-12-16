#!/usr/bin/env python3
"""Neonschwarm: ChatGPT-Originale aus design/neonschwarm/ in Spielgrafiken umwandeln.

Aufruf: python3 tools/neonschwarm-assets.py   (braucht Pillow)
- Spielerschiff, die vier Aliens und der Boss: auf den Inhalt zugeschnitten, verkleinert, als WebP mit Alpha.
- Weltraum: auf 720 px Breite, darunter das Spiegelbild – so wird er beim Scrollen nahtlos.
- Kachel (720x720 WebP) und Teilen-Vorschau (1200x630 JPG) nach public/bilder/.
Erweiterung (Sektor 4–9): liest die Original-ZIP ChatGPT/Neonschwarm_Erweiterung.zip direkt (bleibt dort liegen):
6 neue Aliens + Mine/Teilerhälfte/Brutdrohne, 3 Bosse, 2 Hintergründe (schon nahtlos, daher ohne Spiegelbild).
Die Töne wurden einmalig mit ffmpeg geschnitten (siehe docs/NEONSCHWARM.md), die Originale liegen nicht im Repo.
"""
import io
import zipfile
from pathlib import Path

from PIL import Image, ImageOps

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / 'design' / 'neonschwarm'
OUT = ROOT / 'public' / 'spiele' / 'neonschwarm' / 'img'
BILDER = ROOT / 'public' / 'bilder'


def zuschnitt(im: Image.Image, rand: int = 6) -> Image.Image:
    a = im.getchannel('A').point(lambda v: 255 if v > 12 else 0)
    box = a.getbbox()
    if not box:
        return im
    l, t, r, b = box
    return im.crop((max(0, l - rand), max(0, t - rand), min(im.width, r + rand), min(im.height, b + rand)))


def sprite(src, ziel: str, max_seite: int) -> None:
    im = zuschnitt(Image.open(src).convert('RGBA'))
    im.thumbnail((max_seite, max_seite), Image.LANCZOS)
    im.save(OUT / f'{ziel}.webp', 'WEBP', quality=88, method=6)
    print(ziel, im.size)


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    sprite(SRC / 'player.png', 'schiff', 192)
    for name in ('cyan', 'magenta', 'green', 'red'):
        sprite(SRC / 'aliens' / f'{name}.png', name, 144)
    sprite(SRC / 'boss.png', 'boss', 560)

    weltraum = Image.open(SRC / 'space.png').convert('RGB')
    weltraum = weltraum.resize((720, round(weltraum.height * 720 / weltraum.width)), Image.LANCZOS)
    doppelt = Image.new('RGB', (720, weltraum.height * 2))
    doppelt.paste(weltraum, (0, 0))
    doppelt.paste(ImageOps.flip(weltraum), (0, weltraum.height))
    doppelt.save(OUT / 'weltraum.webp', 'WEBP', quality=80, method=6)
    print('weltraum', doppelt.size)

    BILDER.mkdir(parents=True, exist_ok=True)
    Image.open(SRC / 'tile.png').convert('RGB').resize((720, 720), Image.LANCZOS).save(BILDER / 'neonschwarm.webp', 'WEBP', quality=84, method=6)
    Image.open(SRC / 'social.png').convert('RGB').resize((1200, 630), Image.LANCZOS).save(BILDER / 'neonschwarm-og.jpg', 'JPEG', quality=86, optimize=True, progressive=True)
    print('kachel + teilen-vorschau')
    erweiterung()


def erweiterung() -> None:
    z = zipfile.ZipFile(ROOT / 'ChatGPT' / 'Neonschwarm_Erweiterung.zip')
    datei = lambda name: io.BytesIO(z.read('Neonschwarm_Erweiterung/' + name))
    for name, ziel, seite in [
        ('schildkaefer', 'schild', 144), ('teiler', 'teiler', 144), ('teiler-klein', 'teilchen', 72),
        ('minenleger', 'minen', 144), ('mine', 'mine', 64), ('phantom', 'phantom', 144),
        ('strahler', 'strahler', 144), ('brutmutter', 'brut', 144), ('brutdrohne', 'brutling', 72)
    ]:
        sprite(datei(f'aliens/{name}.png'), ziel, seite)
    for name, ziel in [('frostkoloss', 'boss-frost'), ('sonnenschlund', 'boss-sonne'), ('schwarmthron', 'boss-thron')]:
        sprite(datei(f'bosse/{name}.png'), ziel, 560)
    for name in ('eis', 'glut'):
        bg = Image.open(datei(f'hintergruende/{name}.png')).convert('RGB')
        bg = bg.resize((720, round(bg.height * 720 / bg.width)), Image.LANCZOS)
        bg.save(OUT / f'weltraum-{name}.webp', 'WEBP', quality=80, method=6)
        print('weltraum-' + name, bg.size)


if __name__ == '__main__':
    main()
