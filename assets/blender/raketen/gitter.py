"""Gitterträger. Vorlage: 4 x 2 Zellen, zwei Stahlringe, drei Pfosten, gekreuzte Streben"""
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
from muster import *

T = Teil('gitter', 'Offenes Fachwerk aus vier Pfosten und acht Streben')
R, H, ST = z(2), z(2), stoff(STAHL, 'metall')


def ringe(fein):
    o = []
    for u, v in ((0, z(0.24)), (H - z(0.24), H)):
        o.append(fasen(drehteil('ring', [(R - 0.22, u), (R, u), (R, v), (R - 0.22, v)], 160 if fein else 48, ST, geschlossen=True), 0.014, 3 if fein else 2))
        if fein:
            o.append(nieten(lambda _: R, (u + v) / 2, 32, DUNKEL, 'metall', 0.016))
    return o


def fachwerk(fein):
    o, n, ort = [], 24 if fein else 10, lambda i, h, r=1.88: (z(r) * math.sin(TAU * i / 4), -z(r) * math.cos(TAU * i / 4), z(h))
    for i in range(4):
        o.append(rohr('pfosten', [ort(i, 0.2), ort(i, 1.8)], z(0.08), stoff(GLOCKE, 'metall'), n))
        a, b = (0.2, 1.8) if i % 2 else (1.8, 0.2)
        o.append(rohr('strebe', [ort(i, a), ort(i + 1, b)], z(0.065), ST, n))
        o.append(rohr('strebe', [ort(i, b, 1.76), ort(i + 1, a, 1.76)], z(0.065), stoff('schiefer', 'metall'), n))
        for h in (0.27, 1.73):
            k = quader('knoten', (-0.09, 0.09), (-z(1.98), -z(1.72)), (z(h) - 0.05, z(h) + 0.05), stoff(DUNKEL, 'metall'), 0.014, 3 if fein else 1)
            k.data.transform(Matrix.Rotation(TAU * i / 4, 4, 'Z'))
            o.append(k)
    return o


T.stueck('ringe', ringe)
T.stueck('fachwerk', fachwerk)
T.fertig()
