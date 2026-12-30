"""Triebwerk Föhn. Vorlage: 4 x 3 Zellen, eine Glocke, zwei Turbopumpen"""
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
from muster import *

def pumpen(fein):
    o = []
    for s in (-1, 1):
        x, P = s * z(1.13), stoff(GLOCKE, 'metall')
        r = z(0.25)
        k = drehteil('pumpe', [(r * 0.5, z(1.7)), (r, z(1.78)), (r, z(2.45)), (r * 0.8, z(2.52))], 48 if fein else 18, P, unten=stoff(DUNKEL, 'metall'), oben=P)
        o.append(bewege(fasen(k, 0.012, 3 if fein else 1), (x, 0, 0)))
        g = drehteil('gurt', [(r - 0.004, z(2.05)), (r + 0.008, z(2.05)), (r + 0.008, z(2.15)), (r - 0.004, z(2.15))], 48 if fein else 18, stoff(DUNKEL, 'metall'))
        o.append(bewege(g, (x, 0, 0)))
        o.append(rohr('leitung', [(x, 0, z(1.8)), (x, 0, z(1.5)), (s * z(0.62), 0, z(1.36))], 0.03, stoff('schiefer', 'metall'), 16 if fein else 8))
        o.append(rohr('zulauf', [(x, 0, z(2.5)), (x, 0, z(2.6))], 0.05, stoff(STAHL, 'metall'), 16 if fein else 8))
    return o


triebwerk('foehn', 0.5, (0.9, 0.5, 1.16), [(0, 0, 0.95, 1.1, 3.3, 2.05, GLOCKE, 5)], 'Turbopumpen und Leitungen als Geometrie', {'pumpen': pumpen})
