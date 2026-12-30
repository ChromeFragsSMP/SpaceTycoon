"""Kaktus, 4 m hoch. Vorlage: cactus() mit h = 4"""
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
from gelaende import *

T = modell('kaktus', 'Rippen und Stacheln gebacken')
T.kaefig, T.strahl, T.ao_weite = 0.05, 0.14, 0.8


def arm(b, p, r):
    b.strang([(x, y, 0) for x, y in p], r * 2, 'moos3', 'stoff', 14)
    b.kugel(p[-1][0], p[-1][1], r, 0, 'moos3', 'stoff', 14, 8)
    if b.fein:
        for (x0, y0), (x1, y1) in zip(p, p[1:]):
            for i in range(8):
                a = TAU * (i + 0.5) / 8
                q = lambda s: (s * r * 0.98 * math.sin(a), s * r * 0.98 * math.cos(a))
                dx, dt = q(1)
                hoch = abs(y1 - y0) > abs(x1 - x0)
                b.strang([(x0 + (dx if hoch else 0), y0 + (0 if hoch else dx), dt), (x1 + (dx if hoch else 0), y1 + (0 if hoch else dx), dt)], 0.07, 'moos4', 'stoff', 6)


def kaktus(b):
    arm(b, [(0, 0), (0, -4)], 0.34)
    arm(b, [(0, -1.6), (1, -1.6), (1, -2.72)], 0.22)
    arm(b, [(0, -2.16), (-0.96, -2.16), (-0.96, -3.36)], 0.22)
    for x, y, r in ((0, -4.3, 0.12), (1, -2.92, 0.09)):
        b.kugel(x, y, r, 0, 'rot4', 'stoff', 10, 6)


teil(T, 'kaktus', kaktus)
T.fertig()
