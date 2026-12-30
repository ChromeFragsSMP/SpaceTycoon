"""Werkzeugkasten für die Besatzung: weiche Körper, Köpfe nach dem Porträt, Skelett, Bewegungen.
Eine Figur schaut nach vorn (-Y), steht auf z = 0, rechts von ihr ist -X. Punkte hier: (seitlich, nach vorn, hoch) in Metern.
Alle Knochen zeigen in Ruhe nach oben. So hat jedes Gelenk im .glb die Drehung 0, und eine Drehung um X schwingt ein hängendes Glied:
negativ nach vorn, positiv nach hinten. Bewegungen nennen Winkel gegen die Senkrechte, positiv nach vorn, wie js/render/people.js."""
from muster import *
from mathutils import noise

V = lambda x, vor, h: Vector((x, -vor, h))
glatt = lambda t: max(0.0, min(1.0, t)) ** 2 * (3 - 2 * max(0.0, min(1.0, t)))
lerp = lambda a, b, t: a + (b - a) * t


# ---------- Weiche Körper ----------
def glied(name, ringe, mat, seg=16, quer=(1, 0, 0), deckel=True, e=2.0, bogen=None, schnitte=()):
    """Schlauch durch Ringe (Mitte, halbe Breite, halbe Tiefe[, Werkstoff ab hier]). e: 2 rund, größer kantiger. quer: Richtung der Breite.
    bogen: (von, bis) in Grad ab hinten, für offene Schalen. schnitte: Ringe, an denen die Karte getrennt wird"""
    bm, mats, akt, n = bmesh.new(), [], mat, len(ringe)
    teil = bm.faces.layers.int.new('abschnitt')
    M, Q, reihe_ = [r[0] for r in ringe], Vector(quer), []
    zahl = seg if bogen is None else seg + 1
    for i, r in enumerate(ringe):
        a, b = M[max(0, i - 1)], M[min(n - 1, i + 1)]
        t = (b - a).normalized() if (b - a).length > 1e-7 else Vector((0, 0, 1))
        u = (Q - t * Q.dot(t)).normalized()
        v = t.cross(u)
        zeile = []
        for k in range(zahl):
            w = TAU * k / seg if bogen is None else math.radians(lerp(bogen[0], bogen[1], k / seg))
            c, s = math.cos(w), math.sin(w)
            f = (abs(c) ** e + abs(s) ** e) ** (-1 / e)
            zeile.append(bm.verts.new(r[0] + (u * s * r[1] + v * c * r[2]) * f))
        reihe_.append(zeile)
    for i in range(n - 1):
        akt = ringe[i][3] if len(ringe[i]) > 3 else akt
        if akt not in mats:
            mats.append(akt)
        steil = abs(ringe[i][1] - ringe[i + 1][1]) + abs(ringe[i][2] - ringe[i + 1][2]) > 2.2 * (M[i + 1] - M[i]).length
        for k in range(seg):
            j = (k + 1) % zahl
            q = bm.faces.new((reihe_[i][k], reihe_[i][j], reihe_[i + 1][j], reihe_[i + 1][k]))
            q.material_index = mats.index(akt)
            q[teil] = 1 if steil and i < n / 2 else 3 if steil else 4 + sum(i >= s for s in schnitte)
    if deckel and bogen is None:
        for zeile, nr in ((reihe_[0], 1), (reihe_[-1], 3)):
            m = mats[0] if nr == 1 else akt
            for i in range(seg // 2 - 1):
                q = bm.faces.new((zeile[i], zeile[i + 1], zeile[seg - 2 - i], zeile[seg - 1 - i]))
                q.material_index, q[teil] = mats.index(m), nr
    return werk_objekt(name, bm, mats)


def rund(p0, p1, r0, r1, fein, flach=1.0, zwischen=3, n=None):
    """Ringe einer Kapsel von p0 nach p1 mit halbrunden Enden"""
    n = n or (8 if fein else 3)
    t, aus = (p1 - p0).normalized(), []
    for i in range(n):
        w = math.pi / 2 * (i + 0.35) / n
        aus.append((p0 - t * r0 * math.cos(w), r0 * math.sin(w), r0 * math.sin(w) * flach))
    k = zwischen * (8 if fein else 1)
    aus += [(p0.lerp(p1, i / k), lerp(r0, r1, i / k), lerp(r0, r1, i / k) * flach) for i in range(k + 1)]
    for i in reversed(range(n)):
        w = math.pi / 2 * (i + 0.35) / n
        aus.append((p1 + t * r1 * math.cos(w), r1 * math.sin(w), r1 * math.sin(w) * flach))
    return aus


def verlauf(stuetzen, fein, teilung=6):
    """Zwischenringe: glatte Kurve durch wenige Ringe (Mitte, Breite, Tiefe). Grob nur die Stützen selbst"""
    if not fein:
        return stuetzen
    aus, n = [], len(stuetzen)
    zahl = [[*r[0], r[1], r[2]] for r in stuetzen]
    for i in range(n - 1):
        a, b, c, d = (zahl[max(0, min(n - 1, i + k))] for k in (-1, 0, 1, 2))
        for k in range(teilung):
            t = k / teilung
            w = [0.5 * (2 * q + (r - p) * t + (2 * p - 5 * q + 4 * r - s) * t * t + (3 * q - p - 3 * r + s) * t ** 3) for p, q, r, s in zip(a, b, c, d)]
            aus.append((Vector(w[:3]), w[3], w[4], *(stuetzen[i][3:] if k == 0 else ())))
    return aus + [stuetzen[-1]]


def falten(o, tief, mass=9.0, seed=0, quer=2.6, wo=None):
    """Stofffalten im feinen Netz: Rauschen entlang der Normalen, in der Höhe gestaucht. wo(Punkt) -> Stärke"""
    anwenden(o)
    bm = bmesh.new()
    bm.from_mesh(o.data)
    bm.normal_update()
    neu = []
    for v in bm.verts:
        p = Vector((v.co.x, v.co.y, v.co.z * quer)) * mass + Vector((seed * 9.1, 0, 0))
        h = noise.noise(p + noise.noise_vector(p * 0.6) * 0.7) + 0.35 * noise.noise(p * 2.3)
        neu.append(v.co + v.normal * h * tief * (wo(v.co) if wo else 1))
    for v, c in zip(bm.verts, neu):
        v.co = c
    bm.to_mesh(o.data)
    bm.free()
    return o


def kasten(name, x, vor, h, mat, fase, fein, seg=2):
    return quader(name, x, sorted((-vor[0], -vor[1])), h, mat, fase, 4 if fein else seg)


def knopf(ort, r, hoch, mat, fein, richtung=(0, 1, 0), seg=12, rund_=0.3):
    """Runde Scheibe auf einer Fläche, zeigt in Richtung (seitlich, vorn, hoch)"""
    o = fasen(drehteil('knopf', [(r, 0), (r, hoch)], 32 if fein else seg, mat, oben=mat), hoch * rund_, 3 if fein else 1)
    anwenden(o)
    d = V(*richtung).normalized()
    o.data.transform(Matrix.Translation(V(*ort)) @ d.to_track_quat('Z', 'Y').to_matrix().to_4x4())
    return o


def ringband(ort, r, dick, mat, fein, achse=(0, 0, 1), breit=None, seg=20, flach=1.0):
    """Wulst um ein Glied"""
    n, b = 8 if fein else 4, breit or dick
    p = [(r + dick * math.cos(TAU * (i + 0.5) / n), b * math.sin(TAU * (i + 0.5) / n)) for i in range(n)]
    o = drehteil('ring', p, 64 if fein else seg, mat, geschlossen=True)
    o.data.transform(Matrix.Translation(V(*ort)) @ V(*achse).to_track_quat('Z', 'Y').to_matrix().to_4x4() @ Matrix.Diagonal((1, flach, 1, 1)))
    return o


# ---------- Kopf nach dem Porträt ----------
class Kopf:
    """Kopfform aus drawPortrait(): 44 x 44 Einheiten, dort Mitte (50, 46). s: halbe Breite in m, hoch: Streckung.
    Punkte im Porträt nennt punkt(px, py) und liefert die Stelle auf der Haut."""
    N = 2.5

    def __init__(self, mitte, s, hoch=1.0, tief=1.0):
        self.m, self.s, self.a, self.b, self.c, self.e = mitte, s, s, s * tief, s * hoch, s / 22

    def r(self, d):
        return (abs(d.x / self.a) ** self.N + abs(d.y / self.b) ** self.N + abs(d.z / self.c) ** self.N) ** (-1 / self.N)

    def punkt(self, px, py, vor=0.0):
        x, zz = (px - 50) * self.e, (46 - py) * self.c / 22
        rest = max(0.0, 1 - abs(x / self.a) ** self.N - abs(zz / self.c) ** self.N)
        return self.m + Vector((x, -self.b * rest ** (1 / self.N) - vor * self.e, zz))

    def schale(self, name, mat, fein, dicke=None, seg=24, ringe=14, nur=None):
        """Kopffläche, auf Wunsch mit Aufschlag dicke(az in Grad ab vorn, px, py) in Halbmessern. Was tief unter der Haut läge, entfällt"""
        n, m = (120, 80) if fein else (seg, ringe)
        bm, tl, off = bmesh.new(), None, {}
        teil = bm.faces.layers.int.new('abschnitt')
        netz = []
        for j in range(m + 1):
            p = math.pi * j / m
            zeile = []
            for i in range(n if 0 < j < m else 1):
                a = TAU * i / n
                d = Vector((math.sin(p) * math.sin(a), -math.sin(p) * math.cos(a), math.cos(p)))
                q = d * self.r(d)
                k = 0.0
                if dicke:
                    grad = math.degrees(math.atan2(d.x, -d.y)) if 0 < j < m else 0.0
                    k = dicke(grad, 50 + q.x / self.e, 46 - q.z / self.c * 22, d)
                v = bm.verts.new(self.m + q * (1 + k))
                off[v] = k
                zeile.append(v)
            netz.append(zeile if len(zeile) > 1 else zeile * n)
        for o_, u in zip(netz, netz[1:]):
            for i in range(n):
                j = (i + 1) % n
                e_ = list(dict.fromkeys((o_[i], o_[j], u[j], u[i])))
                if dicke and all(off[v] < -0.035 for v in e_):
                    continue
                f = bm.faces.new(e_)
                c = f.calc_center_median() - self.m
                k = max(range(3), key=lambda t: abs(c[t]))
                f[teil] = 1 + 2 * k + (c[k] > 0)
        bmesh.ops.delete(bm, geom=[v for v in bm.verts if not v.link_faces], context='VERTS')
        o = werk_objekt(name, bm, [mat])
        return o

    def tupfen(self, name, px, py, rx, ry, dick, mat, fein, tief=0.35, seg=12):
        """Kleiner gewölbter Körper auf der Haut, etwa ein Auge. Maße in Porträteinheiten"""
        n, k = (12, 40) if fein else (5, seg)
        p = [(math.sin(a), -math.cos(a)) for a in (lerp(1.5, math.pi * (1 - 0.5 / n), i / n) for i in range(n + 1))]  # unten offen, das steckt in der Haut
        o = drehteil(name, p, k, mat, oben=mat)
        o.data.transform(Matrix.Translation(self.punkt(px, py, dick * (1 - 2 * tief))) @ self.neigung(px, py) @ Matrix.Diagonal((rx * self.e, dick * self.e, ry * self.c / 22, 1)) @ Matrix.Rotation(math.pi / 2, 4, 'X'))
        return o

    def neigung(self, px, py):
        """Dreht -Y auf die Hautnormale"""
        p = self.punkt(px, py) - self.m
        g = Vector([math.copysign(abs(p[i] / q) ** (self.N - 1) / q, p[i]) for i, q in enumerate((self.a, self.b, self.c))]).normalized()
        return Vector((0, -1, 0)).rotation_difference(g).to_matrix().to_4x4()

    def linie(self, name, punkte, dick, mat, fein, vor=0.0, seg=6):
        """Rohr auf der Haut durch Porträtpunkte"""
        return rohr(name, [self.punkt(px, py, vor) for px, py in punkte], dick * self.e / 2, mat, 14 if fein else seg)


    # ---------- Aufsätze auf der Kopffläche ----------
    def auf(self, az, el, k=0.0):
        """Stelle in Blickrichtung (Grad ab vorn, Grad über der Mitte), k Meter über der Fläche"""
        a, h = math.radians(az), math.radians(el)
        d = Vector((math.sin(a) * math.cos(h), -math.cos(a) * math.cos(h), math.sin(h)))
        return self.m + d * (self.r(d) + k)

    def flicken(self, name, az, el, hoch, mat, fein, n=(20, 8), e=3.2, unter=0.02, mitte=(0, 0)):
        """Gewölbte Platte mit runden Ecken: halbe Breite und Höhe in Grad, hoch: Abstand von der Fläche"""
        N, M = (n[0] * 5, n[1] * 5) if fein else n
        bm = bmesh.new()

        def ecke(u, v):
            g = max(abs(u), abs(v))
            f = g / (abs(u) ** e + abs(v) ** e) ** (1 / e) if g else 0
            return bm.verts.new(self.auf(mitte[0] + u * f * az, mitte[1] + v * f * el, hoch if g < 0.999 else -unter))
        stufen = lambda k: [-1, *[-0.985 + 1.97 * i / k for i in range(k + 1)], 1]
        U, W = stufen(N), stufen(M)
        netz = [[ecke(u, v) for v in W] for u in U]
        for a, b in zip(netz, netz[1:]):
            for i in range(len(W) - 1):
                bm.faces.new((a[i], b[i], b[i + 1], a[i + 1]))
        return werk_objekt(name, bm, [mat])

    def rahmen(self, name, az, el, breit, von, bis, mat, fein, n=44, e=3.2, mitte=(0, 0)):
        """Wulst um eine solche Platte. breit in Grad, von und bis: Abstand von der Fläche in Metern"""
        N, bm, teil = n * 4 if fein else n, bmesh.new(), None
        teil = bm.faces.layers.int.new('abschnitt')
        q = [(0, von), (0, bis - 0.004), (0.12, bis), (0.88, bis), (1, bis - 0.004), (1, von)]
        ringe = []
        for i in range(N):
            w = TAU * (i + 0.5) / N
            c, s = math.cos(w), math.sin(w)
            f = (abs(c) ** e + abs(s) ** e) ** (-1 / e)
            ringe.append([bm.verts.new(self.auf(mitte[0] + c * f * (az + breit * a), mitte[1] + s * f * (el + breit * a), k)) for a, k in q])
        for i in range(N):
            a, b = ringe[i], ringe[(i + 1) % N]
            for j in range(len(q) - 1):
                bm.faces.new((a[j], b[j], b[j + 1], a[j + 1]))[teil] = 1 + i * 8 // N
        return werk_objekt(name, bm, [mat])

    def _grenze(self, az, limit):
        """Winkel vom Scheitel, bei dem die Haut in Richtung az die Porträthöhe limit(px) erreicht"""
        a = math.radians(az)
        for i in range(1, 400):
            t = math.pi * i / 400
            d = Vector((math.sin(t) * math.sin(a), -math.sin(t) * math.cos(a), math.cos(t)))
            q = d * self.r(d)
            if 46 - q.z / self.c * 22 >= limit(50 + q.x / self.e):
                return t
        return math.pi * 0.95

    def haar(self, name, vorn, hinten, dick, mat, fein, seg=30, reihen=7, straehnen=0.35):
        """Haare als eigene Schale vom Scheitel bis zum Haaransatz. vorn(px): Ansatz im Porträt, hinten(Grad): an Seite und Hinterkopf,
        dick(Richtung, Anteil bis zum Ansatz) in Porträteinheiten"""
        n, m = (144, 40) if fein else (seg, reihen)
        bm, netz = bmesh.new(), []
        teil = bm.faces.layers.int.new('abschnitt')
        rand = []
        for i in range(n):
            az = (360 * i / n + 180) % 360 - 180
            k = glatt((abs(az) - 62) / 22)
            rand.append(self._grenze(az, lambda px: lerp(vorn(px), hinten(abs(az)), k)))
        anteile = [*[0.97 * j / m for j in range(m + 1)], 1.0, 1.0]
        for j, t in enumerate(anteile):
            zeile = []
            for i in range(n if j else 1):
                a, th = TAU * i / n, rand[i] * t
                d = Vector((math.sin(th) * math.sin(a), -math.sin(th) * math.cos(a), math.cos(th)))
                k = dick(d, t) * (1 if j < m + 1 else 0.72 if j == m + 1 else 0)
                if fein and j and straehnen:
                    p = Vector((math.sin(a) * 9, math.cos(a) * 9, th * 1.1))
                    k += straehnen * math.sin(th) ** 0.5 * (noise.noise(p) + 0.6 * noise.noise(p * 2.4)) * (1 if j <= m + 1 else 0)
                zeile.append(bm.verts.new(self.m + d * (self.r(d) + k * self.e - (self.s * 0.06 if j == m + 2 else 0))))
            netz.append(zeile if j else zeile * n)
        for o_, u in zip(netz, netz[1:]):
            for i in range(n):
                q = (i + 1) % n
                f = bm.faces.new(list(dict.fromkeys((o_[i], u[i], u[q], o_[q]))))
                c = f.calc_center_median() - self.m
                f[teil] = 6 + 8 * i // n if o_ is netz[-2] else 1 if c.z > 0.62 * self.c else 2 + int((math.atan2(c.x, -c.y) / TAU + 0.625) * 4) % 4
        return werk_objekt(name, bm, [mat])

    def streifen(self, name, az, oben, unten, dick, mat, fein, seg=22, reihen=6, straehnen=0.3):
        """Fläche zwischen zwei Porträthöhen, etwa ein Bart. oben(px), unten(px), beide Ränder tauchen in die Haut"""
        n, m = (110, 30) if fein else (seg, reihen)
        bm, netz = bmesh.new(), []
        for i in range(n + 1):
            w = az * (2 * i / n - 1)
            a, A, B = math.radians(w), self._grenze(w, oben), self._grenze(w, unten)
            spalte = []
            for j in range(-1, m + 2):
                t = max(0, min(1, j / m))
                th = lerp(A, B, t)
                d = Vector((math.sin(th) * math.sin(a), -math.sin(th) * math.cos(a), math.cos(th)))
                k = dick * (0.55 + 0.45 * math.sin(math.pi * t)) * (glatt((1 - abs(w) / az) * 5) * 0.8 + 0.2)
                if fein:
                    k += straehnen * (noise.noise(Vector((w * 0.22, th * 3, 5))) + 0.5 * noise.noise(Vector((w * 0.5, th * 5, 9))))
                if j < 0 or j > m or i in (0, n):
                    k = -1.4
                spalte.append(bm.verts.new(self.m + d * (self.r(d) + k * self.e)))
            netz.append(spalte)
        for a, b in zip(netz, netz[1:]):
            for j in range(m + 2):
                bm.faces.new((a[j], a[j + 1], b[j + 1], b[j]))
        return werk_objekt(name, bm, [mat])



def kurve(*punkte):
    """Stückweise gerade Funktion durch (x, y)"""
    x, y = zip(*punkte)
    return lambda v: float(np.interp(v, x, y))


# ---------- Hände ----------
def hand(ort, s, mat, fein, k=1.0, dick=1.0):
    """Hängende Hand, Handfläche zum Körper, Finger leicht gekrümmt. s: 1 links, -1 rechts. Ort: Handgelenk"""
    x, v, h = ort
    P = lambda a, b, c: V(x - s * a * k, v + b * k, h - c * k)
    F, seg = lambda *q: glied('finger', rund(*q, fein, zwischen=1, n=8 if fein else 2), mat, 20 if fein else 8), 32 if fein else 12
    o = [runden(glied('handflaeche', verlauf([(P(0, 0, -0.01), 0.026 * k, 0.022 * k), (P(0, 0, 0.012), 0.03 * k, 0.025 * k * dick), (P(0.002, 0.002, 0.045), 0.043 * k, 0.024 * k * dick), (P(0.006, 0.002, 0.075), 0.044 * k, 0.022 * k * dick), (P(0.009, 0, 0.09), 0.036 * k, 0.016 * k * dick)], fein), mat, seg, quer=(0, -1, 0), e=2.4), 0)]
    r = 0.0108 * k * (0.6 + 0.4 * dick)
    for i, lang in enumerate((0.05, 0.057, 0.053, 0.042)):
        b = 0.0335 - i * 0.0215
        a, m, e = P(0.008, b, 0.078), P(0.016, b * 1.04, 0.082 + lang * 0.55), P(0.036, b * 1.02, 0.08 + lang)
        o += [F(a, m, r * 1.06, r), F(m, e, r, r * 0.86)]
    a, m, e = P(0.004, 0.032, 0.026), P(0.014, 0.058, 0.052), P(0.026, 0.063, 0.08)
    return o + [F(a, m, r * 1.35, r * 1.18), F(m, e, r * 1.18, r * 0.95)]


# ---------- Skelett und Bewegung ----------
class Figur(Teil):
    """Teil mit Skelett. Jedes Stück bekommt einen Knochen oder eine Funktion Punkt -> {Knochen: Anteil}"""

    def __init__(self, id, bemerkung, dichte, knochen):
        super().__init__(id, bemerkung, dichte)
        self.knochen, self.halt, self.bewegungen = knochen, [], {}
        self.kaefig, self.strahl, self.ao_min = 0.011, 0.028, 0.42

    def haut(self, name, bau, knoten, gewicht):
        self.stueck(name, bau, f'{self.id}_{knoten}')
        self.halt.append(gewicht)

    def bewegung(self, name, dauer, fn, bilder=12):
        """fn(t von 0 bis 1) -> {Knochen: dict(rx, ry, rz, x, y, z, s)}. Winkel im Bogenmaß, Achsen wie im .glb: X links, Y oben, Z vorn"""
        self.bewegungen[name] = (dauer, fn, max(2, round(dauer * bilder)))

    def fertig(self):
        self.animationen, self.anim = list(self.bewegungen), lambda _: None
        super().fertig()

    def trenne(self, netz, knoten):
        teile = super().trenne(netz, knoten)
        bpy.data.objects.remove(teile.pop(0))
        arm = bpy.data.armatures.new(self.id)
        ruest = bpy.data.objects.new(self.id, arm)
        bpy.context.scene.collection.objects.link(ruest)
        waehle([ruest], ruest)
        bpy.ops.object.mode_set(mode='EDIT')
        for name, vater, ort in self.knochen:
            b = arm.edit_bones.new(name)
            b.head, b.tail, b.roll = V(*ort), V(*ort) + Vector((0, 0, 0.08)), 0
            if vater:
                b.parent = arm.edit_bones[vater]
        bpy.ops.object.mode_set(mode='OBJECT')
        for o in teile:
            stueck = [0] * len(o.data.vertices)
            for p, n in zip(o.data.polygons, o.data.attributes['stueck'].data):
                for v in p.vertices:
                    stueck[v] = n.value
            gruppen = {k[0]: o.vertex_groups.new(name=k[0]) for k in self.knochen}
            for v, n in zip(o.data.vertices, stueck):
                g = self.halt[n]
                w = {g: 1.0} if isinstance(g, str) else g(Vector((v.co.x, -v.co.y, v.co.z)))
                summe = sum(w.values())
                for k, a in w.items():
                    if a > 1e-4:
                        gruppen[k].add([v.index], a / summe, 'REPLACE')
            o.parent = ruest
            m = o.modifiers.new('Skelett', 'ARMATURE')
            m.object = ruest
        s = bpy.context.scene
        s.render.fps = 24
        for b in ruest.pose.bones:
            b.rotation_mode = 'XYZ'
        ruest.animation_data_create()
        for name, (dauer, fn, schritte) in self.bewegungen.items():
            tat = bpy.data.actions.new(name)
            ruest.animation_data.action = tat
            for i in range(schritte + 1):
                lage, bild = fn(i / schritte), i * dauer * 24 / schritte
                for b in ruest.pose.bones:
                    w = lage.get(b.name, {})
                    b.location = (w.get('x', 0), w.get('y', 0), w.get('z', 0))
                    b.rotation_euler = (w.get('rx', 0), w.get('ry', 0), w.get('rz', 0))
                    b.scale = (1, w.get('s', 1), 1)
                    b.keyframe_insert('rotation_euler', frame=bild)
                    if b.name in ('huefte', 'rumpf'):
                        b.keyframe_insert('location', frame=bild)
                    if b.name == 'augen':
                        b.keyframe_insert('scale', frame=bild)
            ruest.animation_data.action = None
            bahn = ruest.animation_data.nla_tracks.new()
            bahn.name = name
            bahn.strips.new(name, 0, tat)
        for b in ruest.pose.bones:
            b.location, b.rotation_euler, b.scale = (0, 0, 0), (0, 0, 0), (1, 1, 1)
        s.frame_start, s.frame_end = 0, round(max(d for d, _, _ in self.bewegungen.values()) * 24)
        return [ruest, *teile]


def gelenk(oben, unten, h, weich=0.05):
    """Weicher Übergang zwischen zwei Knochen um die Höhe h"""
    return lambda p: {oben: glatt((p.z - h) / (2 * weich) + 0.5), unten: 1 - glatt((p.z - h) / (2 * weich) + 0.5)}


def bein(a, b, fuss, seite):
    """Oberschenkel um a, Schienbein um b nach vorn. Der Fuß steht gegen den Boden um fuss geneigt, positiv: Spitze hoch"""
    return {f'schenkel_{seite}': dict(rx=-a), f'wade_{seite}': dict(rx=a - b), f'fuss_{seite}': dict(rx=b - fuss)}


def arm(a, b, seite, ab=0.0, ein=0.0):
    """Oberarm um a, Unterarm um b nach vorn. ab: vom Körper abgespreizt, ein: Unterarm nach innen"""
    s = 1 if seite == 'l' else -1
    return {f'oberarm_{seite}': dict(rx=-a, rz=s * ab), f'unterarm_{seite}': dict(rx=a - b, rz=-s * ein)}


def lidschlag(t, dauer, wann=(0.35, 0.8)):
    """Augen zu für ein Zehntel, sonst offen"""
    d = min(abs(t - w) * dauer for w in wann)
    return dict(s=0.12 if d < 0.05 else 1.0)


def hocke(tief, l1, l2):
    """Beinwinkel, bei denen die Hüfte um tief sinkt und der Fuß darunter stehen bleibt"""
    a = 0.0
    while a < 1.5:
        b = -math.asin(min(1, l1 * math.sin(a) / l2))
        if l1 * math.cos(a) + l2 * math.cos(b) <= l1 + l2 - tief:
            break
        a += 0.002
    return a, b


def schritt(t, weite, hub, l1, l2):
    """Gang wie im Spiel: Beinwinkel links und rechts, dazu die Höhe der Hüfte, bei der das Standbein den Boden berührt"""
    s, aus = math.sin(TAU * t), []
    for k in (-1, 1):  # rechts beginnt, das ist in der Zeichnung das nahe Bein
        a = k * s * weite
        b = a - max(0, -k * s) * hub
        aus.append((a, b, 0.65 * min(b, 0) + 0.3 * max(b, 0)))
    return aus, max(l1 * math.cos(a) + l2 * math.cos(b) for a, b, _ in aus) - l1 - l2, s


# ---------- Maße aus js/ego/crew.js ----------
KG, SOHLE_ = 0.88, 1.19  # MASS.scale und der tiefste Punkt der Vorlage unter der Kopfmitte


def C(x, y, z):
    """Punkt aus Crew.person(): Ursprung Kopfmitte, -z vorn. Hier steht alles auf dem Boden und ist schon verkleinert"""
    return Vector((-KG * x, KG * z, KG * (y + SOHLE_)))


def ck(x, y, z):
    """Dasselbe als (seitlich, vor, hoch) für knopf() und ringband()"""
    p = C(x, y, z)
    return p.x, -p.y, p.z


def block(name, w, h, d, x, y, z_, mat, fein, rx=0.0, fase=0.01, seg=2):
    """box(w, h, d) aus der Vorlage an ihrer Stelle, um die Querachse geneigt"""
    w, h, d = w * KG / 2, h * KG / 2, d * KG / 2
    o = quader(name, (-w, w), (-d, d), (-h, h), mat, min(fase * KG, w * 0.95, h * 0.95, d * 0.95), 4 if fein else seg)
    anwenden(o)
    o.data.transform(Matrix.Translation(C(x, y, z_)) @ Matrix.Rotation(-rx, 4, 'X'))
    return o
