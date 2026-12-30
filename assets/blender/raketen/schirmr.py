"""Seitenfallschirm. Vorlage: 1 x 2 Zellen, stehende Trommel mit roter Kappe an einem Halter"""
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
from muster import *

T = Teil('schirmr', 'Trommel mit Klappdeckel, Spannband und Halter')
r, D = z(0.4), stoff(DUNKEL, 'metall')


def trommel(fein):
    s, C, O = 96 if fein else 32, stoff(CREME), stoff(ORANGE)
    p = [(r - 0.03, z(0.25)), (r, z(0.31)), (r, z(1.6)), (r + 0.004, z(1.62), O), (r - 0.004, z(1.68)), (z(0.2), z(2))]
    o = [fasen(drehteil('trommel', p, s, C, unten=D, oben=O), 0.012, 3 if fein else 2)]
    o.append(fasen(drehteil('spannband', [(r - 0.004, z(0.79)), (r + 0.008, z(0.79)), (r + 0.008, z(1.05)), (r - 0.004, z(1.05))], s, O), 0.004, 1))
    if fein:
        o += [nieten(lambda _: r, z(q), 14, mische(CREME, DUNKEL, 0.5), gross=0.01) for q in (0.45, 1.45)]
    return [bewege(q, (z(0.52), 0, 0)) for q in o]


def halter(fein):
    n = 3 if fein else 2
    return [quader('schiene', (0, z(0.16)), (-0.09, 0.09), (z(0.5), z(1.4)), D, 0.014, n)] + [quader('arm', (z(0.1), z(0.3)), (-0.05, 0.05), (z(h) - 0.03, z(h) + 0.03), D, 0.01, n) for h in (0.65, 1.25)]


T.stueck('trommel', trommel)
T.stueck('halter', halter)
T.fertig()
