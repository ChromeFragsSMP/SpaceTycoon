"""Wäscheleine. Vorlage: drawFind(), Form leine"""
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
from gelaende import *

T = modell('fund_leine', 'Zwei linke Socken, zwei Klammern, zwei Pfosten')
T.ao_weite = 0.6


def stueck(b):
    b.strang([(-1, -0.55, 0), (-0.5, -0.46, 0), (0, -0.42, 0), (0.5, -0.46, 0), (1, -0.55, 0)], 0.06, TINTE, 'stoff', 6)
    for x in (-0.955, 0.955):
        b.strang([(x, -0.75, 0), (x, 0.8, 0)], 0.09, 'haut2', 'stoff', 10)
        b.kasten(x - 0.1 if x < 0 else x - 0.1, 0.76, 0.2, 0.06, 0, 0.24, 'haut1', 'stoff', 0.01, 'fuss')
    for x, f in ((-0.45, ORANGE), (0.25, 'see4')):
        p = [(x, -0.5), (x + 0.28, -0.5), (x + 0.28, 0.12), (x + 0.44, 0.13), (x + 0.52, 0.2), (x + 0.52, 0.31), (x + 0.45, 0.38), (x + 0.08, 0.38), (x, 0.3)]
        b.zug(p, 0, 0.13, f, 'stoff', 0.019, 'socke')
        b.kasten(x - 0.005, -0.36, 0.29, 0.12, 0, 0.142, CREME, 'stoff', 0.01, 'ringel')
        if b.fein:
            for i in range(7):
                b.kasten(x + 0.02 + i * 0.037, -0.5, 0.014, 0.12, -0.068, 0.012, tint(f, -0.25), 'stoff', 0, 'buendchen')
        b.zug([(x + 0.33, 0.13), (x + 0.44, 0.13), (x + 0.52, 0.2), (x + 0.52, 0.31), (x + 0.45, 0.38), (x + 0.36, 0.38)], 0, 0.15, tint(f, -0.2), 'stoff', 0, 'spitze')
        b.kasten(x + 0.08, -0.6, 0.08, 0.2, 0, 0.2, 'haut3', 'stoff', 0.012, 'klammer')


teil(T, 'leine', stueck)
T.fertig()
