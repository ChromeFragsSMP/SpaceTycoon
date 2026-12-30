"""Booster Böller. Vorlage: 2 x 8 Zellen, rot, zwei goldene Bänder, cremefarbenes Feld mit Funke"""
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
from muster import *

booster('boeller', 0.04, 0.8, [(0.5, 0.92), (6.1, 6.52)], (2.7, 4.2), (3.44, 0.56), (2.1, 5), (0.7, 0.88))
