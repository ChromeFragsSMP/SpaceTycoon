"""Satellit. Vorlage: 4 x 3 Zellen, im Traggestell ein goldener Würfel mit Linse, links und rechts gefaltete Solarflügel"""
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
from muster import *

T = Teil('sat', 'Folie zerknittert gebacken, Zellen der Solarflügel gebacken. Leer bleibt gestell.glb zurück')


def bus(fein):
    k, n = z(1.08), 3 if fein else 2
    o = [folie('kasten', (-z(1.1), z(1.1)), (-k, k), (z(0.5), z(2.5)), fein, schritt=0.075)]
    o.append(fasen(drehteil('sockel', [(z(0.8), z(0.26)), (z(0.8), z(0.52))], 64 if fein else 24, stoff(STAHL, 'metall')), 0.01, 1))
    o.append(huelle(drehteil('antenne', [(z(0.35), z(2.48)), (z(0.62), z(2.72))], 64 if fein else 28, stoff(CREME)), 0.012))
    for s in (-1, 1):
        o.append(scheiben('fassung', z(0.4), sorted((s * (k - 0.03), s * (k + 0.05))), stoff(TINTE, 'metall'), 64 if fein else 28, (0, z(1.5)), 0.01, n - 1))
        o.append(scheiben('linse', z(0.24), sorted((s * k, s * (k + 0.056))), stoff('petrol5', 'kunststoff'), 48 if fein else 24, (0, z(1.5)), 0.008, n - 1))
    return o


def fluegel(fein):
    """Drei gefaltete Tafeln je Seite, Zellen vorn und hinten sichtbar"""
    o, B = [], stoff('see3', 'kunststoff')
    for s in (-1, 1):
        a, b = sorted((s * z(1.12), s * z(1.74)))
        for y in (-0.1, 0, 0.1):
            o.append(quader('tafel', (a, b), (y - 0.028, y + 0.028), (z(0.4), z(2.58)), B, 0.006, 2 if fein else 1))
        for h in (0.8, 2.2):
            c, d = sorted((s * z(1.06), s * z(1.2)))
            o.append(quader('scharnier', (c, d), (-0.14, 0.14), (z(h) - 0.03, z(h) + 0.03), stoff(DUNKEL, 'metall'), 0.008, 2 if fein else 1))
        if fein:
            for v in (-1, 1):
                y0, y1 = sorted((v * 0.127, v * 0.13))
                for i in range(1, 6):
                    o.append(quader('leiter', (a + 0.01, b - 0.01), (y0, y1), (z(2.58 - i * 0.37) - 0.008, z(2.58 - i * 0.37) + 0.008), stoff('see5', 'metall'), 0.001, 1))
                o.append(quader('leiter', ((a + b) / 2 - 0.008, (a + b) / 2 + 0.008), (y0, y1), (z(0.42), z(2.56)), stoff('see5', 'metall'), 0.001, 1))
    return o


T.stueck('gestell', lambda fein: gestell(fein, 4, 3))
T.stueck('bus', bus)
T.stueck('fluegel', fluegel)
T.fertig()
