"""Seitenwände und Brüstung. Vorlage: buildRoom(), Hülle vom Boden bis zu den Dachschrägen, darauf verschraubte Tafeln mit Lüftungsschlitzen."""
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
from kabine import *

T = modell('bordwand', 'Nur von innen gebaut. Unter den aufgesetzten Tafeln ist die Wand offen')
T.umgebung = raumschatten()
HELL, PETROL, DUNKEL_ = stoff(HUELLE), stoff(PETROL_), stoff(NACHT)
y, h = UNTEN, HINTEN
vu, su, hu = (1.3, y, -1.1), (1.4, y, 0.15), (1.4, y, h)  # Fußpunkte der Wand
hm, ho, dach = (1.4, -0.25, h), (1.16, 0.8, h), (1, 0.98, h)


def je(name, bau):
    """Beide Seiten als eigene Stücke"""
    for s, n in ((1, 'r'), (-1, 'l')):
        um = (lambda *p: p) if s > 0 else (lambda *p: [spiegeln(p[i]) for i in ((1, 0, 3, 2) if len(p) == 4 else (1, 0, 2))])
        T.stueck(f'{name}_{n}', lambda fein, s=s, um=um: bau(fein, s, um))


T.stueck('bruestung', lambda fein: wand('tafel', DUNKEL_, [(-0.62, y, -1.72), (0.62, y, -1.72), A, spiegeln(A)], fein, saat=3))
je('vorn', lambda fein, s, um: wand('tafel', HELL, um((0.62, y, -1.72), vu, C_, A), fein, saat=5 + s))
je('mitte', lambda fein, s, um: wand('tafel', HELL, um(vu, su, G, C_), fein, 0.1, saat=8 + s) + tafel('deckel', HELL, um(vu, su, G, C_), fein, 0.09, 0.014, schlitze_(s * 0.2, 0.16, 0.42, 0.16, 5)))
je('hinten', lambda fein, s, um: wand('tafel', HELL, um(su, hu, hm, G), fein, saat=11 + s))
je('petrol', lambda fein, s, um: wand('tafel', PETROL, um(G, hm, ho, H), fein, 0.12, saat=14 + s) + tafel('deckel', PETROL, um(G, hm, ho, H), fein, 0.11, 0.014, schlitze_(s * 0.36, -0.28, 0.3, 0.14, 4)))
je('schraege', lambda fein, s, um: wand('tafel', HELL, um(H, ho, dach, F), fein, saat=17 + s))
je('zwickel', lambda fein, s, um: wand('tafel', HELL, um(D, H, F), fein, saat=20 + s))
T.fertig()
