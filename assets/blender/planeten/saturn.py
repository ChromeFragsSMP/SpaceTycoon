"""Saturn: blasse Bänder, breite Ringe mit einer Lücke."""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from planet import baue

baue('saturn', 'Gasriese mit eigener Ringscheibe. Den Schatten des Planeten auf den Ringen rechnet das Spiel')
