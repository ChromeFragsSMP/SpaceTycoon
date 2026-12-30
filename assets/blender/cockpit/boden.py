"""Boden. Vorlage: buildRoom() mit deck aus js/ego/textures.js: Trittblech mit Rautenmuster, 16 Rauten je Platte, in den Laufwegen blank."""
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
from kabine import *

T = modell('boden', 'Die Rauten sind gebacken, das Netz ist eine Fläche')
T.umgebung = raumschatten()
BLECH, BLANK, FUGE = stoff(BLECH_, 'metall'), stoff(RAUTE, 'metall'), stoff(SCHWARZ, 'lack')
MASS, y = 1.1, UNTEN  # Platten je Meter wie in der Vorlage
ORT = T4((0, y, 0)) @ RX(-math.pi / 2)  # x bleibt, y der Tafel zeigt nach vorn (-z), z nach oben


def blech(fein):
    rand = [(-1.42, -HINTEN), (1.42, -HINTEN), (1.42, 1.75), (-1.42, 1.75)]
    if not fein:
        bm = bmesh.new()
        bm.faces.new([bm.verts.new((*p, 0)) for p in rand])
        return [setze(netz('blech', bm, [BLECH]), ORT)]
    o, w, r = [platte('fuge', rand, -0.0045, -0.006, FUGE, True, 0.0002, 0.0005)], 1 / MASS, random.Random(5)
    for i in range(-2, 2):
        for j in range(-2, 2):
            p = schnittmenge(rechteck((i + 0.5) * w, (j + 0.5) * w, w, w), rand)
            if p:
                o.append(platte('blech', einzug(p, 0.002), 0, -0.0045, BLECH, True, 0.0015, 0.006))
    bm = bmesh.new()  # alle Rauten in einem Netz: flache Buckel
    c = w / 16
    for i in range(-32, 32):
        for j in range(-32, 32):
            x, q = (i + 0.5) * c, (j + 0.5) * c
            if not (abs(x) < 1.4 and -HINTEN + 0.02 < q < 1.73):
                continue
            a, blank = (0.785 if (i + j) % 2 else -0.785), 1
            u, v = Vector((math.cos(a), math.sin(a))) * 12 / 512 * w, Vector((-math.sin(a), math.cos(a))) * 3.6 / 512 * w
            ringe = [[bm.verts.new((x + (u.x * math.cos(t) + v.x * math.sin(t)) * k, q + (u.y * math.cos(t) + v.y * math.sin(t)) * k, hh)) for t in (TAU * m / 14 for m in range(14))] for k, hh in ((1.12, -0.0002), (1, 0.0008), (0.8, 0.0014))]
            for a_, b_ in zip(ringe, ringe[1:]):
                for m in range(14):
                    bm.faces.new((a_[m], a_[(m + 1) % 14], b_[(m + 1) % 14], b_[m]))
            bm.faces.new(ringe[-1])
    o.append(netz('rauten', bm, [BLANK]))
    for i in range(-2, 2):  # Schrauben in den Plattenecken
        for j in range(-2, 2):
            for sx in (0.03, w - 0.03):
                for sy in (0.03, w - 0.03):
                    x, q = i * w + sx, j * w + sy
                    if abs(x) < 1.38 and -HINTEN + 0.03 < q < 1.7:
                        n = fasen(drehteil('schraube', [(0.009, -0.001), (0.009, 0.0018)], 24, stoff(STAHL_, 'metall'), oben=stoff(STAHL_, 'metall')), 0.0008, 2)
                        anwenden(n)
                        n.data.transform(T4((x, q, 0)))
                        o.append(n)
    return [setze(q, ORT) for q in o]


T.stueck('blech', blech)
T.fertig()
