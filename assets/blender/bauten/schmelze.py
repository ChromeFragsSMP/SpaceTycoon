"""Schmelze und Druckerei. Vorlage: dunkler Raum, links der Ofen mit Glut und Kamin, rechts der Drucktisch"""
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
from bauwerk import *

T = Teil('schmelze', 'Druckkopf fährt, Werkstück wächst: Höhe 2 entspricht dem fertigen Stück', BILD)


def ofen(b):
    b.turm(0.9, FL - 4.2, 3.4, 4.2, 0.1, 'schiefer', 'metall', 32, 0.03)
    b.ringe(0.9, 3.4, 0.1, [(FL - 4.4, 0.3, STAHL, 'metall'), (FL - 0.3, 0.3, STAHL, 'metall'), (FL - 2.75, 0.14, GLOCKE, 'metall')], 32, 0.02)
    b.turm(1.0, FL - 4.4, 3.2, 0.24, 0.1, STAHL, 'metall', 32, 0)
    b.kasten(1.6, FL - 2.2, 2, 1.4, -0.72, 0.3, 'rost1', 'metall', 0.03, 'ofentuer')
    b.strang([(2.6, FL - 4.3, 0.1), (2.6, 0.6, 0.1)], 0.6, GLOCKE, 'metall', 14)
    if b.fein:
        b.nieten([(1.68, y) for y in (FL - 2.1, FL - 0.9)] + [(3.52, y) for y in (FL - 2.1, FL - 0.9)], -0.87, STAHL)
    b.kasten(3.68, FL - 1.75, 0.2, 0.7, -0.66, 0.06, STAHL, 'metall', 0.01, 'griff')


def drucker(b):
    b.kasten(5.2, FL - 0.4, 3.8, 0.4, 0.3, 1.1, STAHL, 'metall', 0.02, 'tisch')
    for x in (5.4, 8.8):
        for t in (-0.15, 0.75):
            b.kasten(x - 0.1, FL - 3.6, 0.2, 3.3, t, 0.1, GLOCKE, 'metall', 0.01, 'saeule')
        b.kasten(x - 0.1, FL - 3.72, 0.2, 0.2, 0.3, 1.0, GLOCKE, 'metall', 0.01, 'quertraeger')
    b.kasten(5.3, FL - 3.7, 3.6, 0.24, 0.3, 0.12, GLOCKE, 'metall', 0.01, 'traeger')
    b.kasten(8.95, FL - 2.3, 0.35, 0.9, -0.15, 0.3, TINTE, 'metall', 0.012, 'bedienfeld')


def kopf(b):
    b.kasten(7, FL - 3.6, 0.7, 0.8, 0.18, 0.3, ORANGE, 'lack', 0.02, 'kopf')
    b.zug([(7.2, FL - 2.8), (7.5, FL - 2.8), (7.35, FL - 2.5)], 0.18, 0.1, TINTE, 'metall', 0, 'duese')


def druck(b):
    b.kasten(6.2, FL - 1.2, 1.8, 0.8, 0.25, 0.7, CREME, 'kunststoff', 0.01, 'werkstueck')
    if b.fein:
        for i in range(5):
            b.kasten(6.18, FL - 0.56 - i * 0.15, 1.84, 0.02, 0.25, 0.71, tint(CREME, -0.25), 'kunststoff')


def licht(b):
    b.kasten(1.75, FL - 2.05, 1.7, 1.1, -0.86, 0.03, 'gold3', 'kunststoff', 0.01, 'glut')
    if b.fein:
        for i in range(5):
            b.felsbrocken(1.95 + i * 0.32, FL - 1.12 + 0.03 * (i % 2), 0.16, -0.87, 'rot4', 'kunststoff', i)
    b.kasten(9.02, FL - 2.2, 0.2, 0.2, -0.3, 0.02, 'moos4', 'kunststoff', 0)


raum(T, 'fels2', 'gold4')
bau(T, 'ofen', ofen, '')
bau(T, 'drucker', drucker, '')
bau(T, 'kopf', kopf, 'kopf')
bau(T, 'druck', druck, 'druck', (1.05, 0.25, 0.675))
bau(T, 'glut', licht, 'licht')
T.fertig()
