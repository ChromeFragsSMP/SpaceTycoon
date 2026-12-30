"""Rückwand. Vorlage: buildRoom(): Schott mit zwei aufgesetzten Tafeln, oben Lüftungsschlitze. Die Rundluke ist ein eigenes Modell."""
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
from kabine import *

T = modell('schott', 'Nur von innen gebaut')
T.umgebung = raumschatten()
HELL, y, h = stoff(HUELLE), UNTEN, HINTEN
T.stueck('wand', lambda fein: wand('tafel', HELL, [(1.42, y, h), (-1.42, y, h), (-1.42, 1.02, h), (1.42, 1.02, h)], fein, saat=51))
for s, n in ((1, 'r'), (-1, 'l')):
    T.stueck('deckel_' + n, lambda fein, s=s: tafel('deckel', HELL, [(s * 0.98 + 0.4, -0.62, h), (s * 0.98 - 0.4, -0.62, h), (s * 0.98 - 0.4, 0.9, h), (s * 0.98 + 0.4, 0.9, h)], fein, 0.06, 0.014, schlitze_(0, 0.42, 0.4, 0.2, 5)))
T.fertig()
