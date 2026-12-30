"""Trennring M. Vorlage: 4 x 1 Zellen, Schiefer mit Warnband"""
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
from muster import *

T = Teil('dm', 'Warnband gebacken, acht Sprengbolzen als Geometrie')
R, H, S = z(2), z(1), stoff('schiefer', 'metall')
a, b = z(0.26), z(0.74)


def ring(fein):
    p = [(R * 0.3, 0.05), (R - 0.13, 0.05), (R - 0.1, 0), (R, 0), (R, a), (R - 0.012, a, stoff(GOLD)), (R - 0.012, b), (R, b, S), (R, H), (R - 0.1, H), (R - 0.13, H - 0.05), (R * 0.3, H - 0.05)]
    o = [fasen(drehteil('ring', p, 160 if fein else 48, S, unten=S, oben=S), 0.01, 3 if fein else 1)]
    if fein:
        n, U, h = 20, TAU * R, b - a
        s = flaeche('streifen', [(0, a), (U / n / 2, a), (U / n / 2 + h, b), (h, b)], 0.002, stoff(TINTE))
        s.data.transform(Matrix.Translation((-U / 2 - h / 2, 0, 0)))
        o.append(wickle(reihe(s, n, (U / n, 0, 0)), lambda _: R - 0.012, 0, 2))
        o += [nieten(lambda _: R, q, 32, STAHL, 'metall', 0.014) for q in (a / 2, (H + b) / 2)]
    return o


def bolzen(fein):
    q = quader('bolzen', (-0.045, 0.045), (-R + 0.004, -R + 0.06), (0.03, H - 0.03), stoff(DUNKEL, 'metall'), 0.014, 3 if fein else 1)
    q.data.transform(Matrix.Rotation(TAU / 16, 4, 'Z'))
    return [kreis(q, 8)]


T.stueck('ring', ring)
T.stueck('bolzen', bolzen)
T.fertig()
