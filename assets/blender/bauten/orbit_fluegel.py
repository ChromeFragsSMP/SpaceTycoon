"""Solarflügel der Orbitalstation. Vorlage: Mast 11 m, daran zwei blaue Tafeln von je 4,2 x 4,1 m"""
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
from bauwerk import *

T = Teil('orbit_fluegel', 'Obere Hälfte, das Spiel setzt sie gespiegelt auch nach unten. Zellen vorn und hinten gebacken', BILD)


def mast(fein):
    s = 24 if fein else 10
    o = [rohr('mast', [(0, 0, 0), (0, 0, 11)], 0.175, stoff('stahl3', 'metall'), s)]
    for h in (1.2, 6.65, 10.95):
        o.append(fasen(drehteil('schelle', [(0.24, h - 0.05), (0.24, h + 0.05)] if h < 10 else [(0.24, 10.9), (0.24, 11)], 48 if fein else 16, stoff('schiefer', 'metall'), unten=stoff('schiefer', 'metall'), oben=stoff('schiefer', 'metall')), 0.01, 2 if fein else 1))
    return o


def tafeln(fein):
    o, Z, L = [], stoff('see3', 'kunststoff'), stoff('see5', 'metall')
    for h in (2.4, 6.8):
        o.append(quader('rahmen', (-2.1, 2.1), (-0.05, 0.05), (h, h + 4.1), stoff('fels5'), 0.012 if fein else 0, 2))
        for s in (-1, 1):
            v = s * 0.052
            for x0, x1 in ((-1.95, -0.05), (0.05, 1.95)):
                o.append(quader('zellen', (x0, x1), sorted((v - s * 0.02, v + s * 0.008)), (h + 0.15, h + 3.95), Z, 0.003 if fein else 0, 1))
            if fein:
                v += s * 0.008
                for i in range(1, 12):
                    b = 0.03 if i % 2 == 0 else 0.008
                    o.append(quader('leiter', (-1.94, 1.94), (v - 0.003, v + 0.003), (h + i * 4.1 / 12 - b, h + i * 4.1 / 12 + b), L))
                for i in range(-9, 10):
                    if i:
                        o.append(quader('leiter', (i * 0.195 - 0.005, i * 0.195 + 0.005), (v - 0.002, v + 0.002), (h + 0.16, h + 3.94), L))
            o.append(quader('mittelholm', (-0.05, 0.05), sorted((s * 0.05, s * 0.075)), (h, h + 4.1), L, 0.01 if fein else 0, 2))
    for q in o:  # vor dem Mast, wie gezeichnet
        bewege(q, (0, -0.24, 0))
    return o


T.stueck('mast', mast)
T.stueck('tafeln', tafeln)
T.fertig()
