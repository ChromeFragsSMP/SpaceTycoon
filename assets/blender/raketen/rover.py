"""Rover Käfer. Vorlage: roverArt() mit 0,72 verkleinert im Traggestell, 4 x 3 Zellen"""
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
from muster import *

T = Teil('rover', 'Rover als eigener Knoten. Steht 0,1 m höher als gezeichnet, damit die Räder auf dem Boden stehen. Leer bleibt gestell.glb zurück')
K, A = 0.72, 0.87  # Maßstab und Achshöhe in Zellen
X, Hh = lambda x: z(x * K), lambda y: z(A - y * K)  # Koordinaten der Vorlage, y nach unten
D, O, ST, I = stoff(DUNKEL, 'metall'), stoff(ORANGE), stoff(STAHL, 'metall'), stoff(TINTE, 'metall')
B = 0.2  # halbe Breite der Wanne


def wanne(fein):
    n = 3 if fein else 1
    o = [prisma('wanne', [(X(-2.1), Hh(-0.5)), (X(2.2), Hh(-0.5)), (X(2.2), Hh(-0.8)), (X(-2.1), Hh(-0.75))], (-B, B), O, 0.014, n)]
    o.append(prisma('haube', [(X(-2.08), Hh(-0.74)), (X(2.18), Hh(-0.8)), (X(0.9), Hh(-1.35)), (X(-1.9), Hh(-1.35))], (-B * 0.94, B * 0.94), stoff(mische(ORANGE, 'creme', 0.2)), 0.014, n))
    o.append(quader('kiste', (X(-2.3), X(-1.4)), (-B * 0.85, B * 0.85), (Hh(-1.3), Hh(-2)), stoff(CREME), 0.014, n))
    o.append(quader('riemen', (X(-2.31), X(-1.39)), (-B * 0.85 - 0.004, B * 0.85 + 0.004), (Hh(-1.66), Hh(-1.78)), stoff(TEAL), 0.003, 1))
    for s in (-1, 1):
        o.append(quader('lehne', (X(-0.72), X(-0.56)), tuple(sorted((s * 0.03, s * 0.17))), (Hh(-1.3), Hh(-2.1)), I, 0.014, n))
        o.append(quader('sitz', (X(-0.6), X(0)), tuple(sorted((s * 0.03, s * 0.17))), (Hh(-1.32), Hh(-1.46)), I, 0.014, n))
        o.append(scheiben('lampe', 0.032, (-0.02, 0.02), stoff('gold5', 'kunststoff'), 24 if fein else 12, (0, 0), 0.006, 1))
        o[-1].data.transform(Matrix.Translation((X(2.2), s * 0.12, Hh(-0.72))) @ Matrix.Rotation(math.pi / 2, 4, 'Z'))
    o.append(rohr('lenksaeule', [(X(1.1), 0, Hh(-1.25)), (X(0.75), 0, Hh(-1.9))], 0.014, I, 16 if fein else 8))
    l = fasen(drehteil('lenkrad', [(0.055, -0.008), (0.075, -0.008), (0.075, 0.008), (0.055, 0.008)], 32 if fein else 16, I, geschlossen=True), 0.004, 1)
    l.data.transform(Matrix.Translation((X(0.76), 0, Hh(-1.88))) @ Matrix.Rotation(-0.5, 4, 'Y'))
    o.append(l)
    o.append(rohr('antenne', [(X(-1.9), 0, Hh(-1.98)), (X(-1.9), 0, z(2.6))], 0.01, I, 12 if fein else 6))
    q = [(0.034 * math.sin(math.pi * (i + 0.6) / 7), -0.034 * math.cos(math.pi * (i + 0.6) / 7)) for i in range(6)]
    o.append(bewege(drehteil('knopf', q, 24 if fein else 12, stoff(ORANGE, 'kunststoff'), unten=stoff(ORANGE, 'kunststoff'), oben=stoff(ORANGE, 'kunststoff')), (X(-1.9), 0, z(2.61))))
    return o


def raeder(fein):
    """Vier Drahtreifen mit Speichen und Greifern"""
    o, R, s = [], z(0.84 * K), 72 if fein else 28
    for x in (-1.45, 1.45):
        for v in (-1, 1):
            y0, y1 = sorted((v * 0.24, v * 0.39))
            m = Matrix.Translation((X(x), 0, Hh(0))) @ Matrix.Rotation(math.pi / 2, 4, 'X')
            G, F = stoff(TINTE, 'gummi'), stoff(GLOCKE, 'metall')
            a, b = -y1, -y0
            t = [fasen(drehteil('reifen', [(R * 0.74, a, F), (R * 0.76, a - 0.0, G), (R - 0.012, a), (R - 0.012, b), (R * 0.76, b, F), (R * 0.74, b)], s, G, geschlossen=True), 0.012, 3 if fein else 1)]
            t.append(drehteil('scheibe', [(R * 0.75, (a + b) / 2 - 0.02), (R * 0.75, (a + b) / 2 + 0.02)], s, D, unten=D, oben=D))
            t.append(fasen(drehteil('nabe', [(R * 0.2, a - 0.004), (R * 0.2, b + 0.004)], 24 if fein else 12, O, unten=O, oben=O), 0.006, 1))
            sp = quader('speiche', (R * 0.14, R * 0.75), (-0.012, 0.012), ((a + b) / 2 - 0.04, (a + b) / 2 + 0.04), stoff('fels5', 'metall'), 0.005, 2 if fein else 1)
            t.append(kreis(sp, 6))
            gr = quader('greifer', (R - 0.02, R), (-0.014, 0.014), (a + 0.012, b - 0.012), stoff(DUNKEL, 'gummi'), 0.003, 1)
            t.append(kreis(gr, 18 if fein else 12))
            for q in t:
                anwenden(q)
                q.data.transform(m)
            o += t
    for x in (-1.45, 1.45):
        q = drehteil('achse', [(0.02, -0.25), (0.02, 0.25)], 16 if fein else 8, D)
        q.data.transform(Matrix.Translation((X(x), 0, Hh(0))) @ Matrix.Rotation(math.pi / 2, 4, 'X'))
        o.append(q)
        for v in (-1, 1):
            o.append(rohr('schwinge', [(X(x), v * 0.22, Hh(0)), (X(x * 0.55), v * 0.17, Hh(-0.52))], 0.016, ST, 16 if fein else 8))
    return o


T.stueck('gestell', lambda fein: gestell(fein, 4, 3), 'rover_gestell')
T.stueck('wanne', wanne, 'rover_wagen')
T.stueck('raeder', raeder, 'rover_wagen')
T.fertig()
