"""Toaster. Vorlage: drawFind(), Form toaster"""
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
from gelaende import *

T = modell('fund_toaster', 'Zwei Scheiben, Hebel, Drehknopf')
T.ao_weite = 0.6


def stueck(b):
    o = quader('gehaeuse', (-0.85, 0.85), (-0.42, 0.42), (-0.7, 0.35), stoff('fels5', 'metall'), 0.18, 6 if b.fein else 3)
    b.dazu(o)
    b.kasten(0.45, -0.22, 0.42, 0.84, 0, 0.7, 'fels4', 'metall', 0.04, 'seite')
    for x, y, f in ((-0.55, -0.85, 'haut3'), (0.02, -0.75, 'haut2')):
        for t in (-0.0,):
            b.kasten(x, y, 0.4, 0.75, t - 0.12 if x < 0 else t + 0.12, 0.14, f, 'stoff', 0.05, 'brot')
            b.bild(x + 0.05, y + 0.06, 0.3, 0.5, (t - 0.12 if x < 0 else t + 0.12) - 0.07, tint(f, 0.25), 'stoff')
    for t in (-0.12, 0.12):
        b.kasten(-0.66, -0.362, 1.2, 0.03, t, 0.18, TINTE, 'metall', 0, 'schlitz')
    b.kasten(-0.87, 0.5, 1.74, 0.14, 0, 0.86, ORANGE, 'lack', 0.02, 'band')
    b.scheibe(0.62, 0.2, 0.1, -0.44, 0.1, TINTE, 'kunststoff', 16, 0.02)
    b.kasten(-0.5, 0.66, 0.2, 0.06, 0, 0.7, TINTE, 'gummi', 0, 'fuss')
    b.kasten(0.3, 0.66, 0.2, 0.06, 0, 0.7, TINTE, 'gummi', 0, 'fuss')
    b.kasten(0.84, -0.12, 0.1, 0.1, 0, 0.24, TINTE, 'kunststoff', 0.02, 'hebel')


teil(T, 'toaster', stueck)
T.fertig()
