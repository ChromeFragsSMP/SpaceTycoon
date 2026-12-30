"""Deimos: kleiner staubiger Mond, sanfte Krater."""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from planet import baue

baue('deimos', 'Halbe Kratertiefe, der Staub füllt sie', breite=1536)
