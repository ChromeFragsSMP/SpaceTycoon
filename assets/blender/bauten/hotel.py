"""Hotel Zur Aussicht. Vorlage: helles Haus mit neun Fenstern, rotem Dach und Aufschrift, daneben eine kleine Glaskuppel mit Liege"""
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
from bauwerk import *

T = Teil('hotel', 'Fenster leuchten einzeln über drei Knoten, Kuppel aus Glas', BILD)
D = 1.9


def haus(b):
    b.kasten(1.2, 1, 6.2, 7, 0, D, CREME, 'lack', 0.07, 'haus')
    b.kasten(1, 0.7, 6.6, 0.5, 0, D + 0.2, ORANGE, 'lack', 0.03, 'dach')
    for s in (-1, 1):
        v = s * D / 2
        for r in range(3):
            for k in range(3):
                b.kasten(1.65 + k * 1.75, 2.3 + r * 1.35, 1.4, 1.1, v, 0.05, STAHL, 'metall', 0.012, 'fensterrahmen')
                b.kasten(1.6 + k * 1.75, 3.36 + r * 1.35, 1.5, 0.12, v + s * 0.02, 0.1, tint(CREME, -0.18), 'lack', 0.008, 'sims')
        b.text('HOTEL', 4.3, 1.75, 0.72, ORANGE, v, hinten=s > 0)
        if b.fein:
            for y in (2.12, 6.3):
                b.kasten(1.3, y, 6, 0.04, v, 0.006, tint(CREME, -0.25))
    v = -D / 2
    b.kasten(3.4, 6.35, 1.9, 1.65, v, 0.05, STAHL, 'metall', 0.012, 'tuerrahmen')
    b.kasten(3.5, 6.45, 1.7, 1.55, v - 0.02, 0.05, 'petrol3', 'lack', 0.01, 'tuer')
    b.kasten(3.1, 6.15, 2.5, 0.28, v - 0.16, 0.42, ORANGE, 'lack', 0.02, 'vordach')
    b.kasten(4.32, 6.5, 0.05, 1.5, v - 0.047, 0.01, TINTE, 'metall', 0, 'fuge')
    b.scheibe(4.62, 7.3, 0.07, v - 0.05, 0.04, GOLD, 'metall', 10)


def terrasse(b):
    m = stoff('fels4')
    o = drehteil('platte', [(b.L(1.5), 0), (b.L(1.5), b.L(0.12))], 48 if b.fein else 28, m, unten=m, oben=m)
    b.dazu(bewege(o, (b.X(8.4), 0, 0)))
    b.meridiane(1.5, 0.1, (0, 60, 120), 0.12, cx=8.4)
    b.kasten(7.65, 7.25, 0.7, 0.08, -0.1, 0.4, TINTE, 'metall', 0.01, 'tisch')
    b.strang([(7.95, 7.88, -0.1), (7.95, 7.3, -0.1)], 0.1, TINTE, 'metall', 8)
    b.zug([(8.45, 7.55), (9.2, 7.42), (9.55, 7.0), (9.6, 7.08), (9.25, 7.54), (8.45, 7.67)], 0.05, 0.36, ORANGE, 'stoff', 0.008, 'liege')
    for x in (8.6, 9.1):
        b.kasten(x, 7.55, 0.07, 0.33, 0.05, 0.3, TINTE, 'metall', 0, 'bein')


def fenster(g):
    def fn(b):
        for s in (-1, 1):
            for r in range(3):
                for k in range(3):
                    if (r + 2 * k) % 3 == g:
                        v = s * (D / 2 + 0.028)
                        b.kasten(1.75 + k * 1.75, 2.4 + r * 1.35, 1.2, 0.9, v, 0.02, 'gold4', 'kunststoff', 0, 'fenster')
                        if b.fein:
                            b.kasten(2.32 + k * 1.75, 2.4 + r * 1.35, 0.06, 0.9, v + s * 0.012, 0.012, STAHL, 'metall')
                            if g == 0:
                                b.scheibe(2.62 + k * 1.75, 3.05 + r * 1.35, 0.2, v + s * 0.011, 0.006, 'haut2')
    return fn


bau(T, 'haus', haus, '')
bau(T, 'terrasse', terrasse, '')
for g in range(3):
    bau(T, f'fenster{g + 1}', fenster(g), f'licht{g + 1}')
bau(T, 'glas', lambda b: b.glaskuppel(1.48, 0.1, 8.4), 'glas')
T.fertig()
