"""Tanne, 10 m hoch. Vorlage: fir() mit h = 10"""
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
from gelaende import *

T = modell('tanne', 'Vier Etagen mit gezacktem Rand')
T.kaefig, T.strahl, T.ao_weite = 0.34, 1.0, 1.2


def baum(b):
    drehkoerper(b, [(0.3, 0), (0.26, 1.5)], 0, 0, 0, 'sand1', 'stoff', 10)
    for i in range(4):
        y, w, h, n = 1 + 2 * i, 2.5 - 0.48 * i, 3.6, 72 if b.fein else 18
        m = [stoff(tint('petrol3', i * 0.07), 'stoff'), stoff(tint('petrol3', i * 0.07 - 0.2), 'stoff')]
        bm = bmesh.new()
        stufen = 7 if b.fein else 2
        ringe = []
        for j in range(stufen):
            q = j / stufen
            ringe.append([])
            for k in range(n):
                a = TAU * k / n
                z_ = (1 if (k * 18 // n) % 2 else 0.86) if not b.fein else 0.93 + 0.07 * math.cos(a * 9 + 0.17)
                r = w * (1 - q) * (z_ + (0.05 * math.sin(a * 27 + j * 2.1) if b.fein else 0))
                ringe[-1].append(bm.verts.new((r * math.sin(a), -r * math.cos(a), y + h * q - (0.12 * (z_ - 0.93) / 0.07 if j == 0 else 0))))
        spitze = bm.verts.new((0, 0, y + h))
        for j in range(stufen - 1):
            for k in range(n):
                f = bm.faces.new((ringe[j][k], ringe[j][(k + 1) % n], ringe[j + 1][(k + 1) % n], ringe[j + 1][k]))
                f.material_index = 1 if b.fein and noise.noise(Vector((math.sin(TAU * k / n) * 5, math.cos(TAU * k / n) * 5, j * 1.7 + i * 9))) > 0.12 else 0
        for k in range(n):
            bm.faces.new((ringe[-1][k], ringe[-1][(k + 1) % n], spitze))
        u = bm.verts.new((0, 0, y + 0.5))
        for k in range(n):
            bm.faces.new((ringe[0][(k + 1) % n], ringe[0][k], u)).material_index = 1
        b.dazu(werk_objekt('etage', bm, m))


teil(T, 'baum', baum)
T.fertig()
