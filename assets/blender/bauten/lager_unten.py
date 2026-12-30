"""Lager unter Tage. Vorlage: grauer Raum mit zwei Regalböden und Kisten"""
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
from bauwerk import *

T = Teil('lager_unten', 'Kisten in drei Gruppen, die das Spiel je nach Füllstand zeigt', BILD)


def regal(b):
    for y in (FL - 0.01, FL - 2.4):
        b.kasten(0.8, y - 0.14, 8.4, 0.14, 0.45, 1.1, 'fels5', 'metall', 0.008, 'boden')
    b.kasten(0.8, 1.7, 8.4, 0.12, 0.45, 1.1, 'fels5', 'metall', 0.008, 'boden')
    for x in (0.8, 4.98, 9.06):
        for t in (-0.07, 0.97):
            b.kasten(x, 1.7, 0.14, FL - 1.7, t, 0.07, 'fels5', 'metall', 0.008, 'pfosten')
    for x0, x1 in ((0.94, 4.98), (5.12, 9.06)):
        b.strang([(x0, FL - 0.2, 1.03), (x1, 1.9, 1.03)], 0.08, STAHL, 'metall', 6)


GROSS, FARBE = [1.05, 1.22, 0.98, 1.16, 1.1, 1.2], ['sand3', 'moos4', ORANGE, 'see5']


def gruppe(k):
    def fn(b):
        for j, y in enumerate((FL - 0.15, FL - 2.54)):
            for i in range(6):
                if (i * 5 + j * 3) % 3 == k:
                    b.kiste(1.02 + i * 1.38 + (0.06 if i > 2 else 0), y, GROSS[(i + j) % 6], FARBE[(i * 7 + (1 if j == 0 else 0)) % 4], 0.3 + 0.12 * ((i + j) % 3))
    return fn


raum(T, 'stahl3')
bau(T, 'regal', regal, '')
for k in range(3):
    bau(T, f'kisten{k + 1}', gruppe(k), f'kisten{k + 1}')
T.fertig()
