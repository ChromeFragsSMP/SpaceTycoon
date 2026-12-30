"""Hitzeschild M. Vorlage: 4 x 1 Zellen, nach unten eingezogen, dunkle Kacheln"""
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
from muster import *

hitzeschild('schildm', 0.4, 24)
