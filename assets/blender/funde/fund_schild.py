"""Wegweiser. Vorlage: drawFind(), Form schild"""
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
from gelaende import *

T = modell('fund_schild', 'Pfeiltafel mit zwei Schriftzeilen auf Holzpfahl')
T.ao_weite = 0.6


def stueck(b):
    b.strang([(0, -0.6, 0.06), (0, 0.95, 0.06)], 0.12, 'haut2', 'stoff', 10)
    b.zug([(-0.85, -0.7), (0.6, -0.7), (0.95, -0.4), (0.6, -0.1), (-0.85, -0.1)], -0.06, 0.1, CREME, 'lack', 0.02, 'tafel')
    for x1, y in ((0.45, -0.5), (0.2, -0.28)):
        b.strang([(-0.6, y, -0.11), (x1, y, -0.11)], 0.08, TINTE, 'lack', 6)
    b.nieten([(0, -0.62), (0, -0.18)], -0.11, 'fels4', 0.03)
    if b.fein:
        for y in (-0.55, -0.25):
            b.kasten(-0.84, y + 0.1, 1.4, 0.01, -0.111, 0.006, tint(CREME, -0.18), 'lack', 0, 'maserung')
    b.kasten(-0.12, 0.9, 0.24, 0.06, 0.06, 0.24, 'haut1', 'stoff', 0.02, 'fuss')


teil(T, 'schild', stueck)
T.fertig()
