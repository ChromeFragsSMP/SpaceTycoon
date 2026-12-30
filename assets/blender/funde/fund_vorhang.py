"""Duschvorhang. Vorlage: drawFind(), Form vorhang"""
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
from gelaende import *

T = modell('fund_vorhang', 'Echte Falten, Ringe an der Stange')
T.ao_weite = 0.6


def stueck(b):
    b.strang([(-0.95, -0.8, 0), (0.95, -0.8, 0)], 0.09, 'fels4', 'metall', 10)
    for x in (-0.95, 0.95):
        b.kugel(x * 0.99, -0.8, 0.06, 0, 'fels5', 'metall', 10, 6)
    n, m = (156, 24) if b.fein else (36, 5)
    bm = bmesh.new()
    lage = lambda i, j, d: (-0.8 + 1.56 * i / n + 0.08 * (j / m) * (1 - j / m) * 2 * (0.4 + 0.6 * math.sin(i / n * 9)), 0.11 * math.sin(TAU * i / n * 6 + math.pi / 2) * (0.7 + 0.5 * j / m) + d, 0.76 - 1.61 * j / m)
    v, r = ([[bm.verts.new(lage(i, j, d)) for i in range(n + 1)] for j in range(m + 1)] for d in (-0.012, 0.012))
    for j in range(m):
        for i in range(n):
            k = int(i * 6 // n) % 2
            bm.faces.new((v[j][i], v[j][i + 1], v[j + 1][i + 1], v[j + 1][i])).material_index = k
            bm.faces.new((r[j][i + 1], r[j][i], r[j + 1][i], r[j + 1][i + 1])).material_index = k
    for j in range(m):
        bm.faces.new((v[j][0], v[j + 1][0], r[j + 1][0], r[j][0]))
        bm.faces.new((v[j][n], r[j][n], r[j + 1][n], v[j + 1][n]))
    for i in range(n):
        bm.faces.new((v[m][i], v[m][i + 1], r[m][i + 1], r[m][i]))
        bm.faces.new((v[0][i], r[0][i], r[0][i + 1], v[0][i + 1]))
    b.dazu(werk_objekt('vorhang', bm, [stoff('see6', 'stoff'), stoff('petrol5', 'stoff')]))
    for i in range(7):
        x = -0.78 + 0.255 * i
        b.kasten(x - 0.02, -0.87, 0.04, 0.16, 0, 0.13, 'stahl4', 'metall', 0.01, 'ring')
    for i in range(5):
        x, y = -0.55 + (i % 3) * 0.5, -0.4 + i * 0.24
        b.scheibe(x, y, 0.08, -0.16, 0.05, ORANGE, 'kunststoff', 16)


teil(T, 'vorhang', stueck)
T.fertig()
