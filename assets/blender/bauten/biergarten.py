"""Biergarten. Vorlage: Baum unter einer Glaskuppel, zwei Tische mit Krügen, Lichterkette, grüner Boden"""
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
from bauwerk import *

T = Teil('biergarten', 'Kuppel aus Glas, Lichterkette getrennt schaltbar', BILD)
KETTE = [(1.2, 5), (3.2, 5.5), (5, 5.1), (6.8, 5.5), (8.8, 5)]


def garten(b):
    b.fuss(4.6, 0.3, 'moos3')
    b.strang([(5.05, 7.8, 0.35), (5.05, 4, 0.35)], 0.42, 'haut2', 'stoff', 10)
    b.strang([(5.05, 5.2, 0.35), (5.9, 4.4, 0.35)], 0.2, 'haut2', 'stoff', 6)
    for i, (x, y, r, t) in enumerate(((4, 4.5, 1.25, 0.2), (6, 4.4, 1.3, 0.3), (5, 3.5, 1.4, 0.45), (5, 4.4, 1.2, 0.85))):
        b.felsbrocken(x, y, r, t, 'moos4' if i == 2 else 'moos3', 'stoff', i, 3, 0.2)


def geruest(b):
    b.meridiane(4.6, 0.02, (0, 60, 120), 0.18)


def tische(b):
    for x in (1.6, 6.3):
        t = -0.35
        b.kasten(x, 6.65, 2.1, 0.2, t, 0.6, 'haut3', 'lack', 0.012, 'tisch')
        for q in (x + 0.27, x + 1.67):
            for s in (-1, 1):
                b.strang([(q, 7.75, t + s * 0.24), (q, 6.8, t + s * 0.14)], 0.16, 'haut2', 'stoff', 6)
        for s in (-1, 1):
            b.kasten(x + 0.05, 7.15, 2, 0.14, t + s * 0.55, 0.22, 'haut3', 'lack', 0.01, 'bank')
            for q in (x + 0.3, x + 1.64):
                b.kasten(q, 7.28, 0.14, 0.44, t + s * 0.55, 0.16, 'haut2', 'lack', 0, 'fuss')
        for i, k in enumerate((0.6, 1.4)):
            s = -0.1 if i else 0.08
            b.turm(x + k, 6.15, 0.32, 0.5, t + s, GOLD, 'kunststoff', 14, 0)
            b.turm(x + k - 0.01, 6.05, 0.34, 0.16, t + s, 'creme', 'stoff', 14, 0)
            b.strang([(x + k + 0.3, 6.28, t + s), (x + k + 0.44, 6.32, t + s), (x + k + 0.44, 6.5, t + s), (x + k + 0.3, 6.54, t + s)], 0.06, GOLD, 'kunststoff', 6)
    b.strang([(x, y, -0.15 if 0 < i < 4 else 0) for i, (x, y) in enumerate(KETTE)], 0.06, TINTE, 'gummi', 6)


def licht(b):
    for (x, y), f in zip(((2, 5.3), (3.2, 5.6), (6.8, 5.6), (8, 5.3)), ('rot3', 'gold3', 'moos4', 'petrol5')):
        b.kugel(x, y + 0.05, 0.23, -0.12, f, 'kunststoff', 12, 7)


bau(T, 'garten', garten, '')
bau(T, 'bogen', geruest, '')
bau(T, 'tische', tische, '')
bau(T, 'licht', licht, 'licht')
bau(T, 'glas', lambda b: b.glaskuppel(4.58, 0.05), 'glas')
T.fertig()
