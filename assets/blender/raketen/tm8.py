"""Tank M-8: 4 x 8 Zellen, Vorlage tank()"""
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
from muster import *

tank('tm8', ORANGE)
