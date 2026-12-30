"""Werkbank für alle Modelle: Formen, Modifier-Stapel, Abwicklung, Backen, Export.

Läuft mit Blender 4.0 bis 5.x. 1 Einheit = 1 m, oben = +Z, vorn = -Y. Der Export dreht auf +Y oben, vorn = +Z.
Maße in den Bauteil-Skripten stehen in Rasterzellen des Spiels (1 Zelle = 0,5 m) und werden mit z() umgerechnet.

Ablauf je Bauteil:
  Teil.stueck(name, bau)  bau(fein) liefert die Netze eines Stücks, einmal grob fürs Spiel, einmal fein zum Backen
  Teil.fertig()           Stapel anwenden, abwickeln, backen, prüfen, .glb und .blend schreiben, models.json ergänzen
"""
import bpy, bmesh, heapq, json, math, os, struct, sys, time, zlib
import numpy as np
from mathutils import Matrix, Vector

HIER = os.path.dirname(os.path.abspath(__file__))
WURZEL = os.path.dirname(os.path.dirname(HIER))
STIL = json.load(open(os.path.join(HIER, 'stil.json'), encoding='utf-8'))
PALETTE, KLASSE, ZELLE = STIL['palette'], STIL['klasse'], STIL['zelle']
DICHTE = 200          # Bildpunkte je Meter, für alle Raketenteile gleich. Bauten sind größer und im Spiel kleiner zu sehen, sie bekommen 100
FASE, FASE_SEG = 0.05, 2
KANTE = math.radians(38)  # ab hier gilt eine Kante als hart
RAND = 6              # Abstand der Inseln in Bildpunkten
TAU = math.tau


def z(*w):
    """Rasterzellen in Meter"""
    return w[0] * ZELLE if len(w) == 1 else tuple(x * ZELLE for x in w)


def argumente():
    a = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
    return {'schnell': '--schnell' in a, 'ziel': a[a.index('--ziel') + 1] if '--ziel' in a else os.path.join(WURZEL, 'build', 'models'), 'blend': '--ohne-blend' not in a}


# ---------- Farbe und Werkstoff ----------
def hexrgb(f):
    f = PALETTE.get(f, f)
    return [int(f[i:i + 2], 16) / 255 for i in (1, 3, 5)]


def mische(a, b, k):
    """Mischung zweier Palettenfarben, wie mix() im Spiel"""
    return '#' + ''.join('%02x' % round((x * (1 - k) + y * k) * 255) for x, y in zip(hexrgb(a), hexrgb(b)))


linear = lambda v: v / 12.92 if v <= 0.04045 else ((v + 0.055) / 1.055) ** 2.4


def stoff(farbe, klasse='lack'):
    """Werkstoff aus Palettenfarbe und Klasse. Rauheit und Metall kommen immer aus der Bibliothek des Spiels."""
    name = f'{farbe}|{klasse}'
    m = bpy.data.materials.get(name)
    if m:
        return m
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    n = m.node_tree.nodes['Principled BSDF']
    rgb = [linear(v) for v in hexrgb(farbe)] + [1]
    n.inputs['Base Color'].default_value = rgb
    n.inputs['Roughness'].default_value, n.inputs['Metallic'].default_value = KLASSE[klasse]
    e = m.node_tree.nodes.new('ShaderNodeEmission')
    e.name = 'farbe'
    e.inputs['Color'].default_value = rgb
    m.diffuse_color = rgb
    return m


# ---------- Formen ----------
def werk_objekt(name, bm, mats):
    me = bpy.data.meshes.new(name)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    _inseln(bm)
    bm.to_mesh(me)
    bm.free()
    for m in mats:
        me.materials.append(m)
    o = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(o)
    return o


def _inseln(bm):
    """Merkt je Fläche, zu welcher Seite des Körpers sie gehört. Fasen erben das, daraus werden später die Nähte."""
    lage = bm.faces.layers.int.get('insel') or bm.faces.layers.int.new('insel')
    bm.faces.ensure_lookup_table()
    teil = bm.faces.layers.int.get('abschnitt')
    offen, nr = set(bm.faces), 0
    while offen:
        stapel, nr = [offen.pop()], nr + 1
        while stapel:
            f = stapel.pop()
            f[lage] = nr
            for e in f.edges:
                if len(e.link_faces) == 2 and e.calc_face_angle(0) < math.radians(48):
                    for g in e.link_faces:
                        if g in offen and (not teil or g[teil] == f[teil]):
                            offen.discard(g)
                            stapel.append(g)
    if teil:
        bm.faces.layers.int.remove(teil)


def drehteil(name, profil, seg, mat, unten=None, oben=None, geschlossen=False):
    """Rotationskörper aus (Radius, Höhe[, Werkstoff ab hier]). Deckel bestehen aus Vierecken, nie aus Vielecken."""
    bm, mats, akt = bmesh.new(), [], mat
    def nr(m):
        if m not in mats:
            mats.append(m)
        return mats.index(m)
    ringe = [[bm.verts.new((p[0] * math.sin(TAU * i / seg), -p[0] * math.cos(TAU * i / seg), p[1])) for i in range(seg)] for p in profil]
    paare = list(zip(range(len(ringe)), range(1, len(ringe)))) + ([(len(ringe) - 1, 0)] if geschlossen else [])
    for a, b in paare:
        akt = profil[a][2] if len(profil[a]) > 2 else akt
        k = nr(akt)
        for i in range(seg):
            j = (i + 1) % seg
            bm.faces.new((ringe[a][i], ringe[a][j], ringe[b][j], ringe[b][i])).material_index = k
    for ring, m in ((ringe[0], unten), (ringe[-1], oben)):
        if m:
            k = nr(m)
            for i in range(seg // 2 - 1):
                bm.faces.new((ring[i], ring[i + 1], ring[seg - 2 - i], ring[seg - 1 - i])).material_index = k
    return werk_objekt(name, bm, mats)


def quader(name, x, y, h, mat, fase=0.0, seg=FASE_SEG):
    """Quader zwischen je zwei Grenzen, mit Fase als Modifier"""
    bm = bmesh.new()
    v = [bm.verts.new((a, b, c)) for a in x for b in y for c in h]
    for f in ((0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)):
        bm.faces.new([v[i] for i in f])
    o = werk_objekt(name, bm, [mat])
    if fase:
        fasen(o, fase, seg)
    return o


def rohr(name, punkte, r, mat, seg=10):
    """Rundrohr durch mehrere Punkte, an den Enden mit Viereckdeckeln geschlossen"""
    bm, P, ringe, quer = bmesh.new(), [Vector(p) for p in punkte], [], None
    for i, p in enumerate(P):
        t = ((P[i + 1] - p).normalized() if i < len(P) - 1 else Vector()) + ((p - P[i - 1]).normalized() if i else Vector())
        t.normalize()
        q = quer or (Vector((0, 1, 0)) if abs(t.y) < 0.9 else Vector((1, 0, 0)))
        quer = (q - t * q.dot(t)).normalized()
        s = t.cross(quer)
        dehnung = 1 / max(0.5, t.dot((P[i + 1] - p).normalized() if i < len(P) - 1 else (p - P[i - 1]).normalized()))
        ringe.append([bm.verts.new(p + (quer * math.cos(TAU * k / seg) + s * math.sin(TAU * k / seg)) * r * (dehnung if 0 < i < len(P) - 1 else 1)) for k in range(seg)])
    nr = bm.faces.layers.int.new('abschnitt')
    for i, (a, b) in enumerate(zip(ringe, ringe[1:])):
        for k in range(seg):
            bm.faces.new((a[k], a[(k + 1) % seg], b[(k + 1) % seg], b[k]))[nr] = i + 1
    for ring in (ringe[0], ringe[-1]):
        for k in range(seg // 2 - 1):
            bm.faces.new((ring[k], ring[k + 1], ring[seg - 2 - k], ring[seg - 1 - k]))
    return werk_objekt(name, bm, [mat])


def flaeche(name, punkte, dicke, mat):
    """Flaches Schild aus einem Umriss in x und Höhe, steht nach vorn um dicke ab. Nur für das feine Netz."""
    bm = bmesh.new()
    f = bm.faces.new([bm.verts.new((x, 0, h)) for x, h in punkte])
    neu = bmesh.ops.extrude_face_region(bm, geom=[f])['geom']
    bmesh.ops.translate(bm, vec=(0, -dicke, 0), verts=[g for g in neu if isinstance(g, bmesh.types.BMVert)])
    bmesh.ops.triangulate(bm, faces=[f for f in bm.faces if len(f.verts) > 4])
    return werk_objekt(name, bm, [mat])


def schrift(text, hoehe, dicke, mat, datei='Michroma.ttf'):
    """Schriftzug in Michroma, mittig um den Ursprung. Nur für das feine Netz. 1,75: Blender misst den Schriftgrad anders als der Browser."""
    pfad = os.path.join(HIER, 'schrift', datei)
    c = bpy.data.curves.new('schrift', 'FONT')
    c.font = bpy.data.fonts.load(pfad, check_existing=True)
    c.body, c.size, c.extrude, c.align_x, c.align_y, c.resolution_u = text, hoehe * 1.75, dicke / 2, 'CENTER', 'CENTER', 4
    o = bpy.data.objects.new('schrift', c)
    bpy.context.scene.collection.objects.link(o)
    me = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get()))
    bpy.data.objects.remove(o)
    me.transform(Matrix.Rotation(math.pi / 2, 4, 'X') @ Matrix.Translation((0, 0, dicke / 2)))
    me.materials.clear()
    me.materials.append(mat)
    n = bpy.data.objects.new('schrift', me)
    bpy.context.scene.collection.objects.link(n)
    return n


# ---------- Modifier ----------
def fasen(o, breite=FASE, seg=FASE_SEG, winkel=30):
    m = o.modifiers.new('Fase', 'BEVEL')
    m.width, m.segments, m.limit_method, m.angle_limit, m.use_clamp_overlap = breite, seg, 'ANGLE', math.radians(winkel), True
    return o


def runden(o, stufen=1):
    m = o.modifiers.new('Rundung', 'SUBSURF')
    m.levels = m.render_levels = stufen
    return o


def huelle(o, dicke, versatz=-1):
    m = o.modifiers.new('Hülle', 'SOLIDIFY')
    m.thickness, m.offset, m.use_even_offset = dicke, versatz, True
    return o


def reihe(o, anzahl, versatz):
    m = o.modifiers.new('Reihe', 'ARRAY')
    m.count, m.use_relative_offset, m.use_constant_offset, m.constant_offset_displace = anzahl, False, True, versatz
    return o


def kreis(o, anzahl):
    """Reihe rund um die Hochachse"""
    e = bpy.data.objects.new('achse', None)
    e.rotation_euler.z = TAU / anzahl
    bpy.context.scene.collection.objects.link(e)
    m = o.modifiers.new('Kranz', 'ARRAY')
    m.count, m.use_relative_offset, m.use_object_offset, m.offset_object = anzahl, False, True, e
    return o


def spiegel(o, achse=1):
    merkmal(o, 'gespiegelt', 1)
    m = o.modifiers.new('Spiegel', 'MIRROR')
    m.use_axis = [i == achse for i in range(3)]
    m.use_clip, m.merge_threshold = True, 1e-4
    return o


def anwenden(o):
    """Stapel ausrechnen und das Netz ersetzen"""
    bpy.context.view_layer.update()
    me = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get()))
    me.transform(o.matrix_world)
    if any(m.type == 'SUBSURF' for m in o.modifiers):  # Rundung verwischt die Seiten: neu bestimmen
        bm = bmesh.new()
        bm.from_mesh(me)
        _inseln(bm)
        bm.to_mesh(me)
        bm.free()
    o.modifiers.clear()
    o.matrix_world = Matrix()
    o.data = me
    return o


def bewege(o, v=(0, 0, 0), dreh=0.0, kipp=0.0, skala=(1, 1, 1)):
    """Verschieben, um die Hochachse drehen, zur Seite kippen. Wird beim Anwenden eingerechnet."""
    o.matrix_world = Matrix.Translation(v) @ Matrix.Rotation(dreh, 4, 'Z') @ Matrix.Rotation(kipp, 4, 'X') @ Matrix.Diagonal((*skala, 1))
    return o


def radius_aus(profil):
    """Radius eines Drehteils in Abhängigkeit von der Höhe"""
    p = sorted((q[1], q[0]) for q in profil)
    return lambda h: float(np.interp(h, [a for a, _ in p], [b for _, b in p]))


def wickle(o, r, winkel=0.0, schritt=5.0, hoch=0.0):
    """Legt ein flach gebautes Stück (x = Umfang, -y = nach außen) um einen Drehkörper. winkel 0 = vorn, 90 = rechts."""
    anwenden(o)
    bm = bmesh.new()
    bm.from_mesh(o.data)
    xs, hs = [v.co.x for v in bm.verts], [v.co.z for v in bm.verts]
    mitte = r((min(hs) + max(hs)) / 2)
    d = math.radians(schritt) * mitte
    for achse, lo, hi, s in ((0, min(xs), max(xs), d), (2, min(hs), max(hs), hoch)):
        k = math.floor(lo / s) + 1 if s else 0
        while s and k * s < hi - 1e-4:
            if k * s > lo + 1e-4:
                n = Vector((0, 0, 0))
                n[achse] = 1
                bmesh.ops.bisect_plane(bm, geom=[*bm.verts, *bm.edges, *bm.faces], dist=1e-6, plane_co=n * k * s, plane_no=n)
            k += 1
    for v in bm.verts:
        a, R = math.radians(winkel) + v.co.x / mitte, r(v.co.z) - v.co.y
        v.co = (R * math.sin(a), -R * math.cos(a), v.co.z)
    bm.to_mesh(o.data)
    bm.free()
    return o


def kopie(o):
    n = o.copy()
    n.data = o.data.copy()
    bpy.context.scene.collection.objects.link(n)
    return n


# ---------- Bauteil ----------
class Teil:
    def __init__(self, id, bemerkung='', dichte=DICHTE):
        self.dichte = dichte
        self.a, self.id, self.t0, self.bemerkung = argumente(), id, time.time(), bemerkung
        self.m = STIL['masse'][id]
        self.stuecke, self.anim, self.animationen = [], None, ['ausfahren']
        self.kaefig, self.strahl = 0.045, 0.12  # Abstand des Käfigs und Reichweite beim Backen in Metern
        self.ao_min = 0.0  # hellt Verdecktes auf, das sich später bewegt
        self.gruppen = {}  # Knoten, die beim Backen der Verdeckung beieinander bleiben: Name -> Nummer
        self.flach_fein = False  # auch das feine Netz mit gewichteten Normalen, wenn große ebene Tafeln an schmale Fasen grenzen
        self.umgebung = None  # liefert Körper, die beim Backen der Verdeckung im Raum stehen, aber nicht zum Modell gehören
        self.abstand, self.ao_weite = 50, 0.5  # Platz zwischen den Stücken beim Backen und Reichweite der Verdeckung, beides in Metern. Gebäude brauchen mehr
        self.eltern = {}  # Knoten, die an einem anderen Knoten hängen: Kind -> Träger
        bpy.ops.wm.read_factory_settings(use_empty=True)
        s = bpy.context.scene
        s.unit_settings.system, s.unit_settings.scale_length = 'METRIC', 1
        s.world = bpy.data.worlds.new('welt')
        print(f"[{id}] {self.m['name']}: Vorlage {self.m['w']} x {self.m['h']} Zellen = {self.m['w'] * ZELLE:g} x {self.m['h'] * ZELLE:g} m")

    def stueck(self, name, bau, knoten=None, drehpunkt=(0, 0, 0)):
        """bau(fein) liefert Objekte. knoten: eigener Name im .glb für bewegliche Teile. drehpunkt: Ort oder ganze Lage als Matrix"""
        self.stuecke.append((name, bau, knoten or self.id, drehpunkt))

    def fertig(self):
        fein, knoten = not self.a['schnell'], []
        aufbau = bpy.data.collections.new('Aufbau (Modifier offen)')
        bpy.context.scene.collection.children.link(aufbau)
        grob_o, fein_o = [], []
        for i, (name, bau, kn, dp) in enumerate(self.stuecke):
            if kn not in [k for k, _ in knoten]:
                knoten.append((kn, dp))
            g = [o for o in bau(False) if o]
            for o in g:
                o.name = f'{name}.{o.name}'
                q = kopie(o)
                q.name = 'Aufbau ' + o.name
                bpy.context.scene.collection.objects.unlink(q)
                aufbau.objects.link(q)
                anwenden(o)
            g = verbinde(g, name)
            merkmal(g, 'stueck', i)
            merkmal(g, 'knoten', [k for k, _ in knoten].index(kn))
            grob_o.append(g)
            if fein:
                f = verbinde([anwenden(o) for o in bau(True) if o], name + '.fein')
                glaetten(f)
                if self.flach_fein:
                    gewichten(f)
                f.data.transform(Matrix.Translation((i * self.abstand, 0, 0)))
                fein_o.append(f)
        netz = verbinde(grob_o, self.id)
        saubern(netz)
        glaetten(netz)
        gewichten(netz)
        naehte(netz, self.dichte < DICHTE)
        kante, dichte = abwickeln(netz, self.dichte)
        klassen = [m.name.split('|') for m in netz.data.materials]
        bericht = pruefe(netz, kante)
        karten = self.backe(netz, fein_o, kante, len(self.stuecke)) if fein else None
        self.werkstoffe(netz, klassen, karten)
        for f in fein_o:
            me = f.data
            bpy.data.objects.remove(f)
            bpy.data.meshes.remove(me)
        netz.name = 'netz'
        teile = self.trenne(netz, knoten)
        if self.anim:
            self.anim({o.name: o for o in teile})
        self.ausgabe(teile, bericht, kante, dichte, sorted({k for _, k in klassen}))

    def backe(self, netz, fein_o, kante, n):
        """Normalen und Farbe von fein auf grob mit eigenem Käfig. Die Stücke liegen dabei weit auseinander (abstand), damit nichts abfärbt.
        Verdeckung: einmal fein für Fugen und Nieten, einmal am ganzen Bauteil für Ecken, danach multipliziert."""
        s = bpy.context.scene
        s.render.engine = 'CYCLES'
        s.cycles.device, s.cycles.use_denoising = 'CPU', False
        s.world.light_settings.distance = self.ao_weite
        b = s.render.bake
        b.margin, b.margin_type = RAND, 'EXTEND'
        for o in bpy.context.scene.objects:
            o.hide_render = True
        ziel = netz.copy()
        ziel.data = netz.data.copy()
        s.collection.objects.link(ziel)
        verschiebe(ziel, self.abstand)
        kaefig = ziel.copy()
        kaefig.data = ziel.data.copy()
        s.collection.objects.link(kaefig)
        aufblasen(kaefig, self.kaefig)
        kaefig.hide_render = True
        ziel.data.materials.clear()
        netz2 = netz.copy()
        netz2.data = netz.data.copy()
        s.collection.objects.link(netz2)
        netz2.data.materials.clear()
        if len({k for _, _, k, _ in self.stuecke}) > 1:  # Bewegliches liegt beim Bauen ineinander, das gäbe falsche Schatten
            namen = list(dict.fromkeys(k for _, _, k, _ in self.stuecke))
            verschiebe(netz2, self.abstand, 'knoten', [self.gruppen.get(k, 100 + i) for i, k in enumerate(namen)] if self.gruppen else None)
        mat = bpy.data.materials.new('backen')
        mat.use_nodes = True
        knoten = mat.node_tree.nodes.new('ShaderNodeTexImage')
        mat.node_tree.nodes.active = knoten
        for o in (ziel, netz2):
            o.data.materials.append(mat)
            o.data.polygons.foreach_set('material_index', [0] * len(o.data.polygons))
        ziel.hide_render = False
        for f in fein_o:
            f.hide_render = False
        aus, drumherum = {}, self.umgebung() if self.umgebung else []

        def lauf(name, art, proben, kante, farbe=False, auswahl=True, fein=1, **mehr):
            """fein = 2: doppelt so groß backen und je vier Bildpunkte mitteln. Blender selbst glättet Kanten dabei nicht."""
            t = time.time()
            breite, hoch = kante[0] * fein, kante[1] * fein
            img = bpy.data.images.new(f'{self.id}_{name}', breite, hoch, alpha=False, float_buffer=False)
            img.colorspace_settings.name = 'sRGB' if farbe else 'Non-Color'
            knoten.image, s.cycles.samples = img, proben
            netz2.hide_render, ziel.hide_render = auswahl, not auswahl
            for f in fein_o:
                f.hide_render = not auswahl
            for u in drumherum:
                u.hide_render = auswahl
            waehle([*fein_o, ziel] if auswahl else [netz2], ziel if auswahl else netz2)
            opt = dict(use_selected_to_active=True, use_cage=True, cage_object=kaefig.name, cage_extrusion=0.0, max_ray_distance=self.strahl) if auswahl else {}
            bpy.ops.object.bake(type=art, margin=RAND * fein, use_clear=True, **opt, **mehr)
            px = np.empty(breite * hoch * 4, np.float32)
            img.pixels.foreach_get(px)
            px = px.reshape(hoch, breite, 4)[::-1, :, :3]
            if fein == 2:
                px = (px[::2, ::2] + px[1::2, ::2] + px[::2, 1::2] + px[1::2, 1::2]) / 4
                if art == 'NORMAL':
                    v = px * 2 - 1
                    px = v / np.maximum(np.linalg.norm(v, axis=2, keepdims=True), 1e-6) / 2 + 0.5
            aus[name] = (px * 255 + 0.5).astype(np.uint8)
            bpy.data.images.remove(img)
            print(f'[{self.id}]   {name}: {breite} x {hoch} px, {time.time() - t:.1f} s')

        halb = (kante[0] // 2, kante[1] // 2)
        lauf('normal', 'NORMAL', 4, kante, fein=2, normal_space='TANGENT')
        lauf('ao_fein', 'AO', 48, halb)
        lauf('ao_ganz', 'AO', 96, halb, auswahl=False)
        for m in bpy.data.materials:
            if m.use_nodes and 'farbe' in m.node_tree.nodes:
                nt = m.node_tree
                nt.links.new(nt.nodes['farbe'].outputs[0], next(k for k in nt.nodes if k.type == 'OUTPUT_MATERIAL').inputs['Surface'])
        lauf('farbe', 'EMIT', 1, kante, fein=2, farbe=True)
        for m in bpy.data.materials:
            if m.use_nodes and 'farbe' in m.node_tree.nodes:
                nt = m.node_tree
                nt.links.new(nt.nodes['Principled BSDF'].outputs[0], next(k for k in nt.nodes if k.type == 'OUTPUT_MATERIAL').inputs['Surface'])
        aus['ao'] = (aus.pop('ao_fein')[:, :, 0].astype(np.uint16) * aus.pop('ao_ganz')[:, :, 0] // 255).astype(np.uint8)
        aus['ao'] = (self.ao_min * 255 + aus['ao'] * (1 - self.ao_min) + 0.5).astype(np.uint8)
        for o in (ziel, kaefig, netz2, *drumherum):
            me = o.data
            bpy.data.objects.remove(o)
            bpy.data.meshes.remove(me)
        ordner = os.path.join(HIER, 'karten')
        os.makedirs(ordner, exist_ok=True)
        pfade = {}
        for k in ('farbe', 'normal', 'ao'):
            pfade[k] = os.path.join(ordner, f'{self.id}_{k}.png')
            png(pfade[k], aus[k])
        return pfade

    def werkstoffe(self, netz, klassen, karten):
        """Ein Werkstoff je Klasse, alle teilen sich dieselben drei Karten"""
        namen = sorted({k for _, k in klassen})
        idx = np.empty(len(netz.data.polygons), np.int32)
        netz.data.polygons.foreach_get('material_index', idx)
        neu = np.array([namen.index(k) for _, k in klassen], np.int32)[idx]
        bilder = {k: bpy.data.images.load(p) for k, p in karten.items()} if karten else {}
        for k, b in bilder.items():
            b.colorspace_settings.name = 'sRGB' if k == 'farbe' else 'Non-Color'
        netz.data.materials.clear()
        for k in namen:
            m = bpy.data.materials.new(k)
            m.use_nodes, m.use_backface_culling = True, k != 'glas'
            nt, bsdf = m.node_tree, m.node_tree.nodes['Principled BSDF']
            bsdf.inputs['Roughness'].default_value, bsdf.inputs['Metallic'].default_value = KLASSE[k]
            if bilder:
                def bild(art):
                    t = nt.nodes.new('ShaderNodeTexImage')
                    t.image = bilder[art]
                    return t
                nt.links.new(bild('farbe').outputs['Color'], bsdf.inputs['Base Color'])
                nm = nt.nodes.new('ShaderNodeNormalMap')
                nt.links.new(bild('normal').outputs['Color'], nm.inputs['Color'])
                nt.links.new(nm.outputs[0], bsdf.inputs['Normal'])
                g = nt.nodes.new('ShaderNodeGroup')
                g.node_tree = gltf_gruppe()
                nt.links.new(bild('ao').outputs['Color'], g.inputs['Occlusion'])
            if k == 'glas':
                bsdf.inputs['Alpha'].default_value = 0.3
                if hasattr(m, 'surface_render_method'):
                    m.surface_render_method = 'BLENDED'
                else:
                    m.blend_method = 'BLEND'
            netz.data.materials.append(m)
        netz.data.polygons.foreach_set('material_index', neu)

    def trenne(self, netz, knoten):
        """Bewegliche Teile werden eigene Objekte mit eigenem Drehpunkt"""
        if len(knoten) == 1:
            netz.name = netz.data.name = knoten[0][0]
            return [netz]
        wurzel = bpy.data.objects.new(self.id, None)
        bpy.context.scene.collection.objects.link(wurzel)
        teile = [wurzel]
        for i, (kn, dp) in enumerate(knoten):
            o = kopie(netz)
            o.name = o.data.name = kn
            bm = bmesh.new()
            bm.from_mesh(o.data)
            l = bm.faces.layers.int['knoten']
            bmesh.ops.delete(bm, geom=[f for f in bm.faces if f[l] != i], context='FACES')
            bm.to_mesh(o.data)
            bm.free()
            lage = dp if isinstance(dp, Matrix) else Matrix.Translation(dp)
            o.data.transform(lage.inverted())
            o.matrix_basis, o.parent = lage, wurzel
            teile.append(o)
        for kind, traeger in self.eltern.items():
            a, b = (next(o for o in teile if o.name == n) for n in (kind, traeger))
            a.matrix_basis, a.parent = b.matrix_basis.inverted() @ a.matrix_basis, b
        bpy.data.objects.remove(netz)
        return teile

    def ausgabe(self, teile, bericht, kante, dichte, klassen):
        os.makedirs(self.a['ziel'], exist_ok=True)
        for o in teile:
            for n in ('stueck', 'knoten', 'insel', 'gespiegelt'):
                if o.type == 'MESH' and n in o.data.attributes:
                    o.data.attributes.remove(o.data.attributes[n])
        waehle(teile, teile[0])
        pfad = os.path.join(self.a['ziel'], self.id + '.glb')
        draco = draco_da()
        bpy.ops.export_scene.gltf(filepath=pfad, export_format='GLB', use_selection=True, export_apply=True, export_yup=True, export_cameras=False, export_lights=False,
                                  export_extras=False, export_tangents=False, export_animations=bool(self.anim), export_image_format='AUTO', export_draco_mesh_compression_enable=draco,
                                  **({'export_merge_animation': 'NLA_TRACK'} if 'export_merge_animation' in bpy.ops.export_scene.gltf.get_rna_type().properties else {}),
                                  **(dict(export_draco_mesh_compression_level=6, export_draco_position_quantization=14, export_draco_normal_quantization=12, export_draco_texcoord_quantization=14) if draco else {}))
        if len(self.animationen) > 1:
            ordne(pfad, self.animationen)
        draco = hat_draco(pfad)
        if not draco:
            print('WARNUNG: Diese Blender-Ausgabe hat keine Draco-Bibliothek, das .glb bleibt unkomprimiert. Bitte Blender von blender.org nehmen.')
        quelle = self.m.get('quelle', 'rocketart.js')
        eintrag = {'datei': self.id + '.glb', 'name': self.m['name'], 'lod': [[o.name for o in teile if o.type == 'MESH']], 'klassen': klassen, 'ersetzt': f"js/{quelle if '/' in quelle else 'render/' + quelle}: {self.m.get('vorlage', self.id)}", **bericht,
                   'karten': {'farbe': kante, 'normal': kante, 'ao': (kante[0] // 2, kante[1] // 2)} if not self.a['schnell'] else None, 'dichte': round(dichte), 'kB': round(os.path.getsize(pfad) / 1024), 'draco': draco,
                   'animationen': self.animationen if self.anim else [], 'blender': bpy.app.version_string, 'bemerkung': self.bemerkung}
        verzeichnis(self.a['ziel'], self.id, eintrag)
        if self.a['blend']:
            for bild in bpy.data.images:
                if bild.filepath:
                    bild.filepath = '//karten/' + os.path.basename(bild.filepath)
            bpy.data.orphans_purge(do_recursive=True)
            bpy.context.preferences.filepaths.save_version = 0
            blend = os.path.join(HIER, self.id + '.blend')
            bpy.ops.wm.save_as_mainfile(filepath=blend, compress=True, relative_remap=False)
        print(f"[{self.id}] fertig: {bericht['dreiecke']} Dreiecke, {kante[0]} x {kante[1]} px, {eintrag['kB']} kB, {time.time() - self.t0:.0f} s")


# ---------- Netz ----------
def waehle(objs, aktiv):
    bpy.context.view_layer.update()
    for o in bpy.context.view_layer.objects:
        if o:
            o.select_set(False)
    for o in objs:
        o.select_set(True)
    bpy.context.view_layer.objects.active = aktiv


def verbinde(objs, name):
    """Mehrere Netze zu einem, gleiche Werkstoffe zusammengelegt"""
    bm, mats = bmesh.new(), []
    for o in objs:
        me = o.data
        for m in me.materials:
            if m not in mats:
                mats.append(m)
        k = np.empty(len(me.polygons), np.int32)
        me.polygons.foreach_get('material_index', k)
        if len(k):
            me.polygons.foreach_set('material_index', np.array([mats.index(m) for m in me.materials], np.int32)[k])
        bm.from_mesh(me)
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    for m in mats:
        me.materials.append(m)
    n = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(n)
    for o in objs:
        alt = o.data
        bpy.data.objects.remove(o)
        if not alt.users:
            bpy.data.meshes.remove(alt)
    return n


def merkmal(o, name, wert):
    a = o.data.attributes.get(name) or o.data.attributes.new(name, 'INT', 'FACE')
    a.data.foreach_set('value', [wert] * len(o.data.polygons))


def verschiebe(o, d, nach='stueck', platz=None):
    """Rückt jedes Stück um d mal seine Nummer zur Seite"""
    bm = bmesh.new()
    bm.from_mesh(o.data)
    l = bm.faces.layers.int[nach]
    for v in bm.verts:
        if v.link_faces:
            i = v.link_faces[0][l]
            v.co.x += d * (platz[i] if platz else i)
    bm.to_mesh(o.data)
    bm.free()


def aufblasen(o, d):
    """Käfig: jede Ecke wandert nach außen, gleiche Eckenfolge. Die Richtung gewichtet Flächen nach Größe,
    sonst kippen die Fasen den Strahl und gebackene Linien werden wellig."""
    me = o.data
    n, c = np.zeros((len(me.vertices), 3)), np.empty(len(me.vertices) * 3, np.float32)
    for p in me.polygons:
        n[list(p.vertices)] += np.array(p.normal) * (p.area + 1e-7)
    n /= np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-12)
    me.vertices.foreach_get('co', c)
    me.vertices.foreach_set('co', (c.reshape(-1, 3) + n * d).astype(np.float32).ravel())
    me.update()


def saubern(o):
    """Doppelte Ecken zusammenlegen, je Stück getrennt, lose und entartete Teile löschen"""
    bm = bmesh.new()
    bm.from_mesh(o.data)
    l, gruppen = bm.faces.layers.int['stueck'], {}
    for v in bm.verts:
        if v.link_faces:
            gruppen.setdefault(v.link_faces[0][l], []).append(v)
    for g in gruppen.values():
        bmesh.ops.remove_doubles(bm, verts=[v for v in g if v.is_valid], dist=1e-5)
    bmesh.ops.dissolve_degenerate(bm, edges=bm.edges, dist=1e-6)
    bmesh.ops.triangulate(bm, faces=[f for f in bm.faces if len(f.verts) > 4])  # Fasen lassen an Deckelecken einzelne Sechsecke stehen
    bmesh.ops.delete(bm, geom=[v for v in bm.verts if not v.link_faces], context='VERTS')
    bm.to_mesh(o.data)
    bm.free()


def glaetten(o):
    """Shade Auto Smooth: weich, außer an Kanten über dem Grenzwinkel"""
    me = o.data
    bm = bmesh.new()
    bm.from_mesh(me)
    for f in bm.faces:
        f.smooth = True
    for e in bm.edges:
        e.smooth = len(e.link_faces) == 2 and e.calc_face_angle(0) < KANTE
    bm.to_mesh(me)
    bm.free()
    if hasattr(me, 'use_auto_smooth'):  # Blender 4.0
        me.use_auto_smooth, me.auto_smooth_angle = True, math.pi


def gewichten(o):
    """Weighted Normals am Ende des Stapels, harte Kanten bleiben"""
    m = o.modifiers.new('Gewichtete Normalen', 'WEIGHTED_NORMAL')
    m.mode, m.weight, m.keep_sharp = 'FACE_AREA', 50, True
    waehle([o], o)
    bpy.ops.object.modifier_apply(modifier=m.name)


def naehte(o, fasenringe=False):
    """Nähte an den Grenzen der Körperseiten. Ringe werden hinten aufgeschnitten."""
    bm = bmesh.new()
    bm.from_mesh(o.data)
    l, sp = bm.faces.layers.int['insel'], bm.faces.layers.int.get('gespiegelt')
    for e in bm.edges:
        f = e.link_faces
        e.seam = len(f) != 2 or f[0][l] != f[1][l] or e.calc_face_angle(0) > math.radians(58) or bool(sp and f[0][sp] and f[0].calc_center_median().y * f[1].calc_center_median().y < 0)
    for chart in _seiten(bm) if fasenringe else ():  # weite Zylinder: der Fasenring lässt sich weder mit dem Mantel noch mit dem Deckel sauber abrollen
        schraeg = {f for f in chart if 0.6 < abs(f.normal.z) < 0.8}
        if len(schraeg) >= 24 and len(schraeg) < len(chart):
            for e in {e for f in schraeg for e in f.edges if len(e.link_faces) == 2}:
                e.seam = e.seam or (e.link_faces[0] in schraeg) != (e.link_faces[1] in schraeg)
    for chart in _seiten(bm):  # schmale Ringe um die Hochachse in Achtel teilen, sie versperren sonst die Karte
        ecken = {v for f in chart for v in f.verts}
        mitte = sum((v.co.xy for v in ecken), Vector((0, 0))) / len(ecken)
        weite = 2 * max((v.co.xy - mitte).length for v in ecken)
        if sum(f.calc_area() for f in chart) < 0.13 * weite ** 2:
            for e in {e for f in chart for e in f.edges}:
                a, b = (v.co.xy - mitte for v in e.verts)
                if min(a.length, b.length) > 0.06 and a.normalized().dot(b.normalized()) > 1 - 1e-6:
                    k = math.atan2(a.y, a.x) / TAU * 8
                    if abs(k - round(k)) < 3e-3:
                        e.seam = True
    for chart in _seiten(bm):  # Mantel mit Boden ohne Naht dazwischen, ein Topf: am Übergang trennen, sonst wird er zur verzerrten Scheibe
        n = sum((f.normal * f.calc_area() for f in chart), Vector())
        n.normalize()
        wand = {f for f in chart if abs(f.normal.dot(n)) < 0.35}
        if sum(f.calc_area() for f in wand) > 0.45 * sum(f.calc_area() for f in chart) and len(_raender(chart)) == 1:
            if os.environ.get('NAHTPROBE'):
                print('TOPF', len(chart), len(wand))
            for e in {e for f in wand for e in f.edges if len(e.link_faces) == 2}:
                e.seam = e.seam or (e.link_faces[0] in wand) != (e.link_faces[1] in wand)
    for chart in _seiten(bm):
        n = sum((f.normal * f.calc_area() for f in chart), Vector())
        if n.length > 0 and all(f.normal.dot(n.normalized()) > 0.8 for f in chart):
            continue
        while True:
            schleifen = _raender(chart)
            if not schleifen:  # rundum geschlossen, etwa eine Kugel: am Äquator teilen
                h = sum(f.calc_center_median().z for f in chart) / len(chart)
                for e in {e for f in chart for e in f.edges}:
                    if (e.link_faces[0].calc_center_median().z - h) * (e.link_faces[1].calc_center_median().z - h) < 0:
                        e.seam = True
                break
            if len(schleifen) < 2:
                break
            weg = _weg(chart, schleifen)
            if not weg:
                break
            for e in weg:
                e.seam = True
            if len(schleifen) == 2:
                break
    bm.to_mesh(o.data)
    bm.free()


def _seiten(bm):
    """Zusammenhängende Flächen zwischen den Nähten"""
    offen, aus = set(bm.faces), []
    while offen:
        stapel, chart = [offen.pop()], []
        while stapel:
            f = stapel.pop()
            chart.append(f)
            for e in f.edges:
                if not e.seam:
                    for g in e.link_faces:
                        if g in offen:
                            offen.discard(g)
                            stapel.append(g)
        aus.append(chart)
    return aus


def _raender(chart):
    kanten = {e for f in chart for e in f.edges if e.seam}
    schleifen = []
    nach = {}
    for e in kanten:
        for v in e.verts:
            nach.setdefault(v, []).append(e)
    while kanten:
        stapel, ecken = [kanten.pop()], set()
        while stapel:
            e = stapel.pop()
            for v in e.verts:
                ecken.add(v)
                for k in nach[v]:
                    if k in kanten:
                        kanten.discard(k)
                        stapel.append(k)
        schleifen.append(ecken)
    return schleifen


def _weg(chart, schleifen):
    """Kürzester Schnitt zwischen zwei Rändern, möglichst auf der Rückseite"""
    innen = {}
    for f in chart:
        for e in f.edges:
            if not e.seam:
                for a, b in (e.verts, reversed(e.verts)):
                    innen.setdefault(a, set()).add((b, e))
    ziel = set().union(*schleifen[1:])
    ys = [v.co.y for f in chart for v in f.verts]
    lo, sp = min(ys), max(max(ys) - min(ys), 1e-6)
    haufen, kosten, von, nr = [], {}, {}, 0
    for v in schleifen[0]:
        kosten[v] = 0
        heapq.heappush(haufen, (0, nr, v))
        nr += 1
    while haufen:
        k, _, v = heapq.heappop(haufen)
        if k > kosten[v]:
            continue
        if v in ziel:
            weg = []
            while v in von:
                v, e = von[v]
                weg.append(e)
            return weg
        for w, e in innen.get(v, ()):
            q = k + e.calc_length() * (1 + 12 * (1 - ((v.co.y + w.co.y) / 2 - lo) / sp))
            if q < kosten.get(w, 1e9):
                kosten[w], von[w] = q, (v, e)
                nr += 1
                heapq.heappush(haufen, (q, nr, w))
    return None


def _uv(me):
    a = np.empty(len(me.loops) * 2, np.float32)
    me.uv_layers.active.data.foreach_get('uv', a)
    return a.reshape(-1, 2)


def _dreiecke(me):
    me.calc_loop_triangles()
    n = len(me.loop_triangles)
    l, v, c = np.empty(n * 3, np.int32), np.empty(n * 3, np.int32), np.empty(len(me.vertices) * 3, np.float32)
    me.loop_triangles.foreach_get('loops', l)
    me.loop_triangles.foreach_get('vertices', v)
    me.vertices.foreach_get('co', c)
    return l.reshape(-1, 3), c.reshape(-1, 3)[v].reshape(-1, 3, 3)


GROESSEN = [(256, 256), (512, 256), (512, 512), (1024, 512), (1024, 1024), (2048, 1024), (2048, 2048)]


def abwickeln(o, DICHTE):
    """Abwickeln, überall gleiche Dichte, kleinste Kartengröße wählen, in die alles passt"""
    me = o.data
    me.uv_layers.new(name='UVMap')
    waehle([o], o)
    bpy.ops.object.mode_set(mode='EDIT')
    bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.uv.unwrap(method='ANGLE_BASED', fill_holes=True, margin=0)
    bpy.ops.uv.select_all(action='SELECT')
    bpy.ops.uv.average_islands_scale()
    bpy.ops.object.mode_set(mode='OBJECT')
    tri, raum = _dreiecke(me)
    flaeche3 = np.linalg.norm(np.cross(raum[:, 1] - raum[:, 0], raum[:, 2] - raum[:, 0]), axis=1).sum() / 2
    uv = _uv(me).astype(np.float64)
    t = uv[tri]
    a, b = t[:, 1] - t[:, 0], t[:, 2] - t[:, 0]
    uv *= math.sqrt(flaeche3 / (np.abs(a[:, 0] * b[:, 1] - a[:, 1] * b[:, 0]).sum() / 2)) * DICHTE  # ab hier in Bildpunkten
    inseln = _uvinseln(me)
    for ecken in inseln:  # jede Insel so drehen, dass ihr Rahmen am kleinsten ist
        p = uv[ecken] - uv[ecken].mean(0)
        w = np.radians(np.arange(0, 90, 1.5))
        x, y = np.outer(np.cos(w), p[:, 0]) - np.outer(np.sin(w), p[:, 1]), np.outer(np.sin(w), p[:, 0]) + np.outer(np.cos(w), p[:, 1])
        k = (np.ptp(x, axis=1) * np.ptp(y, axis=1) + 0.02 * np.ptp(x, axis=1)).argmin()
        uv[ecken] = np.stack([x[k] - x[k].min(), y[k] - y[k].min()], 1)
    gehoert = np.empty(len(me.loops), np.int32)
    for n, ecken in enumerate(inseln):
        gehoert[ecken] = n
    je = [[] for _ in inseln]
    for p, n in zip(uv[tri], gehoert[tri[:, 0]]):
        je[n].append(p)
    for breite, hoch in GROESSEN:
        if flaeche3 * DICHTE ** 2 > 0.92 * breite * hoch:
            continue
        for f in (1,) if breite * hoch < 2048 ** 2 else (1, 0.95, 0.9, 0.85, 0.8):
            lage = _packen([np.array(p) * f for p in je], breite, hoch)
            if lage:
                aus = np.empty_like(uv)
                for ecken, (x, y, dreh, h) in zip(inseln, lage):
                    p = uv[ecken] * f
                    aus[ecken] = (np.stack([h - p[:, 1], p[:, 0]], 1) if dreh else p) + (x, y)
                me.uv_layers.active.data.foreach_set('uv', (aus / (breite, hoch)).astype(np.float32).ravel())
                return (breite, hoch), DICHTE * f
    raise SystemExit(f'{o.name}: passt nicht auf 2048 px, bitte aufteilen')


def _uvinseln(me):
    """Eckenlisten der zusammenhängenden Stücke zwischen den Nähten"""
    vater = list(range(len(me.polygons)))
    def wurzel(i):
        while vater[i] != i:
            vater[i] = vater[vater[i]]
            i = vater[i]
        return i
    an = {}
    for p in me.polygons:
        for k in p.edge_keys:
            an.setdefault(k, []).append(p.index)
    for e in me.edges:
        f = an.get(e.key, ())
        if not e.use_seam and len(f) == 2:
            vater[wurzel(f[0])] = wurzel(f[1])
    g = {}
    for p in me.polygons:
        g.setdefault(wurzel(p.index), []).extend(p.loop_indices)
    return [np.array(v) for v in g.values()]


def _packen(inseln, breite, hoch):
    """Legt jede Insel als Rasterbild an die tiefste freie Stelle, auch in die Lücken anderer. Große zuerst."""
    z_ = max(4, max(breite, hoch) // 256)
    W, H = breite // z_, hoch // z_
    belegt, lage = np.zeros((H, W), np.float32), [None] * len(inseln)
    belegt[0] = belegt[-1] = belegt[:, 0] = belegt[:, -1] = 1
    def maske(p):
        m = np.zeros(np.ceil(p.reshape(-1, 2).max(0)[::-1] / z_).astype(int) + 3, np.float32)
        for d in p / z_ + 1:
            x0, y0 = np.floor(d.min(0)).astype(int)
            x1, y1 = np.ceil(d.max(0)).astype(int) + 1
            gx, gy = np.meshgrid(np.arange(x0, x1) + 0.5, np.arange(y0, y1) + 0.5)
            q = (d[1, 0] - d[0, 0]) * (d[2, 1] - d[0, 1]) - (d[1, 1] - d[0, 1]) * (d[2, 0] - d[0, 0])
            if abs(q) > 1e-9:
                u = ((gx - d[0, 0]) * (d[2, 1] - d[0, 1]) - (gy - d[0, 1]) * (d[2, 0] - d[0, 0])) / q
                v = ((d[1, 0] - d[0, 0]) * (gy - d[0, 1]) - (d[1, 1] - d[0, 1]) * (gx - d[0, 0])) / q
                m[y0:y1, x0:x1][(u >= 0) & (v >= 0) & (u + v <= 1)] = 1
            for i in range(3):
                n = int(np.abs(d[i] - d[i - 1]).max() * 2) + 2
                k = np.linspace(d[i], d[i - 1], n).astype(int)
                m[k[:, 1], k[:, 0]] = 1
        w = m.copy()  # eine Zelle Abstand ringsum
        w[1:] += m[:-1]
        w[:-1] += m[1:]
        m = w.copy()
        w[:, 1:] += m[:, :-1]
        w[:, :-1] += m[:, 1:]
        return (w > 0).astype(np.float32)
    for n in sorted(range(len(inseln)), key=lambda i: -np.prod(np.ptp(inseln[i].reshape(-1, 2), axis=0)) - np.ptp(inseln[i].reshape(-1, 2), axis=0).max() * 40):
        p, best, F = inseln[n], None, np.fft.rfft2(belegt)
        oben = p[:, :, 1].max()
        for dreh in (False, True):
            m = maske(np.stack([oben - p[:, :, 1], p[:, :, 0]], 2) if dreh else p)
            if m.shape[0] > H or m.shape[1] > W:
                continue
            frei = np.fft.irfft2(F * np.conj(np.fft.rfft2(m, (H, W))), (H, W))[:H - m.shape[0] + 1, :W - m.shape[1] + 1] < 0.5
            k = frei.ravel().argmax()
            if frei.flat[k]:
                y, x = divmod(int(k), frei.shape[1])
                if best is None or y + m.shape[0] < best[0]:
                    best = (y + m.shape[0], x, y, dreh, m)
        if best is None:
            return None
        _, x, y, dreh, m = best
        belegt[y:y + m.shape[0], x:x + m.shape[1]] += m
        lage[n] = ((x + 1) * z_, (y + 1) * z_, dreh, oben)
    return lage


def pruefe(o, kante):
    """Zählt Dreiecke und Vielecke und sucht doppelt belegte Bildpunkte"""
    me = o.data
    ecken = [p for p in me.polygons if len(p.vertices) > 4]
    vielecke = len(ecken)
    for p in ecken[:4]:
        print('     Vieleck bei', [round(v, 2) for v in p.center], len(p.vertices), 'Ecken')
    tri, raum = _dreiecke(me)
    t = _uv(me)[tri] * np.array(kante)
    belegt, doppelt = np.zeros((kante[1], kante[0]), np.uint8), 0
    for p in t:
        x0, y0 = np.floor(p.min(0)).astype(int)
        x1, y1 = np.ceil(p.max(0)).astype(int)
        gx, gy = np.meshgrid(np.arange(x0, x1) + 0.5, np.arange(y0, y1) + 0.5)
        d = (p[1, 0] - p[0, 0]) * (p[2, 1] - p[0, 1]) - (p[1, 1] - p[0, 1]) * (p[2, 0] - p[0, 0])
        if abs(d) < 1e-9 or not gx.size:
            continue
        u = ((gx - p[0, 0]) * (p[2, 1] - p[0, 1]) - (gy - p[0, 1]) * (p[2, 0] - p[0, 0])) / d
        v = ((p[1, 0] - p[0, 0]) * (gy - p[0, 1]) - (p[1, 1] - p[0, 1]) * (gx - p[0, 0])) / d
        belegt[y0:y1, x0:x1] += ((u > 1e-3) & (v > 1e-3) & (u + v < 1 - 1e-3)).astype(np.uint8)
    doppelt = int((belegt > 1).sum())
    if doppelt:  # Wo? Hilft beim Nachbessern der Nähte
        ys, xs = np.nonzero(belegt > 1)
        for x, y in list(zip(xs, ys))[::max(1, doppelt // 6)]:
            m = [i for i, p in enumerate(t) if p[:, 0].min() <= x + 0.5 <= p[:, 0].max() and p[:, 1].min() <= y + 0.5 <= p[:, 1].max()]
            print('     doppelt bei', [tuple(round(float(q), 2) for q in raum[i].mean(0)) for i in m[:4]])
    c = np.array([v.co for v in me.vertices])
    mass = [round(float(v), 3) for v in np.concatenate([c.min(0), c.max(0)])]
    print(f'[{o.name}]   Netz: {len(tri)} Dreiecke, {vielecke} Vielecke, {doppelt} doppelte Bildpunkte, {100 * (belegt > 0).mean():.0f} % der Karte belegt, Maße {mass}')
    return {'dreiecke': len(tri), 'vielecke': vielecke, 'uv_doppelt': doppelt, 'mass': mass}


# ---------- Dateien ----------
def png(pfad, a):
    """Schreibt 8-Bit-PNG, Graustufen oder RGB, je Zeile mit dem günstigeren Filter"""
    a = a[:, :, None] if a.ndim == 2 else a
    h, b, k = a.shape
    roh = a.reshape(h, b * k)
    links = np.zeros_like(roh)
    links[:, k:] = roh[:, :-k]
    oben = np.zeros_like(roh)
    oben[1:] = roh[:-1]
    f = np.stack([roh, roh - links, roh - oben])
    wahl = np.minimum(f, 256 - f.astype(np.int16)).sum(2).argmin(0)
    zeilen = np.concatenate([wahl[:, None].astype(np.uint8), f[wahl, np.arange(h)].astype(np.uint8)], 1)
    block = lambda t, d: struct.pack('>I', len(d)) + t + d + struct.pack('>I', zlib.crc32(t + d))
    with open(pfad, 'wb') as d:
        d.write(b'\x89PNG\r\n\x1a\n' + block(b'IHDR', struct.pack('>IIBBBBB', b, h, 8, 2 if k == 3 else 0, 0, 0, 0)) + block(b'IDAT', zlib.compress(zeilen.tobytes(), 9)) + block(b'IEND', b''))


def gltf_gruppe():
    """Knotengruppe, an der der Export die Verdeckungskarte erkennt"""
    g = bpy.data.node_groups.get('glTF Material Output')
    if not g:
        g = bpy.data.node_groups.new('glTF Material Output', 'ShaderNodeTree')
        g.interface.new_socket('Occlusion', in_out='INPUT', socket_type='NodeSocketFloat')
        g.nodes.new('NodeGroupInput')
    return g


def draco_da():
    """Der Exporter weiß selbst, ob seine Bibliothek vorhanden ist"""
    import io_scene_gltf2
    return bool(io_scene_gltf2.is_draco_available()) if hasattr(io_scene_gltf2, 'is_draco_available') else True


def ordne(pfad, namen):
    """Der Exporter sortiert Bewegungen nach dem Alphabet. Die erste soll aber die Ruhe sein."""
    d = open(pfad, 'rb').read()
    n = struct.unpack('<I', d[12:16])[0]
    j = json.loads(d[20:20 + n])
    j['animations'].sort(key=lambda a: namen.index(a['name']))
    t = json.dumps(j, ensure_ascii=False, separators=(',', ':')).encode()
    t += b' ' * (-len(t) % 4)
    with open(pfad, 'wb') as f:
        f.write(d[:8] + struct.pack('<III', len(d) - n + len(t), len(t), 0x4E4F534A) + t + d[20 + n:])


def hat_draco(pfad):
    """Entscheidend ist, was in der Datei steht"""
    with open(pfad, 'rb') as d:
        kopf = d.read(20)
        return b'KHR_draco_mesh_compression' in d.read(struct.unpack('<I', kopf[12:16])[0])


def verzeichnis(ordner, id, eintrag):
    """Trägt das Bauteil in models.json ein. Eine Sperrdatei schützt, wenn mehrere Blender zugleich laufen."""
    pfad, sperre = os.path.join(ordner, 'models.json'), os.path.join(ordner, '.sperre')
    for _ in range(200):
        try:
            os.close(os.open(sperre, os.O_CREAT | os.O_EXCL))
            break
        except FileExistsError:
            time.sleep(0.05)
    try:
        j = json.load(open(pfad, encoding='utf-8')) if os.path.exists(pfad) else {}
        j[id] = eintrag
        with open(pfad, 'w', encoding='utf-8') as d:
            json.dump(dict(sorted(j.items())), d, ensure_ascii=False, indent=1)
            d.write('\n')
    finally:
        os.remove(sperre)
