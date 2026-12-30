"""Seitenpulte vor den vorderen Sitzen. Vorlage: buildDash(): Platte in Petrol, dunkler Fuß, Bildschirm mit Rahmen, je 16 Meldelampen."""
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
from kabine import *

T = modell('seitenpulte', 'Beide Pulte in einer Datei. Bild und Lampen setzt das Spiel davor', 0.007, 0.016)
PET, D_, RA, SW, ST = stoff(PETROL_), stoff(NACHT), stoff(RAHMEN), stoff(SCHWARZ, 'kunststoff'), stoff(STAHL_, 'metall')


def platte_(s):
    def f(fein):
        o = [kiste('platte', 0.52, 0.08, 0.36, s * 1.02, -0.58, -1.5, PET, fein, 0.35, -s * 0.5)]
        oben = T4((s * 1.02, -0.58, -1.5)) @ RY(-s * 0.5) @ RX(0.35) @ T4((0, 0.04, 0)) @ RX(-math.pi / 2)  # z aus der Platte heraus
        if fein:
            o += [q for m in lampenplaetze()[1][:16] if s < 0 for q in fassung_auf(m, oben)] + [q for m in lampenplaetze()[1][16:] if s > 0 for q in fassung_auf(m, oben)]
            o.append(bilderrahmen('fuge', 0.49, 0.33, 0.0025, -0.002, 0.0004, stoff(SCHWARZ), True, oben, 0.012, 0.01, 0.0002))
        for x in (-0.235, 0.235):
            for y in (-0.155, 0.155):
                n = niete(ST, fein, 0.005)
                n.data.transform(W4 @ oben @ T4((x, y, 0)))
                o.append(n)
        return o
    return f


def fassung_auf(m, flaeche_):
    """Fassung flach auf der Platte, auch wo die Lampe etwas schräg sitzt"""
    p = flaeche_.inverted() @ m.translation
    return fassung(flaeche_ @ T4((p.x, p.y, 0.006)), 0.022, 0.015, True)


def fuss(s):
    def f(fein):
        o = [kiste('fuss', 0.46, 0.6, 0.24, s * 1.02, -0.9, -1.5, D_, fein, 0, -s * 0.5)]
        if fein:
            m = T4((s * 1.02, -0.9, -1.5)) @ RY(-s * 0.5) @ T4((0, 0, 0.12))
            o += [setze(platte('deckel', rechteck(0, -0.02, 0.38, 0.48), 0.0012, -0.002, D_, True, 0.0008, 0.012, schlitze_(0, -0.13, 0.24, 0.12, 5)), m)]
        return o
    return f


def schirm(s):
    def f(fein):
        m = T4((s * 1.03, -0.43, -1.58)) @ RY(-s * 0.5) @ RX(-0.3)
        o = [kiste('gehaeuse', 0.25, 0.18, 0.03, s * 1.03, -0.43, -1.58, RA, fein, -0.3, -s * 0.5)]
        o.append(setze(kiste_roh('hals', 0.1, 0.09, 0.022, RA, fein), m @ T4((0, -0.11, -0.012))))
        if fein:
            o += [bilderrahmen('rand', 0.222, 0.152, 0.004, 0.012, 0.0165, stoff(GLOCKE, 'metall'), True, m, 0.006, 0.003, 0.001), setze(platte('mattscheibe', rechteck(0, 0, 0.222, 0.152), 0.0153, 0.013, SW, True, 0.0003, 0.002), m)]
        return o
    return f


def kiste_roh(name, w, h, d, mat, fein):
    return anwenden(quader(name, (-w / 2, w / 2), (-h / 2, h / 2), (-d / 2, d / 2), mat, 0.004, 4 if fein else 1))


for s, n in ((1, 'r'), (-1, 'l')):
    T.stueck('platte_' + n, platte_(s))
    T.stueck('fuss_' + n, fuss(s))
    T.stueck('schirm_' + n, schirm(s))
T.fertig()
