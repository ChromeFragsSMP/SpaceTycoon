"""Kontrollzentrum. Vorlage: control(), 44 m breit, Obergeschoss in Petrol, zwei Schüsseln, Antennenmast"""
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
from gelaende import *

T = modell('kontrollzentrum', 'Große Schüssel schwenkt, Eingang mit Vordach')
V, H = -5, 5


def haupt(b):
    haus(b, -22, -9, 44, 9, V, H, CREME, 10, (4, 4), dach='schiefer')
    gitter(b, 18.4, -3.2, 2, 1.6, V + 0.47)
    fallrohr(b, 13, -9, 8, V + 0.47)
    fenster(b, -20, -6.6, 5, 2.6, 2.8, 0.8, V - 0.03)
    fenster(b, 6.4, -6.6, 1, 2.6, 2.8, 0.8, V - 0.03)
    fenster(b, 9.8, -6.6, 1, 2.1, 2.8, 0.8, V - 0.03)
    fenster(b, 13.2, -6.6, 2, 2.6, 2.8, 0.8, V + 0.47)
    # Eingang: dunkler Rahmen, zwei Glasflügel, rotes Vordach
    b.kasten(-2.2, -5.6, 6, 4.4, V - 0.1, 0.24, TINTE, 'metall', 0.05, 'portal')
    b.kasten(-2.2, -1.2, 6, 1.2, V - 0.5, 1, TINTE, 'gummi', 0.05, 'stufe')
    for x in (-1.6, 1):
        b.kasten(x, -5, 2.2, 3.8, V - 0.22, 0.08, 'see4', 'kunststoff', 0.02, 'fluegel')
        if b.fein:
            b.zug([(x + 0.1, -1.4), (x + 0.1, -3.4), (x + 1.4, -4.9), (x + 2.1, -4.9), (x + 0.6, -1.4)], V - 0.27, 0.01, mische('see4', 'creme', 0.25), 'kunststoff', 0, 'spiegelung')
    b.kasten(-3.2, -6.4, 8, 0.9, V - 1, 2, ORANGE, 'lack', 0.06, 'vordach')


def oben(b):
    d, F = tint(TEAL, -0.2), FUGE(TEAL) if b.fein else TEAL
    grundriss(b, [(-20, V + 1), (8, V + 1), (8, V + 1.3), (14, V + 1.3), (14, H - 1), (-20, H - 1)], -13.4, 4.45, [F, TEAL, FUGE(d) if b.fein else d, d, TEAL, TEAL])
    tafeln(b, -20, 8, -13.4, -8.96, (3.1, 4.4), TEAL, t=V + 1)
    tafeln(b, 8, 14, -13.4, -8.96, (3, 4.4), d, t=V + 1.3)
    offen(b.kasten(-21, -14.4, 36, 1.2, 0, H - V - 1, TINTE, 'gummi', 0.08, 'dach'), 'unten')
    fenster(b, -18.8, -12.6, 8, 2.6, 2.9, 0.5, V + 0.97)
    fenster(b, 6, -12.6, 1, 1.75, 2.9, 0.5, V + 0.97)
    fenster(b, 8.55, -12.6, 2, 2.2, 2.9, 0.5, V + 1.27)
    for x, w in ((-18, 4), (3, 3)):
        offen(b.kasten(x, -15, w, 0.7, 2, 3, 'stahl3', 'metall', 0.06, 'luefter'), 'unten')


def masten(b):
    b.strang([(13, -13, 0), (13, -26, 0)], 0.9, STAHL, 'metall', 12)
    b.strang([(-15, -14, 0), (-15, -19, 0)], 0.6, STAHL, 'metall', 10)
    antennenschuessel(b, 3.6, ort(-15, -19.4, 0, 0.45))
    b.strang([(-4, -14.4, 0), (-4, -24, 0)], 0.34, STAHL, 'metall', 8)
    for i in range(3):
        b.strang([(-5.8 + i * 0.5, -17 - i * 2.4, 0), (-2.2 - i * 0.5, -17 - i * 2.4, 0)], 0.22, STAHL, 'metall', 6)


teil(T, 'haupt', haupt)
teil(T, 'oben', oben)
teil(T, 'masten', masten)
teil(T, 'schuessel', lambda b: antennenschuessel(b, 6.4, ort(13, -26.5)), 'schuessel', (13, 0, 26.5))
T.fertig()
