"""Bewohner einer Basis in Arbeitskleidung. Vorlagen in js/render/people.js: Körper aus drawIndoor(), Gesicht und Frisuren aus drawPortrait().
Maße der Vorlage: Hüfte 0,80, Schulter 1,24, Kopfmitte 1,58 mit Halbmesser 0,20. Haut, Haare und Hemd sind hell gebacken und werden im Spiel gefärbt."""
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
from figur import *

HUEFT, KNIE, FERSE, SCHULTER, ELLE = 0.80, 0.43, 0.06, 1.24, 1.03
BX, AX = 0.1, 0.243
SEITEN = [('l', 1), ('r', -1)]
knochen = [('huefte', None, (0, 0, HUEFT)), ('rumpf', 'huefte', (0, 0, 0.86)), ('kopf', 'rumpf', (0, 0.0, 1.38)), ('augen', 'kopf', (0, 0.2, 1.565))]
for q, s in SEITEN:
    knochen += [(f'oberarm_{q}', 'rumpf', (s * AX, 0, SCHULTER)), (f'unterarm_{q}', f'oberarm_{q}', (s * AX, 0, ELLE)),
                (f'schenkel_{q}', 'huefte', (s * BX, 0, HUEFT)), (f'wade_{q}', f'schenkel_{q}', (s * BX, 0, KNIE)), (f'fuss_{q}', f'wade_{q}', (s * BX, 0, FERSE))]
T = Figur('bewohner', 'Skelett mit 14 Gelenken. Sechs Frisuren, drei Brauen, zwei Bärte und Brille als eigene Knoten', 460, knochen)
HEMD, AERMEL, HOSE = stoff(CREME, 'stoff'), stoff(mische(CREME, 'kohle', 0.2), 'stoff'), stoff('petrol2', 'stoff')
HAUT, HAUTDUNKEL, HAAR = stoff(CREME, 'kunststoff'), stoff(mische(CREME, 'kohle', 0.2), 'kunststoff'), stoff(CREME, 'stoff')
SCHUH, SOHLE, STAHLM, SCHWARZ = stoff('petrol1', 'kunststoff'), stoff(TINTE, 'gummi'), stoff(STAHL, 'metall'), stoff(TINTE, 'kunststoff')
NAHT = stoff(mische(CREME, 'kohle', 0.14), 'stoff')


# ---------- Kleidung ----------
def hemd(fein):
    p = [(0.755, 0.185, 0.165), (0.76, 0.196, 0.178), (0.82, 0.198, 0.182), (0.92, 0.2, 0.18), (1.05, 0.212, 0.186), (1.17, 0.22, 0.188), (1.26, 0.216, 0.176), (1.315, 0.178, 0.15), (1.36, 0.108, 0.112), (1.378, 0.088, 0.096)]
    o = glied('hemd', verlauf([(V(0, 0, h), b, t) for h, b, t in p], fein, 9), HEMD, 112 if fein else 26, e=2.5)
    aus = [o]
    if fein:
        falten(o, 0.0042, 8, 2, 2.0, lambda q: 0.35 + 0.9 * glatt((0.95 - q.z) / 0.15) + 0.6 * glatt((q.z - 1.2) / 0.08))
        vorn = lambda h, x=0.0: Vector((x, -np.interp(h, [a for a, _, _ in p], [c for _, _, c in p]) * (1 - abs(x / 0.21) ** 2.5) ** 0.4, h))
        aus += [rohr('leiste', [vorn(0.775 + 0.57 * i / 16) + Vector((0, -0.0025, 0)) for i in range(17)], 0.0052, stoff(STAHL, 'metall'), 10)]
        for s in (1, -1):
            aus += [rohr('naht', [vorn(0.775 + 0.55 * i / 16, s * 0.024) - Vector((0, 0.0025, 0)) for i in range(17)], 0.0026, NAHT, 8)]
        aus += [rohr('tasche', [vorn(h, x) - Vector((0, 0.0025, 0)) for x, h in ((0.075, 1.13), (0.075, 1.05), (0.085, 1.04), (0.135, 1.04), (0.145, 1.05), (0.145, 1.13), (0.075, 1.13))], 0.0026, NAHT, 8)]
    return aus


def kragen(fein):
    return [glied('kragen', verlauf([(V(0, 0.0, 1.35), 0.112, 0.116), (V(0, 0.002, 1.375), 0.103, 0.107), (V(0, 0.004, 1.402), 0.098, 0.102), (V(0, 0.004, 1.408), 0.093, 0.097), (V(0, 0.003, 1.402), 0.087, 0.091), (V(0, 0.002, 1.375), 0.086, 0.09)], fein, 4), AERMEL, 80 if fein else 22, deckel=False, schnitte=() if fein else (3,))]


def tascheninhalt(fein):
    """Stift und Namensschild"""
    return [glied('stift', rund(V(0.125, 0.178, 1.08), V(0.125, 0.176, 1.155), 0.0055, 0.0055, fein, zwischen=1, n=4 if fein else 1), STAHLM, 16 if fein else 6), kasten('schild', (-0.145, -0.075), (0.158, 0.1835), (1.075, 1.105), stoff(CREME, 'kunststoff'), 0.003, fein, 1), *([kasten('zeile', (-0.137, -0.092), (0.183, 0.1845), (1.088, 1.093), SCHWARZ, 0, fein)] if fein else [])]


def guertel(fein):
    g = stoff(TINTE, 'gummi')
    return [glied('guertel', [(V(0, 0, h), 0.1985 + q, 0.182 + q) for h, q in ((0.773, -0.006), (0.775, 0.004), (0.795, 0.0055), (0.815, 0.004), (0.817, -0.006))], g, 112 if fein else 26, e=2.5, deckel=False), kasten('schnalle', (-0.026, 0.026), (0.18, 0.193), (0.777, 0.813), STAHLM, 0.005, fein, 1)]


def hose(fein):
    """Becken, in dem die Beine stecken"""
    o = glied('becken', verlauf([(V(0, 0, h), b, t) for h, b, t in ((0.7, 0.11, 0.08), (0.715, 0.165, 0.118), (0.75, 0.184, 0.15), (0.785, 0.19, 0.168), (0.8, 0.186, 0.165))], fein, 6), HOSE, 96 if fein else 24, e=2.5)
    return [falten(o, 0.003, 9, 3, 1.5) if fein else o]


def bein_(s):
    def bau(fein):
        tab = [(-0.1, 0.05), (-0.07, 0.078), (0.0, 0.092), (0.15, 0.094), (0.35, 0.089), (0.45, 0.086), (0.5, 0.088), (0.55, 0.085), (0.65, 0.084), (0.8, 0.08), (0.92, 0.078), (0.97, 0.081), (0.985, 0.078)]
        o = glied('bein', verlauf([(V(s * BX, 0, lerp(HUEFT, 0.07, t)), r, r) for t, r in tab], fein, 8), HOSE, 64 if fein else 16)
        aus = [falten(o, 0.0055, 12, 4 + s, 3.0, lambda p: 0.3 + glatt(1 - abs(p.z - KNIE) / 0.12) + 0.9 * glatt((0.2 - p.z) / 0.08))] if fein else [o]
        if fein:
            aus += [rohr('naht', [V(s * (BX + float(np.interp((HUEFT - h) / 0.73, [a for a, _ in tab], [r for _, r in tab])) - 0.001), 0, h) for h in np.linspace(0.76, 0.1, 24)], 0.0028, stoff(mische('petrol2', 'kohle', 0.35), 'stoff'), 8)]
        return aus
    return bau


def schuh(s):
    def bau(fein):
        R = lambda h, b, t, v: (V(s * BX, v, h), b, t)
        o = [glied('schuh', verlauf([R(0.02, 0.063, 0.112, 0.04), R(0.04, 0.066, 0.114, 0.038), R(0.066, 0.064, 0.098, 0.022), R(0.088, 0.066, 0.074, 0.0), R(0.1, 0.062, 0.066, -0.002)], fein, 6), SCHUH, 64 if fein else 18, e=2.3, schnitte=() if fein else (2,))]
        o.append(glied('sohle', [R(0.0, 0.06, 0.109, 0.04), R(0.005, 0.069, 0.119, 0.04), R(0.021, 0.07, 0.12, 0.04), R(0.026, 0.062, 0.111, 0.04)], SOHLE, 64 if fein else 18, e=2.4))
        if fein:
            o += [rohr('schnuerung', [V(s * BX + x, v, h) for x, v, h in ((-0.032, 0.078 + i * 0.018, 0.083 - i * 0.0085), (0, 0.082 + i * 0.018, 0.0905 - i * 0.0085), (0.032, 0.078 + i * 0.018, 0.083 - i * 0.0085))], 0.0036, stoff('petrol5', 'stoff'), 8) for i in range(3)]
        return o
    return bau


def aermel(s):
    def bau(fein):
        tab = [(-0.15, 0.03, 0.075), (-0.13, 0.054, 0.06), (-0.05, 0.072, 0.03), (0.08, 0.07, 0.004), (0.3, 0.066), (0.46, 0.063), (0.53, 0.065), (0.6, 0.062), (0.75, 0.059), (0.9, 0.056), (0.94, 0.06), (0.985, 0.06), (0.995, 0.055)]
        o = glied('aermel', verlauf([(V(s * (AX - (q[2] if len(q) > 2 else 0)), 0, lerp(SCHULTER, 0.835, q[0])), q[1], q[1]) for q in tab], fein, 8), AERMEL, 56 if fein else 14)
        return [falten(o, 0.0045, 13, 7 + s, 3.0, lambda p: 0.35 + glatt(1 - abs(p.z - ELLE) / 0.09))] if fein else [o]
    return bau


# ---------- Kopf ----------
K = Kopf(V(0, 0.02, 1.58), 0.2)


def kopf(fein):
    o = [K.schale('kopf', HAUT, fein, seg=28, ringe=18), glied('hals', [(V(0, 0.0, 1.345), 0.075, 0.075), (V(0, 0.004, 1.4), 0.072, 0.073), (V(0, 0.01, 1.45), 0.074, 0.078)], HAUTDUNKEL, 48 if fein else 16)]
    for s in (1, -1):
        o += [K.tupfen('ohr', 50 + s * 21.6, 48, 3.6, 5.2, 2.0, HAUT, fein, 0.3, 14)] + ([K.tupfen('muschel', 50 + s * 22.2, 48, 1.7, 3.0, 0.9, HAUTDUNKEL, fein, -0.7)] if fein else [])
    o.append(K.tupfen('nase', 50.3, 52.2, 1.9, 3.2, 2.0, HAUT, fein, 0.2, 10))
    o.append(K.linie('mund', [(50 + 5 * math.cos(a), 57.5 + 5 * math.sin(a)) for a in np.linspace(0.35, math.pi - 0.35, 9 if fein else 6)], 1.9, stoff(mische(CREME, 'kohle', 0.5), 'kunststoff'), fein, 0.05))
    return o


def augen(fein):
    return [K.tupfen('auge', x, 47.5, 2.6, 3.3, 1.3, SCHWARZ, fein, 0.3, 12) for x in (40, 60)]


def brille(fein):
    o = []
    for s in (1, -1):
        p = [(50 + s * 10 + 6.6 * math.cos(a), 47.5 + 6.6 * math.sin(a)) for a in np.linspace(0, TAU, 33 if fein else 15)[:-1]]
        P = [K.punkt(x, y, 2.6) for x, y in p]
        ring = rohr('glasrand', P + P[:2], 0.95 * K.e, SCHWARZ, 12 if fein else 5)
        o.append(ring)
        o.append(rohr('buegel', [K.punkt(50 + s * 16.6, 46.5, 2.6), K.punkt(50 + s * 20.5, 46.2, 2.8), K.punkt(50 + s * 21.6, 46, 1.6) + Vector((0, 0.03, 0)), Vector((s * 0.209, -0.02, 1.582))], 0.8 * K.e, SCHWARZ, 12 if fein else 5))
    return o + [rohr('steg', [K.punkt(x, 47, 2.6) for x in (46.6, 50, 53.4)], 0.95 * K.e, SCHWARZ, 12 if fein else 5)]


def brauen(nr):
    """0 gerade, 1 innen hoch, 2 außen hoch"""
    m = stoff(mische(CREME, 'kohle', 0.2), 'stoff')
    return lambda fein: [K.linie('braue', [(50 + k * 14.5, 41 - (1.5 if nr == 2 else 0)), (50 + k * 10.5, 40.75 - (0.75 if nr == 2 else 1 if nr == 1 else 0)), (50 + k * 6.5, 40.5 - (2 if nr == 1 else 0))], 2.1, m, fein, 0.4) for k in (1, -1)]


HINTEN = kurve((60, 42), (80, 43), (98, 45), (110, 56), (180, 59))
FRISUR = {  # Ansatz im Porträt, Ansatz an Seite und Hinterkopf, Dicke am Scheitel, am Rand, hinten, in Porträteinheiten
    0: (kurve((27, 43), (32, 35), (39, 31.8), (46, 31), (58, 30.4), (67, 33.5), (73, 43)), HINTEN, 7, 1.7, 3.4),
    1: (kurve((27, 48), (31, 37.5), (36, 33.2), (50, 32.2), (64, 35.5), (70, 41), (74, 48)), kurve((60, 47), (80, 52), (110, 60), (180, 62)), 7, 2.4, 4.4),
    2: (kurve((29, 35), (38, 29), (50, 27.4), (62, 28.8), (72, 35)), kurve((60, 38), (80, 41), (98, 43), (110, 53), (180, 56)), 5, 1.1, 2.2),
    3: (kurve((27, 42), (36, 34.5), (50, 32), (60, 32.6), (73, 41)), kurve((60, 43), (80, 47), (110, 58), (180, 61)), 12.5, 7.5, 9.5),
    4: (kurve((28, 40), (40, 37.4), (49, 33.6), (58, 28.6), (66, 30.6), (73, 42)), HINTEN, 7.4, 1.8, 3.4),
    5: (kurve((28, 42), (36, 31.6), (50, 28), (62, 30.4), (72, 42)), kurve((60, 42), (80, 44), (110, 55), (180, 58)), 6, 1.6, 3.6),
}


def haar(nr):
    vorn, hinten, oben, rand, hinter = FRISUR[nr]

    def dick(d, t):
        k = lerp(rand, oben, max(0, d.z) ** 0.9) + (hinter - rand) * max(0, d.y) * (1 - abs(d.z))
        if nr == 3:
            k += 2.0 * noise.noise(d * 2.9 + Vector((3, 1, 7)))
        if nr == 4:  # Tolle nach oben rechts im Bild
            k += 4.6 * glatt(1 - (d - Vector((0.34, -0.62, 0.72)).normalized()).length / 0.75)
        if nr == 0:  # Scheitel
            k -= 1.6 * glatt(1 - abs(d.x + 0.42 * max(d.z, 0) - 0.02) / 0.09) * (d.z > 0.35)
        return k * (0.6 + 0.4 * glatt((1 - t) * 7))

    def bau(fein):
        o = [K.haar('haar', vorn, hinten, dick, HAAR, fein, 32, 8, 0.8 if nr == 3 else 0.4)]
        e = K.e
        if nr == 1:  # lang, bis auf die Schultern
            p = [(0.12, 0.1, 0.06, -0.15), (0.1, 0.17, 0.08, -0.15), (0.03, 0.222, 0.105, -0.125), (-0.08, 0.229, 0.11, -0.12), (-0.18, 0.224, 0.1, -0.128), (-0.235, 0.2, 0.082, -0.135), (-0.255, 0.15, 0.06, -0.135)]
            g = glied('laenge', verlauf([(V(0, 0.02 + v, 1.58 + h), b, t) for h, b, t, v in p], fein, 8), HAAR, 120 if fein else 24, e=2.6)
            if fein:
                anwenden(g)
                for v in g.data.vertices:
                    r = Vector((v.co.x, v.co.y - 0.11, 0))
                    v.co += r.normalized() * 0.003 * (noise.noise(Vector((v.co.x * 60, v.co.y * 60, v.co.z * 4))) + 0.5 * noise.noise(Vector((v.co.x * 130, v.co.y * 130, v.co.z * 6))))
            o.append(g)
        if nr == 5:  # Dutt, wie im Porträt über dem Scheitel
            m = K.m + Vector((0, 0.055, 29.5 * e))
            B = Kopf(m, 10 * e)
            B.N = 2.0
            b = B.schale('dutt', HAAR, fein, seg=18, ringe=11)
            if fein:
                anwenden(b)
                for v in b.data.vertices:
                    d = v.co - m
                    v.co += d.normalized() * 0.0035 * math.sin(math.atan2(d.y, d.x) * 9 + d.z * 60)
            o += [b, bewege(ringband((0, 0, 0), 6.2 * e, 1.5 * e, stoff(mische(CREME, 'kohle', 0.35), 'stoff'), fein, seg=16), m - Vector((0, 0.012, 7.2 * e)))]
        return o
    return bau


BART_OBEN = kurve((27, 48), (30, 51), (36, 54.6), (43, 56.4), (50, 57), (57, 56.4), (64, 54.6), (70, 51), (73, 48))


def vollbart(fein):
    return [K.streifen('bart', 84, BART_OBEN, kurve((28, 58), (36, 66), (50, 67.6), (64, 66), (72, 58)), 2.9, HAAR, fein, 24, 6)]


def bartmund(fein):
    """Im Vollbart zeichnet die Vorlage den Mund hell"""
    return [K.linie('mund', [(50 + 5 * math.cos(a), 57.5 + 5 * math.sin(a)) for a in np.linspace(0.35, math.pi - 0.35, 9 if fein else 6)], 1.9, stoff(CREME, 'kunststoff'), fein, 3.1)]


def schnauzer(fein):
    o = []
    for k in (1, -1):
        p = [(K.punkt(50 + k * x, 57 + y, 0.9), a * K.e, b * K.e) for x, y, a, b in ((-0.3, 0.0, 2.1, 1.5), (2.5, -0.2, 2.9, 1.9), (5.5, 0.2, 2.5, 1.7), (8, 0.9, 1.3, 1.0), (9, 1.3, 0.4, 0.4))]
        o.append(glied('schnauzer', verlauf(p, fein, 8), HAAR, 32 if fein else 8, quer=(0, 0, 1)))
    return o


T.haut('hose', hose, 'bau', 'huefte')
T.haut('guertel', guertel, 'bau', 'huefte')
T.haut('tascheninhalt', tascheninhalt, 'bau', 'rumpf')
T.haut('augen', augen, 'bau', 'augen')
for q, s in SEITEN:
    T.haut('bein_' + q, bein_(s), 'bau', gelenk(f'schenkel_{q}', f'wade_{q}', KNIE, 0.055))
    T.haut('schuh_' + q, schuh(s), 'bau', f'fuss_{q}')
T.haut('hemd', hemd, 'farbe', gelenk('rumpf', 'huefte', 0.86, 0.09))
T.haut('kragen', kragen, 'farbe', 'rumpf')
for q, s in SEITEN:
    T.haut('aermel_' + q, aermel(s), 'farbe', gelenk(f'oberarm_{q}', f'unterarm_{q}', ELLE, 0.045))
T.haut('kopf', kopf, 'haut', lambda p: {'kopf': glatt((p.z - 1.36) / 0.05), 'rumpf': 1 - glatt((p.z - 1.36) / 0.05)})
for q, s in SEITEN:
    T.haut('hand_' + q, (lambda s: lambda fein: hand((s * AX, 0, 0.835), s, HAUT, fein, 0.98, 1.1))(s), 'haut', f'unterarm_{q}')
for i in range(6):
    T.haut(f'haar{i}', haar(i), f'haar{i}', 'kopf')
for i in range(3):
    T.haut(f'braue{i}', brauen(i), f'braue{i}', 'kopf')
T.haut('bart1', vollbart, 'bart1', 'kopf')
T.haut('bartmund', bartmund, 'bartmund', 'kopf')
T.haut('bart2', schnauzer, 'bart2', 'kopf')
T.haut('brille', brille, 'brille', 'kopf')
T.gruppen = {f'bewohner_{k}': 0 for k in ('bau', 'farbe', 'haut')}

# ---------- Bewegungen, Winkel aus drawIndoor() ----------
O, U = HUEFT - KNIE, KNIE - FERSE
w = lambda t: math.sin(TAU * t)


def ruhe(t):
    s = w(2 * t)
    return {'rumpf': dict(y=0.01 * s), 'kopf': dict(ry=0.1 * w(t), rx=0.02 * s), 'augen': lidschlag(t, TAU), **arm(0.02 * s, 0.14, 'l', 0.06), **arm(-0.02 * s, 0.14, 'r', 0.06)}


def gehen(t):
    """Die Vorlage schwingt den Fuß 28 cm vor und zurück"""
    (l, r), tief, s = schritt(t, 0.37, 0.45, O, U)
    return {'huefte': dict(y=tief), 'rumpf': dict(ry=-0.08 * s, rx=0.02), 'kopf': dict(ry=0.06 * s, rx=-0.02), 'augen': dict(s=1), **bein(*l, 'l'), **bein(*r, 'r'), **arm(0.6 * s, 0.6 * s + 0.15, 'l', 0.05), **arm(-0.6 * s, -0.6 * s + 0.15, 'r', 0.05)}


def sitzen(t):
    s = w(2 * t)
    return {'huefte': dict(y=-0.3), 'rumpf': dict(y=0.008 * s), 'kopf': dict(ry=0.12 * w(t), rx=0.05), 'augen': lidschlag(t, 5), **bein(math.pi / 2, 0, 0, 'l'), **bein(math.pi / 2, 0, 0, 'r'), **arm(0.95, 1.25, 'l', 0.02, 0.15), **arm(0.95, 1.25, 'r', 0.02, 0.15)}


def liegen(t):
    """Auf dem Rücken, die Füße dorthin, wohin die Figur schaut. Der Rücken liegt auf 0"""
    s = w(t)
    return {'huefte': dict(rx=-math.pi / 2, y=0.19 - HUEFT), 'rumpf': dict(z=0.006 * s), 'augen': dict(s=0.12), **bein(0.02, 0.0, 0.15, 'l'), **bein(0.02, 0.0, 0.15, 'r'), **arm(0.05, 0.2, 'l', 0.08), **arm(0.05, 0.2, 'r', 0.08)}


def winken(t):
    """In der Vorlage 'hand': ein Arm greift nach vorn und wippt"""
    a = 1.3 + 0.25 * w(t)
    return {'kopf': dict(rx=0.04), 'augen': dict(s=1), **arm(0, 0.14, 'l', 0.06), **arm(a - 0.12, a + 0.2, 'r', 0.05)}


for name, dauer, fn in (('ruhe', TAU, ruhe), ('gehen', TAU / 7, gehen), ('sitzen', 5.0, sitzen), ('liegen', 4.0, liegen), ('winken', TAU / 6, winken)):
    T.bewegung(name, dauer, fn, 24 if dauer < 2 else 12)
T.fertig()
