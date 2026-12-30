"""Labor unter Tage. Vorlage: petrolfarbener Raum mit Arbeitstisch, Schirm und Pult"""
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
from bauwerk import *

T = Teil('labor_unten', 'Raum vorn offen. Glas, Schirm und Lämpchen als eigene Knoten', BILD)
raum(T, 'petrol4')
bau(T, 'labor', labor, '')
bau(T, 'schirmlicht', laborlicht, 'licht')
bau(T, 'glas', laborglas, 'glas')
T.fertig()
