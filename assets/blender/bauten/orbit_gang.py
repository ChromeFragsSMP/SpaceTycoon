"""Stationsgang. Vorlage: Stahlkasten 0,6 x 1,2 m zwischen zwei Modulen"""
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
from bauwerk import *

T = Teil('orbit_gang', 'Faltenbalg zwischen zwei Modulen', BILD)


def balg(fein):
    S, n = stoff('stahl3', 'metall'), 6
    p = [(0.6, 0), (0.6, 0.06)]
    for i in range(n):
        h = 0.06 + 0.48 * (i + 0.5) / n
        p += [(0.55, h), (0.6, h + 0.04)] if fein else []
    p += [(0.6, 0.54), (0.6, 0.6)]
    return legen([drehteil('balg', p, 96 if fein else 32, S, unten=S, oben=S)], 0.6, 0.6)


T.stueck('balg', balg)
T.fertig()
