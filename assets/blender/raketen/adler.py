"""Kapsel Adler. Vorlage: Kegelstumpf, oben 2, unten 6 Zellen breit, 5 hoch, rotes Band mit Schriftzug, zwei Fenster"""
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
from muster import *

T = Teil('adler', 'Zwei Fenster mit Rahmen, Scheibe und Helm; Luke auf der Rückseite')
H, F = z(5), z(0.42)
KEGEL = radius_aus([(z(2.84), F), (z(1), H)])
haut = lambda h: KEGEL(h) - 0.01
W, FUSS, ST = stoff('stahl5'), stoff('fels2', 'gummi'), stoff(STAHL, 'metall')
seit = lambda dx, h: math.degrees(math.asin(z(dx) / haut(z(h))))


def kegel(fein):
    g = 0.012 if fein else 0
    p = [(z(1.6), 0.05, FUSS), (z(2.84), 0.05), (z(2.89), 0), (z(3), 0), (z(2.84), F), (haut(F) - g, F, stoff(FUGE('stahl5')) if fein else W), (haut(H - 0.1) - g, H - 0.1), (z(1) + 0.012, H - 0.1, ST), (z(1), H), (z(1) - 0.07, H), (z(1) - 0.1, H - 0.05), (z(0.3), H - 0.05)]
    o = [fasen(drehteil('kegel', p, 160 if fein else 56, W, unten=FUSS, oben=ST), 0.012 if not fein else 0.008, 1 if not fein else 2)]
    if fein:
        o += bleche(haut, z(4.36), H - 0.1, [45, 135, 225, 315], 'stahl5') + bleche(haut, z(2.3), z(4.36), [0, 62, 118, 180, 242, 298], 'stahl5') + bleche(haut, F, z(2.3), [35, 80, 125, 180, 235, 280, 325], 'stahl5')
        o.append(drehteil('band', [(haut(q) + 0.0015, q) for q in (z(1.76), z(2.28))], 160, stoff(ORANGE)))
        o += [schild(lambda h: haut(h) + 0.0015, 'ADLER', 2.0, 0.4, CREME, 2, 4, seite=s) for s in (0, 180)]
        o += [nieten(haut, z(q), n, mische('stahl5', DUNKEL, 0.4), gross=0.017) for q, n in ((4.22, 24), (1.6, 56), (0.56, 64))]
        o.append(nieten(lambda h: float(np.interp(h, [0, F], [z(3), z(2.84)])), z(0.21), 48, 'fels3', 'gummi', 0.015))
        for seite in (0, 180):
            o += klappe(haut, 2, 4, 1.18, 0.9, 0.5, 'stahl5', fein, seite=seite)
    return o


paar = lambda bau: (lambda fein: [aufsetzen(q, haut, 3.25, seit(s * 0.8, 3.25)) for s in (-1, 1) for q in bau(fein)])
T.stueck('kegel', kegel)
T.stueck('fenster', paar(lambda fein: bullauge(fein, 0.46)))
T.stueck('scheiben', paar(lambda fein: [scheibe(fein, 0.46)]))
T.stueck('duesen', lambda fein: [aufsetzen(q, haut, 1.2, s + d) for s in (0, 180) for d in (-seit(1.6, 1.2), seit(1.6, 1.2)) for q in lageduese(fein)])
T.stueck('luke', lambda fein: [aufsetzen(q, haut, 3.2, 180) for q in luke(fein, 0.75, 'stahl5')])
T.fertig()
