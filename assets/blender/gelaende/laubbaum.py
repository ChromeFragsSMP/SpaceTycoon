"""Laubbaum, 10 m hoch. Vorlage: tree() mit h = 10"""
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
from gelaende import *

T = modell('laubbaum', 'Vier Kronen aus Laubballen')
T.kaefig, T.strahl, T.ao_weite = 0.25, 0.6, 1.6


def krone(b):
    for i, (x, y, r, k, t) in enumerate(((-1.7, 5.5, 2.3, -0.12, 0.3), (1.8, 5.6, 2.2, -0.2, 0.2), (0.2, 7.6, 2.6, 0, -0.2), (-0.8, 8.4, 1.5, 0.16, -1.1))):
        bm = bmesh.new()
        bmesh.ops.create_icosphere(bm, subdivisions=5 if b.fein else 3, radius=1)
        for v in bm.verts:
            p = v.co.copy()
            q = 0.97 + 0.12 * noise.noise(p * 2.2 + Vector((i * 7.7, 0, 0))) + (0.09 * abs(noise.noise(p * 7 + Vector((0, i * 3.1, 0)))) if b.fein else 0.02)
            v.co = p * r * q
        seite = bm.faces.layers.int.new('abschnitt')
        hell, dunkel = [], []
        for f in bm.faces:
            c = f.calc_center_median()
            a = max(range(3), key=lambda j: abs(c[j]))
            f[seite] = 1 + 2 * a + (c[a] > 0)
            f.material_index = 0 if not b.fein else (1 if noise.noise(c * 2.6 / r * 2 + Vector((i, 4, 0))) > 0.18 else 0)
        f0 = tint('moos3', k)
        o = werk_objekt('krone', bm, [stoff(f0, 'stoff'), stoff(tint(f0, 0.14), 'stoff')] if b.fein else [stoff(f0, 'stoff')])
        o.data.transform(Matrix.Translation((x, t, y)))
        b.dazu(o)


def stamm(b):
    drehkoerper(b, [(0.42, 0), (0.33, 0.6), (0.27, 4.8)], 0, 0, 0, 'gold1', 'stoff', 12)
    for x, y, t in ((-1.3, 4.9, 0.2), (1.4, 5.0, 0.1)):
        b.strang([(0, -3, 0), (x, -y, t)], 0.26, 'gold1', 'stoff', 7)
    if b.fein:
        for i in range(9):
            a = TAU * i / 9
            b.dazu(rohr('rinde', [(0.41 * math.sin(a), -0.41 * math.cos(a), 0.05), (0.33 * math.sin(a + 0.1), -0.33 * math.cos(a + 0.1), 0.7), (0.275 * math.sin(a - 0.1), -0.275 * math.cos(a - 0.1), 4.6)], 0.035, stoff(tint('gold1', -0.3), 'stoff'), 6))


teil(T, 'stamm', stamm)
teil(T, 'krone', krone)
T.fertig()
