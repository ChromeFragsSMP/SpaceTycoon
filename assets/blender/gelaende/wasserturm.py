"""Wasserturm. Vorlage: waterTower(): Kugel mit 5,2 m Halbmesser auf vier Beinen, rotes Band, Wappen"""
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
from gelaende import *

T = modell('wasserturm', 'Band, Wappen und Schweißnähte gebacken')


def turm(b):
    e_ = [(-3.4, 0), (0, -3.4), (3.4, 0), (0, 3.4)]
    for x, t in e_:
        b.strang([(x, 0, t), (x * 0.7, -15, t * 0.7)], 0.42, STAHL, 'metall', 10)
        b.kasten(x - 0.5, -0.3, 1, 0.3, t, 1, 'fels4', 'gummi', 0.03, 'fuss')
    for y in (-5, -10):
        k = 1 + y / 15 * 0.3
        for (x0, t0), (x1, t1) in zip(e_, e_[1:] + e_[:1]):
            b.strang([(x0 * k, y, t0 * k), (x1 * k, y, t1 * k)], 0.25, STAHL, 'metall', 6)
            j = 1 + (y + 5) / 15 * 0.3
            b.strang([(x0 * j, y + 5, t0 * j), (x1 * k, y, t1 * k)], 0.1, 'stahl3', 'metall', 5)
    b.strang([(0, 0, 0), (0, -14, 0)], 0.7, 'stahl3', 'metall', 12)


def kugel(b):
    b.kugel(0, -18.5, 5.2, 0, CREME, 'lack', 44, 22)
    n = 5
    drehkoerper(b, [(math.sqrt(5.2 ** 2 - h * h) + 0.05, h) for h in [-2.5 + 1.6 * i / n for i in range(n + 1)]], 0, -18.5, 0, ORANGE, seg=44, oben=False, unten=False, name='band')
    drehkoerper(b, [(1.3, 0), (1.3, 0.35), (0.3, 0.6)], 0, -23.45, 0, 'stahl3', 'metall', 20, unten=False)
    b.ringe(-3, 6, 0, [(-14.4, 0.35, 'stahl3', 'metall')], 28, 0)
    if b.fein:
        for i in range(12):
            a = TAU * (i + 0.5) / 12
            b.dazu(rohr('naht', [(5.2 * math.sin(w) * math.sin(a), -5.2 * math.sin(w) * math.cos(a), 18.5 - 5.2 * math.cos(w)) for w in [0.4 + 2.35 * k / 30 for k in range(31)]], 0.03, stoff(tint(CREME, -0.2)), 6))
        w = flachwappen(1.6)
        for q in w:
            q.data.transform(Matrix.Translation((-0.6, 0, 1.8)))
        aufkugel(b, w, 5.21, 0, -18.5)


teil(T, 'turm', turm)
teil(T, 'kugel', kugel)
T.fertig()
