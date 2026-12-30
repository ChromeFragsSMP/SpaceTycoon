"""Golfball. Vorlage: drawFind(), Form golfball"""
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
from gelaende import *

T = modell('fund_golfball', 'Dellen gebacken')
T.ao_weite = 0.6


def stueck(b):
    if not b.fein:
        b.kugel(0, 0, 0.72, 0, CREME, 'kunststoff', 32, 16)
        return
    bm = bmesh.new()
    bmesh.ops.create_icosphere(bm, subdivisions=7, radius=1)
    n = 220
    punkte = np.array([(math.sqrt(1 - h * h) * math.cos(i * 2.399963), math.sqrt(1 - h * h) * math.sin(i * 2.399963), h) for i, h in ((i, 1 - 2 * (i + 0.5) / n) for i in range(n))])
    for v in bm.verts:
        w = math.acos(min(1.0, float((punkte @ np.array(v.co)).max())))
        v.co *= 0.72 - 0.028 * max(0.0, 1 - (w / 0.105) ** 2)
    m = [stoff('creme', 'kunststoff'), stoff(mische('creme', 'schiefer', 0.22), 'kunststoff')]
    for f in bm.faces:
        f.material_index = int(f.calc_center_median().length < 0.7)
    b.dazu(werk_objekt('ball', bm, m))


teil(T, 'golfball', stueck)
T.fertig()
