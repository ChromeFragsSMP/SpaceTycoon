"""Telefonzelle. Vorlage: drawFind(), Form zelle"""
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
from gelaende import *

T = modell('fund_zelle', 'Scheiben, Hörer und Dach als Geometrie')
T.ao_weite = 0.6


def stueck(b):
    b.kasten(-0.5, 0.78, 1, 0.12, 0, 0.9, tint(GOLD, -0.15), 'lack', 0.02, 'sockel')
    b.kasten(-0.5, -0.95, 1, 0.26, 0, 0.9, GOLD, 'lack', 0.03, 'dach')
    b.kasten(-0.44, -0.99, 0.88, 0.06, 0, 0.78, tint(GOLD, 0.2), 'lack', 0.02, 'haube')
    b.kasten(-0.43, -0.7, 0.86, 1.49, 0, 0.78, 'petrol5', 'kunststoff', 0, 'scheiben')
    for x in (-0.45, 0.45):
        for t in (-0.4, 0.4):
            b.kasten(x - 0.05, -0.7, 0.1, 1.49, t, 0.1, GOLD, 'lack', 0.015, 'pfosten')
    for t in (-0.4, 0.4):
        b.kasten(-0.42, -0.02, 0.84, 0.08, t, 0.07, GOLD, 'lack', 0.01, 'riegel')
        b.kasten(-0.05, -0.7, 0.1, 1.49, t, 0.07, GOLD, 'lack', 0.01, 'mitte')
    for x in (-0.44, 0.44):
        b.kasten(x - 0.035, -0.02, 0.07, 0.08, 0, 0.74, GOLD, 'lack', 0.01, 'riegel')
    b.kasten(0.1, -0.4, 0.22, 0.34, -0.4, 0.05, TINTE, 'kunststoff', 0.015, 'apparat')
    b.strang([(0.12, -0.36, -0.45), (0.12, -0.14, -0.45)], 0.06, 'stahl2', 'kunststoff', 8)
    b.kasten(-0.4, -0.88, 0.8, 0.13, -0.445, 0.03, TINTE, 'lack', 0.01, 'schild')
    b.text('TELEFON', 0, -0.815, 0.075, 'gold4', -0.46)
    if b.fein:
        for i in range(4):
            b.kasten(0.17 + 0.05 * (i % 2), -0.3 + 0.06 * (i // 2), 0.03, 0.035, -0.428, 0.01, 'stahl4', 'kunststoff', 0, 'taste')
        for x in (-0.4, 0.06):
            b.zug([(x + 0.02, 0.7), (x + 0.02, 0.35), (x + 0.22, 0.1), (x + 0.32, 0.1), (x + 0.1, 0.7)], -0.392, 0.004, mische('petrol5', 'creme', 0.35), 'kunststoff', 0, 'spiegelung')


teil(T, 'zelle', stueck)
T.fertig()
