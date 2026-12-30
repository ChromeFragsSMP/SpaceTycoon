"""Sonnencreme. Vorlage: drawFind(), Form tube"""
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
from gelaende import *

T = modell('fund_tube', 'Tube mit Falz und Schraubdeckel, Aufschrift 50000')
T.ao_weite = 0.6


def stueck(b):
    anfang = len(b.o)
    n = 32 if b.fein else 16
    bm = bmesh.new()
    ringe = []
    for h, w, d in ((0.62, 0.24, 0.22), (0.4, 0.262, 0.22), (0.0, 0.296, 0.19), (-0.4, 0.33, 0.12), (-0.75, 0.36, 0.05)):
        ringe.append([bm.verts.new((w * math.sin(TAU * i / n), -d * math.cos(TAU * i / n), -h)) for i in range(n)])
    for a, c in zip(ringe, ringe[1:]):
        for i in range(n):
            bm.faces.new((a[i], a[(i + 1) % n], c[(i + 1) % n], c[i]))
    seite = bm.faces.layers.int.new('abschnitt')
    for f in bm.faces:
        f[seite] = 1 + (f.calc_center_median().y > 0)
    b.dazu(werk_objekt('tube', bm, [stoff(GOLD, 'kunststoff')]))
    b.kasten(-0.42, -0.9, 0.84, 0.16, 0, 0.09, GOLD, 'kunststoff', 0.015, 'falz')
    if b.fein:
        for i in range(20):
            b.kasten(-0.4 + i * 0.041, -0.88, 0.018, 0.12, -0.047, 0.012, tint(GOLD, -0.25), 'kunststoff', 0, 'riffel')
    b.turm(-0.24, 0.58, 0.48, 0.08, 0, tint(GOLD, -0.12), 'kunststoff', 20, 0.015)
    b.turm(-0.18, 0.62, 0.36, 0.24, 0, ORANGE, 'kunststoff', 20, 0.02)
    b.scheibe(0, -0.15, 0.22, -0.17, 0.06, ORANGE, 'lack', 24)
    if b.fein:
        for i in range(8):
            a = TAU * i / 8
            b.strang([(0.13 * math.cos(a), -0.15 + 0.13 * math.sin(a), -0.205), (0.19 * math.cos(a), -0.15 + 0.19 * math.sin(a), -0.205)], 0.02, 'gold5', 'lack', 6)
        o = schrift('50000', 0.112, 0.012, stoff(TINTE), 'B612-Bold.ttf')
        anwenden(o)
        for v in o.data.vertices:  # um die Rundung der Tube legen
            v.co.y -= 0.212 * math.sqrt(max(0.0, 1 - (v.co.x / 0.272) ** 2)) - 0.002
            v.co.z -= 0.27
        b.dazu(o)
    for o in b.o[anfang:]:
        anwenden(o)
        o.data.transform(ort(0, 0, 0, -0.35))


teil(T, 'tube', stueck)
T.fertig()
