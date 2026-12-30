"""Schubhebel links, mit der eigenen Hand. Vorlage: buildDash(), pivot(-0.36, -1), dazu die Stahlplatte auf der Armlehne."""
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
from kabine import *

hebel('schubhebel', -0.36, -1, lambda fein: [kiste('platte', 0.09, 0.012, 0.16, -0.36, -0.64, -0.6, stoff(STAHL_, 'metall'), fein, r=0.005), *([kiste('schlitz', 0.026, 0.004, 0.13, -0.36, -0.6352, -0.6, stoff(SCHWARZ), True, r=0.0018)] if fein else [])])
