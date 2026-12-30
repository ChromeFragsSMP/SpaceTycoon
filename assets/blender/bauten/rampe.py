"""Startrampe einer Basis. Vorlage: flache Platte mit Warnstreifen, Gittermast mit rotem Arm und Schlauch, roter Tank"""
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
from bauwerk import *

T = Teil('rampe', 'Vierbeiniger Mast, Arm und Schlauch als Geometrie', BILD)


def platte(b):
    b.zug([(0.4, 8), (9.6, 8), (8.9, 7.3), (1.1, 7.3)], 0, 2.4, 'fels4', 'lack', 0.02, 'platte')
    b.kasten(1.1, 7.25, 7.8, 0.12, 0, 2.3, 'fels5', 'lack', 0.01, 'belag')
    for i in range(8):
        b.zug([(1.3 + i, 7.8), (1.75 + i, 7.8), (2 + i, 7.5), (1.55 + i, 7.5)], -1.2, 0.02, 'gold3' if i % 2 else TINTE, 'lack', 0, 'streifen')
    if b.fein:
        for r in (0.75, 0.55):
            o = drehteil('ring', [(r - 0.03, b.H(7.25)), (r - 0.03, b.H(7.25) + 0.004), (r + 0.03, b.H(7.25) + 0.004), (r + 0.03, b.H(7.25))], 64, stoff('gold3'), geschlossen=True)
            b.dazu(bewege(o, (b.X(5.1), 0, 0)))


def mast(b):
    e_ = [(7.3, -0.22), (8.2, -0.22), (8.2, 0.22), (7.3, 0.22)]
    for x, t in e_:
        b.kasten(x - 0.15, 1.7, 0.3, 5.6, t, 0.12, GLOCKE, 'metall', 0.012, 'holm')
    for i in range(5):
        for (x0, t0), (x1, t1) in zip(e_, e_[1:] + e_[:1]):
            b.strang([(x0, 7 - i * 1.1, t0), (x1, 6.1 - i * 1.1, t1)], 0.12, GLOCKE, 'metall', 6)
    b.kasten(7.1, 1.55, 1.3, 0.18, 0, 0.62, 'schiefer', 'metall', 0.01, 'plattform')
    b.strang([(7.3, 3, 0), (5.6, 3.3, 0)], 0.3, ORANGE, 'lack', 10)
    b.strang([(7.3, 2.3, 0), (6, 3.2, 0)], 0.1, STAHL, 'metall', 6)
    b.strang([(5.6, 3.3, 0), (5.5, 3.9, 0), (5.3, 4.4, 0)], 0.18, TINTE, 'gummi', 10)
    b.turm(5.17, 4.35, 0.26, 0.2, 0, STAHL, 'metall', 10, 0)
    b.turm(1.6, 5.5, 1.5, 1.8, 0, ORANGE, 'lack', 32, 0.03, None, 0.25)
    b.ringe(1.6, 1.5, 0, [(7.02, 0.24, STAHL, 'metall'), (6.1, 0.16, CREME, 'lack')], 28)
    b.strang([(2.9, 7.1, 0.3), (6.2, 7.1, 0.3), (7.3, 6.9, 0.2)], 0.16, STAHL, 'metall', 8)
    warnlampe(b, 7.75, 1.5, 0)


bau(T, 'platte', platte, '')
bau(T, 'mast', mast, '')
bau(T, 'licht', lambda b: warnlampe(b, 7.75, 1.5, 0, licht=True), 'licht')
T.fertig()
