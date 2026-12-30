"""Werkzeugkasten für das Raumfahrtzentrum, für Proben und Fundstücke. Gebaut wird in den Koordinaten der Zeichnung (js/render/spaceport.js,
js/render/itemart.js): x nach rechts, y nach unten, Ursprung am Boden, 1 Einheit = 1 m. Dazu kommt die Tiefe t, vorn ist negativ."""
from bauwerk import *

BLANK, BLANK2 = 'papier', '#ece7d7'  # hell gebacken, das Spiel färbt. Die zweite Farbe ist kaum zu unterscheiden, trennt aber die Flächen


def modell(id, bemerkung):
    T = Teil(id, bemerkung, STIL['masse'][id]['dichte'])
    if T.m['quelle'] == 'spaceport.js':  # Gebäude: Relief bis 30 cm, Schatten über mehrere Meter
        T.kaefig, T.strahl, T.abstand, T.ao_weite, T.flach_fein = 0.12, 0.4, 200, 2.5, True
    return T


def teil(T, name, fn, knoten='', dreh=(0, 0, 0)):
    """Stück aus fn(b) in Koordinaten der Zeichnung"""
    bau(T, name, fn, knoten, dreh, e=1.0, ox=0.0, hy=0.0)


# ---------- Mauerwerk ----------
def grundriss(b, ecken, y, h, farben, deckel=None, klasse='lack', name='mauer'):
    """Wände über einem Grundriss aus (x, t), gegen den Uhrzeigersinn von vorn links. Der Boden bleibt offen, das Dach auch, wenn deckel fehlt.
    farben: eine Farbe oder eine je Wand"""
    n = len(ecken)
    f = farben if isinstance(farben, (list, tuple)) else [farben] * n
    mats = [stoff(q, klasse) for q in dict.fromkeys([*f, *([deckel] if deckel else [])])]
    nr = {q: i for i, q in enumerate(dict.fromkeys([*f, *([deckel] if deckel else [])]))}
    bm = bmesh.new()
    u, o = ([bm.verts.new((b.X(x), t, b.H(q))) for x, t in ecken] for q in (y + h, y))
    for i in range(n):
        j = (i + 1) % n
        bm.faces.new((u[i], u[j], o[j], o[i])).material_index = nr[f[i]]
    if deckel:
        d = bm.faces.new(o)
        d.material_index = nr[deckel]
        if n > 4:
            bmesh.ops.triangulate(bm, faces=[d], ngon_method='EAR_CLIP')
    return b.dazu(werk_objekt(name, bm, mats))


def offen(o, *weg):
    """Entfernt Seiten, die nie zu sehen sind und nur Kartenfläche kosten: 'unten', 'oben', 'hinten', 'links', 'rechts'"""
    n = [{'unten': (0, 0, -1), 'oben': (0, 0, 1), 'hinten': (0, 1, 0), 'links': (-1, 0, 0), 'rechts': (1, 0, 0)}[w] for w in weg]
    bm = bmesh.new()
    bm.from_mesh(o.data)
    bmesh.ops.delete(bm, geom=[f for f in bm.faces if any(f.normal.dot(Vector(q)) > 0.9 for q in n)], context='FACES')
    bm.to_mesh(o.data)
    bm.free()
    return o


def tafeln(b, a0, a1, y0, y1, feld, farbe, t=None, x=None, aus=1, luft=0.05, dick=0.03, klasse='lack'):
    """Fassade aus dünnen Platten, nur im feinen Netz. t: Front in dieser Tiefe, a = x. x: Seitenwand an dieser Stelle, a = Tiefe, aus = Richtung nach außen"""
    if not b.fein:
        return
    nx, ny = max(1, round((a1 - a0) / feld[0])), max(1, round((y1 - y0) / feld[1]))
    for i in range(nx):
        for j in range(ny):
            p, q = a0 + (a1 - a0) * i / nx + luft / 2, a0 + (a1 - a0) * (i + 1) / nx - luft / 2
            r, s = y0 + (y1 - y0) * j / ny + luft / 2, y0 + (y1 - y0) * (j + 1) / ny - luft / 2
            if t is not None:
                b.kasten(p, r, q - p, s - r, t - dick / 2, dick, farbe, klasse, dick * 0.45, 'platte')
            else:
                b.dazu(quader('platte', sorted((x, x + aus * dick)), (p, q), (b.H(s), b.H(r)), stoff(farbe, klasse), dick * 0.45, 2))


def haus(b, x, y, w, h, t0, t1, farbe, seite=0.0, feld=(5, 5), fuss=1.0, dach=None, ruecksprung=0.5):
    """Baukörper wie block(): Front, abgesetzter dunkler Teil rechts, Sockel. Die Zeichnung täuscht rechts eine Seitenwand vor, hier springt die Wand dort zurück."""
    F = (lambda q: FUGE(q)) if b.fein else (lambda q: q)
    d, x1, xs = tint(farbe, -0.17), x + w, x + w - seite
    if seite:
        grundriss(b, [(x, t0), (xs, t0), (xs, t0 + ruecksprung), (x1, t0 + ruecksprung), (x1, t1), (x, t1)], y, h, [F(farbe), farbe, F(d), F(d), F(farbe), F(farbe)], dach)
        tafeln(b, xs, x1, y, y + h - fuss, feld, d, t=t0 + ruecksprung)
    else:
        grundriss(b, [(x, t0), (x1, t0), (x1, t1), (x, t1)], y, h, [F(farbe), F(d), F(farbe), F(farbe)], dach)
    tafeln(b, x, xs, y, y + h - fuss, feld, farbe, t=t0)
    tafeln(b, t0 + (ruecksprung if seite else 0), t1, y, y + h - fuss, feld, d, x=x1)
    tafeln(b, t0, t1, y, y + h - fuss, feld, farbe, x=x, aus=-1)
    if b.fein:  # Rückwand
        for q in range(max(1, round(w / feld[0]))):
            n = max(1, round(w / feld[0]))
            b.kasten(x + w * q / n + 0.03, y, w / n - 0.06, h - fuss, t1 + 0.015, 0.03, farbe, 'lack', 0.012, 'platte')
    if fuss:
        for a, l, t in ((x, w - seite, t0), *(((xs, seite, t0 + ruecksprung),) if seite else ())):
            b.kasten(a - (0.1 if a == x else 0), y + h - fuss, l + (0.1 if a == x else 0), fuss, t - 0.08, 0.2, 'stahl3', 'gummi', 0.05, 'sockel')
            if b.fein:
                b.kasten(a, y + h - fuss + 0.02, l, 0.2, t - 0.185, 0.03, 'stahl4', 'gummi', 0.01, 'sockelkante')


def fenster(b, x, y, n, w, h, luecke, t):
    """Fensterreihe wie windows(): Rahmen aus vier Leisten, Bank darunter, Scheibe zurückgesetzt, Spiegelstreifen gebacken"""
    for i in range(n):
        a = x + i * (w + luecke)
        for p, q, l, m in ((a - 0.18, y - 0.18, w + 0.36, 0.18), (a - 0.18, y + h, w + 0.36, 0.18), (a - 0.18, y, 0.18, h), (a + w, y, 0.18, h)):
            b.kasten(p, q, l, m, t - 0.07, 0.16, 'stahl2', 'metall', 0.012, 'rahmen')
        b.kasten(a - 0.3, y + h + 0.1, w + 0.6, 0.3, t - 0.16, 0.34, 'stahl5', 'lack', 0.015, 'bank')
        f = tint('see5', -0.12) if i % 3 == 1 else 'see5'
        b.kasten(a, y, w, h, t - 0.02, 0.04, f, 'kunststoff', 0, 'scheibe')
        if b.fein:
            b.zug([(a + 0.02, y + h - 0.02), (a + 0.02, y + h * 0.4), (a + w * 0.6, y + 0.02), (a + w - 0.02, y + 0.02), (a + w * 0.25, y + h - 0.02)], t - 0.042, 0.004, mische(f, 'creme', 0.28), 'kunststoff', 0, 'spiegelung')
            b.kasten(a + w / 2 - 0.03, y, 0.06, h, t - 0.06, 0.05, 'stahl2', 'metall', 0.01, 'sprosse')


def gitter(b, x, y, w, h, t):
    """Lüftungsgitter wie vent()"""
    b.kasten(x, y, w, h, t - 0.06, 0.14, 'stahl2', 'metall', 0.02, 'gitter')
    if b.fein:
        for i in range(4):
            b.kasten(x + 0.15, y + 0.16 + i * h / 4, w - 0.3, h / 9, t - 0.15, 0.06, 'stahl4', 'metall', 0.02, 'lamelle')


def fallrohr(b, x, y, h, t):
    b.strang([(x + 0.17, y, t - 0.2), (x + 0.17, y + h, t - 0.2)], 0.34, 'stahl4', 'metall', 8)
    if b.fein:
        for i in range(max(2, round(h / 5))):
            b.turm(x - 0.04, y + h * (i + 0.5) / max(2, round(h / 5)), 0.42, 0.16, t - 0.2, 'stahl3', 'metall', 10, 0.01)


def tuer(b, x, y, w, h, t, farbe='petrol3', fluegel=1):
    b.kasten(x, y, w, h, t - 0.03, 0.08, farbe, 'lack', 0.02, 'tuer')
    if b.fein:
        for i in range(fluegel):
            l = w / fluegel
            b.kasten(x + i * l + 0.12, y + 0.14, l - 0.24, h - 0.3, t - 0.085, 0.05, tint(farbe, 0.08), 'lack', 0.02, 'fluegel')
        b.kasten(x + w * 0.82 if fluegel == 1 else x + w / 2 - 0.2, y + h * 0.5, 0.1, 0.5, t - 0.14, 0.08, GOLD, 'metall', 0.02, 'griff')


def zeichen(b, x, y, r, t):
    """Wappen der Agentur, eben auf eine Wand gelegt"""
    if b.fein:
        for i, q in enumerate(wappen(lambda _: 2000.0, 0, r * 2, 5, 10)):
            anwenden(q)
            q.data.transform(Matrix.Translation((b.X(x), 2000.0 + t - 0.01 * i, b.H(y))))
            b.dazu(q)


def aufkugel(b, teile, R, x, y):
    """Legt flache Stücke, gebaut um (0, 0) mit y als Dicke nach vorn, auf die Vorderseite einer Kugel um (x, y)"""
    for o in teile:
        anwenden(o)
        bm = bmesh.new()
        bm.from_mesh(o.data)
        for achse in (Vector((1, 0, 0)), Vector((0, 0, 1))):
            for i in range(-int(R / 0.3), int(R / 0.3) + 1):
                bmesh.ops.bisect_plane(bm, geom=[*bm.verts, *bm.edges, *bm.faces], plane_co=achse * i * 0.3, plane_no=achse)
        for v in bm.verts:
            v.co.y -= math.sqrt(max(0.01, R * R - v.co.x ** 2 - v.co.z ** 2))
        bmesh.ops.triangulate(bm, faces=[f for f in bm.faces if len(f.verts) > 4])
        bm.to_mesh(o.data)
        bm.free()
        o.data.transform(Matrix.Translation((b.X(x), 0, b.H(y))))
        b.dazu(o)


def flachwappen(r):
    aus = wappen(lambda _: 2000.0, 0, r * 2, 5, 10)
    for i, q in enumerate(aus):
        anwenden(q)
        q.data.transform(Matrix.Translation((0, 2000.0 - 0.012 * i - 0.004, 0)))
    return aus


def antennenschuessel(b, r, lage):
    """Schüssel wie dish(): Halbkugel nach oben offen, leicht zum Betrachter geneigt, Dreibein mit rotem Empfänger. lage: Matrix"""
    n, s = (14, 72) if b.fein else (7, 28)
    w = [math.radians(6 + 84 * i / n) for i in range(n + 1)]
    d = max(0.1, r * 0.03)
    p = [(r * math.sin(a), -r * math.cos(a), stoff('stahl5')) for a in w] + [((r - d) * math.sin(a), -(r - d) * math.cos(a), stoff('stahl4')) for a in reversed(w)]
    aus = [drehteil('schuessel', p, s, stoff('stahl5'), unten=stoff('stahl5'), oben=stoff('stahl4'))]
    if b.fein:
        for i in range(12):
            a = TAU * i / 12
            aus.append(rohr('rippe', [((r + 0.03) * math.sin(q) * math.sin(a), -(r + 0.03) * math.sin(q) * math.cos(a), -(r + 0.03) * math.cos(q)) for q in w[1:]], r * 0.012, stoff('stahl3', 'metall'), 8))
    for i in range(3):
        a = TAU * (i + 0.25) / 3
        aus.append(rohr('strebe', [(r * 0.94 * math.sin(a) * 0.8, -r * 0.94 * math.cos(a) * 0.8, -r * 0.52), (0, 0, r * 0.85)], r * 0.03, stoff('schiefer', 'metall'), 12 if b.fein else 6))
    k = drehteil('empfaenger', [(r * 0.05, r * 0.74), (r * 0.1, r * 0.8), (r * 0.1, r * 0.9), (r * 0.05, r * 0.95)], 24 if b.fein else 10, stoff(ORANGE), unten=stoff(ORANGE), oben=stoff(ORANGE))
    for o in (*aus, k):
        anwenden(o)
        o.data.transform(lage @ Matrix.Rotation(0.24, 4, 'X'))
        b.dazu(o)


def ort(x, y, t=0.0, dreh=0.0):
    """Lage in der Zeichnung, dreh im Uhrzeigersinn wie rotate()"""
    return Matrix.Translation((x, t, -y)) @ Matrix.Rotation(dreh, 4, 'Y')


def drehkoerper(b, profil, x, y, t, farbe, klasse='lack', seg=24, achse='z', oben=True, unten=True, name='drehkoerper'):
    """Gedrehtes Stück aus (Halbmesser, Höhe nach oben), Fuß bei (x, y)"""
    m = stoff(farbe, klasse)
    o = drehteil(name, profil, 64 if b.fein else seg, m, unten=m if unten else None, oben=m if oben else None)
    o.data.transform(Matrix.Translation((b.X(x), t, b.H(y))) @ (Matrix.Rotation(math.pi / 2, 4, 'X') if achse == 't' else Matrix.Rotation(math.pi / 2, 4, 'Y') if achse == 'x' else Matrix()))
    return b.dazu(o)


def kugeltank_(id, farbe, wort):
    """Kugeltank auf vier Beinen, wie sphereTank()"""
    T = modell(id, 'Band, Schrift und Schweißnähte gebacken, Leiter hinten')

    def tank_(b):
        for x, t in ((-2.6, -1.5), (2.6, -1.5), (-2.6, 1.5), (2.6, 1.5)):
            b.strang([(x, 0, t), (x * 0.8, -4, t * 0.8)], 0.4, STAHL, 'metall', 10)
            b.turm(x - 0.45, -0.18, 0.9, 0.18, t, 'stahl3', 'metall', 12, 0.02)
        b.kugel(0, -5.4, 4, 0, CREME, 'lack', 40, 20)
        if b.fein:
            for h in (-2.6, 2.6):  # waagerechte Schweißnähte
                q = math.sqrt(16 - h * h)
                drehkoerper(b, [(q - 0.02, h - 0.03), (q + 0.02, h), (q - 0.02, h + 0.03)], 0, -5.4, 0, tint(CREME, -0.22), oben=False, unten=False)
            for i in range(10):
                a = TAU * (i + 0.5) / 10
                b.dazu(rohr('naht', [(4 * math.sin(w) * math.sin(a), -4 * math.sin(w) * math.cos(a), 5.4 - 4 * math.cos(w)) for w in [0.45 + 2.24 * k / 30 for k in range(31)]], 0.025, stoff(tint(CREME, -0.22)), 6))
            s = schrift(wort, 1.2, 0.03, stoff(TINTE))
            anwenden(s)
            s.data.transform(Matrix.Translation((-0.3, 0, -1.8)))
            aufkugel(b, [s], 4.02, 0, -5.4)
        n = 4
        drehkoerper(b, [(math.sqrt(16 - h * h) + 0.05, h) for h in [-0.5 + i / n for i in range(n + 1)]], 0, -5.4, 0, farbe, seg=40, oben=False, unten=False, name='band')
        b.strang([(0, -9.35, 0), (0, -9.3, 0)], 0.9, 'stahl3', 'metall', 12)
        b.strang([(0, -1.5, 0), (0, -0.6, 0), (-3.4, -0.6, 0.6)], 0.36, 'stahl3', 'metall', 10)
    teil(T, 'tank', tank_)
    T.fertig()


# ---------- Proben ----------
def gestein(b, seed, R=1.0, hoch=0.8, tief=0.85, ecken=26, klasse='gummi', zwei=lambda n, i: n.x + n.z * -0.8 > 0.38, rau=0.13, kante=0.02):
    """Kantiger Brocken in zwei hell gebackenen Farben. zwei(Normale, Nummer): gehört die Fläche zur zweiten Farbe?"""
    bm = bmesh.new()
    rng = np.random.default_rng(seed)
    for i in range(ecken):  # gleichmäßig verteilte Punkte, kräftig verrückt, darüber die kleinste Hülle: große, ungleiche Bruchflächen
        z = 1 - 2 * (i + 0.5) / ecken
        p = Vector((math.sqrt(1 - z * z) * math.cos(i * 2.399963), math.sqrt(1 - z * z) * math.sin(i * 2.399963), z)) + Vector(rng.uniform(-1, 1, 3)) * 0.3
        p = p.normalized() * (0.97 + rau * float(rng.uniform(-1, 1)))
        bm.verts.new((p.x * R, p.y * R * tief, p.z * R * hoch))
    huelle = bmesh.ops.convex_hull(bm, input=bm.verts[:])
    bmesh.ops.delete(bm, geom=[v for v in {*huelle['geom_interior'], *huelle['geom_unused']} if isinstance(v, bmesh.types.BMVert) and v.is_valid and not v.link_faces], context='VERTS')
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    bm.normal_update()
    farben, zweite = {}, set()
    for i, f in enumerate(bm.faces):
        z2 = zwei(f.normal, i)
        g = round(float(rng.random()) * 3) / 3 * 0.16 + (0.1 if f.normal.z < -0.3 else 0)
        n = mische(BLANK2 if z2 else BLANK, 'kohle', g)
        farben.setdefault(n, []).append(f)
        if z2:
            zweite.add(f'{n}|{klasse}')
    mats = []
    for n, l in farben.items():
        for f in l:
            f.material_index = len(mats)
        mats.append(stoff(n, klasse))
    seite = bm.faces.layers.int.new('abschnitt')
    for f in bm.faces:
        c = f.normal
        k = max(range(3), key=lambda i: abs(c[i]))
        f[seite] = 1 + 2 * k + (c[k] > 0)
    o = werk_objekt('brocken', bm, mats)
    if b.fein:
        fasen(o, kante, 2, 4)
    anwenden(o)
    return o, list(zweite)


def aussen(o, u):
    """Wo verlässt ein Strahl vom Ursprung in Richtung u den (gewölbten) Brocken?"""
    u = Vector(u).normalized()
    return u * min(f.center.dot(f.normal) / f.normal.dot(u) for f in o.data.polygons if f.normal.dot(u) > 1e-3)


def behalte(o, namen, drin=True):
    """Nur Flächen mit diesen Werkstoffen behalten"""
    weg = [i for i, m in enumerate(o.data.materials) if (m.name in namen) != drin]
    bm = bmesh.new()
    bm.from_mesh(o.data)
    bmesh.ops.delete(bm, geom=[f for f in bm.faces if f.material_index in weg], context='FACES')
    bm.to_mesh(o.data)
    bm.free()
    return o
