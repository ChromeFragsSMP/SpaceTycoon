"""Frachtmodul Vorräte. Vorlage: 4 x 3 Zellen, moosgrün, helles Feld mit Konservendose und 2 T"""
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
from muster import *

T = Teil('vorrat', 'Feld mit Dose als Schild, Griffe als Geometrie. Leer: vorrat_leer.glb')
R = lambda a, b, u, o: [(a, u), (b, u), (b, o), (a, o)]
DOSE = (bild(R(-0.45, 0.45, 1.2, 2), STAHL, klasse='metall'), bild(R(-0.5, 0.5, 1.92, 2.0), DUNKEL, klasse='metall', dicke=0.006), bild(R(-0.5, 0.5, 1.2, 1.28), DUNKEL, klasse='metall', dicke=0.006), bild(R(-0.45, 0.45, 1.42, 1.78), 'moos3', dicke=0.005))
T.stueck('rumpf', lambda fein: rumpf(fein, 4, 0, 3, 'moos3', (1.5,), kopf=(0.3, STAHL, 'metall'), fuss=(0.3, STAHL, 'metall'), stoesse=6))
T.stueck('feld', lambda fein: [q for s in (0, 180) for q in tafel(fein, 4, 1.85, 0.62, 2.3, 1.76, CREME, (*DOSE, wort('2 T', 0.34, TINTE, 0, 0.92)), s)])
T.stueck('griffe', lambda fein: griffe(fein, 4, (0.7, 2.3)))
T.fertig()
