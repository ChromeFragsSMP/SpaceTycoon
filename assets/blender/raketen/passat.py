"""Triebwerk Passat. Vorlage: 6 x 4 Zellen, sehr weite Vakuumglocke, zwei goldene Kugeltanks"""
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
from muster import *

def tanks(fein):
    o = [q for s in (-1, 1) for q in kugeltank(fein, s * 1.75, 0, 3.15, 0.42, 3.6)]
    for i in range(8):
        a = TAU * (i + 0.5) / 8
        c, s = math.sin(a), -math.cos(a)
        o.append(rohr('strebe', [(z(1.2) * c, z(1.2) * s, z(3.12)), (z(2.5) * c, z(2.5) * s, z(3.62))], 0.03, stoff(STAHL, 'metall'), 16 if fein else 8))
    return o


triebwerk('passat', 0.42, (1.3, 0.42, 0.92), [(0, 0, 0.75, 1, 5.7, 3.25, GLOCKE, 8)], 'Kugeltanks und acht Streben als Geometrie', {'tanks': tanks}, 56)
