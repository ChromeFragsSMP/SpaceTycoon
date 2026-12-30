"""Rover-Garage. Vorlage: Halle mit abgeschrägten Dachkanten, rotes Band, Aufschrift, offenes Rolltor. Der Rover selbst kommt aus rover.glb"""
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
from bauwerk import *

T = Teil('garage', 'Offenes Tor als echte Nische. Der Rover kommt aus rover.glb, bei Ausfahrt steht dort eine Kiste', BILD)
V, R = -1.3, 1.3


def halle(b):
    A = [(4.5, 8), (4.5, 4.5), (4.5, 4.4), (3.4, 3.2)]
    x0, x1, yt = 1.1, 8.3, 4.5
    bm, m = bmesh.new(), [stoff('stahl5'), stoff('stahl1', 'metall'), stoff('stahl4', 'metall')]
    P = lambda x, y, t: bm.verts.new((b.X(x), t, b.H(y)))
    f = lambda e_, k=0: setattr(bm.faces.new(e_), 'material_index', k)
    f([P(0.5, 8, V), P(x0, 8, V), P(x0, yt, V), P(0.5, yt, V)])
    f([P(x1, 8, V), P(9.5, 8, V), P(9.5, yt, V), P(x1, yt, V)])
    f([P(0.5, yt, V), P(x0, yt, V), P(x0, 4.4, V), P(0.5, 4.4, V)])
    f([P(x0, yt, V), P(x1, yt, V), P(x1, 4.4, V), P(x0, 4.4, V)])
    f([P(x1, yt, V), P(9.5, yt, V), P(9.5, 4.4, V), P(x1, 4.4, V)])
    f([P(0.5, 4.4, V), P(x0, 4.4, V), P(1.6, 3.2, V)])
    f([P(x0, 4.4, V), P(x1, 4.4, V), P(8.4, 3.2, V), P(1.6, 3.2, V)])
    f([P(x1, 4.4, V), P(9.5, 4.4, V), P(8.4, 3.2, V)])
    U = [(0.5, 8), (0.5, yt), (0.5, 4.4), (1.6, 3.2), (8.4, 3.2), (9.5, 4.4), (9.5, yt), (9.5, 8)]
    for (a, c), (d, e_) in zip(U, U[1:]):
        f([P(a, c, V), P(d, e_, V), P(d, e_, R), P(a, c, R)], 2 if (a, d) == (1.6, 8.4) else 0)
    f([P(9.5, 8, R), P(0.5, 8, R), P(0.5, 4.4, R), P(9.5, 4.4, R)])
    f([P(9.5, 4.4, R), P(0.5, 4.4, R), P(1.6, 3.2, R), P(8.4, 3.2, R)])
    N = R - 0.15
    f([P(x0, 8, V), P(x0, 8, N), P(x0, yt, N), P(x0, yt, V)], 1)
    f([P(x1, 8, N), P(x1, 8, V), P(x1, yt, V), P(x1, yt, N)], 1)
    f([P(x0, yt, N), P(x1, yt, N), P(x1, yt, V), P(x0, yt, V)], 1)
    f([P(x0, 8, N), P(x1, 8, N), P(x1, yt, N), P(x0, yt, N)], 1)
    f([P(x0, 8, V), P(x1, 8, V), P(x1, 8, N), P(x0, 8, N)], 1)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5)
    b.dazu(werk_objekt('halle', bm, m))
    for i in range(3):
        b.kasten(x0, yt + i * 0.28, x1 - x0, 0.2, V + 0.09, 0.08, STAHL, 'metall', 0.012, 'rolltor')
    b.kasten(0.48, 4.1, 9.04, 0.24, V - 0.012, 0.04, ORANGE, 'lack', 0.008, 'band')
    for x, s in ((0.5, -1), (9.5, 1)):
        b.kasten(x - 0.02 if s < 0 else x - 0.06, 4.4, 0.08, 0.2, 0, R - V, ORANGE, 'lack', 0, 'band')
    b.text('GARAGE', 4.7, 3.65, 0.52, TINTE, V)
    b.kasten(x0 + 0.2, 5.6, 1.2, 0.9, N - 0.05, 0.08, 'fels5', 'lack', 0.01, 'werkzeugwand')
    if b.fein:
        for i in range(4):
            b.kasten(x0 + 0.36 + i * 0.26, 5.75, 0.09, 0.4 + 0.12 * (i % 2), N - 0.095, 0.02, (TINTE, ORANGE, STAHL, TINTE)[i], 'metall', 0.004)
        b.nieten([(x, 8 - 0.4 - i * 0.8) for x in (0.8, 8.9) for i in range(4)], V, 'schiefer')
        for y in (5.6, 6.8):
            b.kasten(0.52, y, 0.56, 0.03, V, 0.006, tint('stahl5', -0.4))
            b.kasten(8.33, y, 1.15, 0.03, V, 0.006, tint('stahl5', -0.4))
    b.kasten(8.55, 5.2, 0.7, 1.0, V - 0.02, 0.08, 'schiefer', 'metall', 0.012, 'torschalter')


def licht(b):
    b.kasten(3.6, 4.52, 2.4, 0.12, 0.2, 0.3, 'gold5', 'kunststoff', 0.01, 'lampe')
    b.kasten(8.72, 5.35, 0.36, 0.24, V - 0.065, 0.02, 'moos4', 'kunststoff', 0.004, 'schalterlicht')


bau(T, 'halle', halle, '')
bau(T, 'licht', licht, 'licht')
bau(T, 'kiste', lambda b: b.kiste(6.4, 8, 1, 'sand3', 0.3), 'kiste')
T.fertig()
