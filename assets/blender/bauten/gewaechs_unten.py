"""Gewächshaus unter Tage. Vorlage: dunkler Raum, zwei Etagen Beete über die ganze Breite, rosa Pflanzenlicht"""
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
from bauwerk import *

T = Teil('gewaechs_unten', 'Raum vorn offen, Pflanzenlicht getrennt schaltbar', BILD)
raum(T, 'fels2', 'beere3')
bau(T, 'beete', lambda b: beete(b, 0.9, 9.1, FL, 0.4), '')
bau(T, 'beetlicht', lambda b: beetlicht(b, 0.95, 9.05, FL, 0.4), 'licht')
T.fertig()
