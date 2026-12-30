"""Triebwerk Bora. Vorlage: 4 x 4 Zellen, zwei Glocken nebeneinander, Wappen am Schubring"""
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
from muster import *

def pumpe(fein):
    p = [(z(0.2), z(2.1)), (z(0.28), z(2.2)), (z(0.28), z(3.3))]
    o = [fasen(drehteil('pumpe', p, 48 if fein else 18, stoff(GLOCKE, 'metall'), unten=stoff(DUNKEL, 'metall')), 0.02, 3 if fein else 1)]
    for s in (-1, 1):
        o.append(rohr('leitung', [(0, s * z(0.25), z(2.5)), (0, s * z(0.8), z(2.5)), (0, s * z(1.05), z(2.75)), (0, s * z(1.05), z(3.1))], 0.04, stoff(STAHL if s < 0 else GOLD, 'metall'), 20 if fein else 8))
    return o


def zeichen(fein):
    """Wappen am Schubring, vorn und hinten"""
    o = []
    for s in (0, 180):
        o.append(aufsetzen(drehteil('schild', [(z(0.26), 0), (z(0.26), 0.012)], 48 if fein else 24, stoff(ORANGE), oben=stoff(ORANGE)), lambda _: z(2) - 0.004, 3.65, s))
        if fein:
            o += wappen(lambda _: z(2) + 0.0085, 3.65, 0.24, 2, 4, s)
    return o


triebwerk('bora', 0.7, (1.5, 0.7, 1.5), [(s * 0.95, 0, 1.3, 0.8, 1.9, 2.7, GLOCKE, 6) for s in (-1, 1)], 'Zwei Glocken, Pumpe und Leitungen dazwischen als Geometrie', {'pumpe': pumpe, 'wappen': zeichen}, 40)
