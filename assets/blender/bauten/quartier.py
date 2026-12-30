"""Wohnquartier. Vorlage: Raum in warmem Holzton, vier Kojen links und rechts, Leiter, Poster von einem Fenster"""
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
from bauwerk import *

T = Teil('quartier', 'Raum vorn offen. Vier Kojen, Leiter, Poster', BILD)


def einrichtung(b):
    for x in (0.8, 6):
        for y in (FL - 0.2, FL - 2.6):
            b.kasten(x, y - 0.9, 3.2, 0.9, 0.58, 1.02, 'haut2', 'lack', 0.02, 'koje')
            b.kasten(x + 0.1, y - 1.02, 3, 0.4, 0.56, 0.94, CREME, 'stoff', 0.03, 'matratze')
            b.kasten(x + 1, y - 1.08, 2.12, 0.5, 0.54, 0.99, TEAL if x < 3 else ORANGE, 'stoff', 0.03, 'decke')
            b.kasten(x + 0.16, y - 1.2, 0.7, 0.24, 0.6, 0.62, 'fels5', 'stoff', 0.03, 'kissen')
        for q in (x + 0.02, x + 3.04):
            for t in (0.1, 1.04):
                b.kasten(q, 2.9, 0.14, FL - 2.9, t, 0.07, 'haut1', 'lack', 0.008, 'pfosten')
    b.kasten(4.4, 1.6, 1.2, 1.5, HINTEN - 0.03, 0.05, CREME, 'lack', 0.006, 'poster')
    if b.fein:
        v = HINTEN - 0.057
        b.kasten(4.5, 1.7, 1, 1.3, v, 0.006, 'see5')
        b.scheibe(5.2, 2, 0.17, v - 0.004, 0.006, 'gold5')
        b.zug([(4.5, 3), (4.9, 2.4), (5.2, 2.75), (5.5, 2.5), (5.5, 3)], v - 0.004, 0.006, 'moos3')
    for x in (4.6, 5.4):
        b.strang([(x, FL, 0.5), (x, FL - 4, 0.5)], 0.1, 'fels5')
    for i in range(1, 6):
        b.strang([(4.6, FL - i * 0.62, 0.5), (5.4, FL - i * 0.62, 0.5)], 0.08, 'fels5', 'metall', 6)


raum(T, 'haut3')
bau(T, 'einrichtung', einrichtung, '')
T.fertig()
