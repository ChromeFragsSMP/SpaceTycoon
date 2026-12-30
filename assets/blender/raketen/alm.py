"""Übergang L auf M. Vorlage: Kegelstumpf, oben 4, unten 6 Zellen breit, 2 hoch, rotes Band"""
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
from muster import *

uebergang('alm', (0.88, 1.32), ORANGE)
