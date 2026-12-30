"""Auftragsbüro. Vorlage: office(), 26 m breit, Walmdach, Leuchtschild, Rohrpost und Briefkasten"""
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
from gelaende import *

T = modell('auftragsbuero', 'Zwei Schilder: AUFTRÄGE und für den freien Modus ERFOLGE. Rohrpost aus Glas, Kapsel eigener Knoten')
V, H = -6, 6
S = 9  # Das zweite Schild steht hinter dem Haus, das Spiel holt es bei Bedarf nach vorn


def haupt(b):
    haus(b, -13, -10, 26, 10, V, H, 'sand5', 6, (3.3, 4.5), ruecksprung=0.3)
    # Walmdach, rechts dunkler
    bm = bmesh.new()
    u = [bm.verts.new((x, t, 10)) for x, t in ((-14.4, V - 1.2), (7, V - 1.2), (14.4, V - 1.2), (14.4, H + 1.2), (-14.4, H + 1.2))]
    o = [bm.verts.new((x, t, 14)) for x, t in ((-11, -2.6), (7, -2.6), (11, -2.6), (11, 2.6), (-11, 2.6))]
    for i, m in enumerate((0, 1, 1, 0, 0)):
        j = (i + 1) % 5
        bm.faces.new((u[i], u[j], o[j], o[i])).material_index = m
    bmesh.ops.triangulate(bm, faces=[bm.faces.new(o), bm.faces.new(u[::-1])], ngon_method='EAR_CLIP')
    b.dazu(werk_objekt('dach', bm, [stoff('rost3', 'gummi'), stoff(ORANGE if False else 'rot2', 'gummi')]))
    if b.fein:  # Dachziegel in Reihen
        for k in range(1, 12):
            q = k / 12
            for x0, x1, f in ((-14.4 + 3.4 * q, 7, 'rost3'), (7, 14.4 - 3.4 * q, 'rot2')):
                b.strang([(x0, -10 - 4 * q, V - 1.2 + 4.6 * q - 0.02), (x1, -10 - 4 * q, V - 1.2 + 4.6 * q - 0.02)], 0.09, tint(f, -0.25), 'gummi', 6)
    b.kasten(-14.5, -10.15, 29, 0.3, V - 1.2, 0.3, 'stahl3', 'metall', 0.04, 'rinne')
    fenster(b, -11, -7.6, 2, 3.4, 3.4, 1, V - 0.03)
    fenster(b, 4, -7.6, 1, 2.6, 3.4, 1, V - 0.03)
    fenster(b, 8.4, -7.6, 1, 3.4, 3.4, 1, V + 0.27)
    tuer(b, -1.9, -6, 3.8, 6, V - 0.03)
    b.zug([(-3, -6.6), (3, -6.6), (3.8, -5.2), (-3.8, -5.2)], V - 0.9, 1.8, ORANGE, 'lack', 0.04, 'markise')
    for x in (-6, 6):
        b.kasten(x - 0.2, -14.8, 0.4, 0.9, -2.2, 0.4, TINTE, 'metall', 0.02, 'pfosten')
    # Briefkasten an der Straße
    b.kasten(-17, -2.6, 2.2, 1.9, V, 1.4, GOLD, 'lack', 0.08, 'briefkasten')
    b.kasten(-16.2, -0.8, 0.5, 0.8, V, 0.4, TINTE, 'metall', 0.02, 'fuss')
    b.kasten(-16.6, -2.1, 1.4, 0.3, V - 0.72, 0.06, TINTE, 'metall', 0.02, 'schlitz')


def schild(wort, t):
    def f(b):
        b.kasten(-7.5, -18.2, 15, 3.4, t, 0.6, TINTE, 'metall', 0.08, 'schild')
        b.text(wort, 0, -16.36, 1.35, 'gold4', t - 0.3)
        if b.fein:
            for y in (-18.05, -15.05):
                b.kasten(-7.3, y, 14.6, 0.1, t - 0.31, 0.03, GOLD, 'metall', 0.01, 'leiste')
    return f


ROHR = [(16, 0, V), (16, -6, V)] + [(x, y, V) for x, y in quadkurve((16, -6), (16, -9), (13, -9), 8)[1:]]


def glas(b):
    b.strang(ROHR, 1.2, 'see6', 'glas', 16)


def rohrpost(b):
    b.turm(15.3, -0.4, 1.4, 0.4, V, 'stahl3', 'metall', 16, 0.03)
    for y in (-3, -5.9):
        b.turm(15.34, y, 1.32, 0.24, V, 'stahl4', 'metall', 16, 0.02)
    b.kasten(12.3, -9.8, 0.9, 1.6, V + 0.1, 1.6, 'stahl3', 'metall', 0.05, 'anschluss')


def kapsel(b):
    drehkoerper(b, [(0.3, 0), (0.5, 0.15), (0.5, 1.35), (0.3, 1.5)], 16, 0, V, ORANGE, 'lack', 16)
    b.ringe(15.5, 1, V, [(-0.9, 0.3, CREME, 'lack')], 16, 0.01)


teil(T, 'haupt', haupt)
teil(T, 'rohrpost', rohrpost)
teil(T, 'auftraege', schild('AUFTRÄGE', -2.2), 'auftraege')
teil(T, 'erfolge', schild('ERFOLGE', S), 'erfolge', (0, S + 2.2, 0))
teil(T, 'kapsel', kapsel, 'kapsel', (16, V, 0))
teil(T, 'glas', glas, 'glas')
T.fertig()
