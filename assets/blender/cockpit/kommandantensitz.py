"""Sitz des Kommandanten mit Armlehnen. Vorlage: buildDash(): Sitzfläche aus drei, Lehne aus vier Polstern, Wangen, zwei gepolsterte Armlehnen auf Stützen."""
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
from kabine import *

T = modell('kommandantensitz', 'Dazu Rückenschale, Fuß und Träger, damit nichts schwebt', 0.011, 0.028)
PO, LE, GE, D_, NA, ST = stoff(SITZSTOFF, 'stoff'), stoff(mische(SITZSTOFF, 'kohle', 0.35), 'stoff'), stoff(RAHMEN), stoff(NACHT), stoff(mische(SITZSTOFF, 'fels5', 0.4), 'stoff'), stoff(STAHL_, 'metall')
hinten = lambda y, z_=0.0: (-0.42 + y * 0.995 + z_ * 0.0998, 0.36 - y * 0.0998 + z_ * 0.995)


def sitz(fein):
    return [q for c in range(3) for q in polster('sitz', 0.36, 0.09, 0.161, 0, -0.86, -0.115 + c * 0.165, PO, fein, flach='y', naht=NA)] + [kiste('unterbau', 0.35, 0.04, 0.47, 0, -0.895, 0.05, LE, fein, r=0.006)]


def lehne(fein):
    o = []
    for c in range(4):
        y, z_ = hinten(-0.318 + c * 0.212)
        o += polster('lehne', 0.36, 0.208, 0.088, 0, y, z_, PO, fein, -0.1, naht=NA)
    y, z_ = hinten(0, 0.018)
    return o + [kiste('rueckwand', 0.35, 0.8, 0.05, 0, y, z_, LE, fein, -0.1, r=0.006)]


def wangen(fein):
    o = []
    for s in (1, -1):
        o += [kiste('sitzwange', 0.08, 0.1, 0.5, s * 0.22, -0.86, 0.05, LE, fein, r=0.022, seg=3), kiste('lehnenwange', 0.07, 0.85, 0.1, s * 0.215, -0.42, 0.36, LE, fein, -0.1, r=0.022, seg=3)]
        if fein:  # Keder
            o.append(rohr('keder', [W4 @ Vector((s * 0.2535, -0.8165, q)) for q in np.linspace(-0.18, 0.28, 12)], 0.0022, NA, 8))
            o.append(rohr('keder', [W4 @ Vector((s * 0.2435, *hinten(q, -0.0435))) for q in np.linspace(-0.4, 0.4, 14)], 0.0022, NA, 8))
    return o


def gestell(fein):
    """Schale und Fuß wie beim Pilotensitz"""
    y, z_ = hinten(-0.03, 0.053)
    o = [kiste('schale', 0.4, 0.74, 0.014, 0, y, z_, GE, fein, -0.1, r=0.006), kiste('fuss', 0.27, 0.28, 0.27, 0, -1.05, 0.05, GE, fein, r=0.012), kiste('flansch', 0.34, 0.02, 0.34, 0, -1.19, 0.05, GE, fein, r=0.006)]
    if fein:
        m = T4((0, y, z_)) @ RX(-0.1) @ T4((0, 0, 0.007))
        o.append(setze(platte('blende', rechteck(0, 0, 0.34, 0.66), 0.0015, -0.002, GE, True, 0.001, 0.014, schlitze_(0, -0.2, 0.24, 0.12, 4)), m))
    return o


def armlehne(s):
    def f(fein):
        return [kiste('traeger', 0.13, 0.07, 0.5, s * 0.36, -0.68, -0.42, D_, fein), *polster('auflage', 0.115, 0.03, 0.3, s * 0.36, -0.632, -0.3, PO, fein, r=0.013, bauch=0.002, flach='y', naht=NA), kiste('stuetze', 0.05, 0.5, 0.06, s * 0.36, -0.95, -0.35, GE, fein)]
    return f


for n, f in (('sitz', sitz), ('lehne', lehne), ('wangen', wangen), ('gestell', gestell), ('armlehne_r', armlehne(1)), ('armlehne_l', armlehne(-1))):
    T.stueck(n, f)
T.fertig()
