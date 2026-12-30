"""Triebwerk Mistral. Vorlage: 4 x 3 Zellen, eine weite Vakuumglocke, zwei goldene Kugeltanks"""
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
from muster import *

T = Teil('mistral', 'Kühlröhrchen gebacken, Spannringe und sechs Streben als Geometrie')
schubring(T, 0.36)


def block(fein):
    p = [(z(0.6), z(2.24)), (z(0.8), z(2.24)), (z(0.8), z(2.68))]
    o = [fasen(drehteil('block', p, 64 if fein else 24, stoff('schiefer', 'metall'), unten=stoff('schiefer', 'metall')), 0.03, 3 if fein else 2)]
    for i in range(6):
        a = TAU * (i + 0.5) / 6
        c, s = math.sin(a), -math.cos(a)
        o.append(rohr('strebe', [(z(0.7) * c, z(0.7) * s, z(2.3)), (z(1.6) * c, z(1.6) * s, z(2.68))], 0.025, stoff(STAHL, 'metall'), 16 if fein else 8))
    return o


def kugeln(fein):
    r, n = z(0.3), 9
    p = [(r * math.sin(math.pi * (i + 0.6) / n), -r * math.cos(math.pi * (i + 0.6) / n)) for i in range(n)]
    p = p[:-1]
    o = []
    for x in (-1.05, 1.05):
        k = runden(drehteil('kugel', p, 32 if fein else 16, stoff(GOLD, 'metall'), unten=stoff(GOLD, 'metall'), oben=stoff(GOLD, 'metall')), 2 if fein else 1)
        o.append(bewege(k, (z(x), 0, z(2.28))))
        g = fasen(drehteil('gurt', [(r - 0.006, -0.02), (r + 0.006, -0.02), (r + 0.006, 0.02), (r - 0.006, 0.02)], 48 if fein else 24, stoff(DUNKEL, 'metall')), 0.004, 1)
        o.append(bewege(g, (z(x), 0, z(2.28))))
        o.append(rohr('zuleitung', [(z(x), 0, z(2.5)), (z(x), 0, z(2.7))], 0.03, stoff(STAHL, 'metall'), 16 if fein else 8))
    return o


T.stueck('block', block)
T.stueck('kugeln', kugeln)
T.stueck('glocke', lambda fein: glocke(fein, 0.8, 3.7, 2.4, GLOCKE, 6, 48))
T.fertig()
