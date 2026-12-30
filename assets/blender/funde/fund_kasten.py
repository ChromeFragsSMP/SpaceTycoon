"""Briefkasten. Vorlage: drawFind(), Form kasten"""
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
from gelaende import *

T = modell('fund_kasten', 'Schlitz mit Klappe und Zeichen')
T.ao_weite = 0.6


def stueck(b):
    b.kasten(-0.08, 0.2, 0.16, 0.7, 0, 0.16, 'schiefer', 'metall', 0.02, 'fuss')
    b.kasten(-0.24, 0.87, 0.48, 0.08, 0, 0.4, 'schiefer', 'metall', 0.02, 'platte')
    b.dazu(quader('kasten', (-0.6, 0.6), (-0.34, 0.34), (-0.3, 0.75), stoff(GOLD), 0.12, 5 if b.fein else 3))
    b.kasten(-0.46, -0.54, 0.92, 0.21, -0.34, 0.05, tint(GOLD, 0.12), 'lack', 0.02, 'klappe')
    b.kasten(-0.42, -0.5, 0.84, 0.13, -0.36, 0.05, TINTE, 'metall', 0.01, 'schlitz')
    b.zug([(-0.25, -0.12), (0.25, -0.12), (0, 0.12)], -0.35, 0.05, TINTE, 'lack', 0.01, 'zeichen')
    b.scheibe(0.44, 0.1, 0.045, -0.35, 0.04, 'stahl4', 'metall', 12)
    if b.fein:
        b.kasten(-0.5, 0.18, 1.0, 0.012, -0.341, 0.02, tint(GOLD, -0.35), 'lack', 0, 'fuge')
        b.nieten([(x, y) for x in (-0.5, 0.5) for y in (-0.64, 0.24)], -0.34, 'gold2', 0.025)


teil(T, 'kasten', stueck)
T.fertig()
