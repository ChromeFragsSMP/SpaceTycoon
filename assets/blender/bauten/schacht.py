"""Einstiegsschacht zwischen Oberfläche und erster Sohle. Vorlage: Schacht 1,8 breit und 2,4 hoch, innen dunkel"""
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
from bauwerk import *

T = Teil('schacht', 'Vorn offener Schacht mit Sprossen an der Rückwand', BILD)
V, R = -0.6, 0.5


def schacht(b):
    for x in (-0.9, 0.65):
        b.kasten(x, 0, 0.25, 2.4, (V + R) / 2, R - V, 'fels4', 'lack', 0.015, 'wange')
    b.kasten(-0.66, 0, 1.32, 2.4, R - 0.06, 0.12, 'stahl1', 'metall', 0, 'rueckwand')
    for i in range(5):
        b.strang([(-0.42, 0.25 + i * 0.47, R - 0.18), (0.42, 0.25 + i * 0.47, R - 0.18)], 0.08, 'stahl2', 'metall', 6)
    for x in (-0.42, 0.42):
        b.strang([(x, 0.05, R - 0.18), (x, 2.35, R - 0.18)], 0.08, 'stahl2', 'metall', 6)
    if b.fein:
        b.nieten([(x, y) for x in (-0.775, 0.775) for y in (0.3, 0.9, 1.5, 2.1)], V, 'schiefer', 0.018)


bau(T, 'schacht', schacht, ox=0, hy=2.4)
T.fertig()
