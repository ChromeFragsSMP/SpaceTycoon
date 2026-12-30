"""Kamera. Vorlage: 1 x 1 Zellen, dunkles Gehäuse am Halter, runder Kopf mit Linse, rotes Lämpchen"""
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
from muster import *

T = Teil('kamera', 'Kugelkopf mit Linse nach vorn und hinten, damit sie an beiden Raketenseiten zu sehen ist')
D, I = stoff(DUNKEL, 'metall'), stoff(TINTE, 'metall')


def gehaeuse(fein):
    n = 3 if fein else 2
    o = [quader('halter', (0, z(0.2)), (-0.08, 0.08), (z(0.3), z(0.7)), D, 0.014, n), quader('gehaeuse', (z(0.16), z(0.72)), (-0.14, 0.14), (z(0.14), z(0.86)), stoff('stahl2', 'kunststoff'), 0.025, n), quader('lampe', (z(0.26), z(0.5)), (-0.05, 0.05), (z(0.8), z(0.96)), stoff(ORANGE, 'kunststoff'), 0.012, n)]
    if fein:
        for s in (-1, 1):
            for i in range(4):
                a, b = sorted((s * 0.135, s * 0.142))
                o.append(quader('rille', (z(0.24), z(0.46)), (a, b), (z(0.3 + i * 0.1), z(0.35 + i * 0.1)), stoff(TINTE, 'kunststoff'), 0.002, 1))
    return o


def kopf(fein):
    r, n = z(0.24), 10
    k = drehteil('kugel', [(r * math.sin(math.pi * (i + 0.6) / n), -r * math.cos(math.pi * (i + 0.6) / n)) for i in range(n - 1)], 48 if fein else 32, I, unten=I, oben=I)
    o, ort = [bewege(k, (z(0.76), 0, z(0.5)))], (z(0.76), z(0.5))
    for s in (-1, 1):
        o.append(scheiben('fassung', z(0.19), sorted((s * 0.05, s * 0.125)), stoff('schiefer', 'metall'), 40, ort, 0.008, 3 if fein else 1))
        o.append(scheiben('linse', z(0.14), sorted((s * 0.1, s * 0.13)), stoff('petrol5', 'kunststoff'), 40, ort, 0.006, 2 if fein else 1))
    return o


T.stueck('gehaeuse', gehaeuse)
T.stueck('kopf', kopf)
T.fertig()
