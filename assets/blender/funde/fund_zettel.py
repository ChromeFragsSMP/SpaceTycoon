"""Urkunde. Vorlage: drawFind(), Form zettel"""
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
from gelaende import *

T = modell('fund_zettel', 'Gewölbtes Papier, Schrift und Unterschrift gebacken')
T.ao_weite = 0.6


def stueck(b):
    dreh = ort(0, 0, 0, -0.12)
    n, m = (24, 32) if b.fein else (8, 10)
    woelb = lambda x, y: -0.05 + 0.07 * (x / 0.5) ** 2 + 0.05 * max(0, (y - 0.4) / 0.35) ** 2 - 0.03 * math.sin(y * 3)
    bm = bmesh.new()
    p = lambda i, j, d: ((x := -0.5 + i / n), woelb(x, (y := -0.8 + 1.55 * j / m)) + d, -y)
    v, r = ([[bm.verts.new(p(i, j, d)) for i in range(n + 1)] for j in range(m + 1)] for d in (0, 0.02))
    for j in range(m):
        for i in range(n):
            bm.faces.new((v[j][i], v[j + 1][i], v[j + 1][i + 1], v[j][i + 1]))
            bm.faces.new((r[j][i + 1], r[j + 1][i + 1], r[j + 1][i], r[j][i]))
        for i, q in ((0, 1), (n, -1)):
            bm.faces.new((v[j][i], r[j][i], r[j + 1][i], v[j + 1][i])[::q])
    for i in range(n):
        for j, q in ((0, 1), (m, -1)):
            bm.faces.new((v[j][i], v[j][i + 1], r[j][i + 1], r[j][i])[::q])
    aus = [b.dazu(werk_objekt('papier', bm, [stoff('creme', 'stoff')]))]
    if b.fein:
        zeilen = [(-0.36, 0.36, -0.55, 0.14, TINTE)] + [(-0.36, 0.36 - (i % 2) * 0.24, -0.31 + i * 0.2, 0.06, 'fels4') for i in range(4)]
        for x0, x1, y, d, f in zeilen:
            for k in range(12):
                a, c = x0 + (x1 - x0) * k / 12, x0 + (x1 - x0) * (k + 1) / 12
                aus.append(b.kasten(a, y - d / 2, c - a, d, woelb((a + c) / 2, y) - 0.004, 0.012, f, 'stoff', 0, 'zeile'))
        s = [(-0.36, 0.55), (-0.1, 0.42), (0.05, 0.58), (0.36, 0.44)]
        q = [tuple(s[k][d] + (s[k + 1][d] - s[k][d]) * i / 6 for d in (0, 1)) for k in range(3) for i in range(6)] + [s[-1]]
        aus.append(b.strang([(x, y, woelb(x, y) - 0.004) for x, y in q], 0.05, 'see4', 'stoff', 6))
        aus.append(b.scheibe(0.3, 0.62, 0.09, woelb(0.3, 0.62) - 0.006, 0.02, ORANGE, 'stoff', 20))
    for o in aus:
        anwenden(o)
        o.data.transform(dreh)


teil(T, 'zettel', stueck)
T.fertig()
