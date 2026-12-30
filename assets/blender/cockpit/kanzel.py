"""Fensterrahmen der Kanzel. Vorlage: buildRoom() in js/ego/cockpit-scene.js: zwanzig kräftige Holme mit Nieten, vorn ein schlankes Fensterkreuz."""
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
from kabine import *

T = modell('kanzel', 'Holme mit Stoßfugen und Nieten, Scheiben liegen in scheiben.glb')
R = stoff(RAHMEN)


def quer(fein):
    return holm('unten', spiegeln(A), A, 0.075, 0.06, R, fein) + holm('oben', spiegeln(B), B, 0.07, 0.06, R, fein) + holm('dach', spiegeln(E), E, 0.08, 0.07, R, fein)


def kreuz(fein):
    return holm('mitte', (0, A[1], A[2]), (0, B[1], B[2]), 0.02, 0.045, R, fein, False) + holm('riegel', (-0.58, 0.28, -1.685), (0.58, 0.28, -1.685), 0.02, 0.045, R, fein, False)


def bau(a, b, w):
    """Ein Holm auf beiden Seiten"""
    return lambda fein: [o for s in (1, -1) for o in holm('holm', *((a, b) if s > 0 else (spiegeln(a), spiegeln(b))), w, 0.06, R, fein)]


T.stueck('quer', quer)
T.stueck('kreuz', kreuz)
for i, (a, b, w) in enumerate(((A, B, 0.07), (A, C_, 0.075), (B, D, 0.07), (C_, D, 0.075), (B, E, 0.065), (D, F, 0.07), (C_, G, 0.075), (D, H, 0.07), (G, H, 0.085), (E, F, 0.07))):
    T.stueck(f'holm{i}', bau(a, b, w))
T.fertig()
