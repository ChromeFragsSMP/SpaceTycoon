"""Lager über Tage. Vorlage: Halle aus Wellblech mit rundem Dach, offenes Tor mit Kisten, Aufschrift LAGER"""
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
from bauwerk import *

T = Teil('lager', 'Wellblech gebacken, Tor als echte Nische', BILD)
V, R = -1.5, 1.5


def halle(b):
    n = 16 if b.fein else 8
    H = [(4.4, 8), (4.4, 5.6)] + [(4.4 * math.cos(math.pi / 2 * i / n), 5.6 - 4.4 * math.sin(math.pi / 2 * i / n)) for i in range(1, n)] + [(0, 1.2)]
    tor, oben = 2.4, 4.4
    H = sorted(H + [(tor, 5.6 - math.sqrt(4.4 ** 2 - tor ** 2))], key=lambda p: -p[1])
    bm, m = bmesh.new(), [stoff('fels5'), stoff('fels2', 'metall')]
    P = lambda x, y, t: bm.verts.new((b.X(5 + x), t, b.H(y)))
    f = lambda e_, k=0: setattr(bm.faces.new(e_), 'material_index', k)
    U = [(d, y) for d, y in H] + [(-d, y) for d, y in H[-2::-1]]  # Umriss von rechts unten über den First nach links unten
    seite, dach = [p for p in H if p[0] >= tor], [p for p in U if abs(p[0]) <= tor]
    teile = [seite + [(tor, oben), (tor, 8)], [(-x, y) for x, y in seite] + [(-tor, oben), (-tor, 8)], dach + [(-tor, oben), (tor, oben)]]
    bmesh.ops.triangulate(bm, faces=[bm.faces.new([P(x, y, V) for x, y in t]) for t in teile])  # drei Stücke ohne Einbuchtung
    for (x0, y0), (x1, y1) in zip(U, U[1:]):
        f([P(x0, y0, V), P(x0, y0, R), P(x1, y1, R), P(x1, y1, V)])
    for (d0, y0), (d1, y1) in zip(H, H[1:]):
        f([P(d0, y0, R), P(-d0, y0, R)] + ([P(-d1, y1, R), P(d1, y1, R)] if d1 > 0 else [P(0, y1, R)]))
    N = V + 1.3  # Nische hinter dem Tor
    for s in (-1, 1):
        f([P(s * tor, 8, V), P(s * tor, oben, V), P(s * tor, oben, N), P(s * tor, 8, N)][::s], 1)
    f([P(-tor, oben, V), P(tor, oben, V), P(tor, oben, N), P(-tor, oben, N)][::-1], 1)
    f([P(-tor, 8, N), P(tor, 8, N), P(tor, oben, N), P(-tor, oben, N)], 1)
    f([P(-tor, 8, V), P(tor, 8, V), P(tor, 8, N), P(-tor, 8, N)], 1)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5)
    b.dazu(werk_objekt('halle', bm, m))
    if b.fein:
        for i in range(18):  # Sicken der Vorderwand
            x = 0.62 + i * 0.5
            yo = 5.6 - math.sqrt(max(0, 4.4 ** 2 - (x + 0.13 - 5) ** 2)) + 0.3
            for y0, y1 in ((yo, 8),) if abs(x + 0.13 - 5) > 2.65 else ((yo, 4.28),):
                b.kasten(x, y0, 0.26, y1 - y0, V, 0.022, 'fels5', 'lack', 0.008, 'sicke')
        for i in range(11):  # Sicken des Dachs
            t = V + 0.12 + i * 0.276
            for s in (1, -1):
                p = [(b.X(5 + s * d), t, b.H(y)) for d, y in H]
                b.dazu(rohr('sicke', p, 0.016, stoff(tint('fels5', -0.12)), 8))
    rand = 0.16
    for s in (-1, 1):
        b.kasten(5 + s * (tor + rand / 2) - rand / 2, oben - rand, rand, 8 - oben + rand, V - 0.01, 0.06, STAHL, 'metall', 0.01, 'zarge')
    b.kasten(5 - tor, oben - rand, 2 * tor, rand, V - 0.01, 0.06, STAHL, 'metall', 0.01, 'zarge')
    b.kasten(3.1, 3.05, 3.8, 0.95, V - 0.012, 0.03, tint('fels5', 0.3), 'lack', 0.006, 'schild')
    b.text('LAGER', 5, 3.52, 0.75, TINTE, V - 0.027)
    b.kasten(3, 4.5, 4, 0.28, V + 0.12, 0.2, 'stahl3', 'metall', 0.02, 'rolltor')


def kisten(b):
    b.kiste(3, 8, 1.5, 'sand3', V + 0.55)
    b.kiste(4.7, 8, 1.7, 'moos4', V + 0.5)
    b.kiste(3.3, 6.5, 1.1, ORANGE, V + 0.52)


bau(T, 'halle', halle, '')
bau(T, 'kisten', kisten, 'kisten1')
T.fertig()
