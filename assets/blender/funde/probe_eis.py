"""Probe, Form eis. Vorlage: drawSample(). Zwei Farben in Papierweiß, das Spiel färbt sie"""
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
from gelaende import *

T = modell('probe_eis', 'Glatte Bruchflächen, helle Adern als dritter Knoten')
T.flach_fein = True
FORM = dict(hoch=0.86, klasse='kunststoff', rau=0.17, kante=0.03)


def stueck(drin):
    def f(b):
        o, z2 = gestein(b, 8, **FORM)
        b.dazu(behalte(o, z2, drin))
    return f


def adern(b):
    o, _ = gestein(b, 8, **FORM)
    for q in (1.2, 3.4, 5.1):
        bm = bmesh.new()
        bm.from_mesh(o.data)
        schnitt = bmesh.ops.bisect_plane(bm, geom=[*bm.verts, *bm.edges, *bm.faces], plane_co=Vector((0.1 * math.sin(q * 7), 0, 0)), plane_no=Vector((math.cos(q), math.sin(q), 0.35 * math.sin(q * 3))).normalized())
        punkte = [g.co.copy() for g in schnitt['geom_cut'] if isinstance(g, bmesh.types.BMVert)]
        bm.free()
        punkte = sorted((p for p in punkte if p.z > -0.35), key=lambda p: math.atan2(p.z, p.x * math.sin(q) - p.y * math.cos(q)))
        if len(punkte) > 3:
            b.dazu(rohr('ader', punkte[:: 1 if b.fein else 2], 0.022, stoff('creme', 'kunststoff'), 8 if b.fein else 5))
    werk_weg(o)


def werk_weg(o):
    bpy.data.objects.remove(o)


teil(T, 'farbe1', stueck(False), 'farbe1')
teil(T, 'farbe2', stueck(True), 'farbe2')
teil(T, 'glanz', adern, 'glanz')
T.gruppen = {f'probe_eis_{k}': 1 for k in ('farbe1', 'farbe2', 'glanz')}
T.fertig()
