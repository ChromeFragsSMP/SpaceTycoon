"""Atomtriebwerk Polarlicht. Vorlage: 4 x 6 Zellen, Reaktor mit grünem Band, rote Kühlrippen links und rechts"""
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
from muster import *

W, R = 4, z(1.45)


def reaktor(fein):
    F, D, g = stoff('fels5'), stoff(DUNKEL, 'metall'), 0.012 if fein else 0
    p = [(z(0.7), z(2.8), D), (R - 0.02, z(3.3)), (R, z(3.34), F), (R, z(5.62))]
    o = [fasen(drehteil('reaktor', p, 160 if fein else 48, D, unten=D), 0.012, 3 if fein else 1)]
    r = lambda _: R
    if fein:
        o.append(drehteil('band', [(R + 0.0015, z(4.3)), (R + 0.0015, z(4.8))], 160, stoff('moos3')))
        o += [schild(lambda _: R + 0.0015, 'ATOM', 4.54, 0.34, TINTE, 2, W, seite=s) for s in (0, 180)]
        o += [nieten(r, z(q), 32, mische('fels5', 'kohle', 0.4)) for q in (3.5, 5.45)]
        for q in (4.2, 4.9):
            o.append(drehteil('fuge', [(R + 0.001, z(q) - 0.008), (R + 0.001, z(q) + 0.008)], 160, stoff(FUGE('fels5'))))
    return o


def kuehler(fein):
    """Kühlkörper mit sechs Rippen je Seite"""
    o = []
    for s in (-1, 1):
        a, b = sorted((s * z(1.45), s * z(1.96)))
        o.append(quader('koerper', (a, b), (-0.2, 0.2), (z(3), z(5.4)), stoff(TINTE, 'metall'), 0.02, 3 if fein else 1))
        a, b = sorted((s * z(1.47), s * z(2)))
        rippe = quader('rippe', (a, b), (-0.24, 0.24), (z(3.28), z(3.38)), stoff(ORANGE), 0.008, 3 if fein else 1)
        o.append(reihe(rippe, 6, (0, 0, z(0.38))))
    return o


triebwerk('polarlicht', 0.4, (0.72, 2.6, 3.2), [(0, 0, 3.1, 1, 3.5, 2.9, 'fels3', 7)], 'Reaktor und Kühlrippen als Geometrie', {'reaktor': reaktor, 'kuehler': kuehler})
