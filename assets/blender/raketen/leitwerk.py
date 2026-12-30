"""Leitwerk. Vorlage: Trapez 3 x 4 Zellen, rot, helle Vorderkante, cremefarbenes Ruder mit Fuge"""
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
from muster import *

T = Teil('leitwerk', 'Eine Hälfte gebaut, gespiegelt. Ruder mit echter Fuge')
# Linien quer über die Flosse: Höhe an der Wurzel und an der Spitze (Zellen, von oben), halbe Dicke, Farbe bis zur nächsten Linie
LINIEN = [(0, 2.8, 0.0, 'kante'), (0.12, 2.86, 0.45, 'kante'), (0.55, 3.2, 0.85, 'rot'), (1.8, 3.4, 1.0, 'rot'), (3.04, 3.58, 0.9, 'fuge'), (3.1, 3.62, 0.78, 'fuge'), (3.16, 3.66, 0.85, 'creme'), (3.9, 4.3, 0.4, 'creme'), (4, 4.4, 0.0, 'creme')]
FARBE = {'kante': mische(ORANGE, 'creme', 0.25), 'rot': ORANGE, 'fuge': TINTE, 'creme': CREME}
QUER = [0, 0.04, 0.33, 0.66, 0.95, 1]


def flosse(fein):
    bm, mats, ecken = bmesh.new(), [stoff(FARBE[k]) for k in FARBE], []
    for u in QUER:
        d = z(0.17) * (1 - 0.55 * u) * (0.55 if u == 1 else 1)
        ecken.append([bm.verts.new((z(3 * u), -d * t, z(4 - (a + (b - a) * u)))) for a, b, t, _ in LINIEN])
    for i in range(len(QUER) - 1):
        for j in range(len(LINIEN) - 1):
            bm.faces.new((ecken[i][j], ecken[i + 1][j], ecken[i + 1][j + 1], ecken[i][j + 1])).material_index = list(FARBE).index(LINIEN[j][3])
    # Wurzel und Spitze schließen
    for reihe_, ende in ((ecken[0], 0), (ecken[-1], 1)):
        mitte = [bm.verts.new((v.co.x, 0, v.co.z)) if 0 < j < len(LINIEN) - 1 else v for j, v in enumerate(reihe_)]
        for j in range(len(LINIEN) - 1):
            e = list(dict.fromkeys((reihe_[j], reihe_[j + 1], mitte[j + 1], mitte[j])))
            bm.faces.new(e).material_index = list(FARBE).index(LINIEN[j][3])
    o = werk_objekt('flosse', bm, mats)
    aus = [spiegel(o)]
    if fein:
        dick = lambda x: z(0.17) * (1 - 0.55 * x / z(3))
        for i in range(9):  # Holm: eine Nietenreihe quer über die Fläche, wie in der Vorlage
            x = z(0.35 + i * 0.3)
            for s in (-1, 1):
                n = drehteil('niete', [(0.02, 0), (0.017, 0.007), (0.01, 0.011)], 10, stoff(mische(ORANGE, 'kohle', 0.35)), oben=stoff(mische(ORANGE, 'kohle', 0.35)))
                n.data.transform(Matrix.Translation((x, s * dick(x) * 0.985, z(4 - 1.9 - i * 0.172))) @ Matrix.Rotation(-s * math.pi / 2, 4, 'X'))
                aus.append(n)
    return aus


def fuss(fein):
    """Beschläge an der Wurzel und Ruderlager"""
    o = [quader('schiene', (0, 0.05), (-0.11, 0.11), (z(0.3), z(3.2)), stoff(STAHL, 'metall'), 0.014, 3 if fein else 2)]
    for s in (-1, 1):
        l = fasen(drehteil('lager', [(0.08, 0), (0.08, 0.035), (0.045, 0.045)], 32 if fein else 16, stoff(DUNKEL, 'metall'), oben=stoff(STAHL, 'metall'), unten=stoff(DUNKEL, 'metall')), 0.008, 2 if fein else 1)
        l.data.transform(Matrix.Translation((z(0.4), s * 0.065, z(0.8))) @ Matrix.Rotation(-s * math.pi / 2, 4, 'X'))
        o.append(l)
    return o


T.stueck('flosse', flosse)
T.stueck('beschlag', fuss)
T.fertig()
