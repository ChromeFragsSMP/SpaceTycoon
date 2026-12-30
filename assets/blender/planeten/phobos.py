"""Phobos: kleiner grauer Mond, tief verkratert, feine Rillen."""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from planet import baue

baue('phobos', 'Rillen in Farbe und Relief', breite=1536)
