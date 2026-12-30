"""Leitwerk. Vorlage: Trapez 3 x 4 Zellen, rot, helle Vorderkante, cremefarbenes Ruder mit Fuge"""
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
from muster import *

T = Teil('leitwerk', 'Eine Hälfte gebaut, gespiegelt. Ruder mit echter Fuge')
flossenblatt(T, [(0, 2.8, 0.0, 'kante'), (0.12, 2.86, 0.45, 'kante'), (0.55, 3.2, 0.85, 'rot'), (1.8, 3.4, 1.0, 'rot'), (3.04, 3.58, 0.9, 'fuge'), (3.1, 3.62, 0.78, 'fuge'), (3.16, 3.66, 0.85, 'creme'), (3.9, 4.3, 0.4, 'creme'), (4, 4.4, 0.0, 'creme')], z(0.17), (0.35, 1.9, 0.3, 0.172, 9))


def beschlag(fein):
    """Schiene an der Wurzel und Ruderlager"""
    o = [quader('schiene', (0, 0.05), (-0.11, 0.11), (z(0.3), z(3.2)), stoff(STAHL, 'metall'), 0.014, 3 if fein else 2)]
    for s in (-1, 1):
        l = fasen(drehteil('lager', [(0.08, 0), (0.08, 0.035), (0.045, 0.045)], 32 if fein else 16, stoff(DUNKEL, 'metall'), oben=stoff(STAHL, 'metall'), unten=stoff(DUNKEL, 'metall')), 0.008, 2 if fein else 1)
        l.data.transform(Matrix.Translation((z(0.4), s * 0.065, z(0.8))) @ Matrix.Rotation(-s * math.pi / 2, 4, 'X'))
        o.append(l)
    return o


T.stueck('beschlag', beschlag)
T.fertig()
