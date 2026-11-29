# Fischhafen: ChatGPT-Bilder aus design/fischhafen/fh-<name>.png in Spielbilder umwandeln.
# Freigestellte Motive werden auf ihren sichtbaren Inhalt zugeschnitten und als WebP mit Alphakanal gespeichert,
# die Hafenszene als WebP ohne Alpha. Danach wird public/spiele/fischhafen/bilder.js neu geschrieben:
# nur eingetragene Bilder lädt das Spiel, alles andere zeichnet es weiter selbst.
#   python3 tools/fischhafen-assets.py
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / 'design' / 'fischhafen'
DST = ROOT / 'public' / 'spiele' / 'fischhafen' / 'img'
NAMEN = {  # Name im Spiel -> Höhe in Pixeln (Bildschirm mal 2–3 für scharfe Handys)
    'hafen': 1600, 'pinguin': 300, 'pinguin-lauf': 300, 'pinguin-kurbel': 300, 'gast': 260, 'gast-winkt': 260,
    'fisch': 64, 'portion': 64, 'muenze': 96, 'winde': 260, 'winde-gross': 260, 'tisch': 220, 'tresen': 420,
    'feld-netz': 200, 'feld-band': 200,
}
DST.mkdir(parents=True, exist_ok=True)
fertig = {}
for name, hoehe in NAMEN.items():
    q = SRC / f'fh-{name}.png'
    if not q.exists():
        continue
    im = Image.open(q)
    if name == 'hafen':
        im = im.convert('RGB')
        b = round(im.width * hoehe / im.height)
        im.resize((b, hoehe), Image.LANCZOS).save(DST / f'{name}.webp', 'WEBP', quality=80, method=6)
    else:
        im = im.convert('RGBA')
        box = im.getchannel('A').point(lambda a: 255 if a > 8 else 0).getbbox()
        if box:
            im = im.crop(box)
        b = max(1, round(im.width * hoehe / im.height))
        im.resize((b, hoehe), Image.LANCZOS).save(DST / f'{name}.webp', 'WEBP', quality=86, method=6)
    fertig[name] = f'{name}.webp'
    print('ok', name)

zeilen = ',\n'.join(f"  '{n}': '{d}'" for n, d in fertig.items())
(ROOT / 'public' / 'spiele' / 'fischhafen' / 'bilder.js').write_text(
    "// Fertige Bilder von ChatGPT (werden von tools/fischhafen-assets.py eingetragen).\n"
    "// Name -> Datei in fischhafen/img/. Fehlt ein Eintrag, zeichnet das Spiel den Platzhalter selbst.\n"
    "// Mögliche Namen: " + ', '.join(NAMEN) + "\n"
    "export const BILDER = {" + ("\n" + zeilen + "\n" if zeilen else "") + "};\n", encoding='utf-8')
print(len(fertig), 'Bilder eingetragen')
