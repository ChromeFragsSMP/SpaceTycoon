"""Probe, Form kristall. Vorlage: drawSample(). Zwei Farben in Papierweiß, das Spiel färbt sie"""
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
from gelaende import *

T = modell('probe_kristall', 'Drei Sechskantkristalle auf dunklem Muttergestein')
T.flach_fein = True
T.kaefig, T.strahl = 0.04, 0.12
STIFTE = [(-0.42, 0.95, 0.26, -0.35, 0.12), (0.45, 1.05, 0.28, 0.32, 0.1), (0.02, 1.5, 0.36, 0.02, -0.05)]


def stift(b, x, h, w, a, t, drin):
    bm = bmesh.new()
    ring = lambda r, z_: [bm.verts.new((r * math.sin(TAU * i / 6), -r * math.cos(TAU * i / 6), z_)) for i in range(6)]
    u, o, s = ring(w * 1.1, 0), ring(w * 1.1, h * 0.74), bm.verts.new((0, 0, h))
    for i in range(6):
        j, m = (i + 1) % 6, int(0 <= i < 3)
        for f in ((u[i], u[j], o[j], o[i]), (o[i], o[j], s)):
            bm.faces.new(f).material_index = m * 3 + i % 3
    c1 = [stoff(mische(BLANK, 'kohle', k), 'kunststoff') for k in (0.0, 0.05, 0.1)]
    c2 = [stoff(mische(BLANK2, 'kohle', k), 'kunststoff') for k in (0.0, 0.06, 0.12)]
    q = werk_objekt('kristall', bm, c1 + c2)
    if b.fein:
        fasen(q, 0.018, 2, 5)
    anwenden(q)
    behalte(q, [m.name for m in c2], drin)
    q.data.transform(ort(x, 0.62, t, a))
    b.dazu(q)


def farbe2(b):
    for p in STIFTE:
        stift(b, *p, True)
    o = b.felsbrocken(0, 0.62, 0.92, 0, mische(BLANK2, 'kohle', 0.35), 'gummi', 2, 2, 0.2)
    o.data.transform(Matrix.Translation((0, 0, -0.62)) @ Matrix.Diagonal((1, 0.8, 0.26, 1)) @ Matrix.Translation((0, 0, 0.62)))


teil(T, 'farbe1', lambda b: [stift(b, *p, False) for p in STIFTE], 'farbe1')
teil(T, 'farbe2', farbe2, 'farbe2')
T.gruppen = {'probe_kristall_farbe1': 1, 'probe_kristall_farbe2': 1}
T.fertig()
