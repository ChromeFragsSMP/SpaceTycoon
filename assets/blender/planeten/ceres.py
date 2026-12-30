"""Ceres: Zwergplanet, dunkle Kruste, heller Salzfleck Occator."""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from planet import baue

baue('ceres', 'Salzflecken in der Farbkarte', breite=1536)
