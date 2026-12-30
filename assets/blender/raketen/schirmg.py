"""Großfallschirm. Vorlage: 2 x 2 Zellen, höhere und spitzere Haube"""
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
from muster import *

fallschirm('schirmg', 0.4, 0.32)
