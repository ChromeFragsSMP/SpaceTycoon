"""Bordrechner Fink. Vorlage: 4 x 1 Zellen, dunkler Ring, fünf Lampen, ein Anzeigefeld"""
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
from muster import *

T = Teil('fink', 'Lampen und Anzeige als Geometrie, vorn und hinten gleich')
R = z(2)


def ring(fein):
    return rumpf(fein, 4, 0, 1, 'stahl2', kopf=(0.16, STAHL, 'metall'), fuss=(0.16, STAHL, 'metall'), stoesse=8, klasse='metall')


def lampen(fein):
    o = []
    for s in (0, 180):
        for i, f in enumerate(('moos4', 'gold3', 'moos4', 'petrol5', 'rot3')):
            q = [fasen(drehteil('fassung', [(z(0.13), -0.03), (z(0.13), 0.012)], 24 if fein else 12, stoff(TINTE, 'metall'), oben=stoff(TINTE, 'metall')), 0.004, 2 if fein else 1), drehteil('lampe', [(z(0.1) * math.cos(a), 0.012 + 0.014 * math.sin(a)) for a in (0, 0.6, 1.2)], 24 if fein else 12, stoff(f, 'kunststoff'), oben=stoff(f, 'kunststoff'))]
            o += [aufsetzen(k, lambda _: R - 0.014, 0.5, s + winkel(0.6 + i * 0.36, 4)) for k in q]
    return o


def anzeige(fein):
    bild_ = (bild([(-0.4, 0.54), (0.1, 0.54), (0.1, 0.6), (-0.4, 0.6)], 'moos4', klasse='kunststoff'), bild([(-0.4, 0.4), (0.3, 0.4), (0.3, 0.46), (-0.4, 0.46)], 'moos4', klasse='kunststoff'))
    return [q for s in (0, 180) for q in tafel(fein, 4, 3, 0.28, 1, 0.44, 'kohle', bild_, s, klasse='kunststoff')]


T.stueck('ring', ring)
T.stueck('lampen', lampen)
T.stueck('anzeige', anzeige)
T.fertig()
