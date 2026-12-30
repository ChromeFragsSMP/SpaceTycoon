"""Thermometer. Vorlage: 1 x 1 Zelle, cremefarbener Kasten an dunklem Halter, rote Säule"""
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
from muster import *

T = Teil('thermo', 'Skala und Säule auf beiden Seiten')
C, D = stoff(CREME), stoff(DUNKEL, 'metall')


def kasten(fein):
    s = 3 if fein else 2
    o = [quader('kasten', (z(0.2), z(0.8)), (-0.13, 0.13), (z(0.1), z(0.9)), C, 0.03, s), quader('halter', (0, z(0.22)), (-0.07, 0.07), (z(0.2), z(0.8)), D, 0.014, s)]
    for v in (-1, 1):
        a, b = sorted((v * 0.125, v * 0.142))
        o.append(quader('blende', (z(0.36), z(0.64)), (a, b), (z(0.16), z(0.84)), stoff('papier', 'kunststoff'), 0.006, s))
        o.append(quader('skala', (z(0.44), z(0.56)), tuple(sorted((v * 0.13, v * 0.15))), (z(0.34), z(0.8)), stoff('fels3', 'kunststoff'), 0.005, 1))
        o.append(quader('saeule', (z(0.46), z(0.54)), tuple(sorted((v * 0.14, v * 0.158))), (z(0.3), z(0.64)), stoff(ORANGE, 'kunststoff'), 0.005, 1))
        k = drehteil('kugel', [(0.062, 0), (0.06, 0.012), (0.04, 0.026)], 32 if fein else 16, stoff(ORANGE, 'kunststoff'), oben=stoff(ORANGE, 'kunststoff'))
        k.data.transform(Matrix.Translation((z(0.5), v * 0.14, z(0.3))) @ Matrix.Rotation(-v * math.pi / 2, 4, 'X'))
        o.append(k)
        if fein:
            for i in range(6):
                o.append(quader('strich', (z(0.38), z(0.43)), tuple(sorted((v * 0.13, v * 0.1445))), (z(0.42 + i * 0.07) - 0.003, z(0.42 + i * 0.07) + 0.003), stoff(DUNKEL, 'kunststoff')))
    if fein:
        for h in (0.28, 0.72):
            o.append(quader('schraube', (z(0.05), z(0.13)), (-0.076, 0.076), (z(h) - 0.018, z(h) + 0.018), stoff(STAHL, 'metall'), 0.006))
    return o


T.stueck('kasten', kasten)
T.fertig()
