"""Kernreaktor. Vorlage: dunkler Raum, grauer Kessel mit Sichtfenster und vier leuchtenden Stäben, zwei Kühlleitungen, Strahlenzeichen"""
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
from bauwerk import *

T = Teil('reaktor', 'Brennstäbe leuchten getrennt', BILD)


def kessel(b):
    b.turm(3, FL - 4.6, 4, 4.6, 0.05, GLOCKE, 'metall', 40, 0.03)
    b.ringe(3, 4, 0.05, [(FL - 4.8, 0.4, 'fels5', 'lack'), (FL - 0.5, 0.5, 'fels5', 'lack')], 40, 0.08)
    b.turm(2.75, FL - 4.8, 4.5, 0.36, 0.05, 'fels5', 'lack', 40, 0)
    b.kasten(3.7, FL - 3.8, 2.6, 2.6, -0.85, 0.34, 'schiefer', 'metall', 0.03, 'fensterrahmen')
    b.kasten(3.86, FL - 3.64, 2.28, 2.28, -1.022, 0.012, 'kohle', 'kunststoff', 0, 'fenstergrund')
    if b.fein:
        b.nieten([(x, y) for y in (FL - 3.72, FL - 1.28) for x in (3.9, 4.6, 5.4, 6.1)], -1.02, STAHL)
    for x, i, f in ((1.4, 3.1, 'see5'), (8.6, 6.9, ORANGE)):
        b.strang([(x, FL, 0.2), (x, 1.4, 0.2), (i, 1.4, 0.2), (i, FL - 4.7, 0.2)], 0.36, f, 'lack', 12)
        b.ringe(x - 0.18, 0.36, 0.2, [(y, 0.16, STAHL, 'metall') for y in (2.2, 5.2)], 14, 0.02)
        b.kasten(x - 0.3, FL - 0.24, 0.6, 0.24, 0.2, 0.3, 'schiefer', 'metall', 0.01, 'flansch')
    b.scheibe(8, FL - 0.95, 0.42, -0.45, 0.03, 'gold3', 'lack', 28, 0.004)
    b.strang([(8, FL - 0.55, -0.42), (8, FL, -0.42)], 0.1, STAHL, 'metall', 6)
    if b.fein:
        for i in range(3):
            a = -(i * TAU / 3)
            p = [(8, FL - 0.95)] + [(8 + 0.34 * math.cos(a + d), FL - 0.95 - 0.34 * math.sin(a + d)) for d in (-0.5, -0.25, 0, 0.25, 0.5)]
            b.zug(p, -0.468, 0.006, TINTE)


def staebe(b):
    for i in range(4):
        b.strang([(4.11 + i * 0.57, FL - 3.5, -1.03), (4.11 + i * 0.57, FL - 1.5, -1.03)], 0.32, 'petrol5', 'kunststoff', 12)


raum(T, 'fels2', 'see6')
bau(T, 'kessel', kessel, '')
bau(T, 'staebe', staebe, 'licht')
T.fertig()
