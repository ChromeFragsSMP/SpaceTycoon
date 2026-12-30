"""Dienstbus. Vorlage: street(), fährt nach links gezeichnet, Bug rechts"""
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
from gelaende import *

T = modell('dienstbus', 'Fenster, Räder und Lampen als Geometrie')
T.kaefig, T.strahl, T.ao_weite = 0.04, 0.12, 0.8


def wagen(b):
    b.zug([(-4, -0.5), (-4, -2.4), (-3.8, -2.6), (4.0, -2.6), (4.25, -2.4), (4.4, -1.4), (4.4, -0.5)], 0, 2.1, GOLD, 'lack', 0.08, 'aufbau')
    for i in range(4):
        b.kasten(-3 + i * 1.44, -2.3, 1.28, 0.8, 0, 2.15, 'see5', 'kunststoff', 0.02, 'fenster')
    b.zug([(3, -1.4), (3, -2.3), (4.0, -2.3), (4.18, -1.4)], 0, 2.15, 'see5', 'kunststoff', 0, 'tuerfenster')
    b.zug([(4.05, -1.5), (4.0, -2.3), (4.24, -2.3), (4.4, -1.5)], 0, 1.8, 'see5', 'kunststoff', 0, 'frontscheibe')
    b.kasten(-4.02, -1.25, 8.4, 0.16, 0, 2.13, CREME, 'lack', 0.01, 'zierstreifen')
    b.kasten(-4.06, -0.7, 8.5, 0.24, 0, 2.16, TINTE, 'gummi', 0.02, 'schweller')
    for t in (-0.75, 0.75):
        b.kasten(4.36, -1.1, 0.1, 0.25, t, 0.32, 'gold5', 'kunststoff', 0.02, 'scheinwerfer')
        b.kasten(-4.06, -1.1, 0.1, 0.25, t, 0.25, ORANGE, 'kunststoff', 0.02, 'ruecklicht')
    b.kasten(-2.5, -2.7, 1.6, 0.14, 0, 1.2, 'stahl4', 'metall', 0.03, 'lueftung')


def raeder(b):
    for x in (-2.4, 2.6):
        for t in (-0.88, 0.88):
            b.scheibe(x, -0.62, 0.62, t, 0.4, TINTE, 'gummi', 24, 0.05)
            b.scheibe(x, -0.62, 0.32, t, 0.45, 'stahl4', 'metall', 16, 0.02)


teil(T, 'wagen', wagen)
teil(T, 'raeder', raeder)
T.fertig()
