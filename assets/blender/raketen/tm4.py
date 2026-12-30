"""Tank M-4. Vorlage: 4 x 4 Zellen, rotes Band mit Schrift"""
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
from muster import *

tank('tm4', ORANGE)
