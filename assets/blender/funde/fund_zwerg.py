"""Gartenzwerg. Vorlage: drawFind(), Form zwerg"""
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
from gelaende import *

T = modell('fund_zwerg', 'Zipfelmütze, Rauschebart, Spaten')
T.ao_weite = 0.6


def stueck(b):
    drehkoerper(b, [(0.47, 0), (0.45, 0.06), (0.36, 0.3), (0.2, 0.62), (0.02, 0.82)], 0, -0.35, 0, ORANGE, 'lack', 24)
    b.kugel(0, -0.18, 0.33, 0, 'rost5', 'lack', 22, 11)
    drehkoerper(b, [(0.4, 0), (0.43, 0.08), (0.36, 0.42), (0.22, 0.62)], 0, 0.72, 0, 'see4', 'lack', 24)  # Rock
    b.ringe(-0.41, 0.82, 0, [(0.46, 0.1, TINTE, 'lack')], 24, 0.01)
    b.kasten(-0.08, 0.45, 0.16, 0.12, -0.42, 0.04, GOLD, 'metall', 0.01, 'schnalle')
    # Bart: Tropfen vor Gesicht und Brust
    n, s = (24, 48) if b.fein else (8, 16)
    p = [(0.36 * math.sin(math.pi * (0.5 + 0.5 * i / n)) ** 0.8, -0.12 - 0.5 * (1 - i / n) ** 1.0 + 0.0) for i in range(n)]
    o = drehteil('bart', [(0.02, -0.33)] + [(max(0.02, 0.36 * math.sin(math.pi / 2 * i / n)), -0.33 + 0.43 * i / n) for i in range(1, n + 1)] + [(0.2, 0.13)], s, stoff('creme', 'stoff'), unten=stoff('creme', 'stoff'), oben=stoff('creme', 'stoff'))
    if b.fein:
        for v in o.data.vertices:
            a = math.atan2(v.co.x, -v.co.y)
            v.co.x *= 1 + 0.04 * math.sin(a * 14 + v.co.z * 9)
            v.co.y *= 1 + 0.04 * math.sin(a * 14 + v.co.z * 9)
    o.data.transform(Matrix.Translation((0, -0.09, 0)) @ Matrix.Diagonal((1, 0.95, 1, 1)))
    b.dazu(o)
    b.kugel(0, -0.14, 0.1, -0.43, 'rot4', 'lack', 12, 7)
    for x in (-0.13, 0.13):
        b.kugel(x, -0.28, 0.045, -0.29, TINTE, 'kunststoff', 8, 5)
        b.kasten(x - 0.07, -0.36, 0.14, 0.04, -0.31, 0.05, 'creme', 'stoff', 0.01, 'braue')
        b.kasten(x * 1.75 - 0.17, 0.7, 0.34, 0.2, -0.08, 0.5, 'haut1', 'gummi', 0.05, 'stiefel')
    for x0, x1 in ((0.34, 0.6), (-0.34, -0.42)):
        b.strang([(x0, 0.2, 0), (x1, 0.42 if x0 < 0 else 0.3, -0.2)], 0.2, 'see4', 'lack', 10)
        b.kugel(x1, 0.42 if x0 < 0 else 0.3, 0.1, -0.22, 'rost5', 'lack', 10, 6)
    b.strang([(0.6, -0.4, -0.22), (0.6, 0.9, -0.22)], 0.09, 'haut2', 'stoff', 8)
    b.zug([(0.42, -0.4), (0.78, -0.4), (0.72, -0.62), (0.6, -0.75), (0.48, -0.62)], -0.22, 0.05, 'fels4', 'metall', 0.01, 'spaten')


teil(T, 'zwerg', stueck)
T.fertig()
