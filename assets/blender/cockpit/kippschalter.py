"""Kippschalter. Vorlage: buildSwitches(): schlanker Knebel mit Kopf. Das Spiel setzt ihn 44-mal."""
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
from kabine import *

T = modell('kippschalter', 'Ein Modell für alle 44 Schalter, dreht um den Ursprung, y ist die Achse', 0.0009, 0.0025)
KN = stoff(CREME, 'kunststoff')


def knebel(fein):
    return [dreh('knebel', [(0.005, -0.015), (0.0036, 0.006), (0.0046, 0.011), (0.0036, 0.015)], 12, KN, Matrix.Identity(4), fein, 0.001, unten=KN, oben=KN, feinseg=48)]


T.stueck('knebel', knebel)
T.fertig()
