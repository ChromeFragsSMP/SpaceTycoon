"""Hitzeschild M. Vorlage: 4 x 1 Zellen, unten auf 2,7 eingezogen, dunkle Waben"""
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
from muster import *

T = Teil('schildm', 'Vier Kränze aus Kacheln gebacken, Schale als Geometrie')
e = lambda k: 0.4 * k ** 2.2 * 1.6
kurve = [(z(2 - e(k)), z(1 - k)) for k in (1, 0.92, 0.8, 0.66, 0.5, 0.34, 1 / 6)]
r = radius_aus(kurve + [(z(2), z(1))])
SCH, FELS = stoff('schiefer', 'metall'), stoff('fels2', 'gummi')


def schale(fein):
    g = 0.01 if fein else 0
    p = [(z(0.4), 0.0, stoff('fels1', 'gummi') if fein else FELS)] + [(a - g, h) for a, h in kurve] + [(z(2), z(5 / 6), SCH), (z(2), z(1)), (z(2) - 0.08, z(1)), (z(2) - 0.11, z(1) - 0.05), (z(0.6), z(1) - 0.05)]
    o = [fasen(drehteil('schale', p, 160 if fein else 48, FELS, unten=FELS, oben=SCH), 0.008, 2 if fein else 1)]
    if fein:
        for i, (a, b, n) in enumerate(((0.012, z(0.2), 24), (z(0.2), z(0.5), 24), (z(0.5), z(5 / 6) - 0.01, 24))):
            o += bleche(r, a, b, [360 / n * (j + 0.5 * (i % 2)) for j in range(n)], 'fels2', 'gummi', 0.01, 0.012, 0.03)
        for j in range(8):  # Unterseite: Kuchenstücke um einen runden Kern
            q = quader('kachel', (z(0.45), z(1.3)), (-z(0.28), z(0.28)), (-0.0, 0.02), stoff(mische('fels2', 'fels1', 0.3), 'gummi'), 0.006)
            q.data.transform(Matrix.Rotation(TAU * j / 8, 4, 'Z') @ Matrix.Translation((0, 0, -0.004)))
            o.append(q)
        o.append(nieten(lambda _: z(2), z(1) - 0.04, 32, STAHL, 'metall', 0.012))
    return o


T.stueck('schale', schale)
T.fertig()
