"""Booster Kanonenschlag. Vorlage: 4 x 14 Zellen, rot, zwei goldene Bänder, cremefarbenes Feld mit Funke und Schriftzug"""
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
from muster import *

booster('kanone', 0.06, 1.3, [(0.8, 1.4), (11, 11.6)], (4.2, 7.6), (5.5, 1.1), (3, 8.6, 10), (1.3, 1.7), ('KANONENSCHLAG', 7.18, 0.24))
