"""Solarfeld. Vorlage: zwei gekippte Tafeln auf Pfosten, ein Kabel dazwischen"""
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
from bauwerk import *

T = Teil('solar', 'Zwei nachführbare Tafeln, Zellen gebacken. In Ruhe um 0,3 gekippt', BILD)


def fuesse(b):
    for x in (2.1, 6.9):
        for t in (-0.7, 0.7):
            b.turm(x + 0.25, 5.3, 0.3, 2.5, t, GLOCKE, 'metall', 12, 0)
            b.zug([(x - 0.4, 8), (x + 1.2, 8), (x + 0.7, 7.6), (x + 0.1, 7.6)], t, 0.55, 'fels4', 'lack', 0.02)
        b.strang([(x + 0.4, 5.35, -0.95), (x + 0.4, 5.35, 0.95)], 0.22, 'schiefer')
        b.strang([(x + 0.4, 7.4, -0.7), (x + 0.4, 5.6, 0.7)], 0.1, STAHL)
    b.strang([(2.5, 7.85, -0.55), (4, 7.93, -0.5), (6, 7.93, -0.5), (7.3, 7.85, -0.55)], 0.12, TINTE, 'gummi')


def tafel_(x):
    def fn(b):
        o0 = len(b.o)
        L, B = b.L(2.1), 1.15
        r = quader('rahmen', (-L, L), (-B, B), (-0.1, 0.0), stoff('fels5'), 0.02 if b.fein else 0.02, 3 if b.fein else 1)
        z_ = quader('zellen', (-b.L(2), b.L(2)), (-B, B), (-0.01, 0.16), stoff('see3', 'kunststoff'), 0.004 if b.fein else 0)
        teile = [r, z_]
        if b.fein:
            for i in range(1, 8):
                q = b.L(-2 + i * 0.5)
                teile.append(quader('leiter', (q - 0.012, q + 0.012), (-B + 0.06, B - 0.06), (0.158, 0.163), stoff('see5', 'metall')))
            for i in range(1, 6):
                q = -B + 0.05 + i * (2 * B - 0.1) / 6
                teile.append(quader('leiter', (-b.L(1.98), b.L(1.98)), (q - 0.008, q + 0.008), (0.158, 0.163), stoff('see5', 'metall')))
        for q in teile:
            anwenden(q)
            q.data.transform(Matrix.Translation((b.X(x), 0, b.H(5.3))) @ Matrix.Rotation(-0.3, 4, 'Y'))
            b.dazu(q)
    return fn


bau(T, 'fuesse', fuesse, '')
bau(T, 'tafel1', tafel_(2.5), 'tafel1', (-1.25, 0, 1.35))
bau(T, 'tafel2', tafel_(7.3), 'tafel2', (1.15, 0, 1.35))
T.fertig()
