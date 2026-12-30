"""Rotes Blinklicht für Kran, Turm und Antennen. Vorlage: lamp(), Kreis mit 0,5 m Halbmesser"""
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
from gelaende import *

T = modell('warnlicht', 'Ein Modell für alle Blinklichter, das Spiel setzt die Größe')
T.kaefig, T.strahl, T.ao_weite = 0.03, 0.08, 0.4
teil(T, 'sockel', lambda b: (b.turm(-0.3, 0.3, 0.6, 0.3, 0, 'schiefer', 'metall', 16, 0.02), b.ringe(-0.36, 0.72, 0, [(0.28, 0.08, 'stahl3', 'metall')], 16, 0)))
teil(T, 'licht', lambda b: b.kugel(0, 0, 0.5, 0, 'rot3', 'kunststoff', 20, 10), 'licht')
T.fertig()
