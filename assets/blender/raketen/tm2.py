"""Tank M-2. Vorlage: 4 x 2 Zellen, schmales rotes Band unten"""
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
from muster import *

tank('tm2', ORANGE)
