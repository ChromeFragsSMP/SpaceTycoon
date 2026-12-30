"""Ionentriebwerk Irrlicht. Vorlage: 4 x 2 Zellen, heller Rumpf mit Anzeige, unten ein Kranz blauer Düsen"""
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
from muster import *

T = Teil('irrlicht', 'Düsenkranz als Geometrie. Das Blau ist Lack, leuchten lässt es erst das Spiel')
schubring(T, 0.36)
R, D, B = z(1.7), stoff(DUNKEL, 'metall'), stoff('see5', 'kunststoff')


def koerper(fein):
    H, s = stoff('stahl5'), 160 if fein else 48
    o = [fasen(drehteil('rumpf', [(R, z(0.7)), (R, z(1.66))], s, H), 0.01, 1)]
    if fein:
        o += bleche(lambda _: R + 0.003, z(0.76), z(1.62), [20 + 60 * i for i in range(6)], 'stahl5', dicke=0.01)
        o.append(nieten(lambda _: R + 0.003, z(1.52), 32, mische('stahl5', 'kohle', 0.4), gross=0.014))
    p = [(z(0.6), z(0.28)), (z(1.84), z(0.28)), (z(1.88), z(0.34)), (z(1.88), z(0.76)), (z(1.7), z(0.8))]
    o.append(fasen(drehteil('ring', p, s, D, unten=stoff('kohle', 'metall')), 0.014, 3 if fein else 1))
    return o


def anzeige(fein):
    o, r = [], lambda _: R + 0.003
    for s in (0, 180):
        a = winkel(1.15, 4) + s
        o.append(wickle(quader('anzeige', (-z(0.55), z(0.55)), (-0.014, 0.004), (z(1.02), z(1.42)), stoff('kohle', 'kunststoff'), 0.006, 2 if fein else 1), r, a))
        if fein:
            o.append(wickle(quader('balken', (-z(0.45), z(0.15)), (-0.016, 0.004), (z(1.2), z(1.28)), B), r, a))
    return o


def duesen(fein):
    o = []
    for r, n in ((1.62, 24), (1.1, 14)):
        d = drehteil('duese', [(z(0.1), 0.0), (z(0.1), z(0.29))], 20 if fein else 8, B, unten=stoff(mische('see5', 'kohle', 0.3), 'kunststoff'))
        d.data.transform(Matrix.Translation((0, -z(r), 0)))
        o.append(kreis(d, n))
    return o


T.stueck('koerper', koerper)
T.stueck('anzeige', anzeige)
T.stueck('duesen', duesen)
T.fertig()
