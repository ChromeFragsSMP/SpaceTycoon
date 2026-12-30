"""Tank L-4: 6 x 4 Zellen, Vorlage tank()"""
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
from muster import *

tank('tl4', TEAL)
