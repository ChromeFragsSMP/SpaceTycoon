"""Werkzeugkasten für Basen und Orbitalstation. Gebaut wird in den Koordinaten der Zeichnung (js/render/baseart.js):
x von links, y von oben, 1 Einheit = 0,5 m, Feld 10 x 8. Dazu kommt die Tiefe t in Metern, vorn ist negativ.
Räume sind vorn offen, Kuppeln aufgeschnitten, wie im Querschnitt des Spiels. Besatzung geht bei t = 0."""
from muster import *
from mathutils import noise

BILD = 100            # Bildpunkte je Meter für alle Bauten
CW, CH, FL = 10, 8, 7.05
VORN, HINTEN = -1.25, 1.1  # Tiefe der Räume


def tint(f, k):
    """Heller (k > 0) oder dunkler, wie tint() im Spiel"""
    return mische(f, 'creme' if k > 0 else 'kohle', abs(k))


def bau(T, name, fn, knoten=None, dreh=(0, 0, 0), **mehr):
    """Stück aus einer Funktion fn(b). Knoten: '' = fester Teil, 'licht' = leuchtet nur eingeschaltet, sonst beweglich"""
    def machen(fein):
        b = Bau(fein, **mehr)
        fn(b)
        return b.o
    T.stueck(name, machen, f'{T.id}_{knoten}' if knoten else None if knoten is None else f'{T.id}_bau', dreh)


class Bau:
    def __init__(self, fein, e=0.5, ox=-5.0, hy=8.0):
        self.fein, self.e, self.ox, self.hy, self.sx, self.sy, self.o = fein, e, ox, hy, 1.0, 1.0, []

    def X(self, x):
        return (x * self.sx + self.ox) * self.e

    def H(self, y):
        return (self.hy - y * self.sy) * self.e

    def L(self, l):
        return l * self.e * min(self.sx, self.sy)

    def rein(self, dx, dy, sx, sy):
        """Verschiebt und staucht alles Folgende, wie translate() und scale()"""
        self.ox, self.hy, self.sx, self.sy = self.ox + dx, self.hy - dy, sx, sy

    def dazu(self, *o):
        self.o += o
        return o[0]

    def kasten(self, x, y, w, h, t, d, farbe, klasse='lack', fase=0.0, name='kasten'):
        """Quader zu rect(x, y, w, h), Mitte der Tiefe t, Dicke d. Feine Fasen gibt es nur im feinen Netz."""
        f = min(fase, 0.45 * min(self.L(w), self.L(h), d))
        return self.dazu(quader(name, (self.X(x), self.X(x + w)), (t - d / 2, t + d / 2), (self.H(y + h), self.H(y)), stoff(farbe, klasse), f if self.fein or f >= 0.02 else 0, 3 if self.fein else 1))

    def zug(self, punkte, t, d, farbe, klasse='lack', fase=0.0, name='zug'):
        """Umriss wie poly(), in die Tiefe gezogen. Mehr als vier Ecken werden in Dreiecke zerlegt."""
        bm = bmesh.new()
        a, c = ([bm.verts.new((self.X(x), q, self.H(y))) for x, y in punkte] for q in (t - d / 2, t + d / 2))
        n = len(punkte)
        deckel = [bm.faces.new(a), bm.faces.new(c[::-1])]
        for i in range(n):
            bm.faces.new((a[i], c[i], c[(i + 1) % n], a[(i + 1) % n]))
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        if n > 4:
            bmesh.ops.triangulate(bm, faces=deckel, ngon_method='EAR_CLIP')
        o = werk_objekt(name, bm, [stoff(farbe, klasse)])
        if fase and (self.fein or fase >= 0.02):
            fasen(o, fase, 3 if self.fein else 1)
        return self.dazu(o)

    def symm(self, rechts, t0, t1, mats, cx=5.0, name='symm', fase=0.0):
        """Körper mit senkrechter Symmetrieachse cx. rechts: Umriss (Abstand, y) von unten nach oben. Vorder- und Rückseite aus Vierecken.
        mats: Werkstoffe (vorn, Mantel, hinten)"""
        bm, m = bmesh.new(), list(dict.fromkeys(mats))
        zeile = lambda d, y, t: ([bm.verts.new((self.X(cx + d), t, self.H(y)))] * 2 if d == 0 else [bm.verts.new((self.X(cx - d), t, self.H(y))), bm.verts.new((self.X(cx + d), t, self.H(y)))])
        A, B = ([zeile(d, y, t) for d, y in rechts] for t in (t0, t1))

        def flaeche_(ecken, mat):
            e_ = list(dict.fromkeys(ecken))
            if len(e_) > 2:
                bm.faces.new(e_).material_index = m.index(mat)
        for i in range(len(rechts) - 1):
            flaeche_((A[i][0], A[i][1], A[i + 1][1], A[i + 1][0]), mats[0])
            flaeche_((B[i][1], B[i][0], B[i + 1][0], B[i + 1][1]), mats[2])
            flaeche_((A[i][1], B[i][1], B[i + 1][1], A[i + 1][1]), mats[1])
            flaeche_((B[i][0], A[i][0], A[i + 1][0], B[i + 1][0]), mats[1])
        flaeche_((B[0][0], B[0][1], A[0][1], A[0][0]), mats[1])
        flaeche_((A[-1][0], A[-1][1], B[-1][1], B[-1][0]), mats[1])
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        o = werk_objekt(name, bm, m)
        return self.dazu(fasen(o, fase, 3 if self.fein else 1) if fase and (self.fein or fase >= 0.02) else o)

    def turm(self, x, y, w, h, t, farbe, klasse='lack', seg=24, fase=0.02, oben=None, kopf=0.0, name='zylinder'):
        """Stehender Zylinder zu cyl(x, y, w, h). kopf: Wölbung oben in Einheiten"""
        r, m = self.L(w) / 2, stoff(farbe, klasse)
        p = [(r, 0), (r, self.H(y) - self.H(y + h) - self.L(kopf))] + ([(r * 0.86, self.H(y) - self.H(y + h) - self.L(kopf) * 0.35), (r * 0.45, self.H(y) - self.H(y + h))] if kopf else [])
        o = drehteil(name, p, 64 if self.fein else seg, m, unten=m, oben=stoff(*oben) if oben else m)
        if fase and (self.fein or fase >= 0.02):
            fasen(o, min(fase, r * 0.4), 3 if self.fein else 1, 40)
        anwenden(o)
        o.data.transform(Matrix.Translation((self.X(x + w / 2), t, self.H(y + h))))
        return self.dazu(o)

    def ringe(self, x, w, t, baender, seg=24, vor=0.012):
        """Reifen um einen Zylinder: (y, Höhe, Farbe, Klasse)"""
        for y, h, farbe, klasse in baender:
            r, m = self.L(w) / 2 + vor, stoff(farbe, klasse)
            o = drehteil('reif', [(r - 0.03, 0), (r, 0), (r, self.H(y) - self.H(y + h)), (r - 0.03, self.H(y) - self.H(y + h))], 64 if self.fein else seg, m)
            o.data.transform(Matrix.Translation((self.X(x + w / 2), t, self.H(y + h))))
            self.dazu(o)

    def scheibe(self, x, y, r, t, d, farbe, klasse='lack', seg=20, fase=0.0):
        """Runde Scheibe nach vorn, wie disc()"""
        return self.dazu(scheiben('scheibe', self.L(r), (t - d / 2, t + d / 2), stoff(farbe, klasse), 48 if self.fein else seg, (self.X(x), self.H(y)), fase if self.fein or fase >= 0.02 else 0, 3 if self.fein else 1))

    def kugel(self, x, y, r, t, farbe, klasse='lack', seg=20, ringe=9, hoch=1.0):
        q, m = self.L(r), stoff(farbe, klasse)
        n, s = (24, 64) if self.fein else (ringe, seg)
        o = drehteil('kugel', [(q * math.sin(math.pi * (i + 0.6) / n), -q * hoch * math.cos(math.pi * (i + 0.6) / n)) for i in range(n)][:-1] + [(q * math.sin(math.pi * 0.6 / n), q * hoch * math.cos(math.pi * 0.6 / n))], s, m, unten=m, oben=m)
        o.data.transform(Matrix.Translation((self.X(x), t, self.H(y))))
        return self.dazu(o)

    def strang(self, punkte, dicke, farbe, klasse='metall', seg=8):
        """Rohr oder Stab wie line(). Punkte (x, y, t), Dicke in Einheiten"""
        return self.dazu(rohr('strang', [(self.X(x), t, self.H(y)) for x, y, t in punkte], self.L(dicke) / 2, stoff(farbe, klasse), 16 if self.fein else seg))

    def text(self, s, x, y, gross, farbe, t, klasse='lack', hinten=False):
        """Aufschrift, nur im feinen Netz. t: Tiefe der Fläche, auf der sie liegt"""
        if not self.fein:
            return
        o = schrift(s, self.L(gross), 0.006, stoff(farbe, klasse))
        o.data.transform(Matrix.Translation((self.X(x), t, self.H(y))) @ (Matrix.Rotation(math.pi, 4, 'Z') if hinten else Matrix()))
        self.dazu(o)

    def bild(self, x, y, w, h, t, farbe, klasse='lack'):
        """Aufgemaltes Rechteck, nur im feinen Netz"""
        if self.fein:
            self.kasten(x, y, w, h, t, 0.006, farbe, klasse, name='bild')

    def nieten(self, punkte, t, farbe, r=0.018):
        if self.fein:
            for x, y in punkte:
                m = stoff(farbe, 'metall')
                k = drehteil('niete', [(r, 0), (r * 0.85, 0.006), (r * 0.5, 0.01)], 10, m, oben=m)
                k.data.transform(Matrix.Translation((self.X(x), t, self.H(y))) @ Matrix.Rotation(math.pi / 2, 4, 'X'))
                self.dazu(k)

    # ---------- Einrichtung ----------
    def kiste(self, x, y, s, farbe, t=0.0):
        """Kiste wie crate(): (x, y) ist die Unterkante links"""
        d = self.L(s)
        self.kasten(x, y - s, s, s, t, d, farbe, 'lack', 0.012)
        for f, a in ((tint(farbe, 0.25), y - s), (tint(farbe, -0.25), y - s * 0.14)):
            self.bild(x + 0.004, a + 0.004, s - 0.008, s * 0.14 - 0.008, t - d / 2, f)
        self.kasten(x + s * 0.42, y - s - 0.012 / self.e, s * 0.16, s + 0.012 / self.e, t, d + 0.024, tint(farbe, -0.18), 'stoff', 0)

    def pult(self, x, y, w, t, k=0, licht=False):
        """Steuerpult wie console1(). licht: nur die Lämpchen"""
        d = 0.5
        if not licht:
            self.zug([(x, y), (x, y - 1.5), (x + 0.35, y - 1.9), (x + w, y - 1.9), (x + w, y)], t, d, 'stahl2', 'metall', 0.012, 'pult')
            self.kasten(x + 0.3, y - 1.75, w - 0.5, 0.18, t - d / 2, 0.03, 'stahl3', 'metall')
            self.kasten(x + 0.35, y - 0.8, w - 0.7, 0.55, t - d / 2, 0.016, 'schiefer', 'metall', 0.004)
        for i in range(math.ceil(w * 2 - 1)):
            if licht:
                self.kasten(x + 0.45 + i * 0.5, y - 1.36, 0.26, 0.2, t - d / 2 - 0.008, 0.03, ('moos4', 'gold3', 'rot3', 'petrol5')[(i + k) % 4], 'kunststoff', 0.004)

    def schirm(self, x, y, w, h, t, art=0, licht=False):
        """Bildschirm wie screen(). licht: nur die Mattscheibe mit Kurve"""
        if not licht:
            self.kasten(x, y, w, h, t + 0.03, 0.08, 'stahl1', 'kunststoff', 0.012, 'gehaeuse')
            return
        v, f = t - 0.018, ('moos4', 'petrol5', 'gold3')[art % 3]
        self.kasten(x + 0.12, y + 0.12, w - 0.24, h - 0.24, v, 0.012, 'petrol1', 'kunststoff', 0, 'mattscheibe')
        if self.fein:
            v -= 0.006
            if art % 2:
                p = [(x + w / 2 + h * 0.27 * math.cos(TAU * i / 24), y + h / 2 + h * 0.27 * math.sin(TAU * i / 24)) for i in range(25)]
                self.scheibe(x + w / 2 + h * 0.27, y + h / 2, 0.12, v, 0.016, f, 'kunststoff')
            else:
                p = [(x + 0.2 + (w - 0.4) * i / 12, y + h / 2 + math.sin(i * 1.2 + art) * h * 0.2 * (0.35 + 0.65 * ((i * 7 + art) % 5) / 4)) for i in range(13)]
            self.strang([(a, c, v) for a, c in p], 0.09, f, 'kunststoff')

    def pflanze(self, x, y, h, farbe, frucht, t):
        """Stängel, sechs Blätter, auf Wunsch eine Frucht"""
        self.strang([(x, y, t), (x, y - h, t)], 0.1, tint(farbe, -0.2), 'stoff', 6)
        for i in range(1, 4):
            q, d = y - h * i / 3.2, 1 if i % 2 else -1
            for s, l, b, hoch, f in ((d, 0.36, 0.17, 0, farbe if i % 2 else tint(farbe, 0.18)), (-d, 0.28, 0.14, 0.16, tint(farbe, 0.09))):
                bm, L, B = bmesh.new(), self.L(l * 2), self.L(b)
                v = [bm.verts.new(p) for p in ((0, 0, 0), (L * 0.5, -B, L * 0.16), (L, 0, L * 0.1), (L * 0.5, B, L * 0.16), (L * 0.5, 0, L * 0.26), (L * 0.5, 0, L * 0.1))]
                for a, c in ((0, 1), (1, 2), (2, 3), (3, 0)):
                    bm.faces.new((v[a], v[c], v[4]))
                    bm.faces.new((v[c], v[a], v[5]))
                o = werk_objekt('blatt', bm, [stoff(f, 'stoff')])
                o.data.transform(Matrix.Translation((self.X(x), t, self.H(q - hoch))) @ Matrix.Rotation((0 if s > 0 else math.pi) + (i * 0.9 + (0.5 if hoch else 0)) * 0.5, 4, 'Z') @ Matrix.Rotation(0.95 * s, 4, 'X'))
                self.dazu(o)
        if frucht:
            self.kugel(x + 0.16, y - h * 0.62, 0.15, t - 0.05, frucht, 'kunststoff', 8, 5)

    def felsbrocken(self, x, y, r, t, farbe, klasse='gummi', seed=0, stufen=1, rau=0.28):
        """Unregelmäßiger Stein"""
        bm = bmesh.new()
        bmesh.ops.create_icosphere(bm, subdivisions=stufen + (2 if self.fein else 0), radius=1)
        q = self.L(r)
        for v in bm.verts:
            v.co *= q * (1 + rau * noise.noise(v.co * 1.3 + Vector((seed * 7.7, 0, 0))))
        seite = bm.faces.layers.int.new('abschnitt')
        for f in bm.faces:  # sechs Seiten wie beim Würfel, so liegt in der Abwicklung nichts übereinander
            c = f.calc_center_median()
            k = max(range(3), key=lambda i: abs(c[i]))
            f[seite] = 1 + 2 * k + (c[k] > 0)
        o = werk_objekt('brocken', bm, [stoff(farbe, klasse)])
        o.data.transform(Matrix.Translation((self.X(x), t, self.H(y))))
        return self.dazu(o)

    def fuss(self, r=4.5, hoch=0.45, farbe='fels4', cx=5.0):
        """Runde Bodenplatte"""
        m = stoff(farbe)
        o = fasen(drehteil('fuss', [(self.L(r), 0), (self.L(r), self.L(hoch))], 128 if self.fein else 48, m, unten=m, oben=m), 0.03, 3 if self.fein else 1)
        anwenden(o)
        o.data.transform(Matrix.Translation((self.X(cx), 0, 0)))
        self.dazu(o)
        if self.fein:
            self.o.append(bewege(nieten(lambda _: self.L(r), self.L(hoch / 2), 32, 'schiefer', 'metall', 0.022), (self.X(cx), 0, 0)))

    def halbdreh(self, aussen, innen, ma, mi, a0=90, a1=270, seg=24, cx=5.0, name='schale'):
        """Aufgeschnittene Schale: Profile (Halbmesser, Höhe über Grund in Einheiten) außen und innen, gleich viele Punkte. Schnittfläche vorn."""
        bm, n, m = bmesh.new(), 96 if self.fein else seg, [stoff(*ma), stoff(*mi)]

        def netz(p):
            aus = []
            for r, h in p:
                if r == 0:
                    aus.append([bm.verts.new((0, 0, self.L(h)))] * (n + 1))
                else:
                    aus.append([bm.verts.new((self.L(r) * math.sin(math.radians(a0 + (a1 - a0) * i / n)), -self.L(r) * math.cos(math.radians(a0 + (a1 - a0) * i / n)), self.L(h))) for i in range(n + 1)])
            return aus
        A, B = netz(aussen), netz(innen)

        def f(ecken, k):
            e_ = list(dict.fromkeys(ecken))
            if len(e_) > 2:
                bm.faces.new(e_).material_index = k
        for j in range(len(aussen) - 1):
            for i in range(n):
                f((A[j][i], A[j][i + 1], A[j + 1][i + 1], A[j + 1][i]), 0)
                f((B[j][i + 1], B[j][i], B[j + 1][i], B[j + 1][i + 1]), 1)
            f((B[j][0], A[j][0], A[j + 1][0], B[j + 1][0]), 0)
            f((A[j][n], B[j][n], B[j + 1][n], A[j + 1][n]), 0)
        for i in range(n):
            f((A[0][i + 1], A[0][i], B[0][i], B[0][i + 1]), 0)
        o = werk_objekt(name, bm, m)
        o.data.transform(Matrix.Translation((self.X(cx), 0, 0)))
        return self.dazu(o)

    def meridiane(self, r, hoehe, winkel, dicke, farbe='stahl5', cx=5.0, von=0.0):
        """Bögen einer Glaskuppel vom Rand über den Scheitel zum Rand, dazu ein Fußring"""
        n = 24 if self.fein else 14
        for w in winkel:
            c, s = math.cos(math.radians(w)), math.sin(math.radians(w))
            p = [(self.X(cx) + self.L(r) * math.cos(math.pi * i / n) * c, self.L(r) * math.cos(math.pi * i / n) * s, self.L(hoehe) + self.L(r) * math.sin(math.pi * i / n)) for i in range(n + 1)]
            self.dazu(rohr('bogen', p, self.L(dicke) / 2, stoff(farbe, 'metall'), 10 if self.fein else 6))
        self.reif(r, hoehe + 0.02, dicke * 1.3, farbe, cx)

    def reif(self, r, hoehe, dicke, farbe='stahl5', cx=5.0):
        q, d, m = self.L(r), self.L(dicke) / 2, stoff(farbe, 'metall')
        o = drehteil('reif', [(q - d, -d), (q + d, -d), (q + d, d), (q - d, d)], 96 if self.fein else 40, m, geschlossen=True)
        o.data.transform(Matrix.Translation((self.X(cx), 0, self.L(hoehe))))
        return self.dazu(o)

    def glaskuppel(self, r, hoehe, cx=5.0, farbe='see6'):
        n, m = 16 if self.fein else 9, stoff(farbe, 'glas')
        o = drehteil('glaskuppel', [(self.L(r) * math.cos(math.pi / 2 * i / n), self.L(r) * math.sin(math.pi / 2 * i / n)) for i in range(n)] + [(self.L(r) * 0.03, self.L(r) * 0.9995)], 96 if self.fein else 36, m, oben=m)
        o.data.transform(Matrix.Translation((self.X(cx), 0, self.L(hoehe))))
        return self.dazu(o)


# ---------- Unterirdischer Raum, wie room() ----------
def _ecken(x0, x1, y0, y1, r, n):
    """Rechte Hälfte eines abgerundeten Rechtecks, von unten nach oben, als (Abstand zur Mitte, y)"""
    b = (x1 - x0) / 2
    unten = [(b - r + r * math.sin(a), y1 - r + r * math.cos(a)) for a in (math.pi / 2 * i / n for i in range(n + 1))]
    oben = [(b - r + r * math.cos(a), y0 + r - r * math.sin(a)) for a in (math.pi / 2 * i / n for i in range(n + 1))]
    return unten + oben


def raumhuelle(b, wand):
    """Vorn offene Wanne mit runden Ecken: Rahmen, Wände, Rückwand, Boden. Innen Täfelung, unten dunkler Sockel"""
    n = 8 if b.fein else 3
    A, I = _ecken(0.12, CW - 0.12, 0.12, CH - 0.12, 0.7, n), _ecken(0.45, CW - 0.45, 0.45, CH - 0.6, 0.45, n)
    bm, m = bmesh.new(), [stoff('fels5'), stoff(FUGE(wand) if b.fein else wand)]
    linie = lambda P, t: [bm.verts.new((b.X(5 + d), t, b.H(y))) for d, y in P] + [bm.verts.new((b.X(5 - d), t, b.H(y))) for d, y in reversed(P)]
    av, ah, iv, ih = linie(A, VORN), linie(A, HINTEN + 0.15), linie(I, VORN), linie(I, HINTEN)
    k, h = len(av), len(A)
    for i in range(k):
        j = (i + 1) % k
        for ecken, q in (((av[i], ah[i], ah[j], av[j]), 0), ((iv[i], iv[j], ih[j], ih[i]), 1), ((av[j], iv[j], iv[i], av[i]), 0)):
            bm.faces.new(ecken).material_index = q
    for i in range(h - 1):  # Rückseiten in waagerechten Streifen
        bm.faces.new((ih[i], ih[i + 1], ih[k - 2 - i], ih[k - 1 - i])).material_index = 1
        bm.faces.new((ah[i], ah[k - 1 - i], ah[k - 2 - i], ah[i + 1])).material_index = 0
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    b.dazu(werk_objekt('huelle', bm, m))
    # Rückwand: dünne Tafeln, darunter der Sockel
    if b.fein:
        x = 0.5
        for x1 in (2.4, 4.8, 7.2, CW - 0.5):
            for y0, y1, f in ((0.6, CH - 2.6, wand), (CH - 2.46, CH - 0.97, tint(wand, -0.18))):
                b.kasten(x + 0.02, y0, x1 - x - 0.04, y1 - y0, HINTEN - 0.006, 0.012, f, 'lack', 0.005, 'tafel')
                b.nieten([(x + 0.18, y0 + 0.16), (x1 - 0.18, y0 + 0.16), (x + 0.18, y1 - 0.16), (x1 - 0.18, y1 - 0.16)], HINTEN - 0.012, tint(wand, -0.4), 0.014)
            x = x1
        for x, s in ((0.45, 1), (CW - 0.45, -1)):  # Seitenwände
            for y0, y1, f in ((0.95, CH - 2.6, wand), (CH - 2.46, CH - 0.97, tint(wand, -0.18))):
                for t0, t1 in ((VORN + 0.03, -0.1), (-0.07, HINTEN - 0.03)):
                    b.kasten(x if s > 0 else x - 0.024, y0, 0.024, y1 - y0, (t0 + t1) / 2, t1 - t0, f, 'lack', 0.005, 'tafel')
        for x0, x1 in ((1, 4.98), (5.02, 9)):  # Decke
            b.kasten(x0, 0.45, x1 - x0, 0.024, (VORN + HINTEN) / 2, HINTEN - VORN - 0.06, wand, 'lack', 0.005, 'tafel')
        b.nieten([(x, y) for y in (0.285, CH - 0.36) for x in (1, 2.6, 4.2, 5.8, 7.4, 9)] + [(x, y) for x in (0.285, CW - 0.285) for y in (1.5, 3, 4.5, 6)], VORN, 'fels3', 0.02)
    b.kasten(0.47, CH - 2.56, CW - 0.94, 0.1, HINTEN - 0.012, 0.028, tint(wand, 0.16), 'lack', 0, 'leiste')
    b.kasten(0.47, CH - 0.95, CW - 0.94, 0.4, (VORN + HINTEN) / 2 + 0.001, HINTEN - VORN - 0.002, 'schiefer', 'metall', 0, 'boden')
    if b.fein:
        for i in range(1, 8):
            b.kasten(0.47 + i * 1.13, CH - 0.951, 0.03, 0.02, (VORN + HINTEN) / 2 + 0.01, HINTEN - VORN - 0.06, 'stahl1', 'metall', 0, 'fuge')
    b.kasten(CW / 2 - 0.9, 0.45, 1.8, 0.14, -0.05, 0.42, 'stahl2', 'metall', 0.008, 'lampengehaeuse')


def raumlampe(b, farbe='gold5'):
    b.kasten(CW / 2 - 0.8, 0.56, 1.6, 0.15, -0.05, 0.34, farbe, 'kunststoff', 0.012, 'lampe')


def raum(T, wand, lampe='gold5'):
    """Hülle und Deckenlampe als Stücke anlegen"""
    bau(T, 'huelle', lambda b: raumhuelle(b, wand), '')
    bau(T, 'lampe', lambda b: raumlampe(b, lampe), 'licht')


def quadkurve(p, q, s, n):
    return [tuple((1 - t) ** 2 * p[k] + 2 * t * (1 - t) * q[k] + t * t * s[k] for k in (0, 1)) for t in (i / n for i in range(n + 1))]


def kugelschale(b, r_a, r_i, h, wand, schale='stahl5'):
    """Aufgeschnittene Halbkugel wie dome(): außen Schale, innen Wandfarbe"""
    n = 16 if b.fein else 8
    A = [(r_a * math.cos(math.pi / 2 * i / n) if i < n else 0, h + r_a * math.sin(math.pi / 2 * i / n)) for i in range(n + 1)]
    I = [(r_i * math.cos(math.pi / 2 * i / n) if i < n else 0, h + 0.3 + r_i * math.sin(math.pi / 2 * i / n)) for i in range(n + 1)]
    b.halbdreh(A, I, (schale, 'lack'), (wand, 'lack'))
    if b.fein:  # Rippen außen, Schrauben auf der Schnittfläche
        for w in range(105, 270, 30):
            p = [(b.X(5) + b.L(r + 0.02) * math.sin(math.radians(w)), -b.L(r + 0.02) * math.cos(math.radians(w)), b.L(q)) for r, q in A[:-1]]
            b.dazu(rohr('rippe', p, 0.02, stoff(tint(schale, -0.25)), 8))
        q = (r_a + r_i) / 2
        b.nieten([(5 + q * math.cos(a), 8 - h - 0.15 - q * math.sin(a)) for a in (math.pi * (i + 0.5) / 11 for i in range(11))], 0, 'schiefer', 0.022)


def lichtbahn(b, x0, x1, y, t, d=0.12):
    """Pflanzenlampe"""
    b.kasten(x0, y, x1 - x0, 0.13, t, d, 'beere3', 'kunststoff', 0.01)


def rohrbogen(b, p, dicke, farbe, klasse='metall'):
    b.strang(p, dicke, farbe, klasse, 10)


def warnlampe(b, x, y, t, sockel=True, licht=False, r=0.2):
    """Blinklicht: Glaskopf auf Sockel"""
    if licht:
        b.kugel(x, y, r, t, 'rot3', 'kunststoff', 12, 7)
    elif sockel:
        b.turm(x - r * 0.9, y + r * 0.5, r * 1.8, r * 0.9, t, 'schiefer', 'metall', 12, 0)


def labor(b, schirm=True):
    """Arbeitstisch mit Kolben und Mikroskop, Schirm und Pult, wie lab()"""
    b.kasten(0.9, FL - 1.6, 5.2, 0.24, 0.5, 0.9, CREME, 'lack', 0.02, 'tisch')
    for x in (1.1, 5.6):
        for t in (0.14, 0.86):
            b.kasten(x, FL - 1.4, 0.24, 1.4, t, 0.1, STAHL, 'metall', 0.01, 'bein')
    b.kasten(1.3, FL - 0.7, 4.3, 0.1, 0.5, 0.72, 'fels5', 'metall', 0.006, 'ablage')
    for x, f, _ in KOLBEN:
        b.dazu(kolben(b, x, f, True))
    b.kasten(4.55, FL - 1.7, 0.9, 0.1, 0.45, 0.32, TINTE, 'metall', 0.01, 'mikroskop')
    b.strang([(4.9, FL - 1.66, 0.55), (4.9, FL - 2.6, 0.55), (5.4, FL - 2.9, 0.45)], 0.18, TINTE)
    b.kasten(5.1, FL - 2.95, 0.6, 0.28, 0.45, 0.16, TINTE, 'metall', 0.02, 'okular')
    b.kasten(4.6, FL - 2.0, 0.6, 0.06, 0.45, 0.24, 'fels5', 'metall', 0, 'objekttisch')
    if schirm:
        b.schirm(6.6, 1.7, 2.3, 1.6, 0.72, 2)
        b.strang([(7.75, 3.2, 0.8), (7.75, FL - 1.8, 0.8)], 0.22, 'schiefer')
    b.pult(6.6, FL, 2.3, 0.5, 2)


KOLBEN = ((1.5, 'moos4', 0), (2.5, ORANGE, 1), (3.4, 'petrol5', 2))


def kolben(b, x, f, fuellung):
    """Erlenmeyerkolben, Fuß 0,75 breit. Füllung und Glas getrennt"""
    s, m = 48 if b.fein else 14, stoff(f, 'kunststoff') if fuellung else stoff('see6', 'glas')
    p = [(0.325, 0.04), (0.18, 0.38)] if fuellung else [(0.36, 0), (0.375, 0.05), (0.11, 0.68), (0.11, 1.1), (0.14, 1.13)]
    o = drehteil('kolben', [(b.L(r), b.L(h)) for r, h in p], s, m, unten=m, oben=m if fuellung else None)
    o.data.transform(Matrix.Translation((b.X(x + 0.375), 0.35, b.H(FL - 1.62))))
    return o


def laborlicht(b, schirm=True):
    if schirm:
        b.schirm(6.6, 1.7, 2.3, 1.6, 0.72, 2, True)
    b.pult(6.6, FL, 2.3, 0.5, 2, True)


def laborglas(b):
    for x, f, _ in KOLBEN:
        b.dazu(kolben(b, x, f, False))


def beete(b, x0, x1, g, t0=0.45, kuppel=False):
    """Zwei Etagen Beete mit Pflanzen, wie beds(). Untere Etage steht auf g. kuppel: oben schmaler und niedriger, damit alles unter das Glas passt"""
    grenze = lambda x: math.sqrt(max(0.1, 4.02 ** 2 - (x - 5) ** 2)) + 0.4  # Höhe des Glases über Grund
    unten, oben = (x0, x1), (x0 + 0.65, x1 - 0.65) if kuppel else (x0, x1)
    for y in (g, g - 2.5):
        x0, x1 = unten if y == g else oben
        b.kasten(x0, y - 0.55, x1 - x0, 0.5, t0, 0.8, 'gold1', 'lack', 0.02, 'kasten')
        b.kasten(x0 + 0.06, y - 0.63, x1 - x0 - 0.12, 0.12, t0, 0.72, 'haut1', 'stoff', 0, 'erde')
        x, i = x0 + 0.5, 0
        while x < x1 - 0.2:
            b.pflanze(x, y - 0.6, min(1.15 + 0.35 * ((i * 5 + (y == g) * 2) % 7) / 6, grenze(x) - (8 - y + 0.6) - 0.1 if kuppel else 9), 'moos3' if y == g else 'moos4', (ORANGE, 'gold3', None, 'rot4')[int(x * 3) % 4], t0 + (0.14 if i % 2 else -0.14))
            x, i = x + 0.95, i + 1
    for x in (oben[0] + 0.1, oben[1] - 0.1):
        for t in (t0 - 0.36, t0 + 0.36):
            b.strang([(x, g, t), (x, g - (3.1 if kuppel else 4.9), t)], 0.12, 'fels5', 'metall', 6)


def beetlicht(b, x0, x1, g, t0=0.45, kuppel=False):
    lichtbahn(b, x0, x1, g - 2.32, t0)
    if kuppel:
        lichtbahn(b, 3.7, 6.3, g - 3.72, t0 + 0.3)
    else:
        lichtbahn(b, x0, x1, g - 4.82, t0)


def raffinerie(b, g):
    """Sauerstoffkugel, zwei Kolonnen, Leitungen. g: Bodenlinie"""
    b.kugel(2.5, g - 2.3, 1.75, 0, 'stahl5', 'lack', 32, 13)
    b.ringe(2.5 - 1.75, 3.5, 0, [(g - 2.6, 0.5, 'see5', 'lack')], 32, 0.006)
    if b.fein:  # Aufschrift auf die Kugel gelegt
        q, R = schrift('O2', b.L(0.7), 0.006, stoff(TINTE)), b.L(1.75)
        for v in q.data.vertices:
            v.co.z -= b.L(0.9)
            v.co.y -= math.sqrt(R * R - v.co.x ** 2 - v.co.z ** 2)
        b.dazu(bewege(q, (b.X(2.5), 0, b.H(g - 2.3))))
    for w_ in (-1, 1):
        for t in (-0.45, 0.45):
            b.strang([(2.5 + w_ * 1.15, g, t), (2.5 + w_ * 0.95, g - 1.5, t * 0.8)], 0.2, GLOCKE)
    b.turm(5.3, g - 5.2, 1.5, 5.2, 0, CREME, 'lack', 24, 0.02, None, 0.5)
    b.ringe(5.3, 1.5, 0, [(g - 4.4, 0.5, ORANGE, 'lack'), (g - 0.3, 0.3, STAHL, 'metall'), (g - 3.3, 0.12, STAHL, 'metall')])
    b.turm(7.4, g - 4.2, 1.7, 4.2, 0, 'fels5', 'lack', 24, 0.02, None, 0.5)
    b.ringe(7.4, 1.7, 0, [(g - 3.4, 0.5, TEAL, 'lack'), (g - 0.3, 0.3, STAHL, 'metall'), (g - 2.5, 0.12, STAHL, 'metall')])
    if b.fein:
        q = schrift('CH4', b.L(0.55), 0.006, stoff(TINTE))
        q.data.transform(Matrix.Translation((0, 0, b.H(g - 1.6))))
        b.dazu(bewege(wickle(q, lambda _: b.L(0.85), 0, 2), (b.X(8.25), 0, 0)))
    b.strang([(2.5, g - 3.9, 0), (2.5, g - 5, 0), (5.5, g - 5, 0)], 0.22, GLOCKE)
    b.strang([(6.7, g - 3, 0), (7.5, g - 3, 0)], 0.24, GLOCKE)
    b.strang([(3.6, g - 0.7, -0.5), (8.9, g - 0.7, -0.5)], 0.26, 'rost4')
    for x in (5.95, 8.25):
        b.strang([(x, g - 0.7, -0.5), (x, g - 0.7, -0.2)], 0.22, 'rost4')
    b.strang([(3.6, g - 0.7, -0.5), (3.4, g - 1.05, -0.32)], 0.22, 'rost4')
    b.kasten(5.65, g - 2.7, 0.75, 0.75, -0.38, 0.06, TINTE, 'metall', 0.01, 'lampenrahmen')


def raffinerielicht(b, g):
    b.kasten(5.75, g - 2.6, 0.55, 0.55, -0.42, 0.04, 'moos4', 'kunststoff', 0.01, 'betriebslampe')


# ---------- Orbitalstation: Einheit hier 1 m, Achse waagerecht, Boden des Modells = Unterkante der Tonne ----------
def legen(o, l, r):
    """Stehende Tonne (Höhe = Länge l) hinlegen: oben zeigt danach nach links, rechts im Bild nach oben"""
    for q in o if isinstance(o, list) else [o]:
        anwenden(q)
        q.data.transform(Matrix.Translation((l / 2, 0, r)) @ Matrix.Rotation(-math.pi / 2, 4, 'Y'))
    return o


def orbitmodul(id):
    """Tonne wie mod(): helle Hülle, farbiges Band bei 42 bis 56 %, Stahlringe an beiden Enden, zwei Fenster"""
    T = Teil(id, 'Bleche, Griffstangen und Nieten gebacken. Fenster vorn und hinten', BILD)
    l, r, farbe = T.m['w'] / 2, T.m['h'] / 4, T.m['farbe']
    R, H, S, W = lambda _: r - 0.02, stoff('stahl5'), stoff(STAHL, 'metall'), math.degrees(math.asin(0.35))
    seg = 40 if r > 1.5 else 32

    def tonne(fein):
        s, F, B = 128 if fein else seg, stoff(FUGE('stahl5')) if fein else H, stoff(farbe)
        p = [(r - 0.12, 0, S), (r - 0.03, 0), (r, 0.04), (r, 0.31), (r - 0.03, 0.35), (r - 0.035, 0.36, F), (r - 0.035, l * 0.42, B), (r - 0.006, l * 0.42), (r - 0.006, l * 0.56), (r - 0.035, l * 0.56, F), (r - 0.035, l - 0.36), (r - 0.03, l - 0.35, S), (r, l - 0.31), (r, l - 0.04), (r - 0.03, l), (r - 0.12, l)]
        if not fein:
            p = [(r - 0.03, 0, S), (r, 0.04), (r, 0.31), (r - 0.03, 0.35, H), (r - 0.022, l * 0.42, B), (r - 0.006, l * 0.42), (r - 0.006, l * 0.56), (r - 0.022, l * 0.56, H), (r - 0.03, l - 0.35, S), (r, l - 0.31), (r, l - 0.04), (r - 0.03, l)]
        o = [drehteil('tonne', p, s, S, unten=stoff('schiefer', 'metall'), oben=stoff('schiefer', 'metall'))]
        if fein:
            n = 4 if l > 4 else 3
            for a, b in ((0.37, l * 0.42 - 0.01), (l * 0.56 + 0.01, l - 0.37)):
                o += bleche(R, a, b, [22 + i * 360 / (n * 2) for i in range(n * 2)], 'stahl5')
                for h in (a + 0.06, b - 0.06):
                    o.append(nieten(R, h, 48, 'stahl3', 'metall', 0.016))
            for h in (0.17, l - 0.17):
                o.append(nieten(lambda _: r, h, 28, 'schiefer', 'metall', 0.028))
        return legen(o, l, r)

    def fenster(fein):
        o = []
        for k in (0.27, 0.75):
            for seite in (W, 180 - W):
                o += [aufsetzen(q, R, l * k * 2, seite) for q in bullauge(fein, 0.68, False)]
        return legen(o, l, r)

    def griffstangen(fein):
        o = []
        for a in (62, 118, 242, 298):
            c, s = math.sin(math.radians(a)), -math.cos(math.radians(a))
            for h0, h1 in ((0.5, l * 0.42 - 0.12), (l * 0.56 + 0.12, l - 0.5)):
                o.append(rohr('griff', [((r + d) * c, (r + d) * s, h) for d, h in ((-0.03, h0), (0.07, h0 + 0.03), (0.07, h1 - 0.03), (-0.03, h1))], 0.016, stoff(GOLD, 'metall'), 10 if fein else 5))
        return legen(o, l, r)

    for name, fn in (('tonne', tonne), ('fenster', fenster), ('griffe', griffstangen)):
        T.stueck(name, fn)
    T.fertig()
