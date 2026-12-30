"""Gewächshaus über Tage. Vorlage: Glaskuppel mit Stahlrippen, zwei Etagen Beete, rosa Pflanzenlicht"""
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
from bauwerk import *

T = Teil('gewaechs', 'Kuppel aus Glas als eigener Knoten, Pflanzenlicht getrennt schaltbar', BILD)


def boden(b):
    b.fuss(4.6, 0.5)
    b.dazu(drehteil('innenboden', [(b.L(4.1), b.L(0.48)), (b.L(4.1), b.L(0.54))], 96 if b.fein else 32, stoff('schiefer', 'metall'), oben=stoff('schiefer', 'metall')))


def bogen(b):
    b.meridiane(4.3, 0.4, (0, 57, 90, 123), 0.2)
    b.reif(3.5, 2.9, 0.18)


bau(T, 'boden', boden, '')
bau(T, 'bogen', bogen, '')
bau(T, 'beete', lambda b: beete(b, 1.9, 8.1, 7.5, 0, True), '')
bau(T, 'licht', lambda b: beetlicht(b, 2.55, 7.45, 7.5, 0, True), 'licht')
bau(T, 'glas', lambda b: b.glaskuppel(4.28, 0.4), 'glas')
T.fertig()
