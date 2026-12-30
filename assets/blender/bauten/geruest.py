"""Baugerüst. Vorlage: goldenes Stangengerüst über dem ganzen Feld, davor eine Tafel mit Fortschrittsbalken"""
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
from bauwerk import *

T = Teil('geruest', 'Balken als eigener Knoten mit Drehpunkt links: Breite 1 entspricht fertig', BILD)
V, R = -1.32, 1.2


def stangen(b):
    G = 'gold3'
    for t in (V, R):
        for x in (0.6, 3.5, 6.5, 9.4):
            b.strang([(x, 8, t), (x, 0.8, t)], 0.13, G, 'lack', 8)
            b.kasten(x - 0.2, 7.88, 0.4, 0.12, t, 0.2, 'schiefer', 'metall', 0, 'fussplatte')
        for y in (1, 3.2, 5.4):
            b.strang([(0.5, y, t), (9.5, y, t)], 0.13, G, 'lack', 8)
        d = 0.05 if t < 0 else -0.05
        for p in ((0.6, 8, 3.5, 5.4), (3.5, 5.4, 6.5, 8), (6.5, 8, 9.4, 5.4)):
            b.strang([(p[0], p[1], t + d), (p[2], p[3], t + d)], 0.13, G, 'lack', 8)
        if b.fein:
            for x in (0.6, 3.5, 6.5, 9.4):
                for y in (1, 3.2, 5.4):
                    b.kasten(x - 0.11, y - 0.11, 0.22, 0.22, t, 0.09, STAHL, 'metall', 0.01, 'kupplung')
    for x in (0.6, 9.4):
        for y in (1, 3.2, 5.4):
            b.strang([(x, y, V), (x, y, R)], 0.13, G, 'lack', 8)


def tafel_(b):
    b.kasten(2.4, 3.1, 5.2, 1, V - 0.1, 0.08, TINTE, 'metall', 0.02, 'tafel')
    b.kasten(2.55, 3.25, 4.9, 0.7, V - 0.142, 0.012, 'stahl1', 'kunststoff', 0, 'grund')
    b.nieten([(x, y) for x in (2.48, 7.52) for y in (3.3, 3.9)], V - 0.14, STAHL, 0.014)


bau(T, 'stangen', stangen, '')
bau(T, 'tafel', tafel_, '')
bau(T, 'balken', lambda b: b.kasten(2.55, 3.25, 4.9, 0.7, V - 0.155, 0.02, 'gold3', 'kunststoff', 0, 'balken'), 'balken', (-1.225, V - 0.155, 2.2))
T.fertig()
