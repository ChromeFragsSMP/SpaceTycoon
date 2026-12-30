"""Venus: dichte Dunstdecke, der Boden schimmert nur durch."""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from planet import baue

baue('venus', 'Dunst ist Teil der Farbkarte, Relief schwach darunter')
