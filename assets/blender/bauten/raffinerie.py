"""Raffinerie über Tage. Vorlage: Kugeltank O2, zwei Kolonnen mit rotem und petrolfarbenem Band, Leitungen"""
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
from bauwerk import *

T = Teil('raffinerie', 'Kugeltank, Kolonnen und Leitungen als Geometrie', BILD)


def platte(b):
    b.kasten(0.4, 7.6, 9.2, 0.4, 0, 2.4, 'fels4', 'lack', 0.03, 'platte')


bau(T, 'platte', platte, '')
bau(T, 'anlage', lambda b: raffinerie(b, 8), '')
bau(T, 'licht', lambda b: raffinerielicht(b, 8), 'licht')
T.fertig()
