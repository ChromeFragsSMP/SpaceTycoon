"""Autoschlüssel. Vorlage: drawFind(), Form schluessel"""
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
from gelaende import *

T = modell('fund_schluessel', 'Ring, Halm und Bart in einem Guss')
T.ao_weite = 0.6


def stueck(b):
    ring = [(-0.5 + 0.34 * math.cos(TAU * i / 40), -0.1 + 0.34 * math.sin(TAU * i / 40), 0) for i in range(41 if b.fein else 0)] or [(-0.5 + 0.34 * math.cos(TAU * i / 20), -0.1 + 0.34 * math.sin(TAU * i / 20), 0) for i in range(21)]
    b.strang(ring, 0.2, 'sand3', 'metall', 10)
    b.strang([(-0.18, -0.01, 0), (0.85, 0.3, 0)], 0.17, 'sand3', 'metall', 12)
    for x, y, x1, y1 in ((0.5, 0.2, 0.42, 0.5), (0.78, 0.28, 0.7, 0.56)):
        b.strang([(x, y, 0), (x1, y1, 0)], 0.14, 'sand3', 'metall', 8)
    for k in (0.02, 0.1):
        b.strang([(-0.1 + k, 0.014 + k * 0.3, 0), (-0.06 + k, 0.026 + k * 0.3, 0)], 0.24, 'sand4', 'metall', 14)


teil(T, 'schluessel', stueck)
T.fertig()
