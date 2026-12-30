"""Forschungslabor. Vorlage: lab(), 40 m breit, Kuppel mit Fernrohr, drei Glastanks"""
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
from gelaende import *

T = modell('forschungslabor', 'Fernrohr mit Kuppelspalt schwenkt. Tanks aus Glas, Füllung eigene Körper')
V, H = -8.6, 8.6
TANKS = [(-16.5 + i * 3.6, -20 + i * 1.6, 5 - i, f) for i, f in enumerate((ORANGE, 'moos4', 'petrol5'))]


def haupt(b):
    haus(b, -20, -11, 40, 11, V, H, CREME, 10, (4, 5))
    gitter(b, 14, -7, 3, 2.4, V + 0.47)
    fallrohr(b, 10.8, -10.8, 9.8, V + 0.47)
    offen(b.kasten(-20.2, -12, 40.4, 1.2, 0, H - V + 0.4, TEAL, 'lack', 0.08, 'dach'), 'unten')
    fenster(b, -18.2, -9.4, 7, 3, 3, 0.8, V - 0.03)
    fenster(b, -18.2, -4.8, 4, 3, 3, 0.8, V - 0.03)
    tuer(b, -1.4, -4.8, 4, 4.8, V - 0.03, fluegel=2)


def kuppel(b):
    n = 18 if b.fein else 10
    drehkoerper(b, [(8.4 * math.cos(math.pi / 2 * i / n), 8.4 * math.sin(math.pi / 2 * i / n)) for i in range(n)] + [(0.2, 8.395)], 9, -12, 0, CREME, seg=44, unten=False, name='kuppel')
    drehkoerper(b, [(8.3, -0.4), (9, -0.4), (9, 0.8), (8.3, 0.8)], 9, -12, 0, ORANGE, seg=44, oben=False, unten=False, name='ring')
    if b.fein:
        for i in range(24):
            a = TAU * i / 24
            b.dazu(rohr('naht', [(9 + 8.4 * math.cos(w) * math.sin(a), -8.4 * math.cos(w) * math.cos(a), 12 + 8.4 * math.sin(w)) for w in [0.1 + 1.4 * k / 24 for k in range(25)]], 0.035, stoff(tint(CREME, -0.24)), 6))


def fernrohr(b):
    """Spalt liegt auf der Kuppel, von vorn über den Scheitel. Drehpunkt ist die Kuppelmitte"""
    n = 16 if b.fein else 9
    bm = bmesh.new()
    p = [[bm.verts.new((9 + x, -r * math.cos(w), 12 + r * math.sin(w))) for x, r in ((-1.5, 8.35), (-1.5, 8.62), (1.5, 8.62), (1.5, 8.35))] for w in [0.1 + 1.75 * k / n for k in range(n + 1)]]
    for a, c in zip(p, p[1:]):
        for i in range(3):
            bm.faces.new((a[i], a[i + 1], c[i + 1], c[i]))
    bm.faces.new(p[0])
    bm.faces.new(p[-1][::-1])
    b.dazu(werk_objekt('spalt', bm, [stoff('stahl1', 'metall')]))
    if b.fein:
        for x in (-1.4, 1.4):
            b.dazu(rohr('schiene', [(9 + x, -8.64 * math.cos(w), 12 + 8.64 * math.sin(w)) for w in [0.1 + 1.75 * k / 24 for k in range(25)]], 0.07, stoff('stahl4', 'metall'), 8))
    drehkoerper(b, [(0.9, 0), (0.9, 6)], 9, -17, 0, STAHL, 'metall', 24)
    drehkoerper(b, [(1.2, 0), (1.2, 0.9)], 9, -22.5, 0, ORANGE, 'lack', 24)
    drehkoerper(b, [(1.0, 0), (1.0, 0.3)], 9, -19.5, 0, 'stahl2', 'metall', 24)


def fuellung(b):
    for x, _, h, f in TANKS:
        b.turm(x + 0.3, -12.2 - h, 1.9, h, -4, f, 'kunststoff', 20, 0.06)
        b.turm(x - 0.05, -12.35, 2.6, 0.4, -4, 'stahl3', 'metall', 20, 0.04)


def glas(b):
    for x, y, _, _ in TANKS:
        n = 8 if b.fein else 4
        drehkoerper(b, [(1.25, 0), (1.25, -11.9 - y - 1.2)] + [(1.25 * math.cos(math.pi / 2 * i / n), -11.9 - y - 1.2 + 1.2 * math.sin(math.pi / 2 * i / n)) for i in range(1, n)] + [(0.1, -11.9 - y)], x + 1.25, -11.9, -4, 'see6', 'glas', 24, name='glas')


teil(T, 'haupt', haupt)
teil(T, 'kuppel', kuppel)
teil(T, 'fernrohr', fernrohr, 'fernrohr', (9, 0, 12))
teil(T, 'fuellung', fuellung)
teil(T, 'glas', glas, 'glas')
T.fertig()
