"""Miranda: zerfurchter Eismond, Klippen und Krater."""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from planet import baue

baue('miranda', 'Risse und Krater als Relief', breite=1536)
