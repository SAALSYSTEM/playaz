#!/usr/bin/env python3
"""Hitzköpfe: Würfelklänge aus design/hitzkoepfe/sound/wuerfel.mp3 (Pixabay, „Dry Dices“ von freesound_community).

Aufruf: python3 tools/hitzkoepfe-klang.py   (ffmpeg, numpy, scipy)
- schneidet die drei Würfe einzeln und bringt sie auf die Lautheit der übrigen Geräusche
- baut aus den einzelnen Aufschlägen das Schütteln im Becher. Die Datei ist periodisch (Länge PERIODE), das Spiel kann sie an jeder Stelle nahtlos wiederholen.
"""
import subprocess
from fractions import Fraction
from pathlib import Path

import numpy as np
from scipy.ndimage import minimum_filter1d, uniform_filter1d
from scipy.signal import butter, lfilter, resample_poly, sosfilt

ROOT = Path(__file__).resolve().parent.parent
QUELLE, ZIEL = ROOT / 'design/hitzkoepfe/sound/wuerfel.mp3', ROOT / 'public/spiele/hitzkoepfe/sound'
SR, PERIODE, SCHLAEGE = 44100, 2.08, 20                                   # PERIODE steht auch in ton.js


def lies(datei):
    roh = subprocess.run(['ffmpeg', '-v', 'error', '-i', datei, '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    return np.frombuffer(roh, np.float32).astype(np.float64)


def fenster(x, a, b, ein=.003, aus=.05):
    s = x[int(a * SR):int(b * SR)].copy()
    n, m = int(ein * SR), int(aus * SR)
    s[:n] *= np.linspace(0, 1, n)
    s[-m:] *= np.linspace(1, 0, m) ** 2
    return s


def laut(s, t=.05):
    n = int(t * SR)
    c = np.cumsum(np.concatenate([[0], s ** 2]))
    return np.sqrt(((c[n:] - c[:-n]) / n).max())


def begrenze(s, db, decke=10 ** (-2 / 20)):
    """Auf Ziel-Lautheit heben und Spitzen mit kurzer Vorschau abfangen."""
    for _ in range(12):
        s = s * 10 ** (db / 20) / laut(s)
        n = int(.004 * SR)
        s = s * uniform_filter1d(minimum_filter1d(np.minimum(1, decke / np.maximum(abs(s), 1e-9)), n), n // 2)
    return np.clip(s, -decke, decke)


def tempo(s, f):
    q = Fraction(1 / f).limit_denominator(60)
    return resample_poly(s, q.numerator, q.denominator)


def schuetteln(stuecke, rng):
    n = int(PERIODE * SR)
    y, letzter = np.zeros(n), -1
    for i in range(SCHLAEGE):
        t = (i + rng.uniform(-.11, .11)) * PERIODE / SCHLAEGE
        k = rng.choice([j for j in range(len(stuecke)) if j != letzter])
        letzter = k
        hin = i % 2 == 0
        g, f = (1 if hin else .72) * rng.uniform(.8, 1.05), (.9 if hin else 1.08) * rng.uniform(.95, 1.06)
        for dt, gg, ff in [(0, g, f)] + ([(rng.uniform(.028, .046), g * .34, f * 1.12)] if rng.random() < .6 else []):
            s = tempo(stuecke[k], ff) * gg
            y[(int((t + dt) * SR) + np.arange(len(s))) % n] += s            # Überhang läuft vorne wieder hinein
    y = np.concatenate([y, y, y])
    y = sosfilt(butter(2, 3800, 'low', fs=SR, output='sos'), y)             # Leder schluckt die Höhen
    w, a = 2 * np.pi * 650 / SR, 10 ** (5 / 40)
    al, c = np.sin(w) / 2.4, np.cos(w)                                      # leichter Bauch des Bechers
    y = lfilter(np.array([1 + al * a, -2 * c, 1 - al * a]) / (1 + al / a), np.array([1 + al / a, -2 * c, 1 - al / a]) / (1 + al / a), y)
    return y[n:2 * n]


def schreib(name, s, br):
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-c:a', 'libmp3lame', '-b:a', br, '-map_metadata', '-1', ZIEL / name], input=s.astype(np.float32).tobytes(), check=True)
    y = lies(ZIEL / name)
    print(f'{name:18s} {len(y) / SR:.2f} s  Spitze {20 * np.log10(abs(y).max()):.1f} dBFS  lauteste 50 ms {20 * np.log10(laut(y)):.1f} dB')


def main():
    ZIEL.mkdir(parents=True, exist_ok=True)
    x = lies(QUELLE)
    for i, (a, b, aus) in enumerate([(.18, .8, .05), (2.78, 3.19, .07), (4.92, 5.4, .05)], 1):
        schreib(f'wurf-{i}.mp3', begrenze(fenster(x, a, b, aus=aus), -14.5), '96k')
    stuecke = [fenster(x, t - .004, t + d, .002, .04) for t, d in [(.324, .095), (.424, .095), (.528, .12), (2.796, .11), (2.916, .11), (4.944, .08), (5.028, .072), (5.104, .11)]]
    y = begrenze(schuetteln([s / laut(s, .01) for s in stuecke], np.random.default_rng(7)), -17)
    schreib('schuetteln.mp3', np.concatenate([y, y[:int(.4 * SR)]]), '96k')


if __name__ == '__main__':
    main()
