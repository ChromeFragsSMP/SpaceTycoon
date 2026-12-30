"""Andockstutzen der Orbitalstation. Vorlage: Stahlkasten 1,4 x 1,3 m rechts der Station"""
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
from bauwerk import *

T = Teil('orbit_stutzen', 'Runder Stutzen mit Fangtrichter, Ursprung unten in der Mitte', BILD)


def stutzen(fein):
    s, S, D = 96 if fein else 32, stoff('stahl3', 'metall'), stoff('schiefer', 'metall')
    p = [(0.5, 0, S), (0.62, 0.04), (0.65, 0.12), (0.65, 0.34), (0.56, 0.42), (0.56, 1.02), (0.65, 1.1), (0.65, 1.3), (0.62, 1.34)] + [(0.56, 1.4), (0.44, 1.4, D), (0.4, 1.2)]
    p = [(r, 1.4 - h, *m) for r, h, *m in p][::-1]
    p = [(p[i][0], p[i][1], D if i < 2 else S) for i in range(len(p))]
    o = [drehteil('stutzen', p, s, S, unten=D, oben=D)]
    if fein:
        for h in (0.2, 1.17):
            o.append(nieten(lambda _: 0.65, h, 20, 'stahl5', 'metall', 0.022))
    return legen(o, 1.4, 0.65)


def klauen(fein):
    o = []
    for i in range(4):
        q = quader('klaue', (-0.07, 0.07), (-0.47, -0.37), (0.004, 0.2), stoff(ORANGE), 0.02, 3 if fein else 1)
        o.append(bewege(q, dreh=math.pi / 4 + i * math.pi / 2))
    return legen(o, 1.4, 0.65)


T.stueck('stutzen', stutzen)
T.stueck('klauen', klauen)
T.fertig()
