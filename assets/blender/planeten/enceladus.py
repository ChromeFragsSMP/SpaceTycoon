"""Enceladus: schneeweiß, blaue Tigerstreifen."""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from planet import baue

baue('enceladus', 'Streifen in Farbe und als Gräben', breite=1536)
