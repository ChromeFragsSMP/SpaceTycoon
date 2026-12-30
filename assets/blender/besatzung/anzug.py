"""Raumanzug für Außeneinsätze. Vorlage: drawSuit() in js/render/people.js, dort von der Seite, Blick nach rechts.
Maße der Vorlage: Hüfte 0,66, Knie 0,34, Schulter 1,14, Helm um 1,57 mit Halbmesser 0,33, Tornister bis 0,56 hinter der Achse."""
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
from figur import *

HUEFT, KNIE, FERSE, SCHULTER, ELLE = 0.66, 0.34, 0.06, 1.14, 0.87
BX, AX = 0.135, 0.312  # Beine und Arme neben der Achse
SEITEN = [('l', 1), ('r', -1)]

knochen = [('huefte', None, (0, 0, HUEFT)), ('rumpf', 'huefte', (0, 0, 0.72)), ('kopf', 'rumpf', (0, 0.02, 1.27))]
for q, s in SEITEN:
    knochen += [(f'oberarm_{q}', 'rumpf', (s * AX, 0.02, SCHULTER)), (f'unterarm_{q}', f'oberarm_{q}', (s * AX, 0.02, ELLE)),
                (f'schenkel_{q}', 'huefte', (s * BX, 0, HUEFT)), (f'wade_{q}', f'schenkel_{q}', (s * BX, 0, KNIE)), (f'fuss_{q}', f'wade_{q}', (s * BX, 0, FERSE))]
T = Figur('anzug', 'Skelett mit 13 Gelenken. Streifen in der Berufsfarbe sind ein eigener Knoten', 460, knochen)

STOFF, SCHALE, GUMMI, DUNKELS = stoff(CREME, 'stoff'), stoff(CREME, 'kunststoff'), stoff(TINTE, 'gummi'), stoff(DUNKEL, 'kunststoff')
FARBE, STAHLM, GRAU = stoff(CREME, 'stoff'), stoff(STAHL, 'metall'), stoff('fels4', 'lack')
FUGE_ = stoff(mische('fels4', 'kohle', 0.5), 'lack')


# ---------- Rumpf ----------
def rumpfringe(zu=0.0):
    """(Höhe, halbe Breite, halbe Tiefe)"""
    return [(V(0, 0, h), b + zu, t + zu) for h, b, t in ((0.55, 0.14, 0.13), (0.575, 0.205, 0.195), (0.63, 0.25, 0.24), (0.72, 0.262, 0.252), (0.86, 0.266, 0.256), (1.0, 0.275, 0.262), (1.1, 0.27, 0.262), (1.18, 0.235, 0.24), (1.235, 0.18, 0.2), (1.262, 0.135, 0.15))]


def rumpf(fein):
    o = glied('rumpf', verlauf(rumpfringe(), fein, 10), STOFF, 128 if fein else 28, e=2.5)
    aus = [o]
    if fein:
        falten(o, 0.0045, 7, 1, 2.2, lambda p: 0.25 + 0.75 * glatt((0.84 - p.z) / 0.14) + 0.6 * glatt((p.z - 1.08) / 0.1))
        naht = stoff('fels5', 'stoff')
        p = rumpfringe()
        tief = lambda x, h: np.interp(h, [q[0].z for q in p], [q[2] for q in p]) * (1 - abs(x / np.interp(h, [q[0].z for q in p], [q[1] for q in p])) ** 2.5) ** 0.4
        aus += [rohr('naht', [V(s * 0.205, tief(0.205, h), h) for h in np.linspace(0.73, 1.14, 24)], 0.0042, naht, 8) for s in (1, -1)]
    return aus


def gurt(fein):
    """Gürtel in der Berufsfarbe"""
    return [glied('gurt', [(V(0, 0, h), 0.262 + z_, 0.253 + z_) for h, z_ in ((0.645, -0.004), (0.647, 0.008), (0.681, 0.01), (0.715, 0.008), (0.717, -0.004))], FARBE, 128 if fein else 28, e=2.5, deckel=False)]


def schnalle(fein):
    return [kasten('schnalle', (-0.045, 0.045), (0.255, 0.273), (0.652, 0.71), STAHLM, 0.006, fein), kasten('dorn', (-0.02, 0.02), (0.27, 0.279), (0.668, 0.694), DUNKELS, 0.003, fein, 1)]


def halsring(fein):
    return [ringband((0, 0.022, 1.262), 0.212, 0.022, STAHLM, fein, breit=0.02, seg=32), *([ringband((0, 0.022, 1.262), 0.234, 0.004, DUNKELS, fein, breit=0.003, seg=32)] if fein else [])]


def brustgeraet(fein):
    o = [kasten('geraet', (-0.17, 0.17), (0.2, 0.3), (0.86, 1.06), DUNKELS, 0.016, fein), kasten('sockel', (-0.185, 0.185), (0.18, 0.262), (0.845, 1.075), stoff('fels4', 'kunststoff'), 0.014, fein)]
    o += [knopf((-0.105, 0.298, 0.905), 0.024, 0.016, STAHLM, fein), knopf((-0.045, 0.298, 0.905), 0.017, 0.013, STAHLM, fein), kasten('anzeige', (0.02, 0.145), (0.297, 0.305), (0.882, 0.93), stoff('petrol1', 'kunststoff'), 0.004, fein, 1)]
    if fein:
        o += [kasten('strich', (0.032 + i * 0.018, 0.042 + i * 0.018), (0.304, 0.3062), (0.89, 0.898 + 0.0055 * (i % 3 + 1)), stoff('petrol5', 'kunststoff'), 0, fein) for i in range(6)]
        o += [knopf((x, 0.299, h), 0.006, 0.004, STAHLM, fein) for x in (-0.155, 0.155) for h in (0.875, 1.045)]
        o += [kasten('zeiger', (x - 0.002, x + 0.002), (0.31, 0.3155), (0.905, 0.905 + r), DUNKELS, 0, fein) for x, r in ((-0.105, 0.02), (-0.045, 0.014))]
    return o


def lampen(fein):
    """Grün: Luft. Rot: Funk. Vorn und von beiden Seiten zu sehen"""
    G, R = stoff('moos4', 'kunststoff'), stoff(ORANGE, 'kunststoff')
    o = [kasten('gruen', (-0.13, -0.07), (0.296, 0.308), (0.97, 1.02), G, 0.006, fein), kasten('rot', (0.06, 0.12), (0.296, 0.308), (0.97, 1.02), R, 0.006, fein)]
    return o + [kasten('seite', tuple(sorted((s * 0.166, s * 0.176))), (0.245, 0.285), (0.97, 1.02), m, 0.004, fein, 1) for s, m in ((1, G), (-1, R))]


def schlaeuche(fein):
    o = []
    for s in (1, -1):
        p = verlauf([(V(s * 0.14, 0.27, 0.885), 1, 1), (V(s * 0.235, 0.27, 0.845), 1, 1), (V(s * 0.292, 0.15, 0.81), 1, 1), (V(s * 0.298, -0.02, 0.81), 1, 1), (V(s * 0.26, -0.2, 0.85), 1, 1), (V(s * 0.2, -0.27, 0.86), 1, 1)], True, 10 if fein else 3)
        o.append(rohr('schlauch', [q[0] for q in p], 0.0165, GUMMI, 24 if fein else 8))
        if fein:
            o += [ringband((p[i][0].x, -p[i][0].y, p[i][0].z), 0.0165, 0.0022, stoff(DUNKEL, 'gummi'), fein, achse=(lambda d: (d.x, -d.y, d.z))((p[i + 1][0] - p[i - 1][0]).normalized())) for i in range(3, len(p) - 3, 2)]
    return o


# ---------- Tornister ----------
def tornister(fein):
    o = [kasten('tornister', (-0.235, 0.235), (-0.53, -0.2), (0.575, 1.42), GRAU, 0.055, fein, 3), kasten('ruecken', (-0.19, 0.19), (-0.562, -0.43), (0.6, 1.4), stoff(STAHL, 'lack'), 0.045, fein, 3)]
    o += [kasten('ventil', (-0.05, 0.05), (-0.42, -0.32), (1.4, 1.438), stoff(DUNKEL, 'metall'), 0.01, fein, 1)]
    for s in (1, -1):  # Düsen, aus denen das Spiel beim Schweben die Flamme zeichnet
        d = drehteil('duese', [(0.05, 0.0), (0.056, 0.004), (0.036, 0.05), (0.036, 0.08)], 40 if fein else 14, stoff(GLOCKE, 'metall'), unten=stoff('kohle', 'metall'), oben=stoff(GLOCKE, 'metall'))
        o.append(bewege(d, V(s * 0.13, -0.44, 0.535)))
        o.append(kasten('schulterholm', tuple(sorted((s * 0.13, s * 0.18))), (-0.24, -0.16), (1.12, 1.2), stoff(DUNKEL, 'gummi'), 0.01, fein, 1))
    if fein:
        o += [kasten('schlitz', (-0.12, 0.12), (-0.5645, -0.558), (h, h + 0.012), stoff(TINTE, 'gummi'), 0.002, fein) for h in (0.66, 0.69, 0.72, 0.75)]
        o += [kasten('fuge', (-0.172, 0.172), (-0.5632, -0.558), (h, h + 0.005), FUGE_, 0, fein) for h in (0.8, 1.0)] + [kasten('griff', (-0.07, 0.07), (-0.572, -0.558), (1.29, 1.315), stoff(DUNKEL, 'metall'), 0.006, fein)]
        o += [knopf((x, -0.561, h), 0.008, 0.004, STAHLM, fein, (0, -1, 0)) for x in (-0.16, 0.16) for h in (0.64, 1.04, 1.36)]
        o += [kasten('seitenfuge', tuple(sorted((s * 0.232, s * 0.2365))), (-0.41, -0.25), (h, h + 0.005), FUGE_, 0, fein) for s in (1, -1) for h in (0.7, 1.12)]
    return o


def tornisterstreifen(fein):
    return [kasten('streifen', (-0.241, 0.241), (-0.535, -0.24), (0.85, 0.92), stoff(CREME, 'lack'), 0.006, fein, 1), kasten('streifen', (-0.195, 0.195), (-0.568, -0.5), (0.85, 0.92), stoff(CREME, 'lack'), 0.006, fein, 1)]


# ---------- Helm ----------
H = Kopf(V(0, 0.032, 1.568), 0.334)
H.N = 2.0


def helm(fein):
    o = [H.schale('helm', SCHALE, fein, seg=44, ringe=26)]
    o.append(H.rahmen('visierrahmen', 91, 28.5, 7.5, -0.02, 0.018, stoff(TINTE, 'kunststoff'), fein, 48))
    for s in (1, -1):  # Drehlager des Visiers, dahinter die Verriegelung
        p = H.auf(s * 112, 2, -0.012) - H.m
        o.append(knopf((H.m.x + p.x, -H.m.y - p.y, H.m.z + p.z), 0.052, 0.034, stoff(STAHL, 'kunststoff'), fein, (p.x, -p.y, p.z), 18))
        if fein:
            p = H.auf(s * 112, 2, 0.02) - H.m
            o.append(knopf((H.m.x + p.x, -H.m.y - p.y, H.m.z + p.z), 0.02, 0.006, stoff(DUNKEL, 'metall'), fein, (p.x, -p.y, p.z)))
    a, b = V(0.09, -0.2, 1.8), V(0.09, -0.26, 1.98)
    o += [rohr('antenne', [a - (b - a) * 0.12, b], 0.0125, stoff(TINTE, 'metall'), 20 if fein else 8), knopf((0.09, -0.185, 1.765), 0.03, 0.03, stoff(DUNKEL, 'metall'), fein, (0.2, -0.31, 0.95), 10)]
    o.append(glied('antennenknopf', rund(b, b + V(0, -0.0001, 0.0003), 0.034, 0.034, fein, zwischen=1, n=8 if fein else 3), stoff(ORANGE, 'kunststoff'), 32 if fein else 12))
    if fein:
        o += [rohr('naht', [H.auf(180, e, 0.0) for e in range(-50, 86, 4)], 0.003, stoff('fels4', 'kunststoff'), 8), H.rahmen('hinterkopf', 26, 16, 1.0, -0.004, 0.0035, stoff('fels5', 'kunststoff'), fein, mitte=(180, -14))]
    return o


def visier(fein):
    return [H.flicken('visier', 92, 29.5, 0.009, stoff(GOLD, 'metall'), fein, (22, 8))]


# ---------- Glieder ----------
def rohrform(oben, unten, x, vor, tab, mat, fein, seg, seed, tiefe, wo):
    """Stoffschlauch von oben nach unten durch (Anteil, Halbmesser)"""
    ringe = [(V(x + (q[2] if len(q) > 2 else 0), vor, lerp(oben, unten, q[0])), q[1], q[1]) for q in tab]
    o = glied('schlauch', verlauf(ringe, fein, 7), mat, 72 if fein else seg, deckel=True)
    return falten(o, tiefe, 11, seed, 3.2, wo) if fein else o


def bein_(s):
    def bau(fein):
        tab = [(-0.12, 0.05), (-0.1, 0.085), (-0.04, 0.112), (0.05, 0.12), (0.2, 0.119), (0.36, 0.115), (0.45, 0.112), (0.5, 0.114), (0.53, 0.113), (0.57, 0.115), (0.62, 0.112), (0.7, 0.114), (0.78, 0.111), (0.86, 0.1), (0.92, 0.088), (0.98, 0.08)]
        o = [rohrform(HUEFT, 0.04, s * BX, 0, tab, STOFF, fein, 18, 3 + s, 0.006, lambda p: 0.35 + glatt(1 - abs(p.z - KNIE) / 0.12) + 0.8 * glatt((0.16 - p.z) / 0.06))]
        return o
    return bau


def polster(s):
    def bau(fein):
        K = Kopf(V(s * BX, -0.055, KNIE), 0.175)
        return [K.flicken('kniepolster', 27, 21, 0.007, SCHALE, fein, (6, 5), unter=0.03), *([K.rahmen('steppnaht', 20, 15, 1.4, 0.004, 0.0085, stoff('fels5', 'kunststoff'), fein)] if fein else [])]
    return bau


def schienbeinband(s):
    return lambda fein: [glied('band', [(V(s * BX, 0, h), 0.111 + q, 0.111 + q) for h, q in ((0.146, -0.012), (0.148, 0.0055), (0.175, 0.009), (0.22, 0.0105), (0.262, 0.0105), (0.284, 0.0085), (0.286, -0.005))], FARBE, 72 if fein else 18, deckel=False)]


def stiefel(s):
    def bau(fein):
        x, S, G = s * BX, stoff(DUNKEL, 'kunststoff'), stoff(TINTE, 'gummi')
        R = lambda h, b, t, v: (V(x, v, h), b, t)
        o = [glied('schaft', verlauf([R(0.028, 0.088, 0.142, 0.045), R(0.05, 0.091, 0.146, 0.045), R(0.085, 0.09, 0.138, 0.038), R(0.115, 0.095, 0.116, 0.014), R(0.135, 0.107, 0.11, 0.002), R(0.15, 0.106, 0.107, 0.0)], fein, 6), S, 72 if fein else 20, e=2.4, schnitte=() if fein else (2,))]
        o.append(glied('sohle', [R(0.0, 0.084, 0.14, 0.047), R(0.006, 0.094, 0.151, 0.047), R(0.028, 0.095, 0.152, 0.047), R(0.034, 0.086, 0.142, 0.047)], G, 72 if fein else 20, e=2.5))
        if fein:
            o += [kasten('stollen', (x - 0.0965, x + 0.0965), (v, v + 0.012), (0.004, 0.026), stoff('kohle', 'gummi'), 0.002, fein) for v in (-0.06, -0.03, 0.0, 0.03, 0.06, 0.09, 0.12)]
            o += [glied('spange', [(V(x, v, h), b, t) for h, b, t, v in ((0.082, 0.0935, 0.142, 0.036), (0.092, 0.0945, 0.137, 0.031))], stoff(STAHL, 'metall'), 72, e=2.4, deckel=False)]
        return o
    return bau


def arm_(s):
    def bau(fein):
        tab = [(-0.2, 0.045, -s * 0.075), (-0.17, 0.078, -s * 0.06), (-0.08, 0.102, -s * 0.034), (0.04, 0.103, -s * 0.012), (0.2, 0.095), (0.42, 0.089), (0.5, 0.087), (0.54, 0.089), (0.58, 0.086), (0.63, 0.088), (0.7, 0.086), (0.82, 0.081), (0.9, 0.076)]
        return [rohrform(SCHULTER, 0.62, s * AX, 0.02, tab, STOFF, fein, 16, 6 + s, 0.005, lambda p: 0.35 + glatt(1 - abs(p.z - ELLE) / 0.1) + 0.5 * glatt((p.z - 1.06) / 0.06))]
    return bau


def oberarmband(s):
    return lambda fein: [glied('band', [(V(s * AX, 0.02, h), 0.0895 + q, 0.0895 + q) for h, q in ((0.93, -0.004), (0.932, 0.0065), (0.965, 0.008), (1.01, 0.0085), (1.05, 0.01), (1.067, 0.0105), (1.069, -0.002))], FARBE, 72 if fein else 16, deckel=False)]


def handschuh(s):
    def bau(fein):
        o = [bewege(drehteil('stulpe', [(0.07, 0), (0.079, 0.004), (0.081, 0.026), (0.076, 0.03), (0.06, 0.03)], 64 if fein else 16, STAHLM, unten=STAHLM, oben=STAHLM), V(s * AX, 0.02, 0.683))]
        o.append(glied('bund', verlauf([(V(s * AX, 0.022, 0.692), 0.066, 0.066), (V(s * AX, 0.022, 0.672), 0.062, 0.056), (V(s * AX, 0.023, 0.65), 0.05, 0.042)], fein), DUNKELS, 48 if fein else 14, quer=(0, -1, 0)))
        return o + hand((s * AX, 0.022, 0.672), s, DUNKELS, fein, 1.3, 1.5)
    return bau


N = 'bau'
T.haut('rumpf', rumpf, N, gelenk('rumpf', 'huefte', 0.63, 0.07))
T.haut('schnalle', schnalle, N, 'rumpf')
T.haut('halsring', halsring, N, 'rumpf')
T.haut('brustgeraet', brustgeraet, N, 'rumpf')
T.haut('schlaeuche', schlaeuche, N, 'rumpf')
T.haut('tornister', tornister, N, 'rumpf')
T.haut('helm', helm, N, 'kopf')
T.haut('visier', visier, N, 'kopf')
for q, s in SEITEN:
    T.haut('bein_' + q, bein_(s), N, (lambda q: lambda p: gelenk(f'schenkel_{q}', f'wade_{q}', KNIE, 0.06)(p))(q))
    T.haut('knie_' + q, polster(s), N, (lambda q: lambda p: {f'schenkel_{q}': 0.5, f'wade_{q}': 0.5})(q))
    T.haut('stiefel_' + q, stiefel(s), N, (lambda q: lambda p: gelenk(f'wade_{q}', f'fuss_{q}', 0.1, 0.025)(p))(q))
    T.haut('arm_' + q, arm_(s), N, (lambda q: lambda p: gelenk(f'oberarm_{q}', f'unterarm_{q}', ELLE, 0.055)(p))(q))
    T.haut('hand_' + q, handschuh(s), N, f'unterarm_{q}')
T.haut('gurt', gurt, 'farbe', 'rumpf')
T.haut('streifen', tornisterstreifen, 'farbe', 'rumpf')
for q, s in SEITEN:
    T.haut('beinband_' + q, schienbeinband(s), 'farbe', f'wade_{q}')
    T.haut('armband_' + q, oberarmband(s), 'farbe', f'oberarm_{q}')
T.haut('lampen', lampen, 'licht', 'rumpf')
T.gruppen = {f'anzug_{k}': 0 for k in ('bau', 'farbe', 'licht')}

# ---------- Bewegungen, Winkel aus drawSuit() ----------
O, U = HUEFT - KNIE, KNIE - 0.04
w = lambda t: math.sin(TAU * t)


def ruhe(t):
    return {'rumpf': dict(y=0.012 * w(t)), 'kopf': dict(ry=0.05 * w(t + 0.2), rx=0.015 * w(t)), **arm(0.02 * w(t), 0.45, 'l', 0.04), **arm(-0.02 * w(t), 0.45, 'r', 0.04)}


def gehen(t):
    (l, r), tief, s = schritt(t, 0.55, 0.75, O, U)
    return {'huefte': dict(y=tief), 'rumpf': dict(ry=-0.07 * s, rx=0.03), 'kopf': dict(rx=-0.03, ry=0.05 * s), **bein(*l, 'l'), **bein(*r, 'r'), **arm(0.6 * s, 0.6 * s + 0.45, 'l', 0.05), **arm(-0.6 * s, -0.6 * s + 0.45, 'r', 0.05)}


def greifen(t):
    """Beugen und mit rechts etwas aufheben. Die Vorlage sinkt dabei im Ganzen, hier gehen die Knie mit"""
    q = math.sin(math.pi * t)
    a, b = hocke(0.18 * q, O, U)
    return {'huefte': dict(y=-0.18 * q), 'rumpf': dict(rx=0.1 * q), 'kopf': dict(rx=0.16 * q), **bein(a, b, 0, 'l'), **bein(a, b, 0, 'r'), **arm(0, 0.45, 'l', 0.04 + 0.08 * q), **arm(1.15 * q, lerp(0.45, 0.85, q), 'r', 0.04, 0.12 * q)}


def schweben(t):
    s = w(t)
    return {'huefte': dict(y=0.012 * s, rz=0.02 * s), 'kopf': dict(rx=0.04 * w(t + 0.3)), **bein(0.48 + 0.05 * s, -0.17 + 0.05 * s, -0.2, 'r'), **bein(-0.08 - 0.05 * s, -0.73, -0.4, 'l'), **arm(-0.4 + 0.04 * s, 0.05 + 0.06 * s, 'r', 0.28), **arm(-1.05, -0.6, 'l', 0.28 + 0.04 * s)}


def sitzen(t):
    """Wie gezeichnet rutschen nur die Hüftgelenke tiefer, der Oberkörper bleibt auf seiner Höhe"""
    s = w(t)
    return {'huefte': dict(y=-0.11), 'rumpf': dict(y=0.11 + 0.006 * s), 'kopf': dict(ry=0.12 * s), **bein(1.35, 0.1, 0, 'l'), **bein(1.35, 0.1, 0, 'r'), **arm(1.0 + 0.02 * s, 1.5, 'l', 0, 0.1), **arm(1.0 - 0.02 * s, 1.5, 'r', 0, 0.1)}


for name, dauer, fn in (('ruhe', TAU / 1.6, ruhe), ('gehen', 1.0, gehen), ('greifen', 1.2, greifen), ('schweben', 4.0, schweben), ('sitzen', 4.0, sitzen)):
    T.bewegung(name, dauer, fn)
T.fertig()
