"""Tank S-2: 2 x 2 Zellen, Vorlage tank()"""
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
from muster import *

tank('ts2', TEAL)
