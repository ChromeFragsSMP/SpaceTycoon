"""Probe, Form sand. Vorlage: drawSample(). Zwei Farben in Papierweiß, das Spiel färbt sie"""
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
from gelaende import *

T = modell('probe_sand', 'Häufchen mit Rutschhang und Körnern')
T.kaefig, T.strahl = 0.06, 0.16
P = [(1.0, 0), (0.94, 0.14), (0.8, 0.46), (0.6, 0.86), (0.33, 1.2), (0.03, 1.33)]


def haufen(b, drin):
    n, s = (40, 128) if b.fein else (9, 28)
    bm = bmesh.new()
    h = lambda q: np.interp(q, np.linspace(0, 1, len(P)), [p[1] for p in P])
    r = lambda q: np.interp(q, np.linspace(0, 1, len(P)), [p[0] for p in P])
    netz = []
    for j in range(n + 1):
        netz.append([])
        for i in range(s):
            a, q = TAU * i / s, j / n
            k = 1 + 0.06 * noise.noise(Vector((math.sin(a) * 1.4, math.cos(a) * 1.4, q * 2))) + (0.012 * noise.noise(Vector((math.sin(a) * 19, math.cos(a) * 19, q * 26))) if b.fein else 0)
            netz[-1].append(bm.verts.new((r(q) * k * math.sin(a), -r(q) * k * 0.9 * math.cos(a), h(q) - 0.6)))
    grenze = lambda a: 0.02 < (a / TAU) % 1 < 0.52  # Rutschhang rechts
    for j in range(n):
        for i in range(s):
            if grenze(TAU * (i + 0.5) / s) == drin:
                bm.faces.new((netz[j][i], netz[j][(i + 1) % s], netz[j + 1][(i + 1) % s], netz[j + 1][i]))
    bmesh.ops.delete(bm, geom=[v for v in bm.verts if not v.link_faces], context='VERTS')
    b.dazu(werk_objekt('haufen', bm, [stoff(BLANK2 if drin else BLANK, 'stoff')]))
    rng = np.random.default_rng(4)
    for i in range(26):
        a, q, d = rng.random() * TAU, rng.random() ** 2 * 0.8, 0.026 + 0.02 * rng.random()
        if (i % 2 == 1) == drin:
            m = 1.06 if i % 4 < 2 else 1.0
            b.kugel(r(q) * m * math.sin(a), 0.6 - h(q) - d * 0.4, d, -r(q) * m * 0.9 * math.cos(a), BLANK2 if drin else mische(BLANK, 'creme', 0.6), 'stoff', 6, 4)


teil(T, 'farbe1', lambda b: haufen(b, False), 'farbe1')
teil(T, 'farbe2', lambda b: haufen(b, True), 'farbe2')
T.gruppen = {'probe_sand_farbe1': 1, 'probe_sand_farbe2': 1}
T.fertig()
