"""Spektrometer. Vorlage: 1 x 2 Zellen, goldfolierter Kasten am Halter, nach außen ein heller Trichter"""
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
from muster import *

T = Teil('spektro', 'Goldfolie zerknittert gebacken, Trichter hohl')
D, C = stoff(DUNKEL, 'metall'), stoff(CREME)


def kasten(fein):
    n = 3 if fein else 2
    o = [quader('halter', (0, z(0.2)), (-0.09, 0.09), (z(0.6), z(1.4)), D, 0.014, n), folie('kasten', (z(0.16), z(0.7)), (-0.17, 0.17), (z(0.2), z(1.7)), fein)]
    for s in (-1, 1):
        a, b = sorted((s * 0.16, s * 0.182))
        o.append(quader('fenster', (z(0.24), z(0.6)), (a, b), (z(0.34), z(0.6)), stoff('petrol5', 'kunststoff'), 0.006, n))
    return o


def trichter(fein):
    t = huelle(drehteil('trichter', [(z(0.2), 0), (z(0.5), z(0.3))], 48, C), 0.012)
    t.data.transform(Matrix.Translation((z(0.7), 0, z(1.05))) @ Matrix.Rotation(math.pi / 2, 4, 'Y') @ Matrix.Diagonal((1, 0.72, 1, 1)))
    g = drehteil('sensor', [(z(0.19), 0.004), (z(0.08), 0.02)], 32, stoff(TINTE, 'glas'), oben=stoff(TINTE, 'glas'))
    g.data.transform(Matrix.Translation((z(0.7), 0, z(1.05))) @ Matrix.Rotation(math.pi / 2, 4, 'Y') @ Matrix.Diagonal((1, 0.72, 1, 1)))
    return [t, g]


T.stueck('kasten', kasten)
T.stueck('trichter', trichter)
T.fertig()
