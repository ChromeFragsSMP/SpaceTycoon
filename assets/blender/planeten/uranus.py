"""Uranus: weißblaue Kugel mit weichen grünen Bändern."""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from planet import baue

baue('uranus', 'Gasriese: glatte Kugel ohne Normalkarte', breite=1536)
