"""Werkzeugkasten fürs Cockpit. Hier gelten die Achsen der Szene in js/ego/cockpit-scene.js: Ursprung im Auge des Piloten,
x rechts, y oben, -z voraus, alles in Metern. Erst setze() dreht auf Blenders Achsen, der Export dreht zurück.
So passt jedes .glb ohne Verschieben an seinen Platz. Wände sind nur von innen gebaut, von außen sieht sie niemand."""
from figur import *

W4 = Matrix(((1, 0, 0, 0), (0, 0, -1, 0), (0, 1, 0, 0), (0, 0, 0, 1)))  # Cockpit -> Blender
ZURUECK = W4.inverted()
AUFRECHT = ZURUECK  # Drehteile stehen in Blender auf z, im Cockpit auf y
T4 = Matrix.Translation
RX, RY, RZ = (lambda w: Matrix.Rotation(w, 4, 'X')), (lambda w: Matrix.Rotation(w, 4, 'Y')), (lambda w: Matrix.Rotation(w, 4, 'Z'))


def mal(a, b):
    """Palettenfarbe mal Palettenfarbe, linear gerechnet. So färbt das Spiel im Cockpit seine Tafeln: Bild mal Werkstofffarbe"""
    zurueck = lambda v: 12.92 * v if v <= 0.0031308 else 1.055 * v ** (1 / 2.4) - 0.055
    return '#' + ''.join('%02x' % round(zurueck(linear(x) * linear(y)) * 255) for x, y in zip(hexrgb(a), hexrgb(b)))


# Dieselben Paare wie in makeMaterials() in js/ego/textures.js
HUELLE, PETROL_, NACHT, RAHMEN = mal('fels5', 'creme'), mal('petrol3', 'creme'), mal('stahl1', 'creme'), mal('stahl2', 'creme')
STAHL_, MESSING, BLECH_, RAUTE, SITZSTOFF, ANZUG_ = mal('stahl4', 'stahl5'), mal('sand3', 'stahl5'), mal('stahl3', 'stahl3'), mal('stahl3', 'stahl4'), mal('fels2', 'creme'), mal('papier', 'creme')
SCHWARZ, BODENROT, ROT = 'kohle', 'rot2', 'rot3'

# Eckpunkte der Kanzel, rechte Seite. Links entsteht durch Spiegeln.
A, B, C_, D = (0.62, -0.34, -1.8), (0.56, 0.62, -1.62), (1.3, -0.3, -1.15), (1.12, 0.72, -0.95)
E, F, G, H = (0.46, 1.02, -0.7), (1, 0.98, -0.35), (1.4, -0.25, 0.15), (1.16, 0.8, 0.15)
HINTEN, UNTEN = 1.45, -1.2
NEIGUNG = math.atan2(0.23, 0.44)
spiegeln = lambda p: (-p[0], p[1], p[2])


def seiten(fn):
    """Beide Seiten. ecken() tauscht links die Reihenfolge, damit jede Fläche nach innen zeigt"""
    aus = []
    for s in (1, -1):
        aus += fn(s, (lambda *p: list(p)) if s > 0 else (lambda *p: [spiegeln(p[i]) for i in ((1, 0, 3, 2) if len(p) == 4 else (1, 0, 2))]))
    return aus


def pult(x, v, vor=0.0):
    """Lage auf der schrägen Pultfläche: x quer, v von der Oberkante abwärts, z aus der Fläche heraus"""
    c, s = math.cos(NEIGUNG), math.sin(NEIGUNG)
    return T4((x, -0.3 - v * c + vor * s, -1.15 + v * s + vor * c)) @ RX(-NEIGUNG)


def lampenplaetze():
    """Dieselbe Rechnung wie lampen() in js/data/kabine.js: Pult, Seitenpulte, Decke"""
    p = [pult(-0.515 + (c - 3) * 0.034, 0.27 + r * 0.032, 0.006) for r in range(4) for c in range(7)] + [pult(0.515 + (c - 3) * 0.034, 0.27 + r * 0.032, 0.006) for r in range(4) for c in (0, 1, 5, 6)]
    w = [T4((s * (1.02 + (r - 0.5) * 0.025) + (c - 3.5) * 0.0396, -0.533 - (r - 0.5) * 0.018, -1.47 + (r - 0.5) * 0.06 + s * (c - 3.5) * 0.0216)) @ RY(-s * 0.5) @ RX(-1.2) for s in (-1, 1) for c in range(8) for r in range(2)]
    d = [T4(((c - 4) * 0.072, 0.934 - (r - 2) * 0.009, -0.28 + (r - 2) * 0.09)) @ RX(1.67) for r in range(5) for c in range(9)]
    return p, w, d


# ---------- Netze ohne geratene Außenseite ----------
def netz(name, bm, mats):
    """Wie werk_objekt(), aber die Flächen behalten ihre Richtung. Offene Schalen hätten sonst zufällig innen oder außen vertauscht."""
    me = bpy.data.meshes.new(name)
    bm.normal_update()
    _inseln_(bm)
    bm.to_mesh(me)
    bm.free()
    for m in mats:
        me.materials.append(m)
    o = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(o)
    return o


def _inseln_(bm):
    import werk
    werk._inseln(bm)


def setze(o, m=None):
    """Rechnet Modifier aus und stellt das Teil an seinen Platz. m: Lage in Cockpit-Achsen"""
    anwenden(o)
    o.data.transform(W4 @ m if m else W4)
    return o


def kiste(name, w, h, d, x, y, z_, mat, fein, rx=0.0, ry=0.0, rz=0.0, r=0.008, seg=2):
    """Kit.box(): gefaster Quader, gedreht erst um z, dann x, dann y"""
    r = min(r, w / 2.1, h / 2.1, d / 2.1)
    return setze(quader(name, (-w / 2, w / 2), (-h / 2, h / 2), (-d / 2, d / 2), mat, r, 4 if fein else seg), T4((x, y, z_)) @ RY(ry) @ RX(rx) @ RZ(rz))


def viertel(o, r, immer=False):
    """Große Ringe in Viertel teilen, sonst ist der abgerollte Mantel länger als die Karte"""
    if r < 0.2 and not immer:
        return o
    anwenden(o)
    bm = bmesh.new()
    bm.from_mesh(o.data)
    l = bm.faces.layers.int['insel']
    for f in bm.faces:
        c = f.calc_center_median()
        f[l] = f[l] * 4 + int((math.atan2(c.y, c.x) % TAU) / (TAU / 4))
    bm.to_mesh(o.data)
    bm.free()
    return o


def dreh(name, profil, seg, mat, m, fein, fase=0.004, unten=None, oben=None, feinseg=None):
    """lathe(): Drehteil um die y-Achse mit gebrochenen Kanten"""
    o = drehteil(name, profil, (feinseg or max(48, seg * 2)) if fein else seg, mat, unten=unten, oben=oben)
    if fase:
        fasen(o, fase, 3 if fein else 1, 25)
    return setze(viertel(o, max(p[0] for p in profil)), m @ AUFRECHT)


def reif(name, r, dick, mat, m, fein, seg=40, rund_=12, viertel_=False):
    """ring(): Wulst in der xy-Ebene. viertel_: auch kleine Ringe in vier Stücken abwickeln"""
    n = 20 if fein else rund_
    return setze(viertel(drehteil(name, [(r + dick * math.cos(TAU * (i + 0.5) / n), dick * math.sin(TAU * (i + 0.5) / n)) for i in range(n)], max(72, seg) if fein else seg, mat, geschlossen=True), r, viertel_), m)


def stange(name, p, q, r, mat, fein, seg=10, kappe=True):
    """capsule() zwischen zwei Punkten"""
    n, z_ = (7, 28) if fein else (3, seg)
    p, q = Vector(p), Vector(q)
    l = (q - p).length
    prof = [(r * math.sin(math.pi / 2 * (i + 0.4) / n), -r * math.cos(math.pi / 2 * (i + 0.4) / n)) for i in range(n)] + [(r, 0), (r, l)] + [(r * math.cos(math.pi / 2 * (i + 0.6) / n), l + r * math.sin(math.pi / 2 * (i + 0.6) / n)) for i in range(n)]
    o = drehteil(name, prof if kappe else [(r, 0), (r, l)], z_, mat, unten=mat, oben=mat)
    return setze(o, T4(p) @ (q - p).to_track_quat('Z', 'Y').to_matrix().to_4x4())


def bogen(punkte, n):
    """Kurve wie CatmullRomCurve3 'centripetal' durch die Punkte"""
    P = [Vector(p) for p in punkte]
    P = [P[0] * 2 - P[1], *P, P[-1] * 2 - P[-2]]
    aus = []
    for i in range(1, len(P) - 2):
        p0, p1, p2, p3 = P[i - 1:i + 3]
        t = [0.0]
        for a, b in ((p0, p1), (p1, p2), (p2, p3)):
            t.append(t[-1] + max((b - a).length ** 0.5, 1e-6))
        for k in range(n + (i == len(P) - 3)):
            u = t[1] + (t[2] - t[1]) * k / n
            a1, a2, a3 = ((t[j + 1] - u) / (t[j + 1] - t[j]) * q + (u - t[j]) / (t[j + 1] - t[j]) * w for j, q, w in ((0, p0, p1), (1, p1, p2), (2, p2, p3)))
            b1, b2 = (t[2] - u) / (t[2] - t[0]) * a1 + (u - t[0]) / (t[2] - t[0]) * a2, (t[3] - u) / (t[3] - t[1]) * a2 + (u - t[1]) / (t[3] - t[1]) * a3
            aus.append((t[2] - u) / (t[2] - t[1]) * b1 + (u - t[1]) / (t[2] - t[1]) * b2)
    return aus


def leitung_(name, punkte, r, mat, muffe, fein, seg=10):
    """tube(): Rohr mit weichem Bogen, an jedem Stützpunkt eine Muffe"""
    P = bogen(punkte, 16 if fein else 6)
    o = [rohr(name, [W4 @ p for p in P], r, mat, 32 if fein else seg)]
    q = [Vector(p) for p in punkte]
    for i, p in enumerate(q):
        t = (q[min(len(q) - 1, i + 1)] - q[max(0, i - 1)]).normalized()
        o.append(setze(fasen(drehteil('muffe', [(r * 1.4, -r * 0.8), (r * 1.4, r * 0.8)], 40 if fein else 14, muffe, unten=muffe, oben=muffe), 0.002, 3 if fein else 1), T4(p) @ t.to_track_quat('Z', 'Y').to_matrix().to_4x4()))
    return o


# ---------- Flächen, Tafeln, Rahmen ----------
def einzug(p, d):
    """Vieleck ringsum um d nach innen, Ecken bleiben Ecken"""
    aus, n = [], len(p)
    for i, (x, y) in enumerate(p):
        (ax, ay), (bx, by) = p[i - 1], p[(i + 1) % n]
        la, lb = math.hypot(ax - x, ay - y), math.hypot(bx - x, by - y)
        ux, uy, vx, vy = (ax - x) / la, (ay - y) / la, (bx - x) / lb, (by - y) / lb
        s = ux * vy - uy * vx
        if abs(s) < 1e-4:
            aus.append((x + uy * d, y - ux * d))
        else:
            aus.append((x + (ux + vx) * d / abs(s), y + (uy + vy) * d / abs(s)))
    return aus


def ecken(p, r, n):
    """Ecken abrunden wie corner() in kit.js, je Ecke n + 1 Punkte. Liefert [(x, y, Nummer der Seite danach)]"""
    aus, k = [], len(p)
    for i, (x, y) in enumerate(p):
        (ax, ay), (bx, by) = p[i - 1], p[(i + 1) % k]
        la, lb = math.hypot(ax - x, ay - y), math.hypot(bx - x, by - y)
        q = min(r, la / 2.2, lb / 2.2)
        s, e = (x + (ax - x) / la * q, y + (ay - y) / la * q), (x + (bx - x) / lb * q, y + (by - y) / lb * q)
        for j in range(n + 1):
            t = j / n
            aus.append((s[0] * (1 - t) ** 2 + 2 * x * t * (1 - t) + e[0] * t * t, s[1] * (1 - t) ** 2 + 2 * y * t * (1 - t) + e[1] * t * t, i if j < n / 2 else i + 1))
    return aus


rechteck = lambda x, y, w, h: [(x - w / 2, y - h / 2), (x + w / 2, y - h / 2), (x + w / 2, y + h / 2), (x - w / 2, y + h / 2)]


def schlitze_(x, y, w, h, n):
    """slots() aus kit.js: [x, y, Breite, Höhe, Eckenradius]"""
    return [(x, y + (i - (n - 1) / 2) * (h / n), w, h / n * 0.45, h / n * 0.2) for i in range(n)]


def platte(name, umriss, oben, unten, mat, fein, fase=0.004, r=0.02, loecher=(), grund=None):
    """Tafel in der xy-Ebene von unten bis oben, obere Kante gefast, unten offen. Löcher gibt es nur im feinen Netz, mit dunklem Grund."""
    bm, mats, n = bmesh.new(), [mat], 5 if fein else 1
    teil = bm.faces.layers.int.new('abschnitt')
    fase = min(fase, (oben - unten) / 2.1)
    p = ecken(umriss, r, n)
    stufen = [(0, unten), (0, oben - fase)] + ([(fase * (1 - math.cos(w)), oben - fase + fase * math.sin(w)) for w in (math.pi / 8, math.pi / 4, 3 * math.pi / 8)] if fein else []) + [(fase, oben)]
    xy = [(a, b) for a, b, _ in p]
    ringe = [[bm.verts.new((a, b, h)) for a, b in (einzug(xy, e) if e else xy)] for e, h in stufen]
    z_ = len(xy)
    for i, (a, b) in enumerate(zip(ringe, ringe[1:])):
        for k in range(z_):
            j = (k + 1) % z_
            f = bm.faces.new((a[k], a[j], b[j], b[k]))
            f[teil] = 2 + p[k][2] % len(umriss) if i == 0 else 1
    rand = [bm.edges.get((ringe[-1][k], ringe[-1][(k + 1) % z_])) for k in range(z_)]
    if fein and loecher:
        mats.append(grund or stoff(SCHWARZ, 'lack'))
        tief = max(unten + 0.0028, oben - 0.011)
        for x, y, w, h, q in loecher:
            l = ecken(rechteck(x, y, w, h), q, 5)
            lxy = [(a, b) for a, b, _ in l]
            stu = [(-0.0015, oben), (-0.0005, oben - 0.0004), (0, oben - 0.0015), (0, tief)]
            lr = [[bm.verts.new((a, b, hh)) for a, b in (einzug(lxy, e) if e else lxy)] for e, hh in stu]
            for a, b in zip(lr, lr[1:]):
                for k in range(len(lxy)):
                    j = (k + 1) % len(lxy)
                    bm.faces.new((a[k], a[j], b[j], b[k]))
            f = bm.faces.new(lr[-1])
            f.material_index = 1
            rand += [bm.edges.get((lr[0][k], lr[0][(k + 1) % len(lxy)])) for k in range(len(lxy))]
        neu = bmesh.ops.triangle_fill(bm, use_beauty=True, use_dissolve=False, edges=rand, normal=(0, 0, 1))['geom']
        for f in neu:
            if isinstance(f, bmesh.types.BMFace):
                f[teil] = 1
                f.normal_update()
                if f.normal.z < 0:
                    f.normal_flip()
    else:
        f = bm.faces.new(ringe[-1])
        f[teil] = 1
        if z_ > 4:
            bmesh.ops.triangulate(bm, faces=[f])
    return netz(name, bm, mats)


def bilderrahmen(name, w, h, rand, unten, oben, mat, fein, m, r=0.012, ri=0.004, fase=0.004):
    """bezel(): umlaufender Rahmen mit Fenster, innen und außen gefast"""
    bm, n = bmesh.new(), 5 if fein else 2
    teil = bm.faces.layers.int.new('abschnitt')
    a, b = ecken(rechteck(0, 0, w + 2 * rand, h + 2 * rand), r, n), ecken(rechteck(0, 0, w, h), ri, n)
    axy, bxy = [(x, y) for x, y, _ in a], [(x, y) for x, y, _ in b]
    bog = (math.pi / 6, math.pi / 3) if fein else ()
    prof = [(axy, 0, unten), (axy, 0, oben - fase)] + [(axy, fase * (1 - math.cos(t)), oben - fase + fase * math.sin(t)) for t in bog] + [(axy, fase, oben), (bxy, -fase, oben)] + [(bxy, -fase * (1 - math.cos(t)), oben - fase + fase * math.sin(t)) for t in reversed(bog)] + [(bxy, 0, oben - fase), (bxy, 0, unten)]
    ringe = [[bm.verts.new((x, y, hh)) for x, y in (einzug(p, e) if e else p)] for p, e, hh in prof]
    z_, l = len(axy), len(ringe) - 1
    for i in range(l):
        for k in range(z_):
            j = (k + 1) % z_
            q = bm.faces.new((ringe[i][k], ringe[i][j], ringe[i + 1][j], ringe[i + 1][k]))
            q[teil] = a[k][2] % 4 + (10 if i == 0 else 20 if i == l - 1 else 1 if i <= l / 2 else 1)
            if 0 < i < l - 1:
                q[teil] = 1
    return setze(netz(name, bm, [mat]), m)


class Feld:
    """Wandfläche aus Ecken gegen den Uhrzeigersinn, vom Innenraum gesehen: x entlang der Unterkante, z in den Raum (Kit.face)"""

    def __init__(self, *p):
        self.p = [Vector(q) for q in p]
        a, b, d = self.p[0], self.p[1], self.p[-1]
        x = (b - a).normalized()
        z_ = x.cross(d - a).normalized()
        y = z_.cross(x)
        o = sum(self.p, Vector()) / len(self.p)
        if len(p) == 3:  # Dreiecke stehen in der Vorlage mit doppelter letzter Ecke
            o = (sum(self.p, Vector()) + self.p[-1]) / 4
        self.m = T4(o) @ Matrix((x, y, z_)).transposed().to_4x4()
        inv = self.m.inverted()
        self.q = [inv @ v for v in self.p]
        self.xy = [(v.x, v.y) for v in self.q]
        self.hoch = max(0.0, *[v.z for v in self.q])
        self.flach = max(abs(v.z) for v in self.q) < 1e-4

    def z(self, x, y):
        """Höhe der verwundenen Fläche über ihrer mittleren Ebene"""
        if self.flach:
            return 0.0
        a, b, c, d = self.q
        u = v = 0.5
        for _ in range(12):
            px = (a.x * (1 - u) + b.x * u) * (1 - v) + (d.x * (1 - u) + c.x * u) * v - x
            py = (a.y * (1 - u) + b.y * u) * (1 - v) + (d.y * (1 - u) + c.y * u) * v - y
            ux, uy = (b.x - a.x) * (1 - v) + (c.x - d.x) * v, (b.y - a.y) * (1 - v) + (c.y - d.y) * v
            vx, vy = (d.x - a.x) * (1 - u) + (c.x - b.x) * u, (d.y - a.y) * (1 - u) + (c.y - b.y) * u
            t = ux * vy - uy * vx
            u, v = u - (px * vy - py * vx) / t, v - (ux * py - uy * px) / t
        u, v = min(1.0, max(0.0, u)), min(1.0, max(0.0, v))
        return (a.z * (1 - u) + b.z * u) * (1 - v) + (d.z * (1 - u) + c.z * u) * v

    def lege(self, o, m=None):
        """Flach gebautes Stück an die Wand legen, es folgt ihrer Verwindung"""
        anwenden(o)
        if m:
            o.data.transform(m)
        if not self.flach:
            for v in o.data.vertices:
                v.co.z += self.z(v.co.x, v.co.y)
        o.data.transform(W4 @ self.m)
        return o


def drin(p, x, y):
    n = len(p)
    return all((p[(i + 1) % n][0] - p[i][0]) * (y - p[i][1]) - (p[(i + 1) % n][1] - p[i][1]) * (x - p[i][0]) >= 0 for i in range(n))


def schnittmenge(p, q):
    """p auf das konvexe Vieleck q beschnitten, beide gegen den Uhrzeigersinn"""
    n = len(q)
    for i in range(n):
        (ax, ay), (bx, by) = q[i], q[(i + 1) % n]
        s = lambda v: (bx - ax) * (v[1] - ay) - (by - ay) * (v[0] - ax)
        neu = []
        for k, v in enumerate(p):
            w = p[k - 1]
            a, b = s(w), s(v)
            if (a >= 0) != (b >= 0):
                t = a / (a - b)
                neu.append((w[0] + (v[0] - w[0]) * t, w[1] + (v[1] - w[1]) * t))
            if b >= 0:
                neu.append(v)
        p = neu
        if len(p) < 3:
            return []
    aus = []
    for v in p:
        if not aus or math.hypot(v[0] - aus[-1][0], v[1] - aus[-1][1]) > 2e-3:
            aus.append(v)
    if len(aus) > 1 and math.hypot(aus[0][0] - aus[-1][0], aus[0][1] - aus[-1][1]) <= 2e-3:
        aus.pop()
    return aus if len(aus) > 2 else []


inhalt = lambda p: sum(p[i - 1][0] * p[i][1] - p[i][0] * p[i - 1][1] for i in range(len(p))) / 2
# Tafelteilung aus js/ego/textures.js (panel): [x, y von oben, Breite, Höhe] auf einem Meter
TAFELN = [(0, 0, 0.5, 0.375), (0.5, 0, 0.5, 0.25), (0.5, 0.25, 0.5, 0.375), (0, 0.375, 0.5, 0.625), (0.5, 0.625, 0.5, 0.375)]


def tafelung(feld, mass=1.0):
    """Zuschnitt der Tafeln auf einer Wand. Die Vorlage legt das Muster nach der Hauptrichtung der Fläche in Metern aus."""
    n = feld.m.to_3x3().col[2]
    k = max(range(3), key=lambda i: (abs(n[i]), i))
    a, b = {0: (2, 1), 1: (0, 2), 2: (0, 1)}[k]
    o, inv = feld.m.translation, feld.m.inverted()

    def ort(u, v):
        p = Vector((0, 0, 0))
        p[a], p[b] = u / mass, v / mass
        p[k] = o[k] - ((p[a] - o[a]) * n[a] + (p[b] - o[b]) * n[b]) / n[k]
        q = inv @ p
        return q.x, q.y
    us, vs = [p[a] * mass for p in feld.p], [p[b] * mass for p in feld.p]
    for i in range(math.floor(min(us)), math.ceil(max(us))):
        for j in range(math.floor(min(vs)), math.ceil(max(vs))):
            for x, y, w, h in TAFELN:
                q = [ort(i + x + p, j + 1 - y - r) for p, r in ((0, h), (w, h), (w, 0), (0, 0))]
                q = q if inhalt(q) > 0 else q[::-1]
                p = schnittmenge(q, feld.xy)
                if p and inhalt(p) > 4e-4:
                    yield p, q


def niete(mat, fein, r=0.0062, seg=8):
    """Halbrunder Nietkopf auf der xy-Ebene"""
    n = 6 if fein else 2
    o = drehteil('niete', [(r * math.cos(math.pi / 2 * i / n), r * math.sin(math.pi / 2 * i / n)) for i in range(n)], 24 if fein else seg, mat, oben=mat)
    return anwenden(o)


def wand(name, mat, ecken_, fein, loch=None, mass=1.0, saat=1):
    """Wand aus einzelnen Tafeln mit Fugen, Nieten und abgestoßenen Kanten. Grob ist sie eine Fläche.
    loch: so weit innen liegt eine Tafel darüber, dort bleibt die Wand offen."""
    f = Feld(*ecken_)
    if not fein:
        bm, n = bmesh.new(), len(f.xy)
        aussen = [bm.verts.new((*p, 0)) for p in f.xy]
        if loch:
            innen = [bm.verts.new((*p, 0)) for p in einzug(f.xy, loch)]
            for i in range(n):
                j = (i + 1) % n
                bm.faces.new((aussen[i], aussen[j], innen[j], innen[i]))
        else:
            bm.faces.new(aussen)
        if not f.flach:
            bmesh.ops.subdivide_edges(bm, edges=bm.edges, cuts=2, use_grid_fill=True)
        return [f.lege(netz(name, bm, [mat]))]
    o, r = [platte('grund', f.xy, -0.0045, -0.006, stoff(mische('kohle', 'stahl1', 0.4), 'lack'), True, 0.0002, 0.0005)], random.Random(saat)
    kern, zu = einzug(f.xy, 0.012), einzug(f.xy, loch) if loch else None  # unter der aufgesetzten Tafel braucht es keine Nieten
    farbe = mat.name.split('|')[0]
    ST, BL = stoff(mal('stahl4', farbe), 'metall'), stoff(mal('fels4', farbe), 'metall')
    for p, q in tafelung(f, mass):
        o.append(platte(name, einzug(p, 0.0021) if inhalt(p) > 0 else p, 0.0, -0.0045, mat, True, 0.0012, 0.005))
        b, h = Vector(q[1]) - Vector(q[0]), Vector(q[3]) - Vector(q[0])
        rand_ = 0.0254 / mass
        for u, v in ((0, 0), (1, 0), (1, 1), (0, 1), (0.5, 0), (0.5, 1)):
            c = Vector(q[0]) + b * u + h * v + b.normalized() * rand_ * (1 - 2 * u) + h.normalized() * rand_ * (1 - 2 * v)
            if drin(kern, *c) and not (zu and drin(zu, *c)):
                n_ = niete(ST, True, 0.0072)
                n_.data.transform(T4((c.x, c.y, 0)))
                o.append(n_)
        for _ in range(3):  # abgestoßene Stellen an den Kanten
            i, t = r.randrange(len(p)), r.uniform(0.1, 0.9)
            a, c = Vector(p[i - 1]), Vector(p[i])
            if (c - a).length < 0.05:
                continue
            m, l, d = a.lerp(c, t), r.uniform(0.006, 0.015), (c - a).normalized()
            quer = Vector((-d.y, d.x))
            m += quer * 0.003
            if not drin(kern, m.x, m.y) or zu and drin(zu, m.x, m.y):
                continue
            z_ = 9
            um = [m + d * math.cos(TAU * k / z_) * l * r.uniform(0.7, 1.2) + quer * math.sin(TAU * k / z_) * r.uniform(0.0015, 0.0045) for k in range(z_)]
            o.append(platte('blank', [(v.x, v.y) for v in um], 0.0003, -0.0002, BL, True, 0.0001, 0.0005))
    return [f.lege(x) for x in o]


def tafel(name, mat, ecken_, fein, rand=0.055, dicke=0.014, schlitze=(), schrauben=True, grund=None):
    """cover(): aufgesetzte Tafel, ringsum eingerückt, mit Schlitzen und Schrauben in den Ecken"""
    f = Feld(*ecken_)
    in2, hub = einzug(f.xy, rand), f.hoch
    c = [sum(p[i] for p in in2) / len(in2) for i in (0, 1)]
    o = [platte(name, in2, hub + dicke - 0.002, hub - 0.002 - (0 if f.flach else 2 * hub), mat, fein, 0.004, 0.02, schlitze, grund)]
    if schrauben:
        for x, y in in2:
            l = math.hypot(c[0] - x, c[1] - y)
            k = 0.034 / l
            n = niete(stoff(STAHL_, 'metall'), fein)
            n.data.transform(T4((x + (c[0] - x) * k, y + (c[1] - y) * k, hub + dicke - 0.002)))
            o.append(n)
    for q in o:
        q.data.transform(W4 @ f.m)
    return o


def holm(name, a, b, w, d, mat, fein, nieten_=True, stoss=0.46):
    """bar(): Strebe von a nach b, Nieten auf der Innenseite. Fein besteht sie aus Stücken mit Stoßfugen."""
    a, b = Vector(a), Vector(b)
    l, z_ = (b - a).length, (b - a).normalized()
    y = -(a + b) / 2
    y = (y - z_ * y.dot(z_)).normalized()
    x = y.cross(z_)
    m = T4((a + b) / 2) @ Matrix((x, y, z_)).transposed().to_4x4()
    L = l + w * 0.7
    if fein and nieten_ and L > stoss * 1.3:
        n = round(L / stoss)
        o = [quader(name, (-w / 2, w / 2), (-d / 2, d / 2), (-L / 2 + L * i / n + (0.0008 if i else 0), -L / 2 + L * (i + 1) / n - (0.0008 if i < n - 1 else 0)), mat, 0.008 if n == 1 else 0.003, 4) for i in range(n)]
        o.append(quader('kern', (-w / 2 + 0.002, w / 2 - 0.002), (-d / 2 + 0.002, d / 2 - 0.002), (-L / 2 + 0.01, L / 2 - 0.01), stoff(SCHWARZ, 'lack'), 0.006, 3))
    else:
        o = [quader(name, (-w / 2, w / 2), (-d / 2, d / 2), (-L / 2, L / 2), mat, min(0.008, w / 2.1), 4 if fein else 2)]
    o = [setze(q, m) for q in o]
    s = 0.07
    while nieten_ and s < l - 0.04:
        for e in ((-1, 1) if w > 0.05 else (0,)):
            n = niete(stoff(STAHL_, 'metall'), fein)
            n.data.transform(W4 @ m @ T4((e * w * 0.3, d / 2, s - l / 2)) @ RX(-math.pi / 2))
            o.append(n)
        s += 0.23
    return o


def fassung(m, w, h, fein, tief=-0.006, breit=0.0025, r=0.003):
    """Rahmen um eine Meldelampe. Nur im feinen Netz, grob ist die Fläche glatt."""
    return [bilderrahmen('fassung', w, h, breit, tief - 0.001, tief + 0.0022, stoff(GLOCKE, 'metall'), True, m, r + breit, r, 0.0008), setze(platte('mulde', rechteck(0, 0, w + 0.002, h + 0.002), tief + 0.0003, tief - 0.001, stoff(SCHWARZ, 'kunststoff'), True, 0.0002, r), m)] if fein else []


# ---------- Der Raum drumherum, für die Verdeckung ----------
def raumschatten(*ohne):
    """Hülle und große Einbauten als einfache Quader, Zahlen wie HULL und BLOCKS in cockpit-scene.js. Vorn offen, dort sind Scheiben."""
    B_ = {'pult': (-0.66, -1.2, -1.72, 0.66, -0.36, -1.0), 'fach_l': (-1.38, -1.17, 0.1, -1.16, -0.67, 1.4), 'fach_r': (1.16, -1.17, 0.1, 1.38, -0.67, 1.4), 'seite_l': (-1.28, -1.19, -1.66, -0.78, -0.55, -1.3),
          'seite_r': (0.78, -1.19, -1.66, 1.28, -0.55, -1.3), 'decke': (-0.37, 0.94, -0.59, 0.37, 1.0, 0.03), 'sitz': (-0.26, -0.91, -0.2, 0.26, -0.81, 0.3), 'lehne': (-0.25, -0.84, 0.32, 0.25, 0, 0.42)}

    def baue():
        o = [setze(quader('schatten', (q[0], q[3]), (q[1], q[4]), (q[2], q[5]), stoff('fels1'))) for k, q in B_.items() if k not in ohne]
        for q in ((-1.47, -1.22, -1.9, -1.46, 1.06, 1.47), (1.46, -1.22, -1.9, 1.47, 1.06, 1.47), (-1.47, -1.22, -1.9, 1.47, -1.21, 1.47), (-1.47, 1.06, -0.7, 1.47, 1.07, 1.47), (-1.47, -1.22, 1.46, 1.47, 1.07, 1.47)):
            o.append(setze(quader('schatten', (q[0], q[3]), (q[1], q[4]), (q[2], q[5]), stoff('fels1'))))
        if 'luke' not in ohne:
            o.append(setze(drehteil('schatten', [(0.49, 1.38), (0.49, 1.449)], 32, stoff('fels1'), unten=stoff('fels1'), oben=stoff('fels1')), T4((0, -0.12, 0))))
        for q in o:
            q.hide_render = True
        return o
    return baue


def modell(id, bemerkung='', kaefig=0.009, strahl=0.022):
    """Bauteil mit der Dichte aus js/data/kabine.js"""
    t = Teil(id, bemerkung, STIL['masse'][id]['dichte'])
    t.kaefig, t.strahl, t.ao_min, t.flach_fein = kaefig, strahl, 0.3, True
    return t


# ---------- Polster, Handschuh, Hebel ----------
def polster(name, w, h, d, x, y, z_, mat, fein, rx=0.0, r=0.018, bauch=0.006, flach='z', naht=None):
    """Gestepptes Kissen: gewölbt, mit Nähten entlang der Kante. flach: Richtung der Dicke"""
    r = min(r, w / 2.1, h / 2.1, d / 2.1)
    o = quader(name, (-w / 2, w / 2), (-h / 2, h / 2), (-d / 2, d / 2), mat, r, 4 if fein else 3)
    anwenden(o)
    if fein:
        for _ in range(2):
            runden(o, 1)
            anwenden(o)
        dick = d if flach == 'z' else h
        for v in o.data.vertices:
            u, t = v.co.x / (w / 2), (v.co.y / (h / 2) if flach == 'z' else v.co.z / (d / 2))
            k = max(0, 1 - u ** 4) * max(0, 1 - t ** 4)
            q = v.co.z if flach == 'z' else v.co.y
            if abs(q) > dick * 0.25:
                e = math.copysign(k * bauch + noise.noise((v.co + Vector((x, y, z_))) * 28) * 0.0011, q)
                if flach == 'z':
                    v.co.z += e
                else:
                    v.co.y += e
    m = T4((x, y, z_)) @ RX(rx)
    aus = [setze(o, m)]
    if fein and naht:
        n = 0.0055
        for sx in (-1, 1):
            a = sx * (w / 2 - 0.016)
            lang, hoch = (h if flach == 'z' else d) / 2 - 0.016, (d if flach == 'z' else h) / 2 + 0.0008
            zahl = max(4, round(lang * 2 / 0.012))
            for i in range(zahl):  # einzelne Stiche
                q = -lang + 2 * lang * (i + 0.5) / zahl
                lage = m @ (T4((a, q, hoch)) if flach == 'z' else T4((a, hoch, q)) @ RX(-math.pi / 2))
                aus.append(setze(quader('stich', (-0.0009, 0.0009), (-n / 2, n / 2), (-0.0012, 0.0009), naht, 0.0005, 2), lage))
    return aus


def finger_(P, r, mat, fein):
    """Zwei Glieder als ein Schlauch mit Knick, Kuppe rund"""
    Q = bogen(P, 6 if fein else 2)
    n = len(Q)
    ringe = []
    a = (Q[0] - Q[1]).normalized()
    b = (Q[-1] - Q[-2]).normalized()
    k = 6 if fein else 2
    for i in range(k):
        w = math.pi / 2 * (i + 0.4) / k
        ringe.append((Q[0] + a * r[0] * math.cos(w), r[0] * math.sin(w), r[0] * math.sin(w)))
    for i, q in enumerate(Q):
        t = i / (n - 1)
        R = r[0] + (r[1] - r[0]) * t
        ringe.append((q, R, R))
    for i in reversed(range(k)):
        w = math.pi / 2 * (i + 0.4) / k
        ringe.append((Q[-1] + b * r[1] * math.cos(w), r[1] * math.sin(w), r[1] * math.sin(w)))
    return setze(glied('finger', ringe, mat, 24 if fein else 9, quer=(1, 0, 0)))


def handschuh(m, s, fein, was):
    """hand() aus buildDash(): Handfläche, vier Finger um den Griff, Daumen, Ärmel und oranger Bund. s: 1 rechts, -1 links. was: welches Stück"""
    GU, AN, OR, NA = stoff('fels1', 'gummi'), stoff(ANZUG_, 'stoff'), stoff(ROT, 'stoff'), stoff(mische(ANZUG_, 'fels2', 0.35), 'stoff')
    v = lambda *p: Vector(p)
    if was == 'bund':
        return [reif('bund', 0.05, 0.01, OR, m @ T4((0, -0.008, 0.05)), fein, 32)]
    if was == 'aermel':
        return aermel(m, s, fein, AN, NA)
    palm = glied('ballen', verlauf([(v(0, 0.001, 0.058), 0.026, 0.021), (v(0, 0.001, 0.035), 0.037, 0.029), (v(0, 0, 0.005), 0.0455, 0.0325), (v(0, 0.001, -0.022), 0.0455, 0.028), (v(0, 0.002, -0.043), 0.041, 0.018), (v(0, 0.002, -0.0535), 0.03, 0.009)], fein), GU, 40 if fein else 16, e=2.3)
    o = [setze(palm, m)]
    for i in range(4):
        x = (i - 1.5) * 0.023
        lang = (0.0, 0.003, 0.0015, -0.003)[i if s > 0 else 3 - i]
        f = finger_([v(x, 0.006, -0.036), v(x, 0.0015, -0.0615 - lang), v(x, -0.0135, -0.0715 - lang), v(x * 0.97, -0.027, -0.0705 - lang)], (0.0128, 0.0115), GU, fein)
        f.data.transform(W4 @ m @ ZURUECK)
        o.append(f)
        if fein:  # Falten über dem Gelenk
            for q, w in ((-0.0585, 0.35), (-0.0635, 0.75)):
                o.append(reif('falte', 0.0119, 0.0011, GU, m @ T4((x, 0.0005 if q > -0.06 else -0.003, q - lang)) @ RX(-w), True, 24))
    d = finger_([v(-s * 0.034, 0.0, 0.006), v(-s * 0.043, -0.008, -0.012), v(-s * 0.0505, -0.0195, -0.0305)], (0.0145, 0.0118), GU, fein)
    d.data.transform(W4 @ m @ ZURUECK)
    o.append(d)
    return o


def aermel(m, s, fein, stoff_, naht):
    """Kegel um die Achse a, mit Falten und zwei Quernähten"""
    a, c = Vector((s * 0.12, 0.149, 0.982)).normalized(), Vector((s * 0.02, -0.022, 0.2))
    pr = [(-0.17, 0.0605), (-0.163, 0.0615), (-0.05, 0.0572), (0.06, 0.0525), (0.163, 0.0465), (0.17, 0.0455)]
    ae = glied('aermel', verlauf([(c + a * h, r, r) for h, r in pr], fein, 14), stoff_, 96 if fein else 20)
    if fein:
        falten(ae, 0.0075, 24, 3 + s, 1.0, lambda p: max(0.0, 1 - (abs((p - c).dot(a)) / 0.163) ** 4))
    o = [setze(ae, m)]
    if fein:
        for h, r in ((-0.075, 0.0592), (0.05, 0.0538)):
            o.append(setze(drehteil('naht', [(r + 0.0012 * math.cos(TAU * k / 8), 0.0016 * math.sin(TAU * k / 8)) for k in range(8)], 72, naht, geschlossen=True), m @ T4(c + a * h) @ a.to_track_quat('Z', 'Y').to_matrix().to_4x4()))
    return o


def hebel(id, x, s, mehr=None):
    """pivot() aus buildDash(): Stange auf runder Scheibe, Quergriff, Handschuh. Das ganze Teil schwenkt um den Fuß der Stange."""
    T = modell(id, 'Hebel und Handschuh sind eigene Knoten, der Handschuh hängt am Hebel. Drehpunkt ist der Fuß der Stange', 0.008, 0.02)
    P = T4((x, -0.645, -0.6))
    ST, GR = stoff(STAHL_, 'metall'), stoff(ROT, 'gummi')

    def stiel(fein):
        o = [dreh('stiel', [(0.022, -0.004), (0.022, 0.004), (0.012, 0.012), (0.009, 0.12)], 24, ST, P, fein, 0.003, unten=ST, oben=ST)]
        if fein:
            o += [dreh('rille', [(0.0112, h), (0.0112, h + 0.003)], 40, stoff(GLOCKE, 'metall'), P, True, 0.0008) for h in (0.03, 0.038, 0.046)]
        return o

    def griff(fein):
        m = P @ T4((0, 0.135, 0))
        o = [kiste('griff', 0.075, 0.034, 0.034, x, -0.51, -0.6, GR, fein, r=0.012, seg=3)]
        if fein:  # Griffrillen und Endkappen
            for q in (-0.0285, 0.0285):
                o.append(kiste('kappe', 0.004, 0.0352, 0.0352, x + q, -0.51, -0.6, stoff('fels1', 'gummi'), True, r=0.0122))
            for i in range(7):
                o.append(kiste('rille', 0.0022, 0.0347, 0.0347, x + (i - 3) * 0.0062, -0.51, -0.6, stoff(BODENROT, 'gummi'), True, r=0.012))
        return o
    if mehr:
        T.stueck('platte', mehr)
    T.stueck('stiel', stiel, id + '_hebel', W4 @ P @ ZURUECK)
    T.stueck('griff', griff, id + '_hebel', W4 @ P @ ZURUECK)
    for was in ('hand', 'aermel', 'bund'):
        T.stueck(was, lambda fein, was=was: handschuh(P @ T4((0, 0.159, 0)), s, fein, was), id + '_hand', W4 @ P @ ZURUECK)
    T.eltern = {id + '_hand': id + '_hebel'}
    T.gruppen = {id: 0, id + '_hebel': 0, id + '_hand': 0}
    T.fertig()
