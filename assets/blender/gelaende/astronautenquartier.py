"""Astronautenquartier. Vorlage: quarters(), 26 m breit, daneben die Zentrifuge"""
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
from gelaende import *

T = modell('astronautenquartier', 'Zentrifuge dreht sich um die Hochachse. Buchstaben stehen auf einer Attika')
V, H = -6, 6
ZX, ZY = 15.5, -5


def haupt(b):
    haus(b, -17, -9, 26, 9, V, H, 'rost5', 6, (3.4, 4), ruecksprung=0.3)
    offen(b.kasten(-18, -10.2, 28, 1.4, 0, H - V + 1.6, CREME, 'lack', 0.08, 'dach'), 'unten')
    fenster(b, -15.4, -7, 4, 2.8, 3, 1, V - 0.03)
    fenster(b, -0.2, -7, 1, 2.8, 3, 1, V - 0.03)
    gitter(b, 0, -3.4, 2, 1.6, V - 0.03)
    tuer(b, 4.4, -5.6, 3.2, 5.6, V + 0.27, TINTE)
    b.kasten(3.8, -6.1, 4.4, 0.5, V - 0.6, 1.8, CREME, 'lack', 0.05, 'vordach')
    b.kasten(-10.2, -12.3, 12.4, 2.15, V - 0.5, 0.4, CREME, 'lack', 0.05, 'attika')
    b.text('QUARTIER', -4, -11.3, 1.35, TINTE, V - 0.7)
    b.strang([(-15, -10.2, 0), (-15, -13.4, 0)], 0.24, STAHL, 'metall', 8)
    b.strang([(-15.7, -12.6, 0), (-14.3, -12.6, 0)], 0.12, STAHL, 'metall', 6)
    offen(b.kasten(-8, -10.9, 4, 0.8, 3, 3, 'stahl3', 'metall', 0.06, 'luefter'), 'unten')


def saeule(b):
    b.turm(ZX - 0.6, ZY, 1.2, 5, 0, DUNKEL, 'metall', 20, 0.03)
    b.turm(ZX - 1.6, -0.5, 3.2, 0.5, 0, 'fels4', 'gummi', 28, 0.05)
    b.ringe(ZX - 0.6, 1.2, 0, [(-4.4, 0.2, GOLD, 'lack'), (-1.2, 0.2, 'stahl3', 'metall')], 20, 0.03)


def zentrifuge(b):
    b.strang([(ZX - 6.4, ZY, 0), (ZX + 6.4, ZY, 0)], 0.7, STAHL, 'metall', 10)
    if b.fein:
        for i in range(-5, 6):
            b.strang([(ZX + i - 0.05, ZY, 0), (ZX + i + 0.05, ZY, 0)], 0.8, 'stahl3', 'metall', 16)
    b.kugel(ZX, ZY, 1, 0, ORANGE, 'lack', 24, 10)
    o = quader('kapsel', (ZX + 5.1, ZX + 7.7), (-1.1, 1.1), (-ZY - 1.1, -ZY + 1.1), stoff(CREME), 0.5, 6 if b.fein else 3)
    b.dazu(o)
    for t in (-1.1, 1.1):
        b.scheibe(ZX + 6.6, ZY, 0.62, t, 0.08, 'stahl3', 'metall', 20)
        b.scheibe(ZX + 6.6, ZY, 0.5, t, 0.14, 'see4', 'kunststoff', 20)
    b.kasten(ZX + 5.6, ZY + 0.7, 1.6, 0.12, 0, 2.24, ORANGE, 'lack', 0.02, 'band')
    b.kasten(ZX - 7.3, ZY - 0.8, 1.8, 1.6, 0, 1.6, TINTE, 'metall', 0.08, 'gegengewicht')


teil(T, 'haupt', haupt)
teil(T, 'saeule', saeule)
teil(T, 'zentrifuge', zentrifuge, 'zentrifuge', (ZX, 0, -ZY))
T.fertig()
