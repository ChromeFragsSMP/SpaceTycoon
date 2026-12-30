"""Leitflosse. Vorlage: Trapez 2 x 3 Zellen, rot, helle Vorderkante, cremefarbener Rand unten"""
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
from muster import *

T = Teil('flosse', 'Eine Hälfte gebaut, gespiegelt. Starr, ohne Ruder')
flossenblatt(T, [(0, 2, 0.0, 'kante'), (0.1, 2.05, 0.45, 'kante'), (0.5, 2.36, 0.85, 'rot'), (1.5, 2.7, 1.0, 'rot'), (2.5, 2.98, 0.9, 'creme'), (2.92, 3.32, 0.4, 'creme'), (3, 3.4, 0.0, 'creme')], z(0.15), (0.3, 1.86, 0.36, 0.26, 5))
T.stueck('beschlag', lambda fein: [quader('schiene', (0, 0.045), (-0.1, 0.1), (z(0.25), z(2.4)), stoff(STAHL, 'metall'), 0.012, 3 if fein else 2)])
T.fertig()
