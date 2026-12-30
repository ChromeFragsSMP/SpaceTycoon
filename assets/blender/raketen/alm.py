"""Übergang L auf M. Vorlage: Kegelstumpf, oben 4, unten 6 Zellen breit, 2 hoch, rotes Band"""
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
from muster import *

T = Teil('alm', 'Kegelstumpf aus acht Blechen')
H, ST = z(2), stoff(STAHL, 'metall')
AUSSEN = radius_aus([(z(3), 0), (z(2), H)])
haut = lambda h: AUSSEN(h) - 0.014


def mantel(fein):
    g = 0.012 if fein else 0
    a, b = z(0.24), z(2 - 0.24)
    p = [(z(3) - 0.1, 0.0), (z(3), 0), (AUSSEN(a), a), (haut(a) - g, a, stoff(FUGE(CREME) if fein else CREME)), (haut(b) - g, b), (AUSSEN(b), b, ST), (z(2), H), (z(2) - 0.08, H), (z(2) - 0.12, H - 0.07, stoff('schiefer')), (z(2) * 0.3, H - 0.07)]
    p = [(z(3) * 0.3, 0.09, stoff('schiefer')), (z(3) - 0.14, 0.09, ST)] + p
    o = [fasen(drehteil('mantel', p, 160 if fein else 48, ST, unten=stoff('schiefer'), oben=stoff('schiefer')), 0.012 if not fein else 0.008, 1 if not fein else 2)]
    if fein:
        o += bleche(haut, a, b, [22.5 + 45 * i for i in range(8)], CREME)
        band = (z(2 - 1.32), z(2 - 0.88))
        o.append(drehteil('band', [(haut(q) + 0.0015, q) for q in band], 160, stoff(ORANGE)))
        o += [nieten(haut, q, n, mische(CREME, DUNKEL, 0.25)) for q, n in ((a + 0.07, 48), (b - 0.07, 36))]
        o += [nieten(AUSSEN, q, n, DUNKEL, 'metall', 0.016) for q, n in ((0.06, 32), (H - 0.06, 24))]
    return o


T.stueck('mantel', mantel)
T.stueck('klappe', lambda fein: [q for s in (0, 180) for q in klappe(haut, 0.95, 4, 0.36, 0.5, 0.26, CREME, fein, seite=s)])
T.fertig()
