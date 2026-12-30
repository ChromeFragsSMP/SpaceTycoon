"""Kleinsatellit in der Umlaufbahn. Vorlage: Würfel in Goldfolie, zwei lange blaue Flügel, unten Radom mit Antenne, oben Lämpchen"""
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
from bauwerk import *

T = Teil('kleinsat', 'Folie zerknittert gebacken. Lämpchen als eigener Knoten', BILD)
M = 1.9  # Höhe der Würfelmitte über der Antennenspitze


def bus(fein):
    n = 3 if fein else 1
    o = [folie('wuerfel', (-0.6, 0.6), (-0.6, 0.6), (M - 0.75, M + 0.75), fein, schritt=0.12)]
    k = 14 if fein else 7
    c = stoff(CREME)
    o.append(drehteil('radom', [(0.65 * math.sin(math.pi / 2 * (i + 0.3) / k), M - 1 - 0.65 * math.cos(math.pi / 2 * (i + 0.3) / k)) for i in range(k)] + [(0.65, M - 1), (0.3, M - 0.97), (0.3, M - 0.74)], 64 if fein else 28, c, unten=c))
    o.append(rohr('antenne', [(0, 0, 0), (0, 0, M - 1.6)], 0.035, stoff(TINTE, 'metall'), 12 if fein else 6))
    for s in (-1, 1):
        o.append(rohr('achse', [(s * 0.55, 0, M), (s * 0.85, 0, M)], 0.08, stoff(STAHL, 'metall'), 20 if fein else 10))
        o.append(quader('platte', sorted((s * 0.59, s * 0.625)), (-0.25, 0.25), (M - 0.25, M + 0.25), stoff(DUNKEL, 'metall'), 0.01, n))
    return o


def fluegel(fein):
    o, Z, L = [], stoff('see3', 'kunststoff'), stoff('see5', 'metall')
    for s in (-1, 1):
        a, b = sorted((s * 0.8, s * 3.9))
        o.append(quader('fluegel', (a, b), (-0.035, 0.035), (M - 0.55, M + 0.55), Z, 0.008 if fein else 0, 2))
        if fein:
            for v in (-0.036, 0.036):
                for i in range(6):
                    o.append(quader('leiter', (a + i * 0.52, a + i * 0.52 + 0.05), (v - 0.003, v + 0.003), (M - 0.54, M + 0.54), L))
                for h in (-0.18, 0.18):
                    o.append(quader('leiter', (a + 0.01, b - 0.01), (v - 0.003, v + 0.003), (M + h - 0.008, M + h + 0.008), L))
    return o


def lampe(fein):
    m, k = stoff('moos4', 'kunststoff'), 12 if fein else 6
    return [drehteil('lampe', [(0.12 * math.sin(math.pi * (i + 0.6) / k), M + 0.9 - 0.12 * math.cos(math.pi * (i + 0.6) / k)) for i in range(k)], 24 if fein else 12, m, unten=m, oben=m)]


T.stueck('bus', bus, 'kleinsat_bus')
T.stueck('fluegel', fluegel, 'kleinsat_bus')
T.stueck('sockel', lambda fein: [drehteil('sockel', [(0.1, M + 0.74), (0.08, M + 0.84)], 24 if fein else 12, stoff(TINTE, 'metall'), oben=stoff(TINTE, 'metall'))], 'kleinsat_bus')
T.stueck('lampe', lampe, 'kleinsat_licht')
T.fertig()
