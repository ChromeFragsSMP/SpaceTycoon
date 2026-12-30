"""Gravuren am Pult. Vorlage: buildSigns() und Signs in js/ego/textures.js: dunkle Schilder, Schrift B612 in Creme, linksbündig, Höhe ein Achtel der Breite."""
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
from kabine import *

T = modell('pultschilder', 'Dreizehn Schilder, Schrift erhaben. Eigene Datei wegen der feinen Karte: 4000 Bildpunkte je Meter', 0.0008, 0.002)
GRUND, CR = stoff(TINTE, 'kunststoff'), stoff(CREME, 'kunststoff')
SCHILDER = [(t, -0.569, i, 0.09) for i, t in enumerate(('TREIBSTOFF', 'SCHUB', 'HITZE', 'LUFT'))] + [(t, 0.43, i, 0.066) for i, t in enumerate(('KONRAD', 'GELANDET', 'TRIEBWERK', 'LAST'))] + [(t, 0.6, i, 0.066) for i, t in enumerate(('ROUTE', 'LUFT', 'HITZE', 'TANK LEER'))] + [('STUFE', 0.53, None, 0.066)]


def schild_(text, x, i, w):
    m = pult(x, 0.393 if i is None else 0.254 + i * 0.032, 0.004)

    def f(fein):
        o = [setze(platte('schild', rechteck(0, 0, w, w / 8), 0, -0.0012, GRUND, fein, 0.0003, 0.0008), m)]
        if fein:
            t = schrift(text, 1, 0.1, CR, 'B612-Bold.ttf')  # steht aufrecht in xz, Dicke nach vorn
            t.data.transform(Matrix.Rotation(-math.pi / 2, 4, 'X'))
            c = [v.co for v in t.data.vertices]
            x0, x1, y0, y1 = min(v.x for v in c), max(v.x for v in c), min(v.y for v in c), max(v.y for v in c)
            hoch = 0.75 * 44 / 512 * w  # Versalhöhe der B612 im Schriftgrad der Vorlage
            k = hoch / (y1 - y0)
            quer = min(k, (w * 500 / 512) / (x1 - x0))
            t.data.transform(Matrix.Diagonal((quer, k, 0.004, 1)) @ T4((-x0, -(y0 + y1) / 2, 0)))
            o.append(setze(t, m @ T4((-w / 2 + 6 / 512 * w, 0, 0.0001))))
        return o
    return f


for n, s in enumerate(SCHILDER):
    T.stueck(f'schild{n}', schild_(*s))
T.fertig()
