"""Positionslicht am Ende der Orbitalstation. Vorlage: rote Scheibe, 36 cm, blinkt"""
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
from bauwerk import *

T = Teil('orbit_licht', 'Ganzes Modell leuchtet, das Spiel lässt es blinken', BILD)


def kugel(fein):
    n, m = 24 if fein else 9, stoff('rot3', 'kunststoff')
    a = [math.pi * i / n for i in range(n + 1)]
    p = [(0.18 * math.sin(q) if 0 < i < n else 0.18 * math.sin(math.pi / n) * 0.3, 0.18 - 0.18 * math.cos(q)) for i, q in enumerate(a)]
    return [drehteil('kugel', p, 48 if fein else 16, m, unten=m, oben=m)]


T.stueck('kugel', kugel)
T.fertig()
