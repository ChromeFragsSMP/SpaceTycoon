"""Rundluke im Schott. Vorlage: buildRoom(): Wulst, Deckel in Petrol mit eingedrehter Rinne, Nabe, zwölf Schrauben, Handrad mit Kreuz."""
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
from kabine import *

T = modell('luke', 'Das Handrad ist ein eigener Knoten und dreht um seine z-Achse', 0.008, 0.02)
MITTE, RAD = T4((0, -0.12, HINTEN - 0.03)), T4((0, -0.12, HINTEN - 0.11))
DECKEL = MITTE @ RX(-math.pi / 2)  # die Höhe des Drehteils zeigt in den Raum
ST, MS, PET = stoff(STAHL_, 'metall'), stoff(MESSING, 'metall'), stoff(PETROL_)


def rahmen(fein):
    return [reif('wulst', 0.46, 0.045, ST, MITTE, fein, 56, 12)]


def deckel(fein):
    o = [dreh('deckel', [(0.44, -0.025), (0.44, 0.025), (0.34, 0.025), (0.325, 0.014), (0.2, 0.014), (0.185, 0.03), (0.03, 0.03)], 56, PET, DECKEL, fein, 0.004, feinseg=112)]
    if fein:  # Dichtung und Prägungen
        o += [reif('dichtung', 0.436, 0.003, stoff('fels1', 'gummi'), DECKEL @ RX(math.pi / 2) @ T4((0, 0, -0.0245)), True), *[reif('sicke', r, 0.0016, PET, DECKEL @ RX(math.pi / 2) @ T4((0, 0, -h)), True) for r, h in ((0.36, 0.0252), (0.42, 0.0252), (0.3, 0.0142), (0.225, 0.0142), (0.15, 0.0302), (0.09, 0.0302))]]
    return o


def nabe(fein):
    return [dreh('nabe', [(0.036, 0.029), (0.036, 0.075), (0.026, 0.092)], 28, MS, DECKEL, fein, 0.004, oben=MS)]


def schrauben(fein):
    o = []
    for i in range(12):
        w = (i + 0.5) / 12 * TAU
        m = DECKEL @ T4((math.cos(w) * 0.392, 0, math.sin(w) * 0.392))
        o.append(dreh('schraube', [(0.014, 0.0245), (0.014, 0.034)], 6, ST, m, fein, 0.002, oben=ST, feinseg=6))
        if fein:
            o.append(dreh('scheibe', [(0.019, 0.0245), (0.019, 0.0262)], 32, stoff(GLOCKE, 'metall'), m, True, 0.0006, oben=stoff(GLOCKE, 'metall')))
    return o


def rad(fein):
    p = Vector((0, -0.12, HINTEN - 0.11))
    o = [reif('kranz', 0.13, 0.014, MS, RAD, fein, 40, 12)]
    for v in (Vector((0, 0.12, 0)), Vector((0.12, 0, 0))):
        o.append(stange('speiche', p - v, p + v, 0.01, MS, fein, 10))
    return o + [dreh('kappe', [(0.02, -0.004), (0.02, 0.013), (0.014, 0.018)], 20, MS, RAD @ RX(-math.pi / 2), fein, 0.003, oben=MS)]


for n, f in (('rahmen', rahmen), ('deckel', deckel), ('nabe', nabe), ('schrauben', schrauben)):
    T.stueck(n, f)
T.stueck('rad', rad, 'luke_rad', W4 @ RAD @ ZURUECK)
T.fertig()
