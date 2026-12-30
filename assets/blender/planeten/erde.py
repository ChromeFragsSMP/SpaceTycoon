"""Erde: Meere, sechs Landschaften, vereiste Pole, eigene Wolkenschale."""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from planet import baue

baue('erde', 'Wolken als eigene Schale mit eigener Normalkarte, Meer glatter als Land. Stadtlichter rechnet das Spiel')
