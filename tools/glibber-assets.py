# Glibber: ChatGPT-Bilder aus design/glibber/gl-<name>.png in Spielbilder umwandeln.
# Freigestellte Motive werden auf ihren sichtbaren Inhalt zugeschnitten und als WebP mit Alphakanal gespeichert,
# die Bodenkachel als WebP ohne Alpha. Danach wird public/spiele/glibber/bilder.js neu geschrieben:
# nur eingetragene Bilder lädt das Spiel, alles andere zeichnet es weiter selbst.
#   python3 tools/glibber-assets.py
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / 'design' / 'glibber'
DST = ROOT / 'public' / 'spiele' / 'glibber' / 'img'
NAMEN = {  # Name im Spiel -> Höhe in Pixeln (Glibber wird im Spiel umgefärbt: nicht zu groß, sonst dauert das Laden)
    'glibber': 280, 'boden': 512, 'blume': 160, 'pilz': 180, 'stein': 180, 'busch': 220,
    'baum': 340, 'haus': 300, 'wolke': 240, 'kristall': 160,
}
DST.mkdir(parents=True, exist_ok=True)
fertig = {}
for name, hoehe in NAMEN.items():
    q = SRC / f'gl-{name}.png'
    if not q.exists():
        continue
    im = Image.open(q)
    if name == 'boden':
        im = im.convert('RGB').resize((hoehe, hoehe), Image.LANCZOS)
        im.save(DST / f'{name}.webp', 'WEBP', quality=82, method=6)
    else:
        im = im.convert('RGBA')
        box = im.getchannel('A').point(lambda a: 255 if a > 8 else 0).getbbox()
        if box:
            im = im.crop(box)
        b = max(1, round(im.width * hoehe / im.height))
        im.resize((b, hoehe), Image.LANCZOS).save(DST / f'{name}.webp', 'WEBP', quality=88, method=6)
    fertig[name] = f'{name}.webp'
    print('ok', name)

zeilen = ',\n'.join(f"  '{n}': '{d}'" for n, d in fertig.items())
(ROOT / 'public' / 'spiele' / 'glibber' / 'bilder.js').write_text(
    "// Fertige Bilder von ChatGPT (werden von tools/glibber-assets.py eingetragen).\n"
    "// Name -> Datei in glibber/img/. Fehlt ein Eintrag, zeichnet das Spiel den Platzhalter selbst.\n"
    "// Mögliche Namen: " + ', '.join(NAMEN) + "\n"
    "export const BILDER = {" + ("\n" + zeilen + "\n" if zeilen else "") + "};\n", encoding='utf-8')
print(len(fertig), 'Bilder eingetragen')
