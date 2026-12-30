"""Landebein. Vorlage: legArt() in rocketart.js, eingeklappt 1 x 3 Zellen, ausgefahren 2,6 nach außen und 3,4 nach unten"""
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
from muster import *

T = Teil('beins', 'Drei Rohre ineinander, damit das Bein wirklich in seine Länge passt. Animation: ausfahren')
AUS, TIEF, h = T.m['bein']['out'], T.m['bein']['ext'], T.m['h']
D, G, O = stoff(DUNKEL, 'metall'), stoff(GLOCKE, 'metall'), stoff(ORANGE)
lerp = lambda a, b, t: a + (b - a) * t
A, B = (0.3, 0.82 * h), (0.25, 0.28 * h)  # Gelenke in Zellen, Höhe von unten


def lage(k):
    """Fuß wie in legArt(), k = 0 eingeklappt bis 1 ausgefahren. Die Stütze der Vorlage müsste auf ein Zehntel schrumpfen,
    das kann kein Rohr. Hier wandert ihr Kopf am Bein entlang: eingeklappt zeigt sie nach oben, ausgefahren trägt sie bei 71 % der Länge."""
    q = 1 - (1 - k) ** 2
    f, t = (lerp(0.55, AUS, q), h - lerp(0.96 * h, h + TIEF, q)), lerp(0.02, 0.71, q)
    return f, (lerp(A[0], f[0], t), lerp(A[1], f[1], t)), q


def senkrecht(name, r, lang, mat, seg, oben=0.0, kragen=None, fein=False):
    """Rohr vom Ursprung nach unten, oben mit Kragen"""
    m = stoff(kragen, 'metall') if kragen else mat
    p = [(r, -lang), (r, oben - 0.09), (r + 0.012, oben - 0.09, m), (r + 0.012, oben)] if kragen else [(r, -lang), (r, oben)]
    p = [(p[0][0], p[0][1], mat), *p[1:]]
    return fasen(drehteil(name, p, seg, mat, unten=stoff(TINTE, 'metall'), oben=m), 0.008, 3 if fein else 1)


L0 = math.dist(A, lage(0)[0])           # eingeklappte Länge in Zellen
L1 = math.dist(A, lage(1)[0])
ROHR = z(L0) - 0.05                     # Länge jedes der drei Rohre
S1 = math.dist(B, lage(1)[1])
STUETZ = z(S1 / 2) + 0.04


def halter(fein):
    s = 3 if fein else 2
    o = [quader('schiene', (0, z(0.16)), (-0.09, 0.09), (z(0.18 * h), z(0.9 * h)), D, 0.02, s)]
    for g in (A, B):
        for v in (-1, 1):
            o.append(quader('lasche', (z(0.1), z(g[0]) + 0.05), tuple(sorted((v * (0.13 if g is A else 0.06), v * (0.16 if g is A else 0.095)))), (z(g[1]) - 0.07, z(g[1]) + 0.07), D, 0.012, s))
        b = drehteil('bolzen', [(0.028, -0.175), (0.028, 0.175)], 24 if fein else 12, stoff(STAHL, 'metall'), unten=stoff(STAHL, 'metall'), oben=stoff(STAHL, 'metall'))
        b.data.transform(Matrix.Translation((z(g[0]), 0, z(g[1]))) @ Matrix.Rotation(math.pi / 2, 4, 'X'))
        o.append(fasen(b, 0.006, 1))
    return o


def huelse(fein):
    s = 48 if fein else 16
    o = [senkrecht('huelse', z(0.25), ROHR, O, s, 0.02, DUNKEL, fein)]
    if fein:
        r = lambda _: z(0.25)
        o += [drehteil('ring', [(r(0) + 0.003, -a - 0.03), (r(0) + 0.003, -a + 0.03)], s, stoff(CREME)) for a in (0.25, 0.33)]
        o.append(nieten(r, -0.14, 10, FUGE(ORANGE), gross=0.01))
    return o


am = lambda p, bau: (lambda fein: [versetze(o, (z(p[0]), 0, z(p[1]))) for o in bau(fein)])
fuss1 = lage(1)[0]
hin = lambda a, b: math.atan2(b[0] - a[0], a[1] - b[1])  # Neigung gegen die Senkrechte, nach außen positiv


def versetze(o, v):
    o.data.transform(Matrix.Translation(v))
    return o


def _versetzt(o, seite):
    """Die Stütze ist ein Paar, je ein Rohr vor und hinter dem Bein"""
    return versetze(o, (0, seite * 0.165, 0))


T.stueck('halter', halter, 'bein_halter')
# Gebaut wird gestreckt nach unten, die Neigung kommt aus der Animation. Zum Backen liegen die Rohre auseinander.
T.stueck('huelse', am(A, huelse), 'bein_huelse', (z(A[0]), 0, z(A[1])))
T.stueck('mitte', am(A, lambda f: [senkrecht('mitte', z(0.25) * 0.88, ROHR, O, 48 if f else 16, 0, STAHL, f)]), 'bein_mitte', (z(A[0]), 0, z(A[1])))
T.stueck('kolben', am(A, lambda f: [senkrecht('kolben', z(0.18), ROHR, G, 40 if f else 14, 0, STAHL, f)]), 'bein_kolben', (z(A[0]), 0, z(A[1])))
T.stueck('stuetze', am(B, lambda f: [_versetzt(senkrecht('stuetze', z(0.085) * 1.05, STUETZ, stoff(STAHL, 'metall'), 32 if f else 10, 0.02, STAHL, f), s) for s in (-1, 1)]), 'bein_stuetze', (z(B[0]), 0, z(B[1])))
T.stueck('stuetzkolben', am(B, lambda f: [_versetzt(senkrecht('stuetzkolben', z(0.085) * 0.72, STUETZ, stoff(STAHL, 'metall'), 32 if f else 10, 0, STAHL, f), s) for s in (-1, 1)]), 'bein_stuetzkolben', (z(B[0]), 0, z(B[1])))


def teller(fein):
    r, d = z(0.8), z(0.34)
    p = [(r * 0.62, -0.0), (r * 0.94, 0.02), (r, 0.07), (r * 0.92, 0.115), (r * 0.4, d * 0.85), (r * 0.2, d)]
    p = [(p[0][0], p[0][1], stoff(TINTE, 'gummi')), p[1], (*p[2], stoff(TINTE, 'metall')), *p[3:]]
    o = [runden(drehteil('teller', p, 40 if fein else 16, stoff(TINTE, 'metall'), unten=stoff(TINTE, 'gummi'), oben=stoff(DUNKEL, 'metall')), 2 if fein else 1)]
    if fein:
        for i in range(8):
            q = quader('rippe', (r * 0.25, r * 0.8), (-0.012, 0.012), (0.06, 0.1), stoff(DUNKEL, 'metall'), 0.005)
            q.data.transform(Matrix.Rotation(TAU * i / 8, 4, 'Z'))
            o.append(q)
    return o


T.stueck('teller', lambda f: [bewege(o, (z(fuss1[0]), 0, z(fuss1[1]) - 0.085)) for o in teller(f)], 'bein_teller', (z(fuss1[0]), 0, z(fuss1[1])))


def ausfahren(o):
    s, n = bpy.context.scene, 24
    s.render.fps, s.frame_start, s.frame_end = 24, 0, n
    for i in range(0, n + 1, 2):
        f, st, q = lage(i / n)
        w, v, lang, sl = hin(A, f), hin(B, st), z(math.dist(A, f)), z(math.dist(B, st))
        weg, wst = max(0, lang - ROHR), max(0, sl - STUETZ)
        def setze(name, p, winkel_, vor=0.0, skala=1.0):
            t = o[name]
            t.rotation_mode = 'QUATERNION'
            t.rotation_quaternion = Matrix.Rotation(-winkel_, 4, 'Y').to_quaternion()
            t.location = (z(p[0]) + vor * math.sin(winkel_), 0, z(p[1]) - vor * math.cos(winkel_))
            t.scale = (skala, skala, 1)
            for k in ('location', 'rotation_quaternion', 'scale'):
                t.keyframe_insert(k, frame=i)
        setze('bein_huelse', A, w)
        setze('bein_mitte', A, w, weg / 2)
        setze('bein_kolben', A, w, weg)
        setze('bein_stuetze', B, v)
        setze('bein_stuetzkolben', B, v, wst)
        t = o['bein_teller']
        t.location = (z(f[0]), 0, z(f[1]))
        g = lerp(0.35, 0.8, q) / 0.8
        t.scale = (g, g, 1)
        for k in ('location', 'scale'):
            t.keyframe_insert(k, frame=i)
    for t in o.values():
        if t.animation_data and t.animation_data.action:
            bahn = t.animation_data.nla_tracks.new()
            bahn.name = 'ausfahren'
            bahn.strips.new('ausfahren', 0, t.animation_data.action)
            t.animation_data.action = None
    s.frame_set(0)


T.anim = ausfahren
T.fertig()
