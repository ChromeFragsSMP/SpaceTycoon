"""Fallschirm. Vorlage: 2 x 1 Zellen, Haube von 1 auf 2 Zellen, rot-weiß gestreift, dunkler Fuß"""
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
from muster import *

T = Teil('schirm', 'Zwölf Bahnen, abwechselnd rot und creme, Nähte gebacken')
KEGEL = radius_aus([(z(1), z(0.18)), (z(0.5), z(1))])


def haube(fein):
    g = 0.006 if fein else 0
    p = [(KEGEL(z(0.18)) - 0.03, z(0.18)), (KEGEL(z(0.24)) - g, z(0.24)), (KEGEL(z(0.6)) - g, z(0.6)), (KEGEL(z(0.94)) - g, z(0.94)), (z(0.45), z(1)), (z(0.2), z(1))]
    o = [fasen(drehteil('haube', p, 144 if fein else 40, stoff(CREME, 'stoff'), oben=stoff(DUNKEL, 'stoff')), 0.012, 3 if fein else 2, 20)]
    if fein:
        for i in range(12):
            o += [wickle(b, KEGEL, 30 * i, 2) for b in bahn(ORANGE if i % 2 == 0 else CREME)]
    return o


def bahn(farbe):
    """Eine Stoffbahn, oben schmaler als unten"""
    b = lambda h: math.radians(30) * KEGEL((z(0.2) + z(0.96)) / 2) / 2
    q = quader('bahn', (-b(0), b(0)), (-0.001, 0.004), (z(0.2), z(0.96)), stoff(farbe, 'stoff'), 0.003)
    return [q]


def fuss(fein):
    D = stoff(DUNKEL, 'metall')
    o = [fasen(drehteil('fuss', [(z(0.3), 0), (z(1), 0), (z(1), z(0.2)), (z(0.6), z(0.2))], 144 if fein else 40, D, unten=D, oben=D), 0.014, 3 if fein else 2)]
    if fein:
        o.append(nieten(lambda _: z(1), z(0.1), 24, STAHL, 'metall', 0.013))
    return o


T.stueck('haube', haube)
T.stueck('fuss', fuss)
T.fertig()
