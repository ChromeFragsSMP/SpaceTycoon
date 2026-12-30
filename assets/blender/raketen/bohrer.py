"""Bohrer. Vorlage: 1 x 3 Zellen, roter Motor an einer Schiene, darunter Schaft mit Wendel und Spitze"""
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
from muster import *

T = Teil('bohrer', 'Wendel als echte Schraubenfläche')
D, X = stoff(DUNKEL, 'metall'), z(0.5)


def motor(fein):
    n = 3 if fein else 2
    o = [quader('schiene', (0, z(0.18)), (-0.09, 0.09), (z(0.4), z(2.8)), D, 0.014, n), quader('motor', (z(0.18), z(0.8)), (-0.15, 0.15), (z(1.8), z(2.9)), stoff(ORANGE), 0.03, n), quader('fuehrung', (z(0.1), z(0.34)), (-0.05, 0.05), (z(0.86), z(0.98)), D, 0.01, n)]
    for s in (-1, 1):
        a, b = sorted((s * 0.14, s * 0.154))
        o.append(quader('schild', (z(0.3), z(0.68)), (a, b), (z(2.52), z(2.74)), stoff(CREME), 0.004, 2 if fein else 1))
        if fein:
            for i in range(4):
                a, b = sorted((s * 0.147, s * 0.152))
                o.append(quader('rippe', (z(0.3), z(0.68)), (a, b), (z(1.94 + i * 0.12), z(1.99 + i * 0.12)), stoff(mische(ORANGE, 'kohle', 0.5)), 0.002, 1))
    return o


def gestaenge(fein):
    s, ST, I = 40 if fein else 16, stoff(STAHL, 'metall'), stoff(TINTE, 'metall')
    p = [(z(0.012), z(0.05), I), (z(0.16), z(0.5)), (z(0.1), z(0.52), ST), (z(0.1), z(1.62)), (z(0.19), z(1.66), D), (z(0.19), z(1.84))]
    o = fasen(drehteil('schaft', p, s, ST, unten=I, oben=D), 0.004, 1)
    return [bewege(o, (X, 0, 0)), bewege(wendel(fein), (X, 0, 0))]


def wendel(fein):
    """Fünf Umdrehungen, je Viertelumdrehung ein eigener UV-Abschnitt"""
    n, u, bm = 24 if fein else 12, 5, bmesh.new()
    nr = bm.faces.layers.int.new('abschnitt')
    a, b, d, lo, hi = z(0.085), z(0.2), 0.016, z(0.58), z(1.56)
    r = []
    for i in range(n * u + 1):
        t, h = TAU * i / n, lo + (hi - lo) * i / (n * u)
        r.append([bm.verts.new((q * math.sin(t), -q * math.cos(t), h + e)) for q, e in ((a, -d), (b, -d * 0.4), (b, d * 0.4), (a, d))])
    for i, (p, q) in enumerate(zip(r, r[1:])):
        for k in range(4):
            bm.faces.new((p[k], q[k], q[(k + 1) % 4], p[(k + 1) % 4]))[nr] = 1 + i // (n // 4)
    for e in (r[0], r[-1]):
        bm.faces.new(e)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return werk_objekt('wendel', bm, [stoff('schiefer', 'metall')])


T.stueck('motor', motor)
T.stueck('gestaenge', gestaenge)
T.fertig()
