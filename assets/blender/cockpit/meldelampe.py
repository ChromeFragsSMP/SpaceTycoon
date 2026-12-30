"""Meldelampe. Vorlage: buildLamps(): kleine gefaste Linse. Das Spiel setzt sie 121-mal und färbt jede nach dem Zustand des Schiffs."""
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
from kabine import *

T = modell('meldelampe', 'Ein Modell für alle 121 Lampen, Mitte im Ursprung, z zeigt aus der Fläche. Farbe setzt das Spiel', 0.0012, 0.003)
LINSE = stoff(CREME, 'kunststoff')


def linse(fein):
    o = [kiste('linse', 0.02, 0.013, 0.008, 0, 0, 0, LINSE, fein, r=0.003, seg=2)]
    if fein:  # Rippen der Streuscheibe
        o += [kiste('rippe', 0.0009, 0.0096, 0.0012, (i - 3) * 0.0023, 0, 0.0037, LINSE, True, r=0.0004) for i in range(7)]
    return o


T.stueck('linse', linse)
T.fertig()
