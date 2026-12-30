"""Sitz der Besatzung im Cockpit. Vorlage: Crew.person() in js/ego/crew.js: abgesteppte Polster zwischen festen Wangen, Kopfstütze, Gestell mit Schlitzen.
Gleicher Ursprung wie der Bordanzug, beide passen ohne Verschieben zusammen."""
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
from figur import *

T = Teil('pilotensitz', 'Gleicher Ursprung wie der Bordanzug. Schilder ohne Schrift, die Namen setzt das Spiel darauf', 400)
T.kaefig, T.strahl = 0.012, 0.03
POLSTER, LEDER, GESTELL, METALL = stoff('fels2', 'stoff'), stoff(mische('fels2', 'kohle', 0.35), 'stoff'), stoff(DUNKEL, 'lack'), stoff(STAHL, 'metall')
SCHATTEN, NAHT = stoff('kohle', 'lack'), stoff(mische('fels2', 'fels5', 0.4), 'stoff')
hinten = lambda y, z_: (-0.45 + y * 0.995 + z_ * 0.0998, 0.34 - y * 0.0998 + z_ * 0.995)


def kissen(name, w, h, d, x, y, z_, rx, fein, bauch=0.007, flach='z', naht=True):
    """Gestepptes Polster: gewölbt, mit Naht rundum. flach: Richtung der Dicke"""
    o = block(name, w, h, d, x, y, z_, POLSTER, fein, 0, 0.018, 3)
    if fein:
        for _ in range(2):
            runden(o, 1)
            anwenden(o)
        m = C(x, y, z_)
        a, b, c = M(w) / 2, M(d) / 2, M(h) / 2
        for v in o.data.vertices:
            q = v.co - m
            u, t = q.x / a, (q.z / c if flach == 'z' else q.y / b)
            k = max(0, 1 - u ** 4) * max(0, 1 - t ** 4)
            r = noise.noise(v.co * 26) * 0.0011
            if flach == 'z':
                v.co.y += math.copysign(k * bauch + r, q.y) * (abs(q.y) > b * 0.5)
            else:
                v.co.z += math.copysign(k * bauch + r, q.z) * (abs(q.z) > c * 0.5)
    p = C(x, y, z_)
    o.data.transform(Matrix.Translation(p) @ Matrix.Rotation(-rx, 4, 'X') @ Matrix.Translation(-p))
    return o


M = lambda v: v * KG


def lehne(fein):
    o = []
    for k in range(4):
        y, z_ = hinten(-0.277 + k * 0.1845, -0.002)
        o.append(kissen('lehne', 0.365, 0.18, 0.072, 0, y, z_, -0.1, fein))
    y, z_ = hinten(0, 0.012)
    return o + [block('rueckwand', 0.36, 0.72, 0.045, 0, y, z_, LEDER, fein, -0.1, 0.004, 1)]


def sitzflaeche(fein):
    return [kissen('sitz', 0.365, 0.082, 0.148, 0, -0.85, -0.212 + k * 0.152, 0, fein, flach='y') for k in range(3)] + [block('unterbau', 0.36, 0.05, 0.45, 0, -0.862, -0.06, LEDER, fein, 0, 0.004, 1)]


def wangen(fein):
    o = []
    for s in (1, -1):
        y, z_ = hinten(0, 0)
        o += [block('armwange', 0.07, 0.09, 0.46, s * 0.215, -0.85, -0.06, LEDER, fein, 0, 0.022, 3), block('wange', 0.06, 0.74, 0.08, s * 0.21, y, z_, LEDER, fein, -0.1, 0.022, 3), block('ohr', 0.05, 0.2, 0.08, s * 0.125, 0.04, 0.32, LEDER, fein, -0.1, 0.02, 3)]
        if fein:  # Keder an den Wangen
            o += [rohr('keder', [C(s * 0.249, -0.822, z_) for z_ in np.linspace(-0.27, 0.15, 12)], 0.0022, NAHT, 8), rohr('keder', [C(s * 0.239, *(lambda q: (q[0], q[1]))(hinten(v, -0.025))) for v in np.linspace(-0.34, 0.34, 14)], 0.0022, NAHT, 8)]
    return o


def kopfstuetze(fein):
    return [kissen('kopfstuetze', 0.21, 0.19, 0.074, 0, 0.04, 0.32, -0.1, fein, 0.005)]


def schlitze(cx, cy, w, h, n):
    """slots() aus kit.js: n waagerechte Schlitze in einem Feld"""
    return [(cx, cy - h / 2 + h * (i + 0.5) / n, w, h / n * 0.5) for i in range(n)]


def gestell(fein):
    """Rückenschale mit Lüftungsschlitzen, darunter der Fuß"""
    o = [block('schale', 0.4, 0.66, 0.012, 0, -0.446, 0.381, GESTELL, fein, -0.1, 0.008), block('fuss', 0.29, 0.3, 0.29, 0, -1.04, 0, GESTELL, fein, 0, 0.012), block('flansch', 0.36, 0.022, 0.36, 0, -1.179, 0, GESTELL, fein, 0, 0.006)]
    p = lambda x, y, tief: (x, -0.446 + y * 0.995, 0.381 - y * 0.0998 + tief)
    if fein:
        o += [block('schlitz', w, h, 0.004, *p(x, y, 0.0062), SCHATTEN, fein, -0.1, 0.0015) for x, y, w, h in schlitze(0, -0.2, 0.24, 0.12, 4)]
        o += [block('rand', w + 0.012, h + 0.012, 0.003, *p(x, y, 0.0058), stoff(GLOCKE, 'metall'), fein, -0.1, 0.0015) for x, y, w, h in schlitze(0, -0.2, 0.24, 0.12, 4)]
        o += [knopf(ck(*p(x, y, 0.006)), 0.0065, 0.003, METALL, fein, (0, -1, 0)) for x in (-0.175, 0.175) for y in (-0.3, 0, 0.3)]
        for x, y, w, h in schlitze(0, -1.04, 0.14, 0.1, 3):
            o += [block('schlitz', w, h, 0.004, x, y, 0.1455, SCHATTEN, fein, 0, 0.0015), *[block('schlitz', 0.004, h, w, s * 0.1455, y, 0, SCHATTEN, fein, 0, 0.0015) for s in (1, -1)]]
        o += [bewege(drehteil('schraube', [(0.008, 0), (0.0075, 0.005)], 6, METALL, oben=METALL), C(x, -1.168, z_)) for x in (-0.162, 0.162) for z_ in (-0.162, 0.162)]
    return o


def griff(fein):
    """Griffstange der Lehne"""
    o = [glied('stange', rund(C(-0.25, -0.18, 0.41), C(0.25, -0.18, 0.41), M(0.02), M(0.02), fein, zwischen=1), METALL, 32 if fein else 10, quer=(0, 0, 1))]
    for s in (1, -1):
        o.append(rohr('halter', [C(s * 0.2, -0.17, 0.365), C(s * 0.2, -0.176, 0.408)], M(0.012), METALL, 24 if fein else 8))
    # Was die Vorlage schweben ließ, hängt hier zusammen: Stangen der Kopfstütze, Träger zwischen Sitz und Lehne
    o += [glied('stange', rund(C(s * 0.05, -0.12, 0.303), C(s * 0.05, -0.03, 0.313), M(0.009), M(0.009), fein, zwischen=1, n=2), METALL, 20 if fein else 8) for s in (1, -1)]
    return o + [block('traeger', 0.22, 0.028, 0.34, 0, -0.888, 0.22, GESTELL, fein, 0, 0.005, 1), block('traeger', 0.22, 0.16, 0.02, 0, -0.822, 0.386, GESTELL, fein, -0.1, 0.005, 1)]


def schild(fein):
    return [block('schild', 0.274, 0.044, 0.008, 0, -0.27, 0.3705 + 0.012, stoff(GOLD, 'kunststoff'), fein, -0.1, 0.002, 1), block('feld', 0.264, 0.034, 0.006, 0, -0.27, 0.3745 + 0.012, stoff(TINTE, 'kunststoff'), fein, -0.1, 0.0015, 1)]


for name, fn in (('lehne', lehne), ('sitzflaeche', sitzflaeche), ('wangen', wangen), ('kopfstuetze', kopfstuetze), ('gestell', gestell), ('griff', griff), ('schild', schild)):
    T.stueck(name, fn)
T.fertig()
