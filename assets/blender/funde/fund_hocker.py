"""Angelhocker mit Eisloch. Vorlage: drawFind(), Form hocker"""
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
from gelaende import *

T = modell('fund_hocker', 'Klapphocker, Angel mit Schnur, Eisloch')
T.ao_weite = 0.6


def stueck(b):
    b.kasten(-0.7, -0.25, 0.85, 0.2, 0, 0.62, ORANGE, 'stoff', 0.05, 'sitz')
    for t in (-0.24, 0.24):
        b.strang([(-0.6, -0.1, t), (-0.1, 0.7, t)], 0.09, 'fels4', 'metall', 8)
        b.strang([(0, -0.1, t), (-0.6, 0.7, t)], 0.09, 'fels4', 'metall', 8)
    for x in (-0.6, -0.1):
        b.strang([(x, 0.69, -0.28), (x, 0.69, 0.28)], 0.08, 'fels4', 'metall', 8)
    o = drehteil('eisloch', [(0.4, -0.05), (0.42, 0.02), (0.36, 0.05), (0.32, 0.02), (0.3, -0.03)], 48 if b.fein else 24, stoff('see6', 'kunststoff'), oben=stoff('see3', 'kunststoff'))
    o.data.transform(Matrix.Translation((0.6, 0, -0.72)) @ Matrix.Rotation(0.33, 4, 'X'))
    b.dazu(o)
    b.strang([(-0.12, -0.38, -0.1), (0.25, -0.67, -0.1), (0.6, -0.9, -0.1)], 0.055, TINTE, 'metall', 8)
    b.strang([(-0.2, -0.32, -0.1), (0.0, -0.47, -0.1)], 0.1, 'haut2', 'stoff', 10)
    b.strang([(0.6, -0.9, -0.1), (0.62, 0.7, -0.05)], 0.035, TINTE, 'metall', 5)
    b.kugel(0.618, 0.58, 0.07, -0.05, ORANGE, 'kunststoff', 12, 7)
    b.scheibe(0.02, -0.42, 0.07, -0.16, 0.08, 'stahl4', 'metall', 14, 0.01)


teil(T, 'hocker', stueck)
T.fertig()
