"""Probe, Form kugel. Vorlage: drawSample(). Zwei Farben in Papierweiß, das Spiel färbt sie"""
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
from gelaende import *

T = modell('probe_kugel', 'Drei Wülste wie bei einem Ammoniten')
T.kaefig, T.strahl = 0.05, 0.14
R = 0.86


N = Vector((0.66, -0.36, -0.66)).normalized()  # Dorthin blickt die zweite Farbe: unten rechts, dem Betrachter zu


def schale(b, zweite):
    o = b.kugel(0, 0, R, 0, BLANK2 if zweite else BLANK, 'kunststoff', 36, 18)
    anwenden(o)
    bm = bmesh.new()
    bm.from_mesh(o.data)
    bmesh.ops.bisect_plane(bm, geom=[*bm.verts, *bm.edges, *bm.faces], plane_co=N * 0.36, plane_no=N, clear_outer=not zweite, clear_inner=zweite)
    bmesh.ops.triangulate(bm, faces=[f for f in bm.faces if len(f.verts) > 4])
    bm.to_mesh(o.data)
    bm.free()


def farbe1(b):
    schale(b, False)
    if b.fein:
        for i in range(18):
            a = TAU * i / 18
            b.dazu(rohr('rippe', [(R * 1.0 * math.sin(w) * math.cos(a), -R * 1.0 * math.cos(w), R * 1.0 * math.sin(w) * math.sin(a)) for w in [0.2 + 1.3 * k / 12 for k in range(13)] if Vector((math.sin(w) * math.cos(a), -math.cos(w), math.sin(w) * math.sin(a))).dot(N) * R < 0.34] or [(0, 0, 0), (0, 0, 0.1)], 0.018, stoff(mische(BLANK, 'kohle', 0.12), 'kunststoff'), 6))


def farbe2(b):
    schale(b, True)
    n = 40 if b.fein else 18
    for i in range(3):  # Bögen wie in der Zeichnung, auf die Vorderseite gelegt, dazu gespiegelt hinten
        q = R * (0.24 + i * 0.2) / 0.86
        for v in (-1, 1):
            p = []
            for k in range(n + 1):
                a = 0.4 + 4.8 * k / n
                x, z_ = -0.1 * R + q * math.cos(a), -0.05 * R - q * math.sin(a)
                p.append((x, v * math.sqrt(max(0.004, R * R - x * x - z_ * z_)), z_))
            b.dazu(rohr('wulst', p, 0.045, stoff(BLANK2, 'kunststoff'), 12 if b.fein else 6))


teil(T, 'farbe1', farbe1, 'farbe1')
teil(T, 'farbe2', farbe2, 'farbe2')
T.gruppen = {'probe_kugel_farbe1': 1, 'probe_kugel_farbe2': 1}
T.fertig()
