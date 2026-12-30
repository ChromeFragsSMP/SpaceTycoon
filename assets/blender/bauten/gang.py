"""Verbindungsrohr über Tage. Vorlage: helles Rohr 2,4 breit und 1,5 hoch zwischen zwei Modulen"""
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
from bauwerk import *

T = Teil('gang', 'Liegendes Rohr mit Rippen, verbindet zwei Bodenplatten', BILD)


def rohrstueck(fein):
    r, A, I, s = z(0.75), stoff('fels4'), stoff('fels5'), 96 if fein else 24
    p = [(r, 0, A), (r, 0.1, A), (r - 0.02, 0.12, I)]
    if fein:
        for i in range(1, 6):
            h = 0.12 + i * 0.16
            p += [(r - 0.02, h - 0.02), (r, h - 0.012), (r, h + 0.012), (r - 0.02, h + 0.02)]
    p += [(r - 0.02, 1.08, A), (r, 1.1), (r, 1.2)]
    o = [drehteil('rohr', p, s, A, unten=A, oben=A)]
    if fein:
        for h in (0.05, 1.15):
            o.append(nieten(lambda _: r, h, 20, 'schiefer', 'metall', 0.016))
    return legen(o, 1.2, r)


T.stueck('rohr', rohrstueck)
T.fertig()
