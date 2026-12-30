"""Raffinerie unter Tage. Vorlage: dieselbe Anlage in einem dunklen Raum"""
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
from bauwerk import *

T = Teil('raffinerie_unten', 'Raum vorn offen, Anlage wie über Tage', BILD)
raum(T, 'schiefer')
bau(T, 'anlage', lambda b: raffinerie(b, FL), '')
bau(T, 'anlagenlicht', lambda b: raffinerielicht(b, FL), 'licht')
T.fertig()
