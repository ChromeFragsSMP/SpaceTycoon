"""Notfallkasten und Bordapotheke, beide Seiten. Vorlage: buildRoom(): oranger Kasten mit Stahlriegel, daneben ein heller."""
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
from kabine import *

T = modell('notkasten', 'Beide Seiten in einer Datei', 0.006, 0.014)
OR, HELL, ST, SW = stoff(ROT), stoff(HUELLE), stoff(STAHL_, 'metall'), stoff(SCHWARZ)


def fuge(w, h, x, y, z_, s, mat):
    """Umlaufende Fuge der Klappe auf der Raumseite"""
    return bilderrahmen('fuge', w, h, 0.0025, -0.002, 0.0004, mat, True, T4((x, y, z_)) @ RY(-s * math.pi / 2), 0.008, 0.006, 0.0002)


def notfall(s):
    def f(fein):
        o = [kiste('kasten', 0.16, 0.26, 0.2, s * 1.24, 0.12, 1.0, OR, fein), kiste('riegel', 0.012, 0.03, 0.09, s * 1.157, 0.16, 1.0, ST, fein, r=0.004)]
        if fein:
            o += [fuge(0.176, 0.236, s * 1.16, 0.12, 1.0, s, SW), *[kiste('scharnier', 0.006, 0.05, 0.012, s * 1.16, y, 0.914, ST, True, r=0.0025) for y in (0.04, 0.2)]]
        return o
    return f


def apotheke(s):
    def f(fein):
        o = [kiste('kasten', 0.14, 0.2, 0.16, s * 1.25, 0.1, 1.24, HELL, fein)]
        if fein:
            o += [fuge(0.136, 0.176, s * 1.18, 0.1, 1.24, s, SW), kiste('knebel', 0.006, 0.034, 0.014, s * 1.18, 0.1, 1.295, ST, True, r=0.0028)]
        return o
    return f


for s, n in ((1, 'r'), (-1, 'l')):
    T.stueck('notfall_' + n, notfall(s))
    T.stueck('apotheke_' + n, apotheke(s))
T.fertig()
