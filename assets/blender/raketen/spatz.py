"""Kapsel Spatz. Vorlage: Kegelstumpf, oben 2, unten 4 Zellen breit, 3 hoch, rotes Band, ein rundes Fenster mit Pilot"""
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
from muster import *

T = Teil('spatz', 'Fenster mit echtem Rahmen, Scheibe und Helm dahinter; Luke auf der Rückseite')
H, F = z(3), z(0.34)
KEGEL = radius_aus([(z(1.88), F), (z(1), H)])
haut = lambda h: KEGEL(h) - 0.01
FELS, FUSS, ST = stoff('fels5'), stoff('fels2', 'gummi'), stoff(STAHL, 'metall')


def kegel(fein):
    g = 0.012 if fein else 0
    p = [(z(1.2), 0.04, FUSS), (z(1.86), 0.04), (z(1.9), 0), (z(2), 0), (z(1.88), F), (haut(F) - g, F, stoff(FUGE('fels5')) if fein else FELS), (haut(H - 0.09) - g, H - 0.09), (z(1) + 0.012, H - 0.09, ST), (z(1), H), (z(1) - 0.07, H), (z(1) - 0.1, H - 0.05), (z(0.3), H - 0.05)]
    o = [fasen(drehteil('kegel', p, 160 if fein else 48, FELS, unten=FUSS, oben=ST), 0.012 if not fein else 0.008, 1 if not fein else 2)]
    if fein:
        naht, vorn = z(3 - 0.34), [winkel(1.0, 3.3), winkel(2.3, 3.3)]
        o += bleche(haut, naht, H - 0.09, [45, 135, 225, 315], 'fels5') + bleche(haut, F, naht, [vorn[0] - 14, vorn[1] + 14, 180 - vorn[1] - 14, 180 - vorn[0] + 14], 'fels5')
        o.append(drehteil('band', [(haut(q) + 0.0015, q) for q in (z(3 - 2.4), z(3 - 2.02))], 160, stoff(ORANGE)))
        o += [nieten(haut, z(q), n, mische('fels5', DUNKEL, 0.35), gross=0.016) for q, n in ((3 - 0.47, 24), (3 - 2.52, 40))]
        o += [nieten(lambda h: float(np.interp(h, [0, F], [z(2), z(1.88)])), z(0.17), 32, 'fels3', 'gummi', 0.014)]
    return o


def am_kegel(o, hoehe, seite=0, vor=0.0):
    """Setzt ein nach vorn blickendes Stück senkrecht auf die Kegelwand"""
    neigung = math.atan2(z(0.88), H - F)
    anwenden(o)
    o.data.transform(Matrix.Rotation(math.radians(seite), 4, 'Z') @ Matrix.Translation((0, -haut(z(hoehe)) - vor, z(hoehe))) @ Matrix.Rotation(-neigung, 4, 'X') @ Matrix.Rotation(math.pi / 2, 4, 'X'))
    return o


def fenster(fein):
    r, s, o = z(0.5), 96 if fein else 32, []
    R = [(r * 1.0, -0.05, stoff(TINTE, 'gummi')), (r * 1.34, -0.08, stoff('schiefer', 'metall')), (r * 1.34, 0.05), (r * 1.12, 0.075, stoff(TINTE, 'gummi')), (r * 1.0, 0.075), (r * 0.97, 0.05)]
    o.append(fasen(drehteil('rahmen', R, s, stoff('schiefer', 'metall'), geschlossen=True), 0.012, 3 if fein else 2))
    o.append(drehteil('grund', [(r * 1.01, 0.012), (r * 0.5, 0.01)], s, stoff('petrol5', 'kunststoff'), oben=stoff('petrol5', 'kunststoff')))
    helm = drehteil('helm', [(r * 0.66 * math.cos(a), r * 0.66 * math.sin(a) * 0.1) for a in (0, 0.4, 0.8, 1.2)], 48 if fein else 24, stoff(CREME, 'kunststoff'), oben=stoff(CREME, 'kunststoff'))
    visier = drehteil('visier', [(r * 0.47 * math.cos(a), 0.012 + r * 0.47 * math.sin(a) * 0.12) for a in (0, 0.4, 0.8, 1.2)], 48 if fein else 24, stoff('petrol2', 'kunststoff'), oben=stoff('petrol2', 'kunststoff'))
    for q, tief in ((helm, 0.62), (visier, 0.6)):  # unten vom Rahmen verdeckt, wie in der Vorlage
        q.data.transform(Matrix.Translation((r * 0.1, -r * tief, 0.014)))
        o.append(q)
    if fein:
        for i in range(8):
            n = drehteil('schraube', [(0.014, 0), (0.014, 0.006), (0.01, 0.009)], 12, ST, oben=ST)
            a = TAU * (i + 0.5) / 8
            n.data.transform(Matrix.Translation((r * 1.23 * math.sin(a), r * 1.23 * math.cos(a), 0.062)))
            o.append(n)
    return [am_kegel(q, 3 - 1.28) for q in o]


def scheibe(fein):
    r, G = z(0.5), stoff('petrol5', 'glas')
    return [am_kegel(drehteil('scheibe', [(r * 0.99, 0.05), (r * 0.7, 0.06), (r * 0.35, 0.066)], 64 if fein else 32, G, oben=G), 3 - 1.28)]


def duesen(fein):
    """Lagedüsen links und rechts vom Fenster und gegenüber"""
    o = []
    for s in (winkel(1.1 - 0.35, 3.3), winkel(3.01 - 0.35, 3.3)):
        for seite in (s, 180 + s):
            q = quader('duese', (-0.075, 0.075), (-0.04, 0.04), (-0.01, 0.035), stoff(TINTE, 'metall'), 0.012, 3 if fein else 2)
            o.append(am_kegel(q, 1.42, seite))
            for x in (-0.034, 0.034):
                d = huelle(drehteil('trichter', [(0.014, 0.03), (0.026, 0.052)], 24 if fein else 12, ST), 0.004)
                d.data.transform(Matrix.Translation((x, 0, 0)))
                o.append(am_kegel(d, 1.42, seite))
    return o


def luke(fein):
    """Einstieg hinten"""
    r, s = z(0.62), 96 if fein else 32
    p = [(r, -0.03), (r, 0.03), (r * 0.86, 0.045), (r * 0.8, 0.03), (r * 0.3, 0.04)]
    o = [fasen(drehteil('luke', p, s, FELS, oben=FELS), 0.01, 3 if fein else 2), rohr('griff', [(-0.12, 0, 0.03), (-0.12, 0, 0.085), (0.12, 0, 0.085), (0.12, 0, 0.03)], 0.014, stoff(DUNKEL, 'metall'), 16 if fein else 8)]
    if fein:
        for i in range(12):
            n = drehteil('schraube', [(0.013, 0), (0.013, 0.006), (0.009, 0.009)], 12, ST, oben=ST)
            n.data.transform(Matrix.Rotation(TAU * i / 12, 4, 'Z') @ Matrix.Translation((r * 0.93, 0, 0.036)))
            o.append(n)
    return [am_kegel(q, 1.62, 180) for q in o]


T.stueck('kegel', kegel)
T.stueck('fenster', fenster)
T.stueck('scheibe', scheibe)
T.stueck('duesen', duesen)
T.stueck('luke', luke)
T.fertig()
