"""Startplatte. Vorlage: pad(): Betonplatte 72 x 1,7 m, Flammengraben, Warnstreifen, Halteklammern"""
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
from gelaende import *

T = modell('startplatte', 'Flammengraben als echte Vertiefung mit Keil')
V, H = -7, 7


def platte(b):
    for s in (-1, 1):
        x0, x1 = sorted((s * 4.6, s * 36))
        b.kasten(x0, 0, x1 - x0, 1.7, 0, H - V, 'stahl4', 'gummi', 0.06, 'platte')
        b.kasten(x0, 0, x1 - x0, 0.32, V - 0.05, 0.14, 'stahl5', 'gummi', 0.03, 'kante')
        if b.fein:
            for i in range(1, 6):
                b.kasten(s * i * 6.6 - 0.06 if i * 6.6 < 36 else s * 35, 0.32, 0.12, 1.38, V - 0.002, 0.03, tint('stahl4', -0.4), 'gummi', 0, 'fuge')
            for i in range(9):
                b.scheibe(s * (8.2 + i * 3.1), 1.1, 0.12, V, 0.03, 'stahl3', 'gummi')
        a = -9.26 if s < 0 else 4.74
        for i in range(6):
            b.zug([(a + 0.26 + i * 0.72, 0.36), (a + 0.62 + i * 0.72, 0.36), (a + 0.36 + i * 0.72, 0.9), (a + i * 0.72, 0.9)], V - 0.04, 0.09, TINTE if s < 0 or i else TINTE, 'lack', 0, 'streifen')
        b.kasten(s * 3.95 - 0.65, -0.14, 1.3, 0.5, -2, 1.4, STAHL, 'metall', 0.04, 'klammer')
        b.kasten(s * 3.95 - 0.65, -0.14, 1.3, 0.5, 2, 1.4, STAHL, 'metall', 0.04, 'klammer')


def graben(b):
    for s in (-1, 1):
        b.zug([(s * 4.6, 0.02), (s * 7.8, 5), (s * 6, 5), (s * 3.8, 0.02)], 0, H - V - 0.1, 'fels2', 'gummi', 0, 'wand')
    b.zug([(-3.8, 0.02), (3.8, 0.02), (6, 5), (-6, 5)], H - 1, 0.6, 'stahl1', 'gummi', 0, 'rueckwand')
    b.zug([(0, 1.6), (2.8, 5), (-2.8, 5)], 1, 9, 'fels2', 'gummi', 0.05, 'keil')
    for s in (-1, 1):
        for y in (2, 3.4):
            b.strang([(s * (3.9 + y * 0.42), y, V + 0.4), (s * (3.9 + y * 0.42), y, H - 1.4)], 0.26, 'stahl3', 'metall', 8)


teil(T, 'platte', platte)
teil(T, 'graben', graben)
T.fertig()
