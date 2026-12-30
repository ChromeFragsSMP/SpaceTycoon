"""Probe, Form metall. Vorlage: drawSample(). Zwei Farben in Papierweiß, das Spiel färbt sie"""
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
from gelaende import *

T = modell('probe_metall', 'Widmanstätten-Muster gebacken')
T.flach_fein = True
FORM = dict(hoch=0.64, klasse='metall', rau=0.2, kante=0.03)


def stueck(drin):
    def f(b):
        o, z2 = gestein(b, 12, **FORM)
        if b.fein:  # Kristalllamellen: schmale Streifen in zwei Richtungen, heller
            bm = bmesh.new()
            bm.from_mesh(o.data)
            streifen = []
            for n in (Vector((math.cos(-0.8), 0.3, math.sin(-0.8))), Vector((math.cos(0.7), -0.3, math.sin(0.7)))):
                n.normalize()
                for i in range(-6, 7):
                    for d in (0, 0.035):
                        bmesh.ops.bisect_plane(bm, geom=[*bm.verts, *bm.edges, *bm.faces], plane_co=n * (i * 0.16 + d), plane_no=n)
                    streifen.append((n.copy(), i * 0.16))
            o.data.materials.append(stoff(mische(BLANK2 if drin else BLANK, 'creme', 0.8), 'metall'))
            hell, zweite = len(o.data.materials) - 1, [i for i, m in enumerate(o.data.materials) if m.name in z2]
            for g in bm.faces:
                c = g.calc_center_median()
                if (g.material_index in zweite) == drin and any(0 < c.dot(n) - k < 0.035 for n, k in streifen):
                    g.material_index = hell
            bm.to_mesh(o.data)
            bm.free()
            z2 = z2 + ([o.data.materials[hell].name] if drin else [])
        b.dazu(behalte(o, z2, drin))
    return f


teil(T, 'farbe1', stueck(False), 'farbe1')
teil(T, 'farbe2', stueck(True), 'farbe2')
T.gruppen = {'probe_metall_farbe1': 1, 'probe_metall_farbe2': 1}
T.fertig()
