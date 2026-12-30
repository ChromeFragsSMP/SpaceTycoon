"""Probenbox. Vorlage: 4 x 1 Zellen, grauer Ring, Deckel mit dreiarmigem Griff, Schild PROBEN"""
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
from muster import *

T = Teil('box', 'Deckel mit Griffkreuz als Geometrie, vorn und hinten gleich')
R = z(2)


def deckel(fein):
    o, n, ST, D = [], 2 if fein else 1, stoff('stahl5', 'metall'), stoff(TINTE, 'metall')
    for s in (0, 180):
        q = [fasen(drehteil('deckel', [(z(0.32), -0.05), (z(0.32), 0.02), (z(0.22), 0.028), (z(0.2), 0.012, stoff('schiefer', 'metall')), (z(0.1), 0.012)], 64 if fein else 28, ST, oben=stoff('schiefer', 'metall')), 0.005, n)]
        for i in range(3):
            a = quader('arm', (0, z(0.3)), (-0.016, 0.016), (0.02, 0.042), D, 0.006, n)
            a.data.transform(Matrix.Rotation(-TAU * i / 3, 4, 'Z'))
            q.append(a)
        q.append(fasen(drehteil('nabe', [(0.032, 0), (0.032, 0.05)], 24 if fein else 12, D, oben=D), 0.006, n))
        o += [aufsetzen(k, lambda _: R - 0.014, 0.5, s + winkel(1.2, 4)) for k in q]
    return o


T.stueck('ring', lambda fein: rumpf(fein, 4, 0, 1, 'stahl3', kopf=(0.12, STAHL, 'metall'), fuss=(0.12, STAHL, 'metall'), klasse='metall'))
T.stueck('deckel', deckel)
T.stueck('schild', lambda fein: [q for s in (0, 180) for q in tafel(fein, 4, 2.5, 0.3, 1.4, 0.4, CREME, (wort('PROBEN', 0.22, TINTE, 0, 0.48),), s)])
T.fertig()
