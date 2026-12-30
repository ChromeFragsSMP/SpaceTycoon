"""Kommandozentrale. Vorlage: aufgeschnittene helle Kuppel, 8,4 Einheiten breit, innen Petrol mit zwei Pulten und zwei Schirmen, oben eine Schüssel"""
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
from bauwerk import *

T = Teil('zentrale', 'Aufgeschnittene Kuppel. Schüssel dreht sich, Schirme, Lämpchen und Blinklicht leuchten getrennt', BILD)
A = [(4.2, 0.4), (4.2, 1.9)] + quadkurve((4.2, 3.4), (4.0, 6.7), (0, 6.8), 8)
I = [(3.5, 0.75), (3.5, 1.9)] + quadkurve((3.5, 3.2), (3.2, 5.9), (0, 6.0), 8)


def schale(b):
    b.fuss()
    b.halbdreh(A, I, (CREME, 'lack'), ('petrol3', 'lack'))
    b.dazu(drehteil('boden', [(b.L(3.48), b.L(0.44)), (b.L(3.48), b.L(1))], 96 if b.fein else 32, stoff('schiefer', 'metall'), oben=stoff('schiefer', 'metall')))
    for x in (0.8, 8.5):  # Band auf der Schnittfläche, läuft außen weiter
        b.kasten(x + 0.02, 4.5, 0.66, 0.34, -0.004, 0.02, ORANGE)
    r = b.L(4.2)
    band = [(r + 0.004, b.L(3.14)), (r + 0.008, b.L(3.14)), (r + 0.008, b.L(3.48)), (r + 0.004, b.L(3.48))]
    b.halbdreh([(4.225, 3.14), (4.225, 3.48)], [(4.17, 3.14), (4.17, 3.48)], (ORANGE, 'lack'), (ORANGE, 'lack'), name='band')
    b.scheibe(8.35, 5.5, 0.45, -0.015, 0.03, ORANGE, fase=0.006)
    if b.fein:
        b.halbdreh([(3.47, 1.0), (3.47, 2.4)], [(3.42, 1.0), (3.42, 2.4)], ('petrol2', 'lack'), ('petrol2', 'lack'), name='sockel')
        for q in wappen(lambda _: 50, 0, 0.42, 5, 10):  # sehr weiter Bogen, praktisch eben
            q.data.transform(Matrix.Translation((b.X(8.35), 49.968, b.H(5.5))))
            b.dazu(q)
        b.nieten([(5 + s * 3.85, y) for s in (-1, 1) for y in (7.2, 6.4, 5.6, 4.1)], 0, 'schiefer', 0.022)
        for grad in range(112, 260, 23):  # Fugen der Kuppelbleche
            p = [(b.L(q + 0.01) * math.sin(math.radians(grad)), -b.L(q + 0.01) * math.cos(math.radians(grad)), b.L(h)) for q, h in A[1:-1]]
            b.dazu(rohr('fuge', p, 0.012, stoff(tint(CREME, -0.3)), 8))


def einrichtung(b):
    b.pult(6, 7, 2, 0.55, 1)
    b.pult(2.1, 7, 1.6, 0.55, 3)
    b.schirm(2.6, 3, 2.2, 1.4, 0.72, 0)
    b.schirm(5.1, 2.8, 2.4, 1.6, 0.72, 1)
    for x, y in ((3.7, 4.4), (6.3, 4.4)):
        b.strang([(x, y - 0.2, 0.8), (x, 7, 0.8)], 0.22, 'schiefer')
    b.kasten(4.45, 6.6, 0.9, 0.16, 0.25, 0.42, 'stahl1', 'stoff', 0.02, 'sitz')
    b.kasten(4.45, 5.65, 0.16, 1.0, 0.25, 0.4, 'stahl1', 'stoff', 0.02, 'lehne')
    b.turm(4.8, 6.7, 0.2, 0.3, 0.25, STAHL, 'metall', 12, 0)
    b.turm(3.03, 0.45, 0.14, 1.35, 0.25, STAHL, 'metall', 10, 0, name='mast')
    warnlampe(b, 5, 1.05, 0.05)


def schuessel(b):
    r, n = b.L(0.95), 12 if b.fein else 6
    o = huelle(drehteil('schuessel', [(r * math.sin(math.pi / 2 * (i + 0.15) / n), -r * math.cos(math.pi / 2 * (i + 0.15) / n)) for i in range(int(n * 0.98) + 1)], 64 if b.fein else 24, stoff('stahl5')), 0.014)
    s = rohr('strahler', [(0, 0, -r * 0.95), (0, 0, r * 0.15)], 0.022, stoff(TINTE, 'metall'), 12 if b.fein else 6)
    for q in (o, s):
        anwenden(q)
        q.data.transform(Matrix.Translation((b.X(3.1), 0.25, b.H(0.4))) @ Matrix.Rotation(-0.5, 4, 'Y') @ Matrix.Rotation(math.pi, 4, 'X'))
        b.dazu(q)


def licht(b):
    b.pult(6, 7, 2, 0.55, 1, True)
    b.pult(2.1, 7, 1.6, 0.55, 3, True)
    b.schirm(2.6, 3, 2.2, 1.4, 0.72, 0, True)
    b.schirm(5.1, 2.8, 2.4, 1.6, 0.72, 1, True)
    warnlampe(b, 5, 1.05, 0.05, licht=True)


bau(T, 'schale', schale, '')
bau(T, 'einrichtung', einrichtung, '')
bau(T, 'schuessel', schuessel, 'schuessel', (-0.95, 0.25, 3.8))
bau(T, 'licht', licht, 'licht')
T.fertig()
