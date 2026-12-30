"""Flutlicht. Vorlage: floodlight(): Mast 13 m, zwei Strahler"""
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
from gelaende import *

T = modell('flutlicht', 'Strahler leuchten getrennt')
T.kaefig, T.strahl = 0.04, 0.12


def mast(b):
    drehkoerper(b, [(0.24, 0), (0.17, 5), (0.13, 13)], 0, 0, 0, 'schiefer', 'metall', 12)
    b.kasten(-0.5, -0.25, 1, 0.25, 0, 1, 'fels4', 'gummi', 0.03, 'fuss')
    b.kasten(-1.3, -14.4, 2.6, 1.8, 0, 0.5, 'stahl2', 'metall', 0.06, 'kopf')
    for x in (-0.65, 0.65):
        drehkoerper(b, [(0.52, -0.05), (0.56, 0.1), (0.46, 0.1), (0.44, 0.0)], x, -13.5, -0.25, 'stahl3', 'metall', 20, 't', False, False, 'blende')
        b.scheibe(x, -13.5, 0.44, -0.26, 0.04, 'fels5', 'kunststoff')
    if b.fein:
        for i in range(8):
            b.kasten(-1.2, -14.3 + i * 0.2, 0.06, 0.1, -0.26, 0.04, 'stahl4', 'metall', 0.01, 'rippe')
            b.kasten(1.14, -14.3 + i * 0.2, 0.06, 0.1, -0.26, 0.04, 'stahl4', 'metall', 0.01, 'rippe')
    for i in range(20):
        b.strang([(-0.3, -1 - i * 0.58, 0), (0.3, -1 - i * 0.58, 0)], 0.05, 'stahl3', 'metall', 4)


def licht(b):
    for x in (-0.65, 0.65):
        b.scheibe(x, -13.5, 0.43, -0.3, 0.05, 'gold5', 'kunststoff')


teil(T, 'mast', mast)
teil(T, 'licht', licht, 'licht')
T.fertig()
