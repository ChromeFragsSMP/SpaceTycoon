"""Triebwerksgondeln links und rechts vor dem Fenster. Vorlage: podMeshes() in js/ego/autopilot.js: kurze Glocke mit Kegel, daran eine Tragfläche mit Schlitzen."""
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
from kabine import *

T = modell('gondeln', 'Beide Gondeln in einer Datei. Den Strahl zeichnet das Spiel', 0.008, 0.02)
HELL, RA, ST, GL = stoff(HUELLE), stoff(RAHMEN), stoff(STAHL_, 'metall'), stoff(GLOCKE, 'metall')


def glocke(s):
    def f(fein):
        x = s * 1.55
        m = T4((x, -0.44, -3.1)) @ RX(math.pi / 2)
        o = [dreh('huelle', [(0.06, 0.17), (0.12, -0.17), (0.106, -0.17), (0.05, 0.05)][::-1], 40, HELL, m, fein, 0.004, unten=GL, oben=HELL, feinseg=96), reif('ring', 0.0785, 0.004, ST, T4((x, -0.44, -3.04)), fein, 32, 10, True), reif('ring', 0.112, 0.006, ST, T4((x, -0.44, -3.25)), fein, 32, 10, True)]
        return o
    return f


def flaeche_(s):
    def f(fein):
        m = T4((s * 1.22, -0.52, -2.95)) @ RY(s * 0.3) @ RZ(s * 0.16)
        o = [setze(platte('oben', rechteck(0, 0, 0.8, 0.42), 0.011, 0, HELL, fein, 0.004, 0.012, [(0, -0.13, 0.68, 0.01, 0.004), *schlitze_(s * 0.12, 0.07, 0.2, 0.09, 3)], RA), m @ RX(-math.pi / 2)),
             setze(platte('unten', rechteck(0, 0, 0.8, 0.42), 0.011, 0, HELL, fein, 0.004, 0.012), m @ RX(math.pi / 2))]
        return o
    return f


for s, n in ((1, 'r'), (-1, 'l')):
    T.stueck('glocke_' + n, glocke(s))
    T.stueck('flaeche_' + n, flaeche_(s))
T.fertig()
