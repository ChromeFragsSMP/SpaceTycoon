"""Helium-3-Sammler. Vorlage: rotes Kettenfahrzeug mit zwei hellen Tanks, Kabine und Schaufel, Aufschrift He3"""
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
from bauwerk import *

T = Teil('helium', 'Fährt als Ganzes hin und her', BILD)


def fahrwerk(b):
    for s in (-1, 1):
        t = s * 0.62
        n = 8 if b.fein else 4
        P = []
        for x, a0 in ((7.5, 0), (2.1, math.pi)):
            P += [(x + 0.6 * math.sin(a0 + math.pi * i / n), 7.3 - 0.6 * math.cos(a0 + math.pi * i / n)) for i in range(n + 1)]
        b.zug(P, t, 0.36, TINTE, 'gummi', 0.012, 'kette')
        for i in range(5):
            b.scheibe(2.2 + i * 1.3, 7.3, 0.42, t + s * 0.18, 0.05, GLOCKE, 'metall', 18, 0.006)
            b.scheibe(2.2 + i * 1.3, 7.3, 0.14, t + s * 0.21, 0.04, ORANGE, 'lack', 10)
        if b.fein:
            for i in range(26):
                x = 1.9 + i * 0.234
                for y in (6.68, 7.9):
                    b.kasten(x, y, 0.1, 0.04, t, 0.37, 'stahl2', 'gummi', 0.004, 'stollen')
    for x in (3, 5, 7):
        b.strang([(x, 7.2, -0.5), (x, 7.2, 0.5)], 0.3, 'schiefer', 'metall', 8)


def wagen(b):
    b.zug([(1.6, 6.6), (1.9, 4.6), (7.6, 4.6), (8.2, 6.6)], 0, 1.3, ORANGE, 'lack', 0.03, 'wanne')
    b.zug([(1.55, 6.62), (1.66, 6), (8.09, 6), (8.25, 6.62)], 0, 1.34, tint(ORANGE, -0.25), 'lack', 0.02, 'schuerze')
    b.kasten(5.8, 3.2, 1.8, 1.5, -0.05, 0.95, CREME, 'lack', 0.05, 'kabine')
    b.kasten(6.5, 3.5, 0.95, 0.8, -0.05, 0.99, 'petrol5', 'kunststoff', 0.01, 'scheibe')
    b.kasten(7.56, 3.5, 0.07, 0.8, -0.05, 0.75, 'petrol5', 'kunststoff', 0.004, 'scheibe')
    for x in (2.2, 3.7):
        for t in (-0.33, 0.33):
            b.turm(x, 2.8, 1.3, 1.9, t, 'stahl5', 'lack', 20, 0.02, None, 0.3)
            b.ringe(x, 1.3, t, [(4.3, 0.16, STAHL, 'metall')], 20)
    b.strang([(2.85, 2.85, -0.33), (2.85, 2.6, -0.33), (4.35, 2.6, -0.33), (4.35, 2.85, -0.33)], 0.12, STAHL, 'metall', 8)
    for h in (False, True):
        b.text('He3', 3.6, 5.3, 0.62, CREME, 0.65 if h else -0.65, hinten=h)
    b.nieten([(2.3 + i * 0.7, 5.85) for i in range(8)], -0.65, tint(ORANGE, -0.5))
    b.kasten(6, 5.0, 1.2, 0.7, -0.65, 0.02, tint(ORANGE, -0.18), 'metall', 0.004, 'gitter')
    if b.fein:
        for i in range(4):
            b.kasten(6.1, 5.1 + i * 0.14, 1, 0.06, -0.665, 0.01, TINTE, 'metall', 0.002)
    # Schaufel, vorn offen
    b.zug([(8.1, 6.1), (9.5, 6.9), (9.5, 7.9), (8.6, 7.9)], 0, 1.5, STAHL, 'metall', 0.02, 'schaufel')
    b.kasten(9.42, 7.05, 0.14, 0.8, 0, 1.4, 'schiefer', 'metall', 0, 'rachen')
    for i in range(6):
        b.kasten(9.4, 7.78, 0.24, 0.14, -0.62 + i * 0.248, 0.08, GLOCKE, 'metall', 0.004, 'zahn')
    b.strang([(7.9, 5.6, -0.4), (8.7, 6.4, -0.4)], 0.16, STAHL, 'metall', 8)


bau(T, 'fahrwerk', fahrwerk)
bau(T, 'wagen', wagen)
T.fertig()
