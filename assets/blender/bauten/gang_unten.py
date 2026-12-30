"""Durchgang unter Tage. Vorlage: Rahmen 1 breit und 2,9 hoch, innen dunkel, zwischen zwei Räumen"""
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
from bauwerk import *

T = Teil('gang_unten', 'Durchgehender Kasten durch beide Seitenwände, Türnischen links und rechts', BILD)
V, R = VORN - 0.03, 0.62


def rahmen(b):
    b.kasten(-0.5, 0, 1, 0.25, (V + R) / 2, R - V, 'fels4', 'lack', 0.02, 'sturz')
    b.kasten(-0.5, 2.7, 1, 0.2, (V + R) / 2, R - V, 'fels4', 'lack', 0.02, 'schwelle')
    b.kasten(-0.42, 0.24, 0.84, 2.48, (V + R) / 2 + 0.02, R - V - 0.04, 'stahl1', 'metall', 0, 'kern')
    for s in (-1, 1):
        for t in (V + 0.07, R - 0.07, -0.55):
            b.kasten(s * 0.46 - 0.04, 0.24, 0.08, 2.48, t, 0.12, 'fels4', 'lack', 0.01, 'zarge')
        b.kasten(s * 0.44 - 0.02, 0.3, 0.04, 2.36, 0.05, 0.9, 'stahl2', 'metall', 0.006, 'tuerblatt')
    if b.fein:
        for y in (0.12, 2.8):
            b.nieten([(-0.35, y), (0.35, y)], V, 'schiefer', 0.018)
        for i in range(6):
            b.kasten(-0.41, 0.5 + i * 0.4, 0.82, 0.03, V + 0.04, 0.01, 'stahl2', 'metall')


bau(T, 'rahmen', rahmen, ox=0, hy=2.9)
T.fertig()
