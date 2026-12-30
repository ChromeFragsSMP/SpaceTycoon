"""Probe, Form brocken. Vorlage: drawSample(). Zwei Farben in Papierweiß, das Spiel färbt sie"""
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
from gelaende import *

T = modell('probe_brocken', 'Fünf Körner eingeschlossen. Das Spiel dreht den Stein je Probe')
T.flach_fein = True


def koerner(b, o, farbe, wahl):
    for i, (a, h) in enumerate(((0.3, 0.2), (1.6, -0.1), (2.9, 0.3), (4.1, -0.25), (5.3, 0.05))):
        if i % 2 == wahl:
            p = aussen(o, (math.sin(a), -math.cos(a), h)) * 0.98
            b.kugel(p.x, -p.z, 0.08, p.y, farbe, 'gummi', 8, 5)


def farbe1(b):
    o, z2 = gestein(b, 3)
    koerner(b, o, mische(BLANK, 'creme', 0.6), 0)
    b.dazu(behalte(o, z2, False))


def farbe2(b):
    o, z2 = gestein(b, 3)
    koerner(b, o, BLANK2, 1)
    b.dazu(behalte(o, z2))


teil(T, 'farbe1', farbe1, 'farbe1')
teil(T, 'farbe2', farbe2, 'farbe2')
T.gruppen = {'probe_brocken_farbe1': 1, 'probe_brocken_farbe2': 1}
T.fertig()
