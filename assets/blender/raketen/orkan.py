"""Triebwerk Orkan. Vorlage: 6 x 5 Zellen, außen zwei große Glocken, dahinter eine kürzere dunkle"""
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
from muster import *

T = Teil('orkan', 'Vier Glocken im Kreuz: links und rechts die großen, vorn und hinten die kürzeren aus der Mitte der Vorlage')
SCH, G2 = stoff('schiefer', 'metall'), mische(GLOCKE, 'kohle', 0.22)
schubring(T, 0.9, 'ORKAN')


def rahmen(fein):
    R = z(2.7)
    p = [(R * 0.3, z(3.36)), (R - 0.1, z(3.36)), (R, z(3.46)), (R, z(4.02)), (R - 0.06, z(4.1))]
    o = [fasen(drehteil('rahmen', p, 128 if fein else 48, SCH, unten=stoff(TINTE, 'metall')), 0.03, 3 if fein else 2)]
    s = quader('strebe', (-0.05, 0.05), (-R - 0.012, -R + 0.05), (z(3.44), z(4.04)), stoff(DUNKEL, 'metall'), 0.016, 3 if fein else 1)
    s.data.transform(Matrix.Rotation(TAU / 24, 4, 'Z'))
    o.append(kreis(s, 12))
    if fein:
        o.append(nieten(lambda _: R, z(3.95), 48, STAHL, 'metall', 0.014))
    return o


def pumpe(fein):
    """Turbopumpe und Leitungen in der Mitte zwischen den Glocken"""
    p = [(0.1, z(2.2)), (0.24, z(2.3)), (0.26, z(2.8)), (0.16, z(2.95)), (0.16, z(3.4))]
    o = [fasen(drehteil('pumpe', p, 64 if fein else 16, stoff(STAHL, 'metall'), unten=stoff(DUNKEL, 'metall')), 0.03, 3 if fein else 1)]
    for i in range(4):
        a = TAU * (i + 0.5) / 4
        c, s = math.sin(a), -math.cos(a)
        o.append(rohr('leitung', [(0.2 * c, 0.2 * s, z(2.55)), (0.42 * c, 0.42 * s, z(2.55)), (0.55 * c, 0.55 * s, z(2.75)), (0.55 * c, 0.55 * s, z(3.42))], 0.045, stoff(GOLD if i % 2 else STAHL, 'metall'), 20 if fein else 6))
    return o


T.stueck('rahmen', rahmen)
T.stueck('pumpe', pumpe)
for i, (x, y, b, hoch, farbe) in enumerate(((-1.95, 0, 2, 3.5, GLOCKE), (1.95, 0, 2, 3.5, GLOCKE), (0, -1.95, 1.9, 3.2, G2), (0, 1.95, 1.9, 3.2, G2))):
    T.stueck(f'glocke{i + 1}', lambda fein, x=x, y=y, b=b, hoch=hoch, farbe=farbe: [bewege(o, (z(x), z(y), z(3.5 - hoch))) for o in glocke(fein, 0.9 if hoch > 3.3 else 0.8, b, hoch, farbe, 5, 28)])
T.fertig()
