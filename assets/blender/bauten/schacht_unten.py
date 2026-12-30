"""Schacht mit Leiter zwischen zwei Sohlen. Vorlage: Luke 1,4 breit im Boden, darunter Schacht 1,8 breit, goldene Sprossen"""
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
from bauwerk import *

T = Teil('schacht_unten', 'Liegt vor Boden und Decke beider Räume, Leiter in Gold', BILD)
V, R = VORN - 0.04, -0.5


def schacht(b):
    for x in (-0.9, 0.65):
        b.kasten(x, 0.5, 0.25, 1, (V + R) / 2, R - V, 'fels4', 'lack', 0.015, 'wange')
    b.kasten(-0.66, 0.2, 1.32, 1.3, R - 0.03, 0.06, 'stahl1', 'metall', 0, 'rueckwand')
    b.kasten(-0.7, 0, 1.4, 0.24, R - 0.06, 0.12, 'stahl1', 'metall', 0.015, 'lukenrand')
    for s in (-1, 1):
        b.kasten(s * 0.64 - 0.06, 0, 0.12, 0.24, (V + R) / 2, R - V, 'stahl1', 'metall', 0.015, 'lukenrand')
    if b.fein:
        b.nieten([(x, y) for x in (-0.775, 0.775) for y in (0.75, 1.25)], V, 'schiefer', 0.018)


def leiter(b):
    for i in range(4):
        b.kasten(-0.42, i * 0.45, 0.84, 0.1, V + 0.1, 0.06, 'gold3', 'lack', 0.012, 'sprosse')
    for x in (-0.42, 0.36):
        b.kasten(x, 0, 0.06, 1.5, V + 0.13, 0.05, 'gold2', 'lack', 0.008, 'holm')


bau(T, 'schacht', schacht, ox=0, hy=1.5)
bau(T, 'leiter', leiter, ox=0, hy=1.5)
T.fertig()
