"""Tieflader mit Tank. Vorlage: street(), fährt nach rechts"""
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
from gelaende import *

T = modell('tieflader', 'Räder eigene Stücke, Schrift gebacken')
T.kaefig, T.strahl, T.ao_weite = 0.04, 0.12, 0.8


def wagen(b):
    b.kasten(-9, -1.1, 15.6, 0.5, 0, 2.3, TINTE, 'metall', 0.04, 'rahmen')
    drehkoerper(b, [(0.7, 0), (1.0, 0.22), (1.0, 11.28), (0.7, 11.5)], -9, -2.1, 0, CREME, 'lack', 28, 'x')
    for x, w, f in ((-6.6, 1.6, ORANGE), (-1.2, 1.6, ORANGE), (-3.6, 0.12, 'stahl3'), (-8.4, 0.12, 'stahl3'), (1.4, 0.12, 'stahl3')):
        drehkoerper(b, [(0.98, 0), (1.02, 0), (1.02, w), (0.98, w)], x, -2.1, 0, f, 'lack', 28, 'x', False, False, 'band')
    for x in (-7.2, -4.2, -0.6):
        b.kasten(x, -1.6, 0.5, 0.6, 0, 1.9, 'stahl2', 'metall', 0.03, 'sattel')
    b.zug([(3, -0.6), (3, -3), (5.5, -3), (6.3, -1.9), (6.6, -1.7), (6.6, -0.6)], 0, 2.3, ORANGE, 'lack', 0.08, 'fahrerhaus')
    b.zug([(4.6, -1.75), (4.6, -2.7), (5.45, -2.7), (6.05, -1.85), (6.05, -1.75)], 0, 2.36, 'see5', 'kunststoff', 0, 'scheibe')
    b.kasten(3.3, -2.7, 0.9, 0.95, 0, 2.34, 'see5', 'kunststoff', 0.02, 'fenster')
    b.kasten(6.45, -1.1, 0.25, 0.45, 0, 2.3, 'stahl3', 'metall', 0.03, 'stossstange')
    for t in (-0.8, 0.8):
        b.kasten(6.5, -1.5, 0.14, 0.26, t, 0.3, 'gold5', 'kunststoff', 0.02, 'scheinwerfer')
    b.strang([(2.8, -1, 0.9), (2.8, -3.0, 0.9)], 0.16, 'stahl4', 'metall', 8)
    b.text('O2', -2.35, -2.1, 0.55, TINTE, -1.0)


def raeder(b):
    for x in (-7.4, -5, 1, 5):
        for t in (-0.95, 0.95):
            b.scheibe(x, -0.65, 0.65, t, 0.42, TINTE, 'gummi', 24, 0.05)
            b.scheibe(x, -0.65, 0.34, t, 0.46, 'stahl4', 'metall', 16, 0.02)


teil(T, 'wagen', wagen)
teil(T, 'raeder', raeder)
T.fertig()
