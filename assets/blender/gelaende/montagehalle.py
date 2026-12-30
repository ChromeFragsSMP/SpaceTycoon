"""Montagehalle. Vorlage: hall(), 46 m breit und 44 m hoch, Tor 18 x 38 m, Kran auf dem Dach"""
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
from gelaende import *

T = modell('montagehalle', 'Tor aus zwei Lamellen, die das Spiel neunmal setzt. Halleninneres mit Trägern als eigener Knoten')
V, H = -8, 5


def halle(b):
    F = FUGE(CREME) if b.fein else CREME
    d = tint(CREME, -0.17)
    D = FUGE(d) if b.fein else d
    grundriss(b, [(-23, V), (-11, V), (-11, V + 0.6), (-10, V + 0.6), (-10, H), (-23, H)], -44, 44, [F, CREME, 'fels2', 'stahl2', F, F])
    grundriss(b, [(8, V + 0.6), (9, V + 0.6), (9, V), (11, V), (11, V + 0.6), (23, V + 0.6), (23, H), (8, H)], -44, 44, ['fels2', CREME, F, CREME, D, D, F, 'stahl2'])
    for x, w in ((-11.02, 20.04),):  # Sturz über dem Tor
        offen(b.kasten(x, -44, w, 5, -6, 4, CREME if not b.fein else F, 'lack', 0, 'sturz'), 'oben', 'links', 'rechts', 'hinten')
        b.kasten(-11, -39, 20, 1, V + 1.6, 2, 'fels2', 'gummi', 0, 'laibung')
    tafeln(b, -23, -11, -44, -1, (6, 5.5), CREME, t=V)
    tafeln(b, -11, 9, -44, -39, (6.6, 5), CREME, t=V)
    tafeln(b, 9, 11, -44, -1, (2, 5.5), CREME, t=V)
    tafeln(b, 11, 23, -44, -1, (6, 5.5), d, t=V + 0.6)
    tafeln(b, V, H, -44, -1, (4.4, 5.5), CREME, x=-23, aus=-1)
    tafeln(b, V + 0.6, H, -44, -1, (4.2, 5.5), d, x=23)
    for x, w, t in ((-23.1, 12.1, V), (9, 2, V), (11, 12.1, V + 0.6)):
        b.kasten(x, -1, w, 1, t - 0.08, 0.2, 'stahl3', 'gummi', 0.05, 'sockel')
    offen(b.kasten(-24, -46, 35, 2.4, 0, H - V + 1.6, 'schiefer', 'gummi', 0.12, 'dach'), 'unten', 'rechts')
    offen(b.kasten(11, -46, 13, 2.4, 0.3, H - V + 1, DUNKEL, 'gummi', 0.12, 'dach'), 'unten', 'links')
    b.kasten(-23, -30, 9, 26, V - 0.06, 0.16, ORANGE, 'lack', 0.03, 'banner')
    for i in range(5):
        b.kasten(-21.6, -28 + i * 5, 6.2, 0.7, V - 0.17, 0.08, CREME, 'lack', 0.02, 'streifen')
    zeichen(b, -18.5, -36.5, 3.4, V - 0.03)
    b.text('MONTAGE', 16.5, -40.6, 1.55, TINTE, V + 0.56)
    for y in (-36, -30, -12):
        fenster(b, 12.6, y, 3, 2, 2.6, 0.9, V + 0.57)
    tuer(b, 15.6, -4.2, 3, 4.2, V + 0.57)
    b.kasten(15.2, -4.7, 3.8, 0.5, V + 0.1, 1, 'stahl2', 'metall', 0.04, 'vordach')
    gitter(b, 13, -20, 4, 3, V + 0.57)
    fallrohr(b, 22, -43.6, 42.6, V + 0.57)
    for x, w in ((-19, 5), (-10, 4), (15, 5)):  # Lüfter auf dem Dach
        offen(b.kasten(x, -46.5, w, 0.7, 3, 4, 'stahl3', 'metall', 0.08, 'luefter'), 'unten')


def kran(b):
    b.strang([(2, -46, 0), (2, -53, 0)], 0.7, STAHL, 'metall', 8)
    b.kasten(-8, -51.4, 22, 0.8, 0, 0.9, ORANGE, 'lack', 0.05, 'ausleger')
    b.kasten(-8.2, -51.2, 3, 1.6, 0, 1.3, 'stahl2', 'metall', 0.06, 'gegengewicht')
    for x in (-7.8, 13.8):
        b.strang([(2, -53, 0), (x, -51.3, 0)], 0.2, TINTE, 'metall', 6)
    b.strang([(11, -51, 0), (11, -48.6, 0)], 0.16, TINTE, 'metall', 6)
    b.kasten(10.6, -48.8, 0.8, 0.5, 0, 0.5, GOLD, 'lack', 0.04, 'haken')
    if b.fein:
        for i in range(17):
            b.kasten(-4.6 + i, -51.3, 0.08, 0.6, -0.46, 0.05, tint(ORANGE, -0.3), 'lack', 0, 'feld')


def innen(b):
    offen(b.kasten(-10, -38, 18, 38, H - 0.6, 0.4, FUGE('petrol2') if b.fein else 'petrol2', 'lack', 0, 'rueckwand'), 'hinten')
    tafeln(b, -10, 8, -38, 0, (4.5, 6.3), 'petrol2', t=H - 0.8)
    for i in range(6):
        b.kasten(-10, -6.2 - i * 6, 18, 0.5, H - 1.1, 0.6, tint('petrol2', 0.2), 'metall', 0.04, 'traeger')
    for x in (-10, -5.5, -1, 3.5, 7.4):
        b.kasten(x, -38, 0.6, 38, H - 1.0, 0.5, tint('petrol2', -0.25), 'metall', 0.04, 'stuetze')
    offen(b.kasten(-10, -0.3, 18, 0.3, (V + H) / 2, H - V - 1, 'schiefer', 'gummi', 0, 'boden'), 'unten')


def lamelle(farbe):
    def f(b):
        b.kasten(-10, -4.222, 18, 4.022, 0, 0.3, farbe, 'lack', 0.05, 'lamelle')
        if b.fein:
            for i in range(6):
                b.kasten(-9.8 + i * 2.96, -3.9, 2.8, 3.4, -0.17, 0.08, farbe, 'lack', 0.03, 'fuellung')
            b.nieten([(-9.95 + i * 0.99, y) for i in range(19) for y in (-4.05, -0.35)], -0.15, tint(farbe, -0.3), 0.06)
    return f


teil(T, 'halle', halle)
teil(T, 'kran', kran)
teil(T, 'innen', innen, 'innen')
teil(T, 'tor1', lamelle('stahl3'), 'tor1')
teil(T, 'tor2', lamelle('fels4'), 'tor2')
T.fertig()
