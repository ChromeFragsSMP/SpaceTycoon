"""Übergang M auf S. Vorlage: Kegelstumpf, oben 2, unten 4 Zellen breit, 2 hoch, Petrolband"""
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
from muster import *

uebergang('ams', (1.0, 1.4), TEAL)
