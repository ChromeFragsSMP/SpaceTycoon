"""Probe, Form platte. Vorlage: drawSample(). Zwei Farben in Papierweiß, das Spiel färbt sie"""
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
from gelaende import *

T = modell('probe_platte', 'Drei Schichten mit Bruchkanten')
T.flach_fein = True
T.kaefig, T.strahl = 0.04, 0.12


def schicht(b, i, farbe):
    """Der Stapel ist zum Betrachter geneigt, sonst sähe man nur Kanten"""
    anfang = len(b.o)
    k, h0 = i * 0.08, 0.3 - i * 0.26
    ecken = [(-1 + k, 0.05), (-0.55, 0.62), (0.75, 0.68), (1 - k * 2, 0.1), (0.4, -0.62), (-0.6, -0.58)]
    bm = bmesh.new()
    u, o = ([bm.verts.new((x * s, -t * s, h)) for x, t in ecken] for s, h in ((0.97, h0 - 0.12), (1.0, h0 + 0.12)))
    for j in range(6):
        bm.faces.new((u[j], u[(j + 1) % 6], o[(j + 1) % 6], o[j]))
    bmesh.ops.triangulate(bm, faces=[bm.faces.new(o), bm.faces.new(u[::-1])], ngon_method='EAR_CLIP')
    q = werk_objekt('schicht', bm, [stoff(farbe, 'gummi')])
    b.dazu(fasen(q, 0.035, 3 if b.fein else 1))
    if b.fein:
        for j in range(4):
            x = -0.6 + j * 0.36
            b.kasten(x, -h0 - 0.125, 0.3, 0.012, -0.2 + 0.17 * (j % 3), 0.03, mische(farbe, 'kohle', 0.3), 'gummi', 0, 'riss')
        b.dazu(quader('fuge', (-0.94 + k, 0.95 - k * 2), (-0.7, 0.66), (h0 - 0.01, h0 + 0.01), stoff(mische(farbe, 'kohle', 0.25), 'gummi')))
        b.o.pop()
    for o in b.o[anfang:]:
        anwenden(o)
        o.data.transform(Matrix.Rotation(0.62, 4, 'X'))


teil(T, 'farbe1', lambda b: schicht(b, 0, BLANK), 'farbe1')
teil(T, 'farbe2', lambda b: [schicht(b, i, mische(BLANK2, 'kohle', 0.06 * i)) for i in (1, 2)], 'farbe2')
T.gruppen = {'probe_platte_farbe1': 1, 'probe_platte_farbe2': 1}
T.fertig()
