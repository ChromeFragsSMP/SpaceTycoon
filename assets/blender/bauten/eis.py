"""Eisbohrer. Vorlage: Bohrturm aus Stahl, roter Bohrkopf an einer Schnecke, blauer Tank H2O"""
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
from bauwerk import *

T = Teil('eis', 'Bohrkopf mit Schnecke als eigener Knoten, fährt 0,8 m auf und ab', BILD)
S = 1.4 / (2.8 * 0.5)  # Halbe Tiefe des Turms zur halben Breite


def turm_(b):
    b_ = lambda y: 2.8 * (8 - y - 0) / 7.5
    e_ = lambda y: 2.8 * (1 - (8 - y) / 7.5)
    ecke = lambda y, i: (5 + (1, 1, -1, -1)[i] * e_(y), y, (1, -1, -1, 1)[i] * e_(y) * 0.5 * 0.55)
    for i in range(4):
        b.strang([ecke(8, i), ecke(0.62, i)], 0.3, STAHL, 'metall', 10)
        for k in range(1, 5):
            y = 8 - k * 1.5
            b.strang([ecke(y, i), ecke(y, (i + 1) % 4)], 0.14, STAHL, 'metall', 6)
            if y - 1.3 > 0.7:
                b.strang([ecke(y, i), ecke(y - 1.3, (i + 1) % 4)], 0.1, GLOCKE, 'metall', 6)
        x, y, t = ecke(8, i)
        b.kasten(x - 0.4, 7.82, 0.8, 0.18, t, 0.36, 'fels4', 'lack', 0.012, 'fussplatte')
    b.kasten(4.65, 0.42, 0.7, 0.3, 0, 0.34, 'schiefer', 'metall', 0.02, 'krone')
    b.kasten(4.2, 7.7, 1.6, 0.3, 0, 0.8, 'schiefer', 'metall', 0.02, 'bohrloch')


def tank_(b):
    b.turm(7.3, 5.6, 2, 2.4, 0, 'see5', 'lack', 28)
    b.ringe(7.3, 2, 0, [(5.4, 0.24, STAHL, 'metall'), (7.76, 0.24, STAHL, 'metall')], 28)
    b.turm(7.32, 5.42, 1.96, 0.2, 0, STAHL, 'metall', 28, 0)
    if b.fein:
        q = schrift('H2O', b.L(0.5), 0.006, stoff(TINTE))
        q.data.transform(Matrix.Translation((0, 0, b.H(6.8))))
        b.dazu(bewege(wickle(q, lambda _: b.L(1), 0, 2), (b.X(8.3), 0, 0)))
    b.strang([(5.6, 7.6, 0), (7.4, 7.6, 0)], 0.24, 'see5', 'lack')
    b.ringe(5.6, 0.001, 0, [])


def bohrer(b):
    b.kasten(4.1, 1.12, 1.8, 1.1, 0, 0.7, ORANGE, 'lack', 0.03, 'kopf')
    b.kasten(4.35, 1.35, 1.3, 0.2, -0.35, 0.02, CREME, 'lack', 0.004, 'schild')
    b.turm(4.7, 0.9, 0.6, 0.24, 0, 'schiefer', 'metall', 12, 0)
    b.turm(4.78, 2.2, 0.44, 5.6, 0, 'schiefer', 'metall', 12, 0)
    n, u, h0, h1, bm = 24 if b.fein else 12, 6, b.H(7.7), b.H(2.35), bmesh.new()
    nr = bm.faces.layers.int.new('abschnitt')
    r0, r1, r = b.L(0.2), b.L(0.42), []
    for i in range(n * u + 1):
        a, h = TAU * i / n, h0 + (h1 - h0) * i / (n * u)
        r.append([bm.verts.new((q * math.sin(a), -q * math.cos(a), h + e_)) for q, e_ in ((r0, -0.02), (r1, -0.008), (r1, 0.008), (r0, 0.02))])
    for i, (p, q) in enumerate(zip(r, r[1:])):
        for k in range(4):
            bm.faces.new((p[k], q[k], q[(k + 1) % 4], p[(k + 1) % 4]))[nr] = 1 + i // (n // 4)
    for e_ in (r[0], r[-1]):
        bm.faces.new(e_)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    b.dazu(werk_objekt('schnecke', bm, [stoff('fels5', 'metall')]))


bau(T, 'turm', turm_, '')
bau(T, 'tank', tank_, '')
bau(T, 'bohrer', bohrer, 'bohrer')
T.fertig()
