"""Landekapsel Biene. Vorlage: Kegelstumpf, oben 2,8, unten 4 Zellen breit, 3 hoch, zwei Dreieckfenster, unten Goldfolie mit Luke"""
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
from muster import *

T = Teil('biene', 'Goldfolie zerknittert gebacken, Dreieckfenster und Luke als Geometrie')
H, F = z(3), z(1.05)
KEGEL = radius_aus([(z(2), 0), (z(1.4), H)])
haut = lambda h: KEGEL(h) - 0.012
W, G, ST = stoff('stahl5'), stoff(GOLD, 'metall'), stoff(STAHL, 'metall')


def kegel(fein):
    g, s, D = 0.012 if fein else 0, 160 if fein else 48, stoff(DUNKEL, 'metall')
    p = [(z(1.2), 0.05, D), (z(1.8), 0.05), (z(1.86), 0, G), (KEGEL(0), 0), (KEGEL(F), F), (haut(F) - g, F, stoff(FUGE('stahl5')) if fein else W), (haut(H - 0.08) - g, H - 0.08), (KEGEL(H), H - 0.08, ST), (KEGEL(H), H), (KEGEL(H) - 0.08, H), (KEGEL(H) - 0.11, H - 0.05), (z(0.4), H - 0.05)]
    o = [fasen(drehteil('kegel', p, s, W, unten=D, oben=ST), 0.008, 2 if fein else 1)]
    if fein:
        o += bleche(haut, F, H - 0.08, [90, 128, 232, 270, 0, 180], 'stahl5')
        o.append(knittern(drehteil('folie', [(KEGEL(F * i / 14) + 0.004, 0.01 + (F - 0.02) * i / 14) for i in range(15)], 170, G)))
        o += [nieten(haut, z(q), n, mische('stahl5', DUNKEL, 0.4)) for q, n in ((2.72, 28), (1.2, 36))]
    return o


def seit(dx, h):
    return math.degrees(math.asin(z(dx) / haut(z(h))))


def fenster(fein):
    """Zwei Dreiecke wie bei der alten Mondfähre, dazu ein kleines Bullauge hinten"""
    o, n = [], 3 if fein else 1
    for s in (-1, 1):
        for name, p, y, m, f in (('rahmen', [(0.25, 2.5), (1.15, 2.3), (0.3, 1.45)], (-0.045, 0.05), stoff(TINTE, 'metall'), 0.012), ('glas', [(0.35, 2.38), (0.98, 2.24), (0.38, 1.65)], (-0.052, -0.03), stoff('petrol5', 'kunststoff'), 0.004)):
            q = prisma(name, [(s * z(x - 0.6), z(h - 2.08)) for x, h in p], y, m, f, n)
            q.data.transform(Matrix.Rotation(-math.pi / 2, 4, 'X'))  # flach hinlegen, vorn wird oben
            o.append(aufsetzen(q, haut, 2.08, seit(s * 0.6, 2.08)))
    return o + [aufsetzen(q, haut, 2.1, 180) for q in bullauge(fein, 0.34, False)]


def luken(fein):
    o, n, D = [], 3 if fein else 1, stoff('schiefer', 'metall')
    for seite in (0, 180):
        t = [quader('rahmen', (-z(0.5), z(0.5)), (-z(0.42), z(0.42)), (-0.06, 0.035), D, 0.014, n), quader('tuer', (-z(0.38), z(0.38)), (-z(0.32), z(0.32)), (0.0, 0.05), stoff(TINTE, 'metall'), 0.012, n), rohr('griff', [(-0.07, 0, 0.045), (-0.07, 0, 0.085), (0.07, 0, 0.085), (0.07, 0, 0.045)], 0.011, ST, 16 if fein else 8)]
        if fein:
            for x in (-0.46, 0.46):
                for y in (-0.36, 0.36):
                    k = drehteil('schraube', [(0.011, 0.03), (0.011, 0.04), (0.007, 0.043)], 10, ST, oben=ST)
                    k.data.transform(Matrix.Translation((z(x) * 0.95, z(y), 0)))
                    t.append(k)
        o += [aufsetzen(q, KEGEL, 0.46, seite) for q in t]
    return o


T.stueck('kegel', kegel)
T.stueck('fenster', fenster)
T.stueck('scheibe', lambda fein: [aufsetzen(scheibe(fein, 0.34), haut, 2.1, 180)])
T.stueck('luken', luken)
T.stueck('duesen', lambda fein: [aufsetzen(q, haut, 1.55, s) for s in (62, 118, 242, 298) for q in lageduese(fein)])
T.fertig()
