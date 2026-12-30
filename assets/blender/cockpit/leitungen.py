"""Leitungen und Haltegriffe an beiden Wänden. Vorlage: buildRoom(): Messingrohr, Stahlrohr mit dunklen Muffen, oranger Bügel."""
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
from kabine import *

T = modell('leitungen', 'Rohrschellen halten, was in der Vorlage frei an der Wand hing', 0.005, 0.012)
MS, ST, DU, OR = stoff(MESSING, 'metall'), stoff(STAHL_, 'metall'), stoff(RAHMEN), stoff(ROT, 'gummi')


def rohre(s):
    def f(fein):
        m = lambda *p: (s * p[0], p[1], p[2])
        o = leitung_('messing', [m(1.34, -0.42, 1.4), m(1.34, -0.42, 0.2), m(1.24, -0.42, -1.0)], 0.013, MS, ST, fein) + leitung_('stahl', [m(1.33, -0.52, 1.4), m(1.33, -0.52, 0.2), m(1.22, -0.52, -1.0)], 0.018, ST, DU, fein)
        for z_ in (0.62, 1.04):  # Schellen
            o.append(kiste('schelle', 0.075, 0.15, 0.022, s * 1.3635, -0.47, z_, DU, fein, r=0.004))
        return o
    return f


def griff(s):
    def f(fein):
        m = lambda *p: (s * p[0], p[1], p[2])
        return leitung_('buegel', [m(1.24, 0.2, 0.3), m(1.19, 0.24, 0.36), m(1.19, 0.24, 0.62), m(1.24, 0.2, 0.68)], 0.012, OR, OR, fein, 12)
    return f


for s, n in ((1, 'r'), (-1, 'l')):
    T.stueck('rohre_' + n, rohre(s))
    T.stueck('griff_' + n, griff(s))
T.fertig()
