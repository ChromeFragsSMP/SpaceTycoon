"""Startturm. Vorlage: tower(). Das Spiel stapelt das Feld so oft, wie die Rakete hoch ist, und setzt Kopf, Aufzug und Arme an ihren Platz"""
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
from gelaende import *

T = modell('startturm', 'Feld 3,2 m hoch zum Stapeln. Arm ist 4 m lang und wird vom Spiel gestreckt')
T.kaefig, T.strahl = 0.05, 0.14
A, B = 0.21, 3.61  # Achsen der Pfosten, linke Kante des Turms bei 0


def feld(b):
    e_ = [(A, -1.7), (B, -1.7), (B, 1.7), (A, 1.7)]
    for x, t in e_:
        b.kasten(x - 0.21, -3.2, 0.42, 3.2, t, 0.42, ORANGE, 'lack', 0.03, 'pfosten')
    for (x0, t0), (x1, t1) in zip(e_, e_[1:] + e_[:1]):
        b.strang([(x0, 0, t0), (x1, -3.2, t1)], 0.2, 'rost3', 'metall', 6)
        b.strang([(x1, 0, t1), (x0, -3.2, t0)], 0.2, 'rost3', 'metall', 6)
    for t in (-1.7, 1.7):
        b.kasten(0, -3.2, 3.82, 0.3, t, 0.3, ORANGE, 'lack', 0.02, 'riegel')
    b.kasten(0.3, -3.1, 3.2, 0.1, 0, 3.1, 'schiefer', 'metall', 0, 'buehne')
    if b.fein:
        for x, t in e_[:2]:
            b.nieten([(x + dx, y) for dx in (-0.12, 0.12) for y in (-3.05, -2.75, -0.45, -0.15)], t - 0.21, 'rost2', 0.03)
    for s in (0.9, 1.5):  # Leiter
        b.strang([(s, 0, 1.3), (s, -3.2, 1.3)], 0.07, GOLD, 'metall', 5)
    for i in range(8):
        b.strang([(0.9, -0.2 - i * 0.4, 1.3), (1.5, -0.2 - i * 0.4, 1.3)], 0.05, GOLD, 'metall', 4)


def kopf(b):
    b.kasten(-0.6, -3.7, 5, 0.6, 0, 4.6, TINTE, 'metall', 0.04, 'plattform')
    b.strang([(1.91, -3.6, 0), (1.91, -9.2, 0)], 0.22, STAHL, 'metall', 8)
    b.strang([(1.91, -6.2, 0), (7, -5.4, 0)], 0.24, STAHL, 'metall', 8)
    for x in (-0.4, 1.9, 4.2):
        b.strang([(x, -3.6, -2.1), (x, -4.6, -2.1)], 0.07, GOLD, 'metall', 5)
    b.strang([(-0.4, -4.55, -2.1), (4.2, -4.55, -2.1)], 0.07, GOLD, 'metall', 5)


def aufzug(b):
    b.kasten(1.2, -2.6, 1.5, 2.2, -0.2, 1.5, GOLD, 'lack', 0.04, 'kabine')
    b.kasten(1.42, -2.3, 1.06, 0.8, -0.96, 0.04, 'see5', 'kunststoff', 0, 'fenster')
    if b.fein:
        b.kasten(1.93, -1.4, 0.04, 0.95, -0.96, 0.03, tint(GOLD, -0.4), 'lack', 0, 'fuge')


def arm(b):  # Drehpunkt (3,7 | -1,6)
    for y, t in ((-1.92, -0.3), (-1.92, 0.3), (-1.34, -0.3), (-1.34, 0.3)):
        b.kasten(3.7, y, 4, 0.12, t, 0.12, ORANGE if y > -1.5 else 'rot4', 'lack', 0.01, 'gurt')
    for t in (-0.3, 0.3):
        for i in range(5):
            b.strang([(3.7 + i * 0.8, -1.86 if i % 2 else -1.28, t), (4.5 + i * 0.8, -1.28 if i % 2 else -1.86, t)], 0.09, ORANGE, 'lack', 5)
    b.kasten(3.7, -1.3, 4, 0.04, 0, 0.6, 'schiefer', 'metall', 0, 'steg')


def raum(b):  # Weißer Raum am oberen Arm, rechte Kante im Drehpunkt (7,7 | -1,92)
    b.kasten(6.4, -3.3, 1.3, 1.7, 0, 1.5, CREME, 'lack', 0.05, 'raum')
    b.kasten(6.7, -2.9, 0.7, 0.55, -0.76, 0.04, 'see5', 'kunststoff', 0, 'fenster')


for name, fn, knoten, dreh in (('feld', feld, 'feld', (0, 0, 0)), ('kopf', kopf, 'kopf', (0, 0, 3.2)), ('aufzug', aufzug, 'aufzug', (1.2, 0, 0.4)), ('arm', arm, 'arm', (3.7, 0, 1.6)), ('raum', raum, 'raum', (7.7, 0, 1.6))):
    teil(T, name, fn, knoten, dreh)
T.fertig()
