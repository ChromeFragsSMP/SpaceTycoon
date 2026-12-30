"""Grillzange. Vorlage: drawFind(), Form zange"""
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
from gelaende import *

T = modell('fund_zange', 'Zwei Arme mit Gelenk, Griffe gummiert')
T.ao_weite = 0.6


def stueck(b):
    b.strang([(-0.75, 0.8, 0.05), (-0.1, -0.1, 0.05), (0.55, -0.85, 0.05)], 0.13, 'fels4', 'metall', 10)
    b.strang([(-0.2, 0.9, -0.05), (0.05, -0.02, -0.05), (0.75, -0.62, -0.05)], 0.13, 'fels5', 'metall', 10)
    b.strang([(-0.75, 0.8, 0.05), (-0.46, 0.4, 0.05)], 0.18, TINTE, 'gummi', 10)
    b.strang([(-0.2, 0.9, -0.05), (-0.09, 0.5, -0.05)], 0.18, TINTE, 'gummi', 10)
    b.kugel(0.62, -0.72, 0.2, 0, 'rost2', 'stoff', 16, 9)  # Bratgut
    b.strang([(0.5, -0.8, 0), (0.72, -0.62, 0)], 0.42, 'rost2', 'stoff', 14)
    for k in (-0.07, 0.03, 0.13):
        b.strang([(0.52 + k, -0.62 - 0.12, -0.19), (0.62 + k, -0.82 + 0.05, -0.19)], 0.035, 'rost1', 'stoff', 5)
    b.scheibe(-0.02, -0.06, 0.1, 0, 0.3, TINTE, 'metall', 16, 0.02)


teil(T, 'zange', stueck)
T.fertig()
