"""Scheiben der Kanzel. Vorlage: buildRoom(), sechs Glasflächen zwischen den Holmen. Eigene Datei, weil Glas zuletzt gezeichnet wird."""
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
from kabine import *

T = modell('scheiben', 'Sechs Scheiben, einseitig. Durchsicht setzt das Spiel: Deckkraft 0,05')
GLAS = stoff('see5', 'glas')


def scheibe(*p):
    return lambda fein: [Feld(*p).lege(o) for o in [flach(p)]]


def flach(p):
    f, bm = Feld(*p), bmesh.new()
    bm.faces.new([bm.verts.new((*q, 0)) for q in f.xy])
    if not f.flach:
        bmesh.ops.subdivide_edges(bm, edges=bm.edges, cuts=3, use_grid_fill=True)
    return netz('scheibe', bm, [GLAS])


T.stueck('vorn', scheibe(spiegeln(A), A, B, spiegeln(B)))
T.stueck('oben', scheibe(spiegeln(B), B, E, spiegeln(E)))
for s, n in ((1, 'r'), (-1, 'l')):
    um = lambda *p: p if s > 0 else [spiegeln(p[i]) for i in (1, 0, 3, 2)]
    T.stueck('schraeg_' + n, scheibe(*um(A, C_, D, B)))
    T.stueck('seite_' + n, scheibe(*um(C_, G, H, D)))
T.fertig()
