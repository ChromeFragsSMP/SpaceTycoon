"""Deckenpult über dem Piloten. Vorlage: buildRoom() mit buildLamps() und buildSwitches(): dunkler Kasten, 45 Sicherungen, 32 Schalter, hinten eine Stahlleiste."""
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
from kabine import *

T = modell('deckenpult', 'Fassungen für 45 Meldelampen und 32 Kippschalter, beides setzt das Spiel ein', 0.006, 0.014)
D_, ST = stoff(NACHT), stoff(STAHL_, 'metall')
UNTERSEITE = T4((0, 0.97, -0.28)) @ RX(0.1) @ T4((0, -0.03, 0)) @ RX(math.pi / 2)  # z zeigt nach unten in den Raum


def kasten(fein):
    o = [kiste('kasten', 0.74, 0.06, 0.62, 0, 0.97, -0.28, D_, fein, 0.1)]
    if fein:
        o += [q for m in lampenplaetze()[2] for q in fassung(m, 0.021, 0.014, True)]
        for r in range(4):  # Schalterreihen: Buchse und Mutter
            for c in range(8):
                m = T4(((c - 3.5) * 0.072, 0.93 - (r - 1.5) * 0.009, -0.28 + (r - 1.5) * 0.09)) @ RX(1.67)
                o.append(dreh('mutter', [(0.0085, -0.011), (0.0085, -0.0065)], 6, stoff(GLOCKE, 'metall'), m @ RX(math.pi / 2), True, 0.0008, oben=stoff(GLOCKE, 'metall'), feinseg=6))
        o.append(bilderrahmen('fuge', 0.68, 0.56, 0.003, -0.002, 0.0004, stoff(SCHWARZ), True, UNTERSEITE, 0.014, 0.012, 0.0002))
    for x in (-0.35, 0.35):
        for y in (-0.29, 0, 0.29):
            n = niete(ST, fein)
            n.data.transform(W4 @ UNTERSEITE @ T4((x, y, 0)))
            o.append(n)
    return o


T.stueck('kasten', kasten)
T.stueck('leiste', lambda fein: [kiste('leiste', 0.78, 0.02, 0.03, 0, 0.955, 0.04, ST, fein)])
T.fertig()
