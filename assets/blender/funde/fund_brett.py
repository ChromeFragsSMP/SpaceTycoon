"""Sprungbrett. Vorlage: drawFind(), Form brett"""
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
from gelaende import *

T = modell('fund_brett', 'Sockel, federndes Brett, Geländer')
T.ao_weite = 0.6


def stueck(b):
    b.kasten(-0.9, -0.1, 0.3, 0.95, 0, 0.6, 'schiefer', 'gummi', 0.03, 'sockel')
    b.kasten(-0.95, 0.8, 0.5, 0.08, 0, 0.75, 'stahl2', 'gummi', 0.02, 'platte')
    b.zug([(-0.95, -0.2), (0.95, -0.34), (0.95, -0.24), (-0.55, -0.06), (-0.95, -0.02)], 0, 0.5, 'petrol5', 'lack', 0.02, 'brett')
    if b.fein:
        for i in range(14):
            x = -0.5 + i * 0.1
            b.kasten(x, -0.243 - (x + 0.95) * 0.0737 + 0.036, 0.05, 0.012, 0, 0.44, tint('petrol5', -0.25), 'gummi', 0, 'rutschschutz')
    for t in (-0.24, 0.24):
        b.strang([(-0.85, -0.1, t), (-0.85, -0.75, t), (-0.3, -0.78, t), (-0.3, -0.24, t)], 0.07, 'fels4', 'metall', 8)
    for i in range(4):
        b.strang([(-0.93, 0.68 - i * 0.2, -0.2), (-0.93, 0.68 - i * 0.2, 0.2)], 0.05, 'fels4', 'metall', 6)


teil(T, 'brett', stueck)
T.fertig()
