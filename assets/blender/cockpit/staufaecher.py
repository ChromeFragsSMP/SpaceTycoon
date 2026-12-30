"""Staufächer an beiden Seiten. Vorlage: buildRoom(): langer dunkler Kasten, drei Klappen mit Griffmulde, darüber eine Stahlleiste."""
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
from kabine import *

T = modell('staufaecher', 'Beide Seiten in einer Datei')
T.umgebung = raumschatten('fach_l', 'fach_r')
D_, ST = stoff(NACHT), stoff(STAHL_, 'metall')


def kasten(s):
    """Fein: drei Abschnitte mit Stoßfugen, Nieten entlang der Deckplatte"""
    def f(fein):
        o = [kiste('leiste', 0.03, 0.03, 1.2, s * 1.15, -0.72, 0.75, ST, fein)]
        if not fein:
            return o + [kiste('kasten', 0.22, 0.5, 1.3, s * 1.27, -0.92, 0.75, D_, False)]
        for z0, z1 in ((0.1, 0.5385), (0.5415, 0.9585), (0.9615, 1.4)):
            o.append(kiste('kasten', 0.22, 0.5, z1 - z0, s * 1.27, -0.92, (z0 + z1) / 2, D_, True, r=0.005))
            for x in (1.185, 1.355):
                for z_ in (z0 + 0.03, (z0 + z1) / 2, z1 - 0.03):
                    n = niete(stoff(mal('stahl4', NACHT), 'metall'), True)
                    n.data.transform(W4 @ T4((s * x, -0.67, z_)) @ RX(-math.pi / 2))
                    o.append(n)
        return o + [kiste('kern', 0.214, 0.494, 1.29, s * 1.27, -0.92, 0.75, stoff(SCHWARZ), True)]
    return f


def klappen(s):
    def f(fein):
        o, x = [], s * 1.16
        for c in range(3):
            Z = 0.33 + c * 0.42
            q = [(x, -1.15, Z + s * 0.2), (x, -1.15, Z - s * 0.2), (x, -0.75, Z - s * 0.2), (x, -0.75, Z + s * 0.2)]
            o += tafel('klappe', D_, q, fein, 0.012, 0.01, [(0, 0.1, 0.12, 0.028, 0.012)], grund=stoff(GLOCKE, 'metall'))
        return o
    return f


for s, n in ((1, 'r'), (-1, 'l')):
    T.stueck('kasten_' + n, kasten(s))
    T.stueck('klappen_' + n, klappen(s))
T.fertig()
