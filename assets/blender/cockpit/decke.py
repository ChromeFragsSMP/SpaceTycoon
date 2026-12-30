"""Decke und Dachschrägen. Vorlage: buildRoom(): mittlere Deckenfläche, zwei Schrägen mit aufgesetzten Tafeln, vorn der Übergang zum Fensterrahmen."""
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
from kabine import *

T = modell('decke', 'Nur von innen gebaut')
T.umgebung = raumschatten('decke')
HELL, h = stoff(HUELLE), HINTEN
dach, first = (1, 0.98, h), (0.46, 1.02, h)
T.stueck('mitte', lambda fein: wand('tafel', HELL, [(-0.46, 1.02, -0.7), (0.46, 1.02, -0.7), (0.46, 1.02, h), (-0.46, 1.02, h)], fein, saat=31))
for s, n in ((1, 'r'), (-1, 'l')):
    um = (lambda *p: p) if s > 0 else (lambda *p: [spiegeln(p[i]) for i in (1, 0, 3, 2)])
    T.stueck('schraege_' + n, lambda fein, s=s, um=um: wand('tafel', HELL, um(F, dach, first, E), fein, 0.08, saat=34 + s) + tafel('deckel', HELL, um(F, dach, first, E), fein, 0.07, 0.01))
    T.stueck('vorn_' + n, lambda fein, s=s, um=um: wand('tafel', HELL, um(B, D, F, E), fein, saat=37 + s))
T.fertig()
