"""Basis-Bausatz. Vorlage: 4 x 5 Zellen, hell, rotes Band BASIS, Schleuse mit dunkler Tür, vier Klammern links"""
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
from muster import *

T = Teil('basis', 'Schleuse und Klammern als Geometrie. Leer: basis_leer.glb')
r = lambda _: z(2) - 0.014


def schleuse(fein):
    """Vorbau mit schräger Schürze, Tür und Schwelle, vorn und hinten"""
    o, n = [], 3 if fein else 1
    for s in (0, 180):
        t = [prisma('schuerze', [(z(x - 1.88), z(h)) for x, h in ((0.8, 2.4), (2.95, 2.4), (2.6, 3.85), (1.1, 3.85))], (-r(0) - 0.045, -r(0) + 0.4), stoff('fels5'), 0.018, n)]
        t.append(quader('tuer', (-z(0.28), z(0.28)), (-r(0) - 0.06, -r(0) + 0.05), (z(2.4), z(3.2)), stoff(TINTE, 'metall'), 0.012, n))
        t.append(quader('schwelle', (-z(1.1), z(1.1)), (-r(0) - 0.06, -r(0) + 0.42), (z(2.28), z(2.4)), stoff(TINTE, 'metall'), 0.01, n))
        t.append(rohr('griff', [(0.07, -r(0) - 0.05, z(2.68)), (0.07, -r(0) - 0.085, z(2.68)), (0.07, -r(0) - 0.085, z(2.94)), (0.07, -r(0) - 0.05, z(2.94))], 0.01, stoff(STAHL, 'metall'), 16 if fein else 6))
        for q in t:
            anwenden(q)
            q.data.transform(Matrix.Rotation(math.radians(s), 4, 'Z'))
        o += t
    return o


def klammern(fein):
    o = []
    for s in (winkel(0.33, 4), -winkel(0.33, 4)):
        for v in (0, 180):
            for i in range(4):
                o.append(wickle(quader('klammer', (-0.075, 0.075), (-0.04, 0.02), (z(4.1 - i * 0.6), z(4.4 - i * 0.6)), stoff('schiefer', 'metall'), 0.012, 3 if fein else 1), r, s + v))
    return o


def rumpf_(fein):
    o = rumpf(fein, 4, 0, 5, 'stahl5', (1.1, 1.8, 3.4), [(1.1, 1.8, ORANGE)], kopf=(0.3, STAHL, 'metall'), fuss=(0.3, STAHL, 'metall'), stoesse=6)
    if fein:
        o += [schild(lambda _: r(0) + 0.0015, 'BASIS', 1.43, 0.5, CREME, 1.9, 4, seite=s) for s in (0, 180)]
    return o


T.stueck('rumpf', rumpf_)
T.stueck('schleuse', schleuse)
T.stueck('klammern', klammern)
T.fertig()
