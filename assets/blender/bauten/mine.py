"""Erzmine. Vorlage: roh behauener Stollen mit Holzstempeln, Erzadern, Schiene und roter Lore"""
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
from bauwerk import *

T = Teil('mine', 'Stollenwand als eigener Knoten, damit das Spiel sie im Gestein der Welt einfärben kann. Lore rollt von links nach rechts', BILD)
GRUND = tint('fels2', -0.45)


def wand(b):
    """Stollen: Umriss der Vorlage in die Tiefe gezogen, mit festem Rauschen behauen"""
    P = [(0.3, 7.5), (0.25, 5.2)] + quadkurve((0.2, 3), (0.6, 0.6), (3, 0.8), 5) + quadkurve((3, 0.8), (5, 0.2), (7, 0.9), 4)[1:] + quadkurve((7, 0.9), (9.6, 0.8), (9.8, 3.2), 5)[1:] + [(9.75, 5.2), (9.7, 7.5)]
    fein = 6 if b.fein else 2
    p = [tuple(a[k] + (c[k] - a[k]) * i / fein for k in (0, 1)) for a, c in zip(P, P[1:]) for i in range(fein)] + [P[-1]]
    n, m = len(p), 5 * fein
    bm, mats = bmesh.new(), [stoff(GRUND, 'gummi')]

    def rau(x, t, h, k=1.0):
        v = Vector((x, t, h))
        return v + noise.noise_vector(v * 1.7) * 0.16 * k + (noise.noise_vector(v * 6) * 0.02 * k if b.fein else Vector((0, 0, 0)))
    ring = [[bm.verts.new(rau(b.X(x), VORN + (HINTEN - VORN) * j / m, b.H(y), 0.0 if j in (0, m) else 1.0)) for x, y in p] for j in range(m + 1)]
    seite = bm.faces.layers.int.new('abschnitt')
    for j in range(m):
        for i in range(n - 1):
            bm.faces.new((ring[j][i], ring[j][i + 1], ring[j + 1][i + 1], ring[j + 1][i]))[seite] = 1 + i // (2 * fein)
    # Rückwand: Netz zwischen linker und rechter Hälfte, nur in der Tiefe behauen
    tief = lambda v, k: v + Vector((0, (0.1 + 0.16 * noise.noise(v * 1.7) + (0.02 * noise.noise(v * 6) if b.fein else 0)) * k, 0))
    q, mitte = 6 * fein, n // 2
    zeilen = []
    for i in range(mitte + 1):
        l, r = ring[m][i], ring[m][n - 1 - i]
        if i == mitte and n % 2:
            zeilen.append([l] * (q + 1))
            continue
        zeilen.append([l] + [bm.verts.new(tief(l.co.lerp(r.co, k / q), min(1, i / mitte * 3, (mitte - i) / mitte * 2.5))) for k in range(1, q)] + [r])
    for i, (a, c) in enumerate(zip(zeilen, zeilen[1:])):
        for k in range(q):
            e_ = list(dict.fromkeys((a[k], a[k + 1], c[k + 1], c[k])))
            if len(e_) > 2:
                bm.faces.new(e_)[seite] = 50 if i < mitte - 3 * fein else 51 + 4 * k // q
    o = b.dazu(werk_objekt('stollen', bm, mats))
    o.data.flip_normals()  # die Werkbank richtet Flächen nach außen, hier steht man innen
    b.kasten(0.3, 7.5, 9.4, 0.12, (VORN + HINTEN + 0.1) / 2, HINTEN + 0.1 - VORN, GRUND, 'gummi', 0, 'sohle')
    for i in range(7):  # Brocken am Boden und an der Kante
        b.felsbrocken(0.6 + (i * 37 % 88) / 10, 7.35, 0.22 + 0.08 * (i % 3), 0.75 + 0.1 * (i % 3), tint('fels2', -0.3), seed=i)


def ausbau(b):
    for t in (-0.95, 0.45):
        for x in (1.4, 8.4):
            b.kasten(x, 1.3, 0.35, 6.2, t, 0.19, 'sand2', 'stoff', 0.02, 'stempel')
        b.kasten(1.2, 1.05, 7.8, 0.4, t, 0.22, 'sand2', 'stoff', 0.02, 'kappe')
        if b.fein:
            for x in (1.4, 8.4):
                for i in range(3):
                    b.kasten(x + 0.06 + i * 0.1, 1.5, 0.025, 5.7, t - 0.095, 0.004, tint('sand2', -0.35), 'stoff')
    for i in range(9):
        b.kasten(0.6 + i, 7.38, 0.5, 0.14, -0.3, 0.95, 'gold1', 'stoff', 0.012, 'schwelle')
    for t in (-0.55, -0.05):
        b.kasten(0.35, 7.2, 9.3, 0.18, t, 0.05, 'schiefer', 'metall', 0.006, 'schiene')
    for i, (x, y) in enumerate(((2.6, 2.5), (3.7, 3.6), (6.9, 2.2), (7.6, 3.9), (5.7, 4.6), (4.4, 5.6), (2.7, 5.2), (7.3, 5.8), (5.2, 3.0))):
        b.felsbrocken(x, y, 0.16 + 0.07 * (i % 3), HINTEN + 0.02, ('gold3', 'petrol5', 'rost4')[i % 3], 'metall', i, 1, 0.4)
    b.strang([(5, 1.3, -0.95), (5, 1.5, -0.95)], 0.06, TINTE)
    b.turm(4.78, 1.42, 0.44, 0.14, -0.95, TINTE, 'metall', 12, 0)


def lore(b):
    x, y = 4.4, 8
    n = 3 if b.fein else 1
    # Wanne: vorn und hinten trapezförmig, oben offen
    b.zug([(x, y - 2.2), (x + 2, y - 2.2), (x + 1.7, y - 1.1), (x + 0.3, y - 1.1)], -0.3, 0.72, ORANGE, 'lack', 0.02, 'wanne')
    b.kasten(x - 0.06, y - 2.28, 2.12, 0.16, -0.3, 0.78, tint(ORANGE, -0.3), 'metall', 0.012, 'rand')
    b.kasten(x + 0.25, y - 1.14, 1.5, 0.14, -0.3, 0.6, 'schiefer', 'metall', 0.01, 'rahmen')
    for i in range(7):
        b.felsbrocken(x + 0.35 + (i % 4) * 0.42 + (0.2 if i > 3 else 0), y - 2.3 - (0.08 if i > 3 else 0), 0.27, -0.45 + 0.28 * (i // 4) + 0.05 * (i % 2), 'rost4' if i % 2 else 'fels3', seed=i)
    for dx in (0.5, 1.5):
        for t in (-0.55, -0.05):
            b.scheibe(x + dx, y - 1.02, 0.24, t, 0.08, TINTE, 'metall', 16)
        b.strang([(x + dx, y - 1.02, -0.6), (x + dx, y - 1.02, 0.0)], 0.12, STAHL, 'metall', 6)


bau(T, 'wand', wand, 'fels')
bau(T, 'ausbau', ausbau, '')
bau(T, 'lore', lore, 'lore')
bau(T, 'licht', lambda b: b.kugel(5, 1.72, 0.22, -0.95, 'gold5', 'kunststoff', 12, 7), 'licht')
T.fertig()
