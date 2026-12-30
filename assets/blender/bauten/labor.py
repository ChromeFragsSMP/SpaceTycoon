"""Labor über Tage. Vorlage: aufgeschnittene Kuppel wie dome(), innen der Arbeitstisch in 0,76 Breite und 0,92 Höhe"""
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
from bauwerk import *

T = Teil('labor', 'Aufgeschnittene Kuppel. Glas, Schirm und Lämpchen als eigene Knoten', BILD)
klein = lambda fn: (lambda b: (b.rein(1.2, 0.62, 0.76, 0.92), fn(b)))


def schale(b):
    b.fuss()
    kugelschale(b, 4.4, 3.8, 0.4, 'petrol4')
    m = stoff('schiefer', 'metall')
    b.dazu(drehteil('boden', [(b.L(3.78), b.L(0.44)), (b.L(3.78), b.L(0.95))], 96 if b.fein else 32, m, oben=m))


bau(T, 'schale', schale, '')
def schirm(licht):
    def fn(b):  # niedriger als unter Tage, sonst stieße er durch die Kuppel
        b.schirm(4.75, 4.15, 1.6, 1.1, 0.6, 2, licht)
        if not licht:
            b.strang([(5.55, 5.2, 0.68), (5.55, 7.1, 0.68)], 0.18, 'schiefer')
    return fn


bau(T, 'labor', klein(lambda b: labor(b, False)), '')
bau(T, 'schirm', schirm(False), '')
bau(T, 'licht', klein(lambda b: laborlicht(b, False)), 'licht')
bau(T, 'schirmlicht', schirm(True), 'licht')
bau(T, 'glas', klein(laborglas), 'glas')
T.fertig()
