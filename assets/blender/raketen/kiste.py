"""Frachtmodul Baumaterial. Vorlage: 4 x 4 Zellen, sandfarben, helles Feld mit Hammer und 3 T"""
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
from muster import *

T = Teil('kiste', 'Feld mit Hammer als Schild, Griffe und Verschlüsse als Geometrie. Leer: kiste_leer.glb')


def hammer():
    """Umriss aus hammer(), um -0,7 gedreht"""
    s, c, q, aus = 0.55, math.cos(-0.7), math.sin(-0.7), []
    for x, y, b, h in ((-0.1, -0.5, 0.2, 1.4), (-0.5, -0.72, 1, 0.42)):
        p = [(x * s, y * s), ((x + b) * s, y * s), ((x + b) * s, (y + h) * s), (x * s, (y + h) * s)]
        aus.append(bild([(u * c - v * q, 4 - 1.75 - (u * q + v * c)) for u, v in p][::-1], TINTE))
    return aus


T.stueck('rumpf', lambda fein: rumpf(fein, 4, 0, 4, 'sand3', (1, 2, 3), kopf=(0.3, STAHL, 'metall'), fuss=(0.3, STAHL, 'metall'), stoesse=6))
T.stueck('feld', lambda fein: [q for s in (0, 180) for q in tafel(fein, 4, 1.85, 1.15, 2.3, 1.8, CREME, (*hammer(), wort('3 T', 0.34, TINTE, 0, 1.42)), s)])
T.stueck('griffe', lambda fein: griffe(fein, 4, (0.7, 3.3)))
T.fertig()
