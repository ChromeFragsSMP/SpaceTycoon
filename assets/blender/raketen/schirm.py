"""Fallschirm. Vorlage: 2 x 1 Zellen, Haube von 1 auf 2 Zellen, rot-weiß gestreift, dunkler Fuß"""
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
from muster import *

fallschirm('schirm', 0.5, 0.2)
