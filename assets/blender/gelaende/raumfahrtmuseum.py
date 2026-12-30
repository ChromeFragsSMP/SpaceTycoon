"""Raumfahrtmuseum. Vorlage: museum(), 36 m breit, sechs Säulen, Giebel mit Wappen, daneben eine Rakete als Denkmal"""
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
from gelaende import *

T = modell('raumfahrtmuseum', 'Säulen mit Kanneluren, Giebelfeld zurückgesetzt')
V, H = -7, 5


def haupt(b):
    offen(b.kasten(-18, -1.6, 36, 1.6, 0, H - V + 1, 'stahl4', 'gummi', 0.06, 'stufe'), 'unten')
    offen(b.kasten(-17, -2.4, 34, 1, 0, H - V, 'fels5', 'gummi', 0.05, 'stufe'), 'unten')
    if b.fein:
        for y in (-1.1, -0.55):
            b.kasten(-18, y, 36, 0.05, -H + V + 6, 0.05, 'stahl2', 'gummi', 0, 'fuge')
    grundriss(b, [(-15, V + 3), (15, V + 3), (15, H - 0.5), (-15, H - 0.5)], -13, 10.7, [FUGE('fels5') if b.fein else 'fels5', 'fels5', 'fels5', 'fels5'], klasse='gummi')
    tafeln(b, -15, 15, -13, -2.4, (3, 1.8), 'fels5', t=V + 3, klasse='gummi')
    tuer(b, -1.6, -9.4, 3.4, 7, V + 2.97, fluegel=2)
    offen(b.kasten(-17, -15.6, 34, 2.6, 0, H - V, CREME, 'gummi', 0.06, 'gebaelk'), 'oben')
    offen(b.kasten(-17.2, -13.5, 34.4, 0.5, -6, 0.4, tint(CREME, -0.25), 'gummi', 0.05, 'gesims'), 'hinten')
    b.text('MUSEUM', 0, -14.25, 1.5, TINTE, -6)


def saeulen(b):
    for i in range(6):
        x = -13 + i * 5.2
        n = 20
        s = drehteil('saeule', [(1.0, 0), (0.88, 9.4)], 96 if b.fein else n, stoff(CREME, 'gummi'))
        if b.fein:  # Kanneluren
            for v in s.data.vertices:
                a = math.atan2(v.co.x, -v.co.y)
                k = 1 - 0.05 * (0.5 + 0.5 * math.cos(a * 16))
                v.co.x *= k
                v.co.y *= k
        s.data.transform(Matrix.Translation((x, V + 1.4, 2.9)))
        b.dazu(s)
        for y, h in ((-13, 0.8), (-3, 0.7)):
            b.kasten(x - 1.3, y, 2.6, h, V + 1.4, 2.6, CREME, 'gummi', 0.05, 'platte')


def giebel(b):
    b.zug([(-18, -15.6), (18, -15.6), (0, -22.5)], 0, H - V + 0.8, tint(CREME, 0.12), 'gummi', 0.06, 'giebel')
    offen(b.o[-1], 'unten')
    b.zug([(-13.4, -16.4), (13.4, -16.4), (0, -21.4)], V - 0.42, 0.08, TEAL, 'lack', 0, 'feld')
    for p in (((-18, -15.75), (0, -22.4)), ((18, -15.75), (0, -22.4))):
        b.strang([(p[0][0], p[0][1], V - 0.4), (p[1][0], p[1][1], V - 0.4)], 0.4, CREME, 'gummi', 8)
    b.kasten(-18, -16, 36, 0.4, V - 0.4, 0.4, CREME, 'gummi', 0.04, 'leiste')
    zeichen(b, 0, -18.3, 1.7, V - 0.46)


def denkmal(b):
    x, t = 23.5, -3
    b.kasten(x - 2, -1, 4, 1, t, 4, 'fels4', 'gummi', 0.06, 'sockel')
    b.turm(x - 0.6, -1.7, 1.2, 0.8, t, 'schiefer', 'metall', 20, 0.02)
    drehkoerper(b, [(1.1, 1.6), (1.1, 9)], x, 0, t, CREME, 'lack', 28)
    drehkoerper(b, [(1.1, 9), (0.95, 9.8), (0.6, 11.4), (0.15, 12.5)], x, 0, t, ORANGE, 'lack', 28, unten=False)
    b.ringe(x - 1.1, 2.2, t, [(-6, 0.9, ORANGE, 'lack'), (-8.9, 0.15, 'stahl3', 'metall'), (-2, 0.2, 'stahl3', 'metall')], 28, 0.03)
    for s, f in ((-1, ORANGE), (1, tint(ORANGE, -0.2))):
        b.zug([(x + s * 1.05, -3.6), (x + s * 2.4, -1), (x + s * 1.05, -1.6)], t, 0.18, f, 'lack', 0.02, 'flosse')
    b.scheibe(x, -7.6, 0.42, t - 1.1, 0.1, 'stahl2', 'metall', 20, 0.02)
    b.scheibe(x, -7.6, 0.3, t - 1.16, 0.06, 'see5', 'kunststoff', 20)


for name, fn in (('haupt', haupt), ('saeulen', saeulen), ('giebel', giebel), ('denkmal', denkmal)):
    teil(T, name, fn)
T.fertig()
