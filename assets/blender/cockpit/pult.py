"""Hauptpult. Vorlage: buildDash() in js/ego/cockpit-scene.js: Blendschutz mit Schlitzen, schräge Front in Petrol mit drei Bildschirmen, Lampenfeldern und rotem Stufenknopf, unten dunkler Sockel."""
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
from kabine import *

T = modell('pult', 'Stufenknopf als eigener Knoten, seine y-Achse ist der Druckweg. Bildschirme, Lampen, Schalter und Schilder setzt das Spiel davor', 0.008, 0.02)
PET, D_, RA, SW, ST, MS = stoff(PETROL_), stoff(NACHT), stoff(RAHMEN), stoff(SCHWARZ, 'kunststoff'), stoff(STAHL_, 'metall'), stoff(MESSING, 'metall')
OBEN = [(-0.66, -0.285, -1.13), (0.66, -0.285, -1.13), (0.62, -0.35, -1.74), (-0.62, -0.35, -1.74)]
FRONT = [(-0.66, -0.74, -0.92), (0.66, -0.74, -0.92), (0.66, -0.3, -1.15), (-0.66, -0.3, -1.15)]
SOCKEL = [(-0.66, -1.2, -1.0), (0.66, -1.2, -1.0), (0.66, -0.74, -0.92), (-0.66, -0.74, -0.92)]
SCHIRME = ((0, 0.24, 0.7, 0.4375), (-0.515, 0.13, 0.244, 0.183), (0.515, 0.13, 0.244, 0.183))
KNOPF = T4(pult(0.515, 0.33, 0.014).translation) @ RX(math.pi / 2 - NEIGUNG)


def oben(fein):
    return wand('tafel', D_, OBEN, fein, 0.06, saat=61) + tafel('deckel', D_, OBEN, fein, 0.05, 0.008, [q for x in (-0.4, 0, 0.4) for q in schlitze_(x, 0.16, 0.3, 0.09, 3)])


def wulst(fein):
    return [kiste('wulst', 1.36, 0.03, 0.05, 0, -0.288, -1.12, stoff('fels1', 'gummi'), fein, r=0.014, seg=3)]


def front(fein):
    """Grob eine Fläche mit Ausschnitt hinter dem großen Schirm, fein Tafeln mit Fassungen"""
    f = Feld(*FRONT)
    if not fein:
        bm = bmesh.new()
        xs, ys = (-0.66, -0.352, 0.352, 0.66), sorted({f.xy[0][1], *[(f.m.inverted() @ pult(0, v).translation).y for v in (0.461, 0.019)], f.xy[2][1]})
        g = [[bm.verts.new((x, y, 0)) for x in xs] for y in ys]
        for j in range(3):
            for i in range(3):
                if (i, j) != (1, 1):
                    bm.faces.new((g[j][i], g[j][i + 1], g[j + 1][i + 1], g[j + 1][i]))
        return [f.lege(netz('front', bm, [PET]))]
    o = [f.lege(platte('grund', f.xy, -0.0045, -0.006, stoff(SCHWARZ), True, 0.0002, 0.0005))]
    for x, v, w, h in ((-0.515, 0.13, 0.29, 0.226), (0.515, 0.13, 0.29, 0.226), (-0.515, 0.342, 0.29, 0.19), (0.515, 0.342, 0.29, 0.19), (-0.515, 0.468, 0.29, 0.054), (0.515, 0.468, 0.29, 0.054), (0, 0.24, 0.734, 0.488), (-0.515, 0.0075, 0.29, 0.013), (0.515, 0.0075, 0.29, 0.013)):
        o.append(setze(platte('tafel', rechteck(0, 0, w - 0.0026, h - 0.0026), 0, -0.0045, PET, True, 0.0012, 0.006), pult(x, v)))
    for x, v, w, h in ((-0.515, 0.342, 0.27, 0.17), (0.515, 0.342, 0.27, 0.17)):  # Schrauben der Lampenfelder
        for a in (-1, 1):
            for b in (-1, 1):
                n = niete(ST, True, 0.0045)
                n.data.transform(W4 @ pult(x + a * w / 2, v + b * h / 2))
                o.append(n)
    o += [q for m in lampenplaetze()[0] for q in fassung(m, 0.021, 0.014, True)]
    for c in range(12):
        m = pult((-0.64 if c < 6 else 0.4) + (c % 6) * 0.046, 0.44, 0) @ RX(math.pi / 2)
        o.append(dreh('mutter', [(0.0085, -0.0005), (0.0085, 0.003)], 6, stoff(GLOCKE, 'metall'), m, True, 0.0008, oben=stoff(GLOCKE, 'metall'), feinseg=6))
    return o


def sockel(fein):
    return wand('tafel', D_, SOCKEL, fein, 0.06, saat=64) + tafel('deckel', D_, SOCKEL, fein, 0.05, 0.01, schlitze_(0, 0.04, 0.5, 0.2, 5))


def wange(s):
    q = [(s * 0.66, -1.2, -1.0), (s * 0.66, -0.74, -0.92), (s * 0.66, -0.3, -1.15), (s * 0.62, -0.35, -1.74)]
    q = [q[0], q[3], q[2], q[1]] if s > 0 else q

    def f(fein):
        """Kein Trapez: die Seite ist ein verwundenes Viereck, im Netz zwei Dreiecke"""
        bm = bmesh.new()
        v = [bm.verts.new(W4 @ Vector(p)) for p in q]
        for i in ((0, 1, 2), (0, 2, 3)):
            bm.faces.new([v[k] for k in i])
        return [netz('wange', bm, [PET])]
    return f


def kanten(fein):
    o = []
    for s in (-1, 1):
        o += holm('schutz', (s * 0.66, -0.74, -0.92), (s * 0.66, -0.3, -1.15), 0.022, 0.022, RA, fein, False) + holm('schutz', (s * 0.66, -1.2, -1.0), (s * 0.66, -0.74, -0.92), 0.022, 0.022, RA, fein, False)
    return o + holm('schutz', (-0.66, -0.74, -0.92), (0.66, -0.74, -0.92), 0.022, 0.022, RA, fein, False)


def schirme(fein):
    o = []
    for x, v, w, h in SCHIRME:
        m = pult(x, v, -0.003)
        o += [bilderrahmen('rahmen', w, h, 0.024, 0, 0.022, RA, fein, m, 0.012, 0.004), setze(platte('mattscheibe', rechteck(0, 0, w, h), 0.0065, 0.0045, SW, fein, 0.0005, 0.002), m)]
    return o


def ring(fein):
    return [reif('ring', 0.046, 0.008, MS, T4(KNOPF.translation) @ RX(-NEIGUNG), fein, 44)]


def knopf_(fein):
    return [dreh('knopf', [(0.038, -0.013), (0.035, 0.009), (0.03, 0.013), (0.022, 0.011), (0.004, 0.0105)], 40, stoff(ROT, 'kunststoff'), KNOPF, fein, 0.0025, oben=stoff(ROT, 'kunststoff'), feinseg=96)]


for n, f in (('oben', oben), ('wulst', wulst), ('front', front), ('sockel', sockel), ('wange_r', wange(1)), ('wange_l', wange(-1)), ('kanten', kanten), ('schirme', schirme), ('ring', ring)):
    T.stueck(n, f)
T.stueck('knopf', knopf_, 'pult_knopf', W4 @ KNOPF @ ZURUECK)
T.gruppen = {'pult': 0, 'pult_knopf': 1}
T.fertig()
