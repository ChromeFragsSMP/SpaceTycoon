"""Heizkörper. Vorlage: drawFind(), Form heizung"""
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
from gelaende import *

T = modell('fund_heizung', 'Sechs Rippen, Rohr und Ventil')
T.ao_weite = 0.6


def stueck(b):
    for i in range(6):
        x = -0.85 + i * 0.28
        b.dazu(quader('rippe', (x, x + 0.25), (-0.17, 0.17), (-0.65, 0.6), stoff('papier' if i % 2 else 'creme'), 0.1, 5 if b.fein else 3))
    for y in (-0.42, 0.46):
        b.strang([(-0.8, y, 0), (0.86, y, 0)], 0.14, CREME, 'lack', 10)
    b.strang([(0.8, 0.45, 0), (0.95, 0.45, 0), (0.95, 0.85, 0)], 0.09, 'fels4', 'metall', 10)
    b.scheibe(0.95, 0.4, 0.13, -0.12, 0.16, ORANGE, 'kunststoff', 20, 0.02)
    if b.fein:
        for i in range(8):
            a = TAU * i / 8
            b.kasten(0.95 + 0.115 * math.cos(a) - 0.012, 0.4 + 0.115 * math.sin(a) - 0.012, 0.024, 0.024, -0.2, 0.02, tint(ORANGE, -0.3), 'kunststoff', 0, 'riffel')
        b.kasten(0.94, 0.3, 0.02, 0.06, -0.205, 0.02, 'creme', 'kunststoff', 0, 'marke')
    for x in (-0.62, 0.5):
        b.kasten(x, 0.6, 0.1, 0.25, 0, 0.24, 'fels4', 'metall', 0.02, 'fuss')


teil(T, 'heizung', stueck)
T.fertig()
