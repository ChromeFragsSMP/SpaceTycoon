"""Besatzung im Cockpit: leichter Anzug, offener Helm, Hände an den Reglern. Vorlage: Crew.person() in js/ego/crew.js, dort aus Kapseln und Quadern.
Alle Lagen stammen aus MASS und den Maßen der Vorlage, siehe C() in figur.py. Der Sitz ist ein eigenes Modell."""
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
from figur import *

SEITEN = [('l', -1), ('r', 1)]  # in der Vorlage liegt rechts bei +x
orte = {'huefte': C(0, -0.7, 0.02), 'rumpf': C(0, -0.6, 0.02), 'kopf': C(0, -0.02, 0), 'augen': C(0, -0.004, -0.1)}
knochen = [('huefte', None), ('rumpf', 'huefte'), ('kopf', 'rumpf'), ('augen', 'kopf')]
for q, s in SEITEN:
    orte[f'oberarm_{q}'], orte[f'unterarm_{q}'] = C(s * 0.235, -0.27, 0), C(s * 0.235, -0.55, 0)
    knochen += [(f'oberarm_{q}', 'rumpf'), (f'unterarm_{q}', f'oberarm_{q}')]
T = Figur('bordanzug', 'Skelett mit 8 Gelenken, sitzt immer. Kopf, Augen und Arme lassen sich auch einzeln stellen wie in crew.js', 560, [(n, v, (orte[n].x, -orte[n].y, orte[n].z)) for n, v in knochen])
STOFF, SCHALE, GUMMI, METALL, FARBE = stoff(CREME, 'stoff'), stoff(CREME, 'kunststoff'), stoff('fels1', 'gummi'), stoff(STAHL, 'metall'), stoff(CREME, 'stoff')
HAUT, HAAR, SCHWARZ = stoff(CREME, 'kunststoff'), stoff(CREME, 'stoff'), stoff(TINTE, 'kunststoff')
M = lambda v: v * KG


def rumpf(fein):
    p = [(-0.72, 0.1, 0.075), (-0.705, 0.15, 0.108), (-0.66, 0.19, 0.138), (-0.6, 0.203, 0.15), (-0.5, 0.207, 0.153), (-0.36, 0.212, 0.154), (-0.28, 0.205, 0.148), (-0.215, 0.168, 0.13), (-0.175, 0.118, 0.112)]
    o = glied('rumpf', verlauf([(C(0, y, 0.02), M(b), M(t)) for y, b, t in p], fein, 10), STOFF, 128 if fein else 30, e=2.3)
    aus = [falten(o, 0.004, 10, 1, 2.2, lambda q: 0.35 + 0.8 * glatt((0.66 - q.z) / 0.1) + 0.6 * glatt((q.z - 0.8) / 0.06)) if fein else o]
    for s in (1, -1):  # Schultern
        b = glied('schulter', rund(C(s * 0.2, -0.262, 0.01), C(s * 0.238, -0.278, 0.01), M(0.092), M(0.098), fein, zwischen=1, n=8 if fein else 4), STOFF, 56 if fein else 18, quer=(0, 1, 0))
        aus.append(falten(b, 0.0025, 14, 5 + s, 2) if fein else b)
    return aus


def beine(s, unten):
    """Ober- und Unterschenkel getrennt gebacken, sonst färbt die Falte am Knie ab"""
    def bau(fein):
        hueft, knie, knoechel = C(s * 0.105, -0.708, -0.06), C(s * 0.115, -0.77, -0.396), C(s * 0.121, -1.06, -0.457)
        ober = glied('oberschenkel', rund(hueft, knie, M(0.099), M(0.102), fein, zwischen=5, n=8 if fein else 4), STOFF, 72 if fein else 18)
        unter = glied('unterschenkel', rund(knie, knoechel, M(0.1), M(0.067), fein, zwischen=5, n=8 if fein else 4), STOFF, 72 if fein else 18)
        if fein:
            for i, o in enumerate((ober, unter)):
                falten(o, 0.004, 14, 3 + s + i, 1.2, lambda q: 0.4 + 1.1 * glatt(1 - (q - knie).length / 0.14) + 0.7 * glatt((0.2 - q.z) / 0.06))
        weg, da = (ober, unter) if unten else (unter, ober)
        bpy.data.objects.remove(weg)
        return [da]
    return bau


def tornister(fein):
    o = [block('tornister', 0.34, 0.46, 0.12, 0, -0.38, 0.22, SCHALE, fein, fase=0.024, seg=3)]
    for s in (1, -1):
        o.append(glied('flasche', rund(C(s * 0.07, -0.455, 0.29), C(s * 0.07, -0.145, 0.29), M(0.018), M(0.018), fein, zwischen=1), METALL, 32 if fein else 10))
        if fein:
            o += [ringband(ck(s * 0.07, y, 0.29), M(0.0185), 0.002, SCHWARZ, fein, breit=0.006) for y in (-0.4, -0.2)]
    if fein:
        o += [block('fuge', 0.004, 0.3, 0.003, x, -0.38, 0.2805, stoff('fels4', 'kunststoff'), fein, fase=0) for x in (-0.13, 0.13)]
    return o


def brustgeraet(fein):
    o = [block('geraet', 0.2, 0.13, 0.05, 0, -0.42, -0.165, SCHALE, fein, fase=0.012), block('anzeige', 0.12, 0.03, 0.006, 0, -0.452, -0.19, stoff('petrol1', 'kunststoff'), fein, fase=0.002, seg=1)]
    for s in (1, -1):
        o.append(knopf(ck(s * 0.05, -0.4, -0.188), M(0.016), M(0.015), METALL, fein, seg=16))
        if fein:
            o += [ringband(ck(s * 0.05, -0.4, -0.1905), M(0.0195), 0.0012, stoff('fels4', 'kunststoff'), fein, achse=(0, 1, 0)), block('zeiger', 0.003, 0.012, 0.002, s * 0.05, -0.394, -0.2055, SCHWARZ, fein, fase=0)]
    if fein:
        o += [block('strich', 0.008, 0.006 + 0.004 * (i % 3), 0.002, -0.045 + i * 0.018, -0.452, -0.1935, stoff('petrol5', 'kunststoff'), fein, fase=0) for i in range(6)]
    # Namensschild: die Schrift setzt das Spiel darauf
    return o + [block('schild', 0.16, 0.026, 0.006, 0, -0.31, -0.1445, stoff(GOLD, 'kunststoff'), fein, -0.12, 0.002, 1), block('schildfeld', 0.152, 0.019, 0.004, 0, -0.31, -0.1465, SCHWARZ, fein, -0.12, 0.001, 1)]


def metallteile(fein):
    o = [ringband(ck(0, -0.17, 0), M(0.135), M(0.024), METALL, fein, seg=32), block('verschluss', 0.05, 0.03, 0.02, 0, -0.17, -0.158, METALL, fein, fase=0.005), block('schnalle', 0.07, 0.034, 0.012, 0, -0.62, -0.1415, METALL, fein, fase=0.004)]
    for s in (1, -1):
        o += [block('gurtschnalle', 0.06, 0.022, 0.01, s * 0.12, -0.33, -0.152, METALL, fein, -0.1, 0.003, 1)]
    if fein:
        o += [ringband(ck(0, -0.17, 0), M(0.1585), 0.0016, SCHWARZ, fein, breit=0.002), block('dorn', 0.03, 0.014, 0.004, 0, -0.62, -0.149, SCHWARZ, fein, fase=0.001)]
    return o


def schlaeuche(fein):
    o = []
    for s in (1, -1):
        st = [(s * 0.085, -0.465, -0.17), (s * 0.15, -0.5, -0.15), (s * 0.212, -0.49, -0.04), (s * 0.21, -0.44, 0.1), (s * 0.15, -0.41, 0.18)]
        p = [r[0] for r in verlauf([(C(*q), 1, 1) for q in st], True, 14 if fein else 4)]
        o.append(rohr('schlauch', p, M(0.012), GUMMI, 24 if fein else 8))
        if fein:
            o += [ringband((p[i].x, -p[i].y, p[i].z), M(0.012), 0.0016, stoff('fels2', 'gummi'), fein, achse=(lambda d: (d.x, -d.y, d.z))((p[i + 1] - p[i - 1]).normalized())) for i in range(2, len(p) - 2, 2)]
    return o


def stiefel(s):
    def bau(fein):
        R = lambda y, b, t, v: (C(s * 0.12, y, v), M(b), M(t))
        S = stoff(TINTE, 'kunststoff')
        o = [glied('schuh', verlauf([R(-1.165, 0.062, 0.137, -0.522), R(-1.14, 0.065, 0.137, -0.52), R(-1.115, 0.066, 0.118, -0.505), R(-1.088, 0.074, 0.088, -0.475), R(-1.065, 0.078, 0.079, -0.462), R(-1.05, 0.074, 0.075, -0.46)], fein, 6), S, 72 if fein else 20, e=2.3, schnitte=() if fein else (2,))]
        o.append(glied('sohle', [R(-1.19, 0.06, 0.135, -0.522), R(-1.185, 0.069, 0.145, -0.522), R(-1.166, 0.07, 0.146, -0.522), R(-1.16, 0.062, 0.138, -0.522)], GUMMI, 72 if fein else 20, e=2.5))
        o.append(ringband(ck(s * 0.12, -1.058, -0.461), M(0.077), M(0.008), METALL, fein, seg=18))
        if fein:
            o += [glied('spange', [R(y, b, t, v) for y, b, t, v in ((-1.118, 0.0675, 0.122, -0.507), (-1.11, 0.0685, 0.1165, -0.502))], METALL, 72, e=2.3, deckel=False)]
        return o
    return bau


def polster(s):
    def bau(fein):
        o = [block('polster', 0.115, 0.115, 0.034, s * 0.115, -0.765, -0.496, SCHALE, fein, 0.12, 0.016, 3)]
        return o + ([block('rille', 0.07, 0.004, 0.003, s * 0.115, y, -0.5135 - (y + 0.765) * 0.12, stoff('fels4', 'kunststoff'), fein, 0.12, 0) for y in (-0.785, -0.765, -0.745)] if fein else [])
    return bau


# ---------- Streifen in der Sitzfarbe ----------
def streifen(fein):
    o = [glied('gurt', [(C(0, y, 0.02), M(0.2045 + q), M(0.1515 + q)) for y, q in ((-0.647, -0.012), (-0.645, 0.004), (-0.62, 0.0065), (-0.595, 0.005), (-0.593, -0.008))], FARBE, 128 if fein else 30, e=2.3, deckel=False)]
    for s in (1, -1):
        o.append(block('schultergurt', 0.05, 0.28, 0.014, s * 0.12, -0.4, -0.139, FARBE, fein, -0.1, 0.004, 1))
        d = (C(s * 0.112, -0.74, -0.28) - C(s * 0.109, -0.718, -0.15)).normalized()
        o.append(ringband(ck(s * 0.112, -0.742, -0.3), M(0.1015), M(0.006), FARBE, fein, achse=(d.x, -d.y, d.z), breit=M(0.016)))
    return o


def helmfarbe(fein):
    m = C(0, 0.012, 0.012)
    p = []
    for i in range((60 if fein else 14) + 1):
        a = lerp(1.05, 2.95, i / (60 if fein else 14))
        d = Vector((0, -math.cos(a), math.sin(a)))
        k = min(1, 6 * min(i, (60 if fein else 14) - i) / (60 if fein else 14) + 0.35)
        p.append((m + d * M(0.161), M(0.031) * k, M(0.0145) * k))
    o = [glied('kamm', p, stoff(CREME, 'kunststoff'), 32 if fein else 8, e=2.6)]
    return o + [ringband(ck(s * 0.158, 0, 0.02), M(0.045), M(0.012), stoff(CREME, 'kunststoff'), fein, achse=(1, 0, 0)) for s in (1, -1)]


# ---------- Kopf ----------
K = Kopf(C(0, 0.005, -0.012), M(0.088), 1.25, 1.07)
K.N = 2.15


def kopf(fein):
    o = [K.schale('kopf', HAUT, fein, seg=28, ringe=18), glied('hals', [(C(0, -0.175, 0.012), M(0.056), M(0.056)), (C(0, -0.13, 0.01), M(0.053), M(0.053)), (C(0, -0.07, 0.005), M(0.052), M(0.054))], stoff(mische(CREME, 'kohle', 0.12), 'kunststoff'), 48 if fein else 16)]
    o += [K.tupfen('ohr', 50 + s * 21.6, 47, 3.2, 4.6, 2.2, HAUT, fein, 0.3, 12) for s in (1, -1)]
    o.append(K.tupfen('nase', 50, 49.4, 3.0, 3.4, 3.4, HAUT, fein, 0.25, 12))
    return o + [K.linie('mund', [(50 + x, 57.2 + 0.9 * (1 - (x / 4.6) ** 2)) for x in np.linspace(-4.6, 4.6, 11 if fein else 5)], 1.4, stoff(mische(CREME, 'kohle', 0.5), 'kunststoff'), fein, 0.05)]


def augen(fein):
    return [K.tupfen('auge', 50 + s * 8.5, 43.8, 2.7, 2.6, 1.5, SCHWARZ, fein, 0.25, 12) for s in (1, -1)]


def haar(fein):
    o = [K.haar('haar', kurve((28, 44), (35, 33), (50, 28.8), (65, 33), (72, 44)), kurve((60, 44), (85, 48), (110, 57), (180, 60)), lambda d, t: (lerp(1.4, 5.2, max(0, d.z)) + 2.6 * max(0, d.y)) * (0.6 + 0.4 * glatt((1 - t) * 7)), HAAR, fein, 28, 7)]
    dunkel = stoff(mische(CREME, 'kohle', 0.2), 'stoff')
    return o + [K.linie('braue', [(50 + s * (8.5 + x), 38.9 + 0.35 * abs(x) ** 1.2 / 2) for x in (-4.4, 0, 4.4)], 2.2, dunkel, fein, 0.4) for s in (1, -1)]


def bart(fein):
    return [K.streifen('bart', 78, kurve((28, 46), (36, 52.5), (43, 54), (50, 54.4), (57, 54), (64, 52.5), (72, 46)), kurve((28, 56), (36, 65), (50, 67.4), (64, 65), (72, 56)), 3.0, HAAR, fein, 22, 6)]


def bartmund(fein):
    return [K.linie('mund', [(50 + x, 57.2 + 0.9 * (1 - (x / 4.6) ** 2)) for x in np.linspace(-4.6, 4.6, 11 if fein else 5)], 1.5, SCHWARZ, fein, 3.2)]


def brille(fein):
    o = []
    for s in (1, -1):
        P = [K.punkt(50 + s * 8.5 + 5.6 * math.cos(a), 43.8 + 4.8 * math.sin(a), 2.8) for a in np.linspace(0, TAU, 33 if fein else 15)[:-1]]
        o.append(rohr('rand', P + P[:2], M(0.0028), METALL, 12 if fein else 5))
        o.append(rohr('buegel', [K.punkt(50 + s * 14, 43, 2.8), K.punkt(50 + s * 19.8, 43, 3.0), C(-s * 0.09, 0.02, -0.03)], M(0.0022), METALL, 12 if fein else 5))
    return o + [rohr('steg', [K.punkt(x, 43.2, 2.8) for x in (47, 50, 53)], M(0.0026), METALL, 12 if fein else 5)]


# ---------- Helm ----------
H = Kopf(C(0, 0.012, 0.012), M(0.16))
H.N = 2.0
OFFEN = 56.0  # halbe Öffnung in Grad


def helm(fein):
    """Schale mit Wandstärke, vorn offen von Pol zu Pol"""
    n, m = (150, 70) if fein else (34, 16)
    bm, dick = bmesh.new(), M(0.011)
    teil = bm.faces.layers.int.new('abschnitt')
    schalen = []
    for k in (0, -dick):
        netz = []
        for i in range(n + 1):
            w = lerp(OFFEN, 360 - OFFEN, i / n)
            netz.append([bm.verts.new(H.auf(w, 90 - lerp(5, 142, j / m), k)) for j in range(m + 1)])
        schalen.append(netz)
        for i in range(n):
            for j in range(m):
                bm.faces.new((netz[i][j], netz[i + 1][j], netz[i + 1][j + 1], netz[i][j + 1]))[teil] = (1 if k == 0 else 9) + (0 if j < m * 0.3 else 1 + i * 4 // n)
    a, b = schalen
    for i in range(n):
        for j in (0, m):
            bm.faces.new((a[i][j], a[i + 1][j], b[i + 1][j], b[i][j]))[teil] = 20 + (j > 0)
    for i in (0, n):
        for j in range(m):
            bm.faces.new((a[i][j], a[i][j + 1], b[i][j + 1], b[i][j]))[teil] = 22 + (i > 0)
    o = [werk_objekt('schale', bm, [SCHALE])]
    for s in (1, -1):
        o.append(rohr('randwulst', [H.auf(s * OFFEN, 90 - lerp(5, 142, j / (40 if fein else 14)), -dick / 2) for j in range((40 if fein else 14) + 1)], M(0.0085), SCHALE, 20 if fein else 7))
        p = ck(s * 0.151, 0, 0.02)
        o.append(knopf(p, M(0.037), M(0.017), SCHALE, fein, (-s, 0, 0), 18))
        if fein:
            o.append(knopf(ck(s * 0.166, 0, 0.02), M(0.014), M(0.004), METALL, fein, (-s, 0, 0)))
        o.append(block('verschluss', 0.05, 0.02, 0.014, s * 0.06, -0.075, 0.147, METALL, fein, fase=0.003, seg=1))
    if fein:
        o += [rohr('naht', [H.auf(180 + w, -31, 0.0) for w in range(-100, 101, 4)], 0.0022, METALL, 10)]
    return o


def visier(fein):
    """Hochgeklapptes Visier: gleiche Fläche wie in der Vorlage, 18 bis 54 Grad vom Scheitel, mit Wandstärke"""
    n, m = (70, 26) if fein else (18, 6)
    bm, ganz = bmesh.new(), []
    teil = bm.faces.layers.int.new('abschnitt')
    for k in (M(0.0095), M(0.0055)):
        ganz.append([[bm.verts.new(H.auf(lerp(-60, 60, i / n), 90 - lerp(18.3, 53.9, j / m), k)) for j in range(m + 1)] for i in range(n + 1)])
        for i in range(n):
            for j in range(m):
                q = ganz[-1]
                bm.faces.new((q[i][j], q[i + 1][j], q[i + 1][j + 1], q[i][j + 1]))[teil] = len(ganz)
    a, b = ganz
    kreis_ = [(i, 0) for i in range(n)] + [(n, j) for j in range(m)] + [(i, m) for i in range(n, 0, -1)] + [(0, j) for j in range(m, 0, -1)]
    for (i, j), (k, l) in zip(kreis_, kreis_[1:] + kreis_[:1]):
        bm.faces.new((a[i][j], a[k][l], b[k][l], b[i][j]))[teil] = 3 + (i == k) + 2 * (i == n and k == n) + (j == m and l == m) * 4
    return [werk_objekt('visier', bm, [stoff(GOLD, 'glas')])]


# ---------- Arme ----------
def arm_(s):
    def bau(fein):
        tab = [(-0.23, 0.035), (-0.245, 0.055), (-0.28, 0.067), (-0.33, 0.066), (-0.42, 0.064), (-0.5, 0.063), (-0.53, 0.066), (-0.555, 0.066), (-0.585, 0.062), (-0.62, 0.058), (-0.7, 0.055), (-0.755, 0.053), (-0.775, 0.048)]
        o = glied('arm', verlauf([(C(s * 0.235, y, 0), M(r), M(r)) for y, r in tab], fein, 9), STOFF, 60 if fein else 16)
        return [falten(o, 0.0038, 15, 6 + s, 3.0, lambda p: 0.35 + glatt(1 - abs(p.z - KG * 0.64) / 0.08))] if fein else [o]
    return bau


def handschuh(s):
    def bau(fein):
        o = [bewege(drehteil('stulpe', [(M(0.045), 0), (M(0.0575), 0.002), (M(0.059), M(0.02)), (M(0.0565), M(0.026)), (M(0.0575), M(0.034)), (M(0.044), M(0.036))], 64 if fein else 16, METALL, unten=METALL, oben=METALL), C(s * 0.235, -0.79 + 0.0, 0))]
        return o + hand(ck(s * 0.235, -0.782, 0.004), -s, GUMMI, fein, 0.93, 1.25)
    return bau


def armband(s):
    return lambda fein: [ringband(ck(s * 0.235, -0.44, 0), M(0.0655), M(0.006), FARBE, fein, breit=M(0.015), seg=16)]


for name, fn, w in (('rumpf', rumpf, 'rumpf'), ('tornister', tornister, 'rumpf'), ('brustgeraet', brustgeraet, 'rumpf'), ('metall', metallteile, 'rumpf'), ('schlaeuche', schlaeuche, 'rumpf')):
    T.haut(name, fn, 'bau', w)
for q, s in SEITEN:
    T.haut('schenkel_' + q, beine(s, False), 'bau', 'huefte')
    T.haut('wade_' + q, beine(s, True), 'bau', 'huefte')
    T.haut('polster_' + q, polster(s), 'bau', 'huefte')
    T.haut('stiefel_' + q, stiefel(s), 'bau', 'huefte')
T.haut('helm', helm, 'helm', 'kopf')
T.haut('augen', augen, 'helm', 'augen')
T.haut('visier', visier, 'visier', 'kopf')
T.haut('kopf', kopf, 'haut', lambda p: {'kopf': glatt((p.z - KG * 1.03) / 0.05), 'rumpf': 1 - glatt((p.z - KG * 1.03) / 0.05)})
T.haut('haar', haar, 'haar', 'kopf')
T.haut('bart', bart, 'bart1', 'kopf')
T.haut('bartmund', bartmund, 'bartmund', 'kopf')
T.haut('brille', brille, 'brille', 'kopf')
for q, s in SEITEN:
    T.haut('arm_' + q, arm_(s), 'arme', gelenk(f'oberarm_{q}', f'unterarm_{q}', KG * 0.64, 0.04))
    T.haut('hand_' + q, handschuh(s), 'arme', f'unterarm_{q}')
    T.haut('armband_' + q, armband(s), 'farbe_arme', f'oberarm_{q}')
T.haut('streifen', streifen, 'farbe', 'rumpf')
T.haut('helmfarbe', helmfarbe, 'farbe', 'kopf')
T.gruppen = {**{f'bordanzug_{k}': 0 for k in ('bau', 'farbe', 'helm', 'haut')}, 'bordanzug_arme': 1, 'bordanzug_farbe_arme': 1}  # Arme hängen beim Backen durch die Beine

# ---------- Bewegungen: POSE und Crew.update() aus js/ego/crew.js, Platz vorn rechts ----------
RUHE = (0.62, 0.08, 1.05)
w, welle = (lambda t: math.sin(TAU * t)), (lambda t: 0.5 - 0.5 * math.cos(TAU * t))


def haltung(yaw, nod, r, l, dauer, tippt=False, schaltet=False):
    def fn(t):
        tap = welle(3 * t) * 0.07 if tippt else 0  # neun Rad je Sekunde
        flip = welle(t) ** 2 * 0.1 if schaltet else 0
        return {'rumpf': dict(y=0.0025 * w(t), ry=0.05 * yaw), 'kopf': dict(rx=nod + 0.02 * w(t + 0.3), ry=yaw + 0.05 * w(t)), 'augen': lidschlag(t, dauer, (0.4,)),
                **arm(r[0] + tap * 0.5, r[0] + r[2] + tap * 1.5, 'r', r[1]), **arm(l[0] + flip, l[0] + l[2] + flip, 'l', l[1])}
    return fn


for name, dauer, a in (('ruhe', TAU / 1.5, dict(yaw=0, nod=0.1, r=RUHE, l=RUHE)), ('tippen', TAU / 3, dict(yaw=0.06, nod=0.3, r=(1.18, 0.02, 0.52), l=(0.7, 0.08, 0.98), tippt=True)),
                       ('schalter', TAU / 3.4, dict(yaw=-0.16, nod=0.18, r=(0.66, 0.08, 1.02), l=(1.24, -0.02, 0.42), schaltet=True)), ('fenster', 5.0, dict(yaw=-0.72, nod=-0.12, r=RUHE, l=RUHE)),
                       ('spieler', 4.0, dict(yaw=1.5, nod=0.02, r=RUHE, l=RUHE)), ('halten', 3.0, dict(yaw=0, nod=-0.05, r=(0.9, 0.16, 0.75), l=(0.9, 0.16, 0.75)))):
    T.bewegung(name, dauer, haltung(dauer=dauer, **a))
T.fertig()
