"""Stationskern Nest. Vorlage: 4 x 6 Zellen, hell, petrolfarbenes Band NEST, vier runde Fenster"""
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
from muster import *

T = Teil('station', 'Acht Fenster mit Rahmen, Kupplung oben. Leer: station_leer.glb')
r = lambda _: z(2) - 0.014
ORTE = [(h, winkel(x, 4) + s) for s in (0, 180) for h in (4.9, 3.4) for x in (1.1, 2.5)]


def rumpf_(fein):
    o = rumpf(fein, 4, 0, 6, 'stahl5', (1.2, 1.9, 2.4), [(1.2, 1.9, TEAL)], kopf=(0.3, STAHL, 'metall'), fuss=(0.3, STAHL, 'metall'), stoesse=6)
    if fein:
        o += [schild(lambda _: r(0) + 0.0015, 'NEST', 1.53, 0.5, CREME, 1.9, 4, seite=s) for s in (0, 180)]
    return o


T.stueck('rumpf', rumpf_)
T.stueck('fenster', lambda fein: [aufsetzen(q, r, h, a) for h, a in ORTE for q in bullauge(fein, 0.36, False)])
T.stueck('scheiben', lambda fein: [aufsetzen(scheibe(fein, 0.36), r, h, a) for h, a in ORTE])
T.fertig()
