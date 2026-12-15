#!/usr/bin/env python3
"""Neonschwarm: ChatGPT-Originale aus design/neonschwarm/ in Spielgrafiken umwandeln.

Aufruf: python3 tools/neonschwarm-assets.py   (braucht Pillow)
- Spielerschiff, die vier Aliens und der Boss: auf den Inhalt zugeschnitten, verkleinert, als WebP mit Alpha.
- Weltraum: auf 720 px Breite, darunter das Spiegelbild – so wird er beim Scrollen nahtlos.
- Kachel (720x720 WebP) und Teilen-Vorschau (1200x630 JPG) nach public/bilder/.
Die Töne wurden einmalig mit ffmpeg geschnitten (siehe docs/NEONSCHWARM.md), die Originale liegen nicht im Repo.
"""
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


def sprite(src: Path, ziel: str, max_seite: int) -> None:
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


if __name__ == '__main__':
    main()
