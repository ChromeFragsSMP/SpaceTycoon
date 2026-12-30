"""Seitentrenner. Vorlage: 1 x 2 Zellen, Platte mit Warnstreifen zwischen zwei Schienen"""
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
from muster import *

T = Teil('dr', 'Zwei Schienen, dazwischen die Trennplatte mit vier Bolzen')
D = stoff(DUNKEL, 'metall')


def platte(fein):
    n = 3 if fein else 2
    o = [quader('platte', (0.02, z(1) - 0.02), (-0.11, 0.11), (z(0.3), z(1.7)), stoff('schiefer', 'metall'), 0.016, n)]
    for v in (-1, 1):
        a, b = sorted((v * 0.1, v * 0.116))
        o.append(quader('feld', (z(0.27), z(0.73)), (a, b), (z(0.44), z(1.56)), stoff(GOLD), 0.004, 1))
        if fein:
            for i in range(-2, 6):  # schräge Streifen, am Feldrand abgeschnitten
                h = z(0.42 + i * 0.31)
                bm_ = [(0, h), (0, h + z(0.155)), (z(0.46), h + z(0.615)), (z(0.46), h + z(0.46))]
                s = _streifen(bm_, z(0.44), z(1.56))
                if s:
                    s.data.transform(Matrix.Translation((z(0.27) if v < 0 else -z(0.73), 0.0 - 0.115, 0)))
                    if v > 0:
                        s.data.transform(Matrix.Rotation(math.pi, 4, 'Z'))
                    o.append(s)
    return o


def _streifen(p, lo, hi):
    """Viereck auf den Bereich lo bis hi beschneiden"""
    for grenze, s in ((lo, 1), (hi, -1)):
        neu = []
        for a, b in zip(p, p[1:] + p[:1]):
            da, db = s * (a[1] - grenze), s * (b[1] - grenze)
            if da >= 0:
                neu.append(a)
            if da * db < 0:
                t = da / (da - db)
                neu.append((a[0] + (b[0] - a[0]) * t, grenze))
        p = neu
    return flaeche('streifen', p, 0.002, stoff(TINTE)) if len(p) > 2 else None


def schienen(fein):
    n, o = 3 if fein else 2, []
    for a, b in ((0, 0.24), (0.76, 1)):
        o.append(quader('schiene', (z(a), z(b)), (-0.15, 0.15), (z(0.1), z(1.9)), D, 0.02, n))
        for h in (0.3, 1.7):
            k = fasen(drehteil('bolzen', [(0.035, -0.168), (0.035, 0.168)], 24 if fein else 10, stoff(STAHL, 'metall'), unten=stoff(STAHL, 'metall'), oben=stoff(STAHL, 'metall')), 0.008, 1)
            k.data.transform(Matrix.Translation((z((a + b) / 2), 0, z(h))) @ Matrix.Rotation(math.pi / 2, 4, 'X'))
            o.append(k)
    return o


T.stueck('platte', platte)
T.stueck('schienen', schienen)
T.fertig()
