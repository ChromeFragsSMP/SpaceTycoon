"""Wiederkehrende Baugruppen: Blechmantel, Nieten, Klappe, Lüftung, Leitung, Tank, Glocke.
Alle Lagen sind aus js/render/rocketart.js übernommen: x von links über die Breite w, hier als Winkel um die Achse."""
import random

from werk import *

CREME, ORANGE, TEAL, STAHL, DUNKEL, GOLD, GLOCKE, TINTE = 'papier', 'rot3', 'petrol3', 'stahl4', 'stahl2', 'gold3', 'stahl3', 'stahl1'
HEISS = [mische('stahl3', 'rost3', 0.35), mische('stahl3', 'rost3', 0.6)]
FUGE = lambda f: mische(f, 'kohle', 0.5)


def winkel(x, w):
    """Lage x in der Seitenansicht als Winkel, 0 = vorn Mitte"""
    return math.degrees(math.asin(max(-1, min(1, 2 * x / w - 1))))


def bleche(r, unten, oben, stoesse, farbe, klasse='lack', dicke=0.012, luft=0.02, hoch=0.0):
    """Ein Ring gewölbter Bleche. stoesse: Winkel der senkrechten Fugen. Dazwischen bleibt eine echte Fuge."""
    aus, R = [], r((unten + oben) / 2)
    st = sorted(s % 360 for s in stoesse)
    for i, a in enumerate(st):
        b = st[(i + 1) % len(st)] + (360 if i == len(st) - 1 else 0)
        halb = math.radians(b - a) * R / 2 - luft / 2
        q = quader('blech', (-halb, halb), (-dicke, 0.01), (unten + luft / 2, oben - luft / 2), stoff(farbe, klasse), 0.004)
        aus.append(wickle(q, lambda h: r(h) - dicke, (a + b) / 2, 3, hoch))
    return aus


def nieten(r, hoehe, anzahl, farbe, klasse='lack', gross=0.02, vorsprung=0.0):
    """Nietenreihe rundum: eine Niete, Array-Modifier, dann um den Körper gelegt"""
    n = drehteil('niete', [(gross, 0), (gross * 0.86, gross * 0.35), (gross * 0.5, gross * 0.55)], 8, stoff(farbe, klasse), oben=stoff(farbe, klasse))
    n.data.transform(Matrix.Rotation(math.pi / 2, 4, 'X'))
    U = TAU * r(hoehe)
    n.data.transform(Matrix.Translation((-U / 2 + U / anzahl / 2, -vorsprung, hoehe)))
    return wickle(reihe(n, anzahl, (U / anzahl, 0, 0)), r, 0, 360)


def klappe(r, x, w, unten, breite, hoch, farbe, fein, klasse='lack', seite=0):
    """Wartungsklappe mit Rahmenfuge und vier Schrauben"""
    a, h, aus = winkel(x + breite / 2, w) + seite, z(unten), []
    b, H = z(breite), z(hoch)
    aus.append(wickle(quader('klappe', (-b / 2, b / 2), (-0.016, 0.005), (h, h + H), stoff(farbe, klasse), 0.008, 2 if fein else 1), r, a))
    if fein:
        for x0, x1, h0, h1 in ((-b / 2 - 0.02, b / 2 + 0.02, h - 0.02, h), (-b / 2 - 0.02, b / 2 + 0.02, h + H, h + H + 0.02), (-b / 2 - 0.02, -b / 2, h, h + H), (b / 2, b / 2 + 0.02, h, h + H)):
            aus.append(wickle(quader('fuge', (x0, x1), (-0.003, 0.01), (h0, h1), stoff(FUGE(farbe), klasse)), r, a))
        for sx in (-1, 1):
            for sh in (0.055, H - 0.055):
                s = drehteil('schraube', [(0.018, 0), (0.018, 0.006), (0.014, 0.009)], 12, stoff(DUNKEL, klasse), oben=stoff(DUNKEL, klasse))
                s.data.transform(Matrix.Translation((sx * (b / 2 - 0.055), -0.016, h + sh)) @ Matrix.Rotation(math.pi / 2, 4, 'X'))
                aus.append(wickle(s, r, a, 360))
    return aus


def schlitze(r, x, w, unten, breite, hoch, n, farbe, fein, klasse='lack', seite=0):
    """Lüftung: Rahmen mit schräg gestellten Lamellen vor dunklem Grund"""
    a, h, b, H, aus = winkel(x + breite / 2, w) + seite, z(unten), z(breite), z(hoch), []
    aus.append(wickle(quader('grund', (-b / 2, b / 2), (-0.004 if fein else -0.014, 0.005), (h, h + H), stoff('kohle' if fein else farbe, klasse), 0 if fein else 0.008, 1), r, a))
    if fein:
        s = H / n
        for i in range(n):
            q = quader('lamelle', (-b / 2 + 0.01, b / 2 - 0.01), (-0.018, -0.002), (0, s * 0.55), stoff(farbe, klasse), 0.004)
            q.data.transform(Matrix.Translation((0, 0, h + s * (i + 0.42))) @ Matrix.Rotation(-0.35, 4, 'X'))
            aus.append(wickle(q, r, a))
        for x0, x1 in ((-b / 2 - 0.012, -b / 2 + 0.012), (b / 2 - 0.012, b / 2 + 0.012)):
            aus.append(wickle(quader('rahmen', (x0, x1), (-0.018, 0.005), (h, h + H), stoff(farbe, klasse), 0.004), r, a))
        for h0, h1 in ((h - 0.012, h + 0.012), (h + H - 0.012, h + H + 0.012)):
            aus.append(wickle(quader('rahmen', (-b / 2, b / 2), (-0.018, 0.005), (h0, h1), stoff(farbe, klasse), 0.004), r, a))
    return aus


def leitung(r, x, w, unten, oben, fein, seite=0):
    """Kabelkanal mit Schellen, steht wirklich vor dem Mantel"""
    a = winkel(x, w) + seite
    aus = [wickle(quader('kanal', (-0.04, 0.04), (-0.05, 0.02), (z(unten), z(oben)), stoff(mische('papier', DUNKEL, 0.7), 'metall'), 0.02, 3 if fein else 1), r, a)]
    n = max(2, round((oben - unten) / 1.4))
    s = quader('schelle', (-0.07, 0.07), (-0.06, 0.02), (-0.035, 0.035), stoff(DUNKEL, 'metall'), 0.012, 3 if fein else 1)
    s.data.transform(Matrix.Translation((0, 0, z(unten + (oben - unten) / n / 2))))
    aus.append(wickle(reihe(s, n, (0, 0, z((oben - unten) / n))), r, a))
    return aus


def schild(r, text, hoehe, gross, farbe, x, w, klasse='lack', seite=0):
    """Schriftzug auf dem Mantel, nur im feinen Netz"""
    s = schrift(text, z(gross), 0.006, stoff(farbe, klasse))
    s.data.transform(Matrix.Translation((0, 0, z(hoehe))))
    return wickle(s, r, winkel(x, w) + seite, 1.2, 0.05)


def wappen(r, hoehe, gross, x, w, seite=0):
    """Wappen der Agentur: Rakete über einem Halbkreis, Umriss aus emblem()"""
    R, aus = z(gross), []
    kr = lambda q, cx, ch, a0=0.0, a1=TAU, n=48: [(cx + q * math.sin(a0 + (a1 - a0) * i / n), ch + q * math.cos(a0 + (a1 - a0) * i / n)) for i in range(n + (a1 - a0 < TAU - 1e-6))]
    def bez(p, q, s, n=10):
        return [tuple((1 - t) ** 2 * p[k] + 2 * t * (1 - t) * q[k] + t * t * s[k] for k in (0, 1)) for t in (i / n for i in range(n))]
    aus.append(flaeche('grund', kr(R, 0, 0), 0.004, stoff(ORANGE)))
    boden = [(px, ph) for px, ph in kr(0.95 * R, 0, -1.15 * R, n=96) if math.hypot(px, ph) <= 0.86 * R]
    boden.sort()
    unten = [(0.86 * R * math.sin(a), -0.86 * R * math.cos(a)) for a in np.linspace(math.atan2(boden[-1][0], -boden[-1][1]), math.atan2(boden[0][0], -boden[0][1]), 24)][1:-1]
    aus.append(flaeche('boden', boden + unten, 0.007, stoff(CREME)))
    halb = bez((0, 0.78 * R), (0.32 * R, 0.3 * R), (0.18 * R, -0.1 * R)) + [(0.18 * R, -0.1 * R)]
    aus.append(flaeche('rakete', halb + [(-px, ph) for px, ph in reversed(halb) if px > 1e-6], 0.007, stoff(CREME)))
    for o in aus:
        o.data.transform(Matrix.Translation((0, 0, z(hoehe))))
        wickle(o, r, winkel(x, w) + seite, 1.5, 0.05)
    return aus


def boden(R, h, nach_oben, farbe, klasse, seg):
    """Eingezogener Tankboden, sichtbar sobald sich eine Stufe trennt"""
    s = 1 if nach_oben else -1
    return [(R - 0.09, h), (R - 0.12, h - s * 0.05, stoff(farbe, klasse)), (R * 0.68, h - s * 0.13), (R * 0.3, h - s * 0.18)]


def tank(id, streifen):
    """Tank wie tank() in rocketart.js: Stahlringe, Blechschüsse, Farbband, Leitung, Klappe, Lüftung, Schrift, Wappen"""
    T = Teil(id, 'Nieten, Fugen, Schrift und Lamellen gebacken; Ringe, Leitung und Klappen als Geometrie')
    w, h, R = T.m['w'], T.m['h'], z(T.m['w'] / 2)
    H, k, ST, L = z(h), min(0.34, h * 0.12), stoff(STAHL, 'metall'), stoff(CREME)
    K, name, haut = z(k), T.m['name'].replace('Tank ', ''), R - 0.018
    r = lambda _: haut
    band = (h / 2 - 0.42, h / 2 + 0.42) if h >= 3 else (k + 0.12, k + 0.42)

    def mantel(fein):
        seg = 160 if fein else 56 if w > 4 else 48 if w > 2 else 32
        g, innen = 0.012 if fein else 0, stoff(FUGE(CREME))
        p = [(R - 0.09, 0, ST), (R, 0), (R, K), (haut - g, K, innen if fein else L), (haut - g, H - K), (R, H - K, ST), (R, H), (R - 0.09, H)]
        p = [*reversed(boden(R, 0, False, CREME, 'lack', seg)[1:]), *p, *boden(R, H, True, CREME, 'lack', seg)[1:]]
        p = [(q[0], q[1], L if i < 3 or i >= len(p) - 4 else (q[2] if len(q) > 2 else ST)) if len(q) > 2 or i < 3 or i >= len(p) - 4 else q for i, q in enumerate(p)]
        o = [fasen(drehteil('mantel', p, seg, ST, unten=ST, oben=ST), 0.012 if not fein else 0.01, 1 if not fein else 3)]
        if not fein:
            return o
        schnitte = [K] + [z(h - y) for y in reversed(range(2, h, 2)) if y < h - 0.6 and abs(y - h / 2) > 0.8] + [H - K]
        for i, (a, b) in enumerate(zip(schnitte, schnitte[1:])):
            vorn = [winkel(q, 1) for q in ((0.2, 0.62) if i % 2 else (0.08, 0.4, 0.92))]
            o += bleche(r, a, b, vorn + [180 - q for q in vorn] + ([90, -90] if i % 2 else []), CREME)
        for a, b in [band] + ([(h / 2 - 0.82, h / 2 - 0.62), (h / 2 + 0.62, h / 2 + 0.82)] if h >= 6 else []):
            o.append(drehteil('band', [(haut + 0.0015, z(a)), (haut + 0.0015, z(b))], seg, stoff(streifen)))
        n = 2 * round(w * 4.5)
        o += [nieten(r, z(q), n, mische(CREME, DUNKEL, 0.5)) for q in (k + 0.16, h - k - 0.16)]
        for q in (0.5 * k, h - 0.5 * k):
            o.append(nieten(lambda _: R, z(q), n // 2, DUNKEL, 'metall', 0.016))
        if h >= 3:
            for s in (0, 180):
                o.append(schild(lambda _: haut + 0.0015, name, h / 2 - 0.03, 0.52 if w > 2 else 0.36, CREME, w * 0.42, w, seite=s))
                if h >= 8 and w > 2:
                    o += wappen(r, h * 0.78, w * 0.14, w * 0.42, w, s)
        return o
    T.stueck('mantel', mantel)
    if h >= 4:
        gross = w > 4
        T.stueck('klappen', lambda fein: [o for s in (0, 180) for o in klappe(r, w * 0.24, w, k + 0.42, 0.8 if gross else 0.58 if w > 2 else 0.3, 0.54, CREME, fein, seite=s) + schlitze(r, w * 0.48, w, k + 0.5, 0.7 if gross else 0.48 if w > 2 else 0.24, 0.38, 4, CREME, fein, seite=s)])
    if w > 2:
        T.stueck('leitung', lambda fein: [o for s in ((0, 180) if h > 2 else (0,)) for o in leitung(r, w * 0.76 + 0.08, w, k + 0.2, h - k - 0.2, fein, s)])
    T.fertig()


def glocke_profil(a, b, hoch, n):
    """Halbmesser der Düse wie bell(): t^0,62 vom Hals zum Mund, Höhe nach oben positiv"""
    return [(z((a + (b - a) * (t / n) ** 0.62) / 2), z(hoch * (1 - t / n))) for t in range(n, -1, -1)]


def glocke(fein, a, b, hoch, farbe, rippen, seg=40):
    """Düsenglocke: Drehteil, Hülle nach innen, Spannringe, Kühlröhrchen, angelaufener Mund"""
    n = 7
    p = glocke_profil(a, b, hoch, 28 if fein else 6)
    q = [(r, h, stoff(HEISS[1] if h < z(hoch / n) - 1e-6 else HEISS[0] if h < z(2 * hoch / n) - 1e-6 else farbe, 'metall')) for r, h in p]
    q[0] = (*p[0], stoff(mische(farbe, 'kohle', 0.45), 'metall'))
    q.insert(1, (float(np.interp(z(0.1), [h for _, h in p], [r for r, _ in p])), z(0.1), q[1][2]))
    q = sorted(q, key=lambda e: e[1])
    seg = 120 if fein else seg
    aus = [huelle(drehteil('glocke', q, seg, stoff(farbe, 'metall')), 0.03)]
    r = radius_aus(p)
    for i in range(1, rippen + 1):
        h = z(hoch * (1 - i / (rippen + 0.6)))
        R, m = r(h), stoff(mische(farbe, 'kohle', 0.3), 'metall')
        aus.append(fasen(drehteil('ring', [(r(h - 0.016) - 0.004, h - 0.016), (R + 0.014, h - 0.016), (R + 0.014, h + 0.016), (r(h + 0.016) - 0.004, h + 0.016)], seg, m), 0.006, 3) if fein else drehteil('ring', [(r(h - 0.016) - 0.004, h - 0.016), (R + 0.014, h - 0.014), (R + 0.014, h + 0.014), (r(h + 0.016) - 0.004, h + 0.016)], seg, m))
    if fein:
        n = round(TAU * z(b / 2) / 0.1)
        for i in range(n):
            t = TAU * (i + 0.5) / n
            aus.append(rohr('kuehlrohr', [((R + 0.002) * math.sin(t), -(R + 0.002) * math.cos(t), h) for R, h in p[1:]], 0.012, stoff(mische(farbe, 'kohle', 0.12), 'metall'), 6))
    aus.append(drehteil('hals', [(r(z(hoch)) + 0.03, z(hoch) - 0.06), (r(z(hoch)) + 0.03, z(hoch)), (r(z(hoch)) - 0.02, z(hoch) + 0.05)], seg // 2, stoff(DUNKEL, 'metall'), unten=stoff('kohle', 'metall'), oben=stoff(DUNKEL, 'metall')))
    return aus


def schubring(T, hoch, text=None):
    """Schubring über dem Triebwerk, wie mount(): zwei Fugen, Nieten, Rippen"""
    w, h, R = T.m['w'], T.m['h'], z(T.m['w'] / 2)
    u, o, M = z(h - hoch), z(h), stoff(DUNKEL, 'metall')
    r = lambda _: R - 0.004
    def bau(fein):
        g = 0.012
        f1, f2 = o - z(hoch * 0.14), o - z(hoch * 0.82)
        p = [(R * 0.3, u), (R, u)]  # unten geschlossen, sonst blickt man von schräg unten hindurch
        for f in (f2, f1):
            p += [(R, f - 0.018), (R - g, f - 0.01), (R - g, f + 0.004), (R, f + 0.012)] if fein else []
        p += [(R, o), (R - 0.1, o), (R - 0.13, o - 0.06), (R * 0.3, o - 0.06)]
        aus = [fasen(drehteil('ring', p, 160 if fein else 56 if w > 4 else 48 if w > 2 else 32, M, unten=M, oben=stoff('schiefer', 'metall')), 0.012 if not fein else 0.006, 1 if not fein else 2)]
        if fein:
            aus.append(nieten(r, o - z(hoch * (0.5 if not text else 0.93)), 2 * w * 3, STAHL, 'metall'))
            if text:
                aus += [schild(r, text, h - hoch * 0.52, 0.42, CREME, w / 2, w, 'metall', s) for s in (0, 180)]
        return aus
    T.stueck('schubring', bau)


# ---------- Aus den Pilotteilen verallgemeinert ----------
def trennring(id, bolzen_zahl):
    """Trennring wie hazard() in rocketart.js"""
    T = Teil(id, f'Warnband gebacken, {bolzen_zahl} Sprengbolzen als Geometrie')
    w = T.m['w']
    R, H, S, seg = z(w / 2), z(1), stoff('schiefer', 'metall'), 56 if w > 4 else 48 if w > 2 else 32
    a, b = z(0.26), z(0.74)

    def ring(fein):
        p = [(R * 0.3, 0.05), (R - 0.13, 0.05), (R - 0.1, 0), (R, 0), (R, a), (R - 0.012, a, stoff(GOLD)), (R - 0.012, b), (R, b, S), (R, H), (R - 0.1, H), (R - 0.13, H - 0.05), (R * 0.3, H - 0.05)]
        o = [fasen(drehteil('ring', p, 160 if fein else seg, S, unten=S, oben=S), 0.01, 3 if fein else 1)]
        if fein:
            o += warnband(lambda _: R - 0.012, a, b)
            o += [nieten(lambda _: R, q, 8 * w, STAHL, 'metall', 0.014) for q in (a / 2, (H + b) / 2)]
        return o

    def bolzen(fein):
        q = quader('bolzen', (-0.045, 0.045), (-R + 0.004, -R + 0.06), (0.03, H - 0.03), stoff(DUNKEL, 'metall'), 0.014, 3 if fein else 1)
        q.data.transform(Matrix.Rotation(TAU / bolzen_zahl / 2, 4, 'Z'))
        return [kreis(q, bolzen_zahl)]
    T.stueck('ring', ring)
    T.stueck('bolzen', bolzen)
    T.fertig()


def warnband(r, a, b):
    """Schräge Streifen rundum, 0,31 m geteilt wie in der Vorlage"""
    U, h = TAU * r(a), b - a
    n = round(U / z(0.62))
    s = flaeche('streifen', [(0, a), (U / n / 2, a), (U / n / 2 + h, b), (h, b)], 0.002, stoff(TINTE))
    s.data.transform(Matrix.Translation((-U / 2 - h / 2, 0, 0)))
    return [wickle(reihe(s, n, (U / n, 0, 0)), r, 0, 2)]


def uebergang(id, band, farbe):
    """Kegelstumpf zwischen zwei Rumpfbreiten. band: Farbband von oben in Zellen"""
    T = Teil(id, 'Kegelstumpf aus acht Blechen')
    ru, H, ST, S = z(T.m['w'] / 2), z(T.m['h']), stoff(STAHL, 'metall'), stoff('schiefer')
    ro = ru - z(1)
    aussen = radius_aus([(ru, 0), (ro, H)])
    haut = lambda h: aussen(h) - 0.014

    def mantel(fein):
        g = 0.012 if fein else 0
        a, b = z(0.24), H - z(0.24)
        p = [(ru * 0.3, 0.09, S), (ru - 0.14, 0.09, ST), (ru - 0.1, 0.0), (ru, 0), (aussen(a), a), (haut(a) - g, a, stoff(FUGE(CREME) if fein else CREME)), (haut(b) - g, b), (aussen(b), b, ST), (ro, H), (ro - 0.08, H), (ro - 0.12, H - 0.07, S), (ro * 0.3, H - 0.07)]
        o = [fasen(drehteil('mantel', p, 160 if fein else 48, ST, unten=S, oben=S), 0.012 if not fein else 0.008, 1 if not fein else 2)]
        if fein:
            o += bleche(haut, a, b, [22.5 + 45 * i for i in range(8)], CREME)
            o.append(drehteil('band', [(haut(q) + 0.0015, q) for q in (H - z(band[1]), H - z(band[0]))], 160, stoff(farbe)))
            o += [nieten(haut, q, n, mische(CREME, DUNKEL, 0.25)) for q, n in ((a + 0.07, round(32 * ru)), (b - 0.07, round(36 * ro)))]
            o += [nieten(aussen, q, n, DUNKEL, 'metall', 0.016) for q, n in ((0.06, round(21 * ru)), (H - 0.06, round(24 * ro)))]
        return o
    T.stueck('mantel', mantel)
    T.stueck('klappe', lambda fein: [q for s in (0, 180) for q in klappe(haut, 0.95 if ru > 1.2 else 0.55, 4 if ru > 1.2 else 3, 0.36, 0.5, 0.26, CREME, fein, seite=s)])
    T.fertig()


def fallschirm(id, oben, haube_h):
    """Gestreifte Haube auf dunklem Fuß. oben: Halbmesser der Spitze, haube_h: Höhe des Fußes in Zellen"""
    T = Teil(id, 'Zwölf Bahnen, abwechselnd rot und creme, Nähte gebacken')
    H, F, R = z(T.m['h']), z(haube_h), z(T.m['w'] / 2)
    kegel = radius_aus([(R, F - 0.01), (z(oben), H)])

    def haube(fein):
        g = 0.006 if fein else 0
        p = [(kegel(F) - 0.03, F - 0.01)] + [(kegel(q) - g, q) for q in (F + 0.02, (F + H) / 2, H - 0.03)] + [(z(oben) - 0.025, H), (z(0.2), H)]
        o = [fasen(drehteil('haube', p, 144 if fein else 40, stoff(CREME, 'stoff'), oben=stoff(DUNKEL, 'stoff')), 0.012, 3 if fein else 2, 20)]
        if fein:
            for i in range(12):
                b = math.radians(30) * kegel((F + H) / 2) / 2
                q = quader('bahn', (-b, b), (-0.001, 0.004), (F, H - 0.02), stoff(ORANGE if i % 2 == 0 else CREME, 'stoff'), 0.003)
                o.append(wickle(q, kegel, 30 * i, 2, 0.1))
        return o

    def fuss(fein):
        D = stoff(DUNKEL, 'metall')
        o = [fasen(drehteil('fuss', [(z(0.3), 0), (R, 0), (R, F), (z(0.6), F)], 144 if fein else 40, D, unten=D, oben=D), 0.014, 3 if fein else 2)]
        if fein:
            o.append(nieten(lambda _: R, F / 2, 24, STAHL, 'metall', 0.013))
        return o
    T.stueck('haube', haube)
    T.stueck('fuss', fuss)
    T.fertig()


def hitzeschild(id, tiefe, kacheln):
    """Schale wie shield(): Einzug tiefe * k^2,2 * 1,6 nach unten"""
    T = Teil(id, 'Kacheln gebacken, Schale als Geometrie')
    W = T.m['w'] / 2
    ein = lambda k: tiefe * k ** 2.2 * 1.6
    kurve = [(z(W - ein(k)), z(1 - k)) for k in (1, 0.92, 0.8, 0.66, 0.5, 0.34, 1 / 6)]
    r = radius_aus(kurve + [(z(W), z(1))])
    SCH, FELS = stoff('schiefer', 'metall'), stoff('fels2', 'gummi')

    def schale(fein):
        g = 0.01 if fein else 0
        p = [(z(0.4), 0.0, stoff('fels1', 'gummi') if fein else FELS)] + [(a - g, h) for a, h in kurve] + [(z(W), z(5 / 6), SCH), (z(W), z(1)), (z(W) - 0.08, z(1)), (z(W) - 0.11, z(1) - 0.05), (z(0.6), z(1) - 0.05)]
        o = [fasen(drehteil('schale', p, 160 if fein else 56 if W > 2 else 48, FELS, unten=FELS, oben=SCH), 0.008, 2 if fein else 1)]
        if fein:
            for i, (a, b) in enumerate(((0.012, z(0.2)), (z(0.2), z(0.5)), (z(0.5), z(5 / 6) - 0.01))):
                o += bleche(r, a, b, [360 / kacheln * (j + 0.5 * (i % 2)) for j in range(kacheln)], 'fels2', 'gummi', 0.01, 0.012, 0.03)
            innen, n = kurve[0][0], kacheln // 3
            for j in range(n):  # Unterseite: Kacheln strahlenförmig um einen runden Kern
                q = quader('kachel', (z(0.45), innen - 0.02), (-innen * 0.19 * 8 / n, innen * 0.19 * 8 / n), (-0.0, 0.02), stoff(mische('fels2', 'fels1', 0.3), 'gummi'), 0.006)
                q.data.transform(Matrix.Rotation(TAU * j / n, 4, 'Z') @ Matrix.Translation((0, 0, -0.004)))
                o.append(q)
            o.append(nieten(lambda _: z(W), z(1) - 0.04, round(16 * W), STAHL, 'metall', 0.012))
        return o
    T.stueck('schale', schale)
    T.fertig()


def flossenblatt(T, linien, dicke, holm):
    """Flosse, eine Hälfte gebaut und gespiegelt. linien: Höhe an Wurzel und Spitze (Zellen von oben), halbe Dicke, Farbe bis zur nächsten.
    holm: (x, y, schritt x, schritt y, anzahl) der Nietenreihe"""
    b, H = T.m['w'], T.m['h']
    farbe = {'kante': mische(ORANGE, 'creme', 0.25), 'rot': ORANGE, 'fuge': TINTE, 'creme': CREME}
    quer = [0, 0.04, 0.33, 0.66, 0.95, 1]

    def flosse(fein):
        bm, mats, ecken = bmesh.new(), [stoff(farbe[k]) for k in farbe], []
        for u in quer:
            d = dicke * (1 - 0.55 * u) * (0.55 if u == 1 else 1)
            ecken.append([bm.verts.new((z(b * u), -d * t, z(H - (p + (q - p) * u)))) for p, q, t, _ in linien])
        nr = lambda j: list(farbe).index(linien[j][3])
        for i in range(len(quer) - 1):
            for j in range(len(linien) - 1):
                bm.faces.new((ecken[i][j], ecken[i + 1][j], ecken[i + 1][j + 1], ecken[i][j + 1])).material_index = nr(j)
        for rand in (ecken[0], ecken[-1]):  # Wurzel und Spitze schließen
            mitte = [bm.verts.new((v.co.x, 0, v.co.z)) if 0 < j < len(linien) - 1 else v for j, v in enumerate(rand)]
            for j in range(len(linien) - 1):
                bm.faces.new(list(dict.fromkeys((rand[j], rand[j + 1], mitte[j + 1], mitte[j])))).material_index = nr(j)
        aus = [spiegel(werk_objekt('flosse', bm, mats))]
        if fein:
            x0, y0, dx, dy, n = holm
            for i in range(n):
                x = z(x0 + i * dx)
                for s in (-1, 1):
                    m = stoff(mische(ORANGE, 'kohle', 0.35))
                    k = drehteil('niete', [(0.02, 0), (0.017, 0.007), (0.01, 0.011)], 10, m, oben=m)
                    k.data.transform(Matrix.Translation((x, s * dicke * (1 - 0.55 * x / z(b)) * 0.985, z(H - y0 - i * dy))) @ Matrix.Rotation(-s * math.pi / 2, 4, 'X'))
                    aus.append(k)
        return aus
    T.stueck('flosse', flosse)


def landebein(id, s):
    """Landebein nach legArt() in rocketart.js, s: Strichstärke gegenüber dem kleinen Bein. Animation: ausfahren"""
    T = Teil(id, 'Drei Rohre ineinander, damit das Bein wirklich in seine Länge passt. Animation: ausfahren')
    aus, tief, h = T.m['bein']['out'], T.m['bein']['ext'], T.m['h']
    D, G, O, ST = stoff(DUNKEL, 'metall'), stoff(GLOCKE, 'metall'), stoff(ORANGE), stoff(STAHL, 'metall')
    lerp = lambda a, b, t: a + (b - a) * t
    A, B = (0.3, 0.82 * h), (0.25, 0.28 * h)  # Gelenke in Zellen, Höhe von unten

    def lage(k):
        """Fuß wie in legArt(), k = 0 eingeklappt bis 1 ausgefahren. Die Stütze der Vorlage müsste auf ein Zehntel schrumpfen,
        das kann kein Rohr. Hier wandert ihr Kopf am Bein entlang: eingeklappt zeigt sie nach oben, ausgefahren trägt sie bei 71 % der Länge."""
        q = 1 - (1 - k) ** 2
        f, t = (lerp(0.55, aus, q), h - lerp(0.96 * h, h + tief, q)), lerp(0.02, 0.71, q)
        return f, (lerp(A[0], f[0], t), lerp(A[1], f[1], t)), q

    ROHR = z(math.dist(A, lage(0)[0])) - 0.05
    STUETZ = z(math.dist(B, lage(1)[1]) / 2) + 0.04
    fuss = lage(1)[0]
    hin = lambda a, b: math.atan2(b[0] - a[0], a[1] - b[1])
    b1, b2, paar = 0.13 * s, 0.16 * s, 0.165 * s

    def versetze(o, v):
        o.data.transform(Matrix.Translation(v))
        return o

    def rohrstueck(name, r, lang, mat, seg, oben, kragen, fein):
        """Rohr vom Ursprung nach unten, oben mit Kragen"""
        m = stoff(kragen, 'metall')
        return fasen(drehteil(name, [(r, -lang, mat), (r, oben - 0.09), (r + 0.012, oben - 0.09, m), (r + 0.012, oben)], seg, mat, unten=stoff(TINTE, 'metall'), oben=m), 0.008, 3 if fein else 1)

    def halter(fein):
        n = 3 if fein else 2
        o = [quader('schiene', (0, z(0.16)), (-0.09 * s, 0.09 * s), (z(0.18 * h), z(0.9 * h)), D, 0.02, n)]
        for g in (A, B):
            for v in (-1, 1):
                i, a = (b1, b2) if g is A else (0.06, 0.095)
                o.append(quader('lasche', (z(0.1), z(g[0]) + 0.05), tuple(sorted((v * i, v * a))), (z(g[1]) - 0.07, z(g[1]) + 0.07), D, 0.012, n))
            b = drehteil('bolzen', [(0.028, -b2 - 0.015), (0.028, b2 + 0.015)], 24 if fein else 12, ST, unten=ST, oben=ST)
            b.data.transform(Matrix.Translation((z(g[0]), 0, z(g[1]))) @ Matrix.Rotation(math.pi / 2, 4, 'X'))
            o.append(fasen(b, 0.006, 1))
        return o

    def huelse(fein):
        n, R = 48 if fein else 16, z(0.25) * s
        o = [rohrstueck('huelse', R, ROHR, O, n, 0.02, DUNKEL, fein)]
        if fein:
            o += [drehteil('ring', [(R + 0.003, -a - 0.03), (R + 0.003, -a + 0.03)], n, stoff(CREME)) for a in (0.25, 0.33)]
            o.append(nieten(lambda _: R, -0.14, 10, FUGE(ORANGE), gross=0.01))
        return o

    def teller(fein):
        r, d, I = z(0.8) * s, z(0.34) * s, stoff(TINTE, 'metall')
        p = [(r * 0.62, 0.0, stoff(TINTE, 'gummi')), (r * 0.94, 0.02), (r, 0.07 * s, I), (r * 0.92, 0.115 * s), (r * 0.4, d * 0.85), (r * 0.2, d)]
        o = [runden(drehteil('teller', p, 40 if fein else 16, I, unten=stoff(TINTE, 'gummi'), oben=D), 2 if fein else 1)]
        if fein:
            for i in range(8):
                q = quader('rippe', (r * 0.25, r * 0.8), (-0.012, 0.012), (0.06, 0.1), D, 0.005)
                q.data.transform(Matrix.Rotation(TAU * i / 8, 4, 'Z'))
                o.append(q)
        return o

    am = lambda p, bau: (lambda fein: [versetze(o, (z(p[0]), 0, z(p[1]))) for o in bau(fein)])
    ort = lambda p: (z(p[0]), 0, z(p[1]))
    T.stueck('halter', halter, 'bein_halter')
    # Gebaut wird gestreckt nach unten, die Neigung kommt aus der Animation. Zum Backen liegen die Rohre auseinander.
    T.stueck('huelse', am(A, huelse), 'bein_huelse', ort(A))
    T.stueck('mitte', am(A, lambda f: [rohrstueck('mitte', z(0.25) * 0.88 * s, ROHR, O, 48 if f else 16, 0, STAHL, f)]), 'bein_mitte', ort(A))
    T.stueck('kolben', am(A, lambda f: [rohrstueck('kolben', z(0.18) * s, ROHR, G, 40 if f else 14, 0, STAHL, f)]), 'bein_kolben', ort(A))
    T.stueck('stuetze', am(B, lambda f: [versetze(rohrstueck('stuetze', z(0.085) * 1.05 * s, STUETZ, ST, 32 if f else 10, 0.02, STAHL, f), (0, v * paar, 0)) for v in (-1, 1)]), 'bein_stuetze', ort(B))
    T.stueck('stuetzkolben', am(B, lambda f: [versetze(rohrstueck('stuetzkolben', z(0.085) * 0.72 * s, STUETZ, ST, 32 if f else 10, 0, STAHL, f), (0, v * paar, 0)) for v in (-1, 1)]), 'bein_stuetzkolben', ort(B))
    T.stueck('teller', lambda f: [bewege(o, (z(fuss[0]), 0, z(fuss[1]) - 0.085 * s)) for o in teller(f)], 'bein_teller', ort(fuss))

    def ausfahren(o):
        sz, n = bpy.context.scene, 24
        sz.render.fps, sz.frame_start, sz.frame_end = 24, 0, n
        for i in range(0, n + 1, 2):
            f, st, q = lage(i / n)
            w, v = hin(A, f), hin(B, st)
            weg, wst = max(0, z(math.dist(A, f)) - ROHR), max(0, z(math.dist(B, st)) - STUETZ)

            def setze(name, p, neigung, vor=0.0):
                t = o[name]
                t.rotation_mode = 'QUATERNION'
                t.rotation_quaternion = Matrix.Rotation(-neigung, 4, 'Y').to_quaternion()
                t.location = (z(p[0]) + vor * math.sin(neigung), 0, z(p[1]) - vor * math.cos(neigung))
                for k in ('location', 'rotation_quaternion'):
                    t.keyframe_insert(k, frame=i)
            setze('bein_huelse', A, w)
            setze('bein_mitte', A, w, weg / 2)
            setze('bein_kolben', A, w, weg)
            setze('bein_stuetze', B, v)
            setze('bein_stuetzkolben', B, v, wst)
            t, g = o['bein_teller'], lerp(0.35, 0.8, q) / 0.8
            t.location, t.scale = (z(f[0]), 0, z(f[1])), (g, g, 1)
            for k in ('location', 'scale'):
                t.keyframe_insert(k, frame=i)
        for t in o.values():
            if t.animation_data and t.animation_data.action:
                bahn = t.animation_data.nla_tracks.new()
                bahn.name = 'ausfahren'
                bahn.strips.new('ausfahren', 0, t.animation_data.action)
                t.animation_data.action = None
        sz.frame_set(0)
    T.anim = ausfahren
    T.fertig()


def aufsetzen(o, r, hoehe, seite=0.0, vor=0.0):
    """Setzt ein flach liegendes Stück (Vorderseite = oben) senkrecht auf eine Wand mit Halbmesser r(h). hoehe in Zellen"""
    h = z(hoehe)
    neigung = math.atan2(r(h - 0.05) - r(h + 0.05), 0.1)
    anwenden(o)
    o.data.transform(Matrix.Rotation(math.radians(seite), 4, 'Z') @ Matrix.Translation((0, -r(h) - vor, h)) @ Matrix.Rotation(-neigung, 4, 'X') @ Matrix.Rotation(math.pi / 2, 4, 'X'))
    return o


def bullauge(fein, r, gesicht=True):
    """Fenster wie window1(): Rahmen, Grund, auf Wunsch der Helm dahinter. Liegt flach, Mitte im Ursprung, r in Zellen"""
    r, s, o, ST = z(r), 96 if fein else 32, [], stoff(STAHL, 'metall')
    p = [(r, -0.05, stoff(TINTE, 'gummi')), (r * 1.34, -0.08, stoff('schiefer', 'metall')), (r * 1.34, 0.05), (r * 1.12, 0.075, stoff(TINTE, 'gummi')), (r, 0.075), (r * 0.97, 0.05)]
    o.append(fasen(drehteil('rahmen', p, s, stoff('schiefer', 'metall'), geschlossen=True), 0.012, 3 if fein else 2 if r > 0.2 else 1))
    grund = stoff('petrol5', 'kunststoff')
    o.append(drehteil('grund', [(r * 1.01, 0.012), (r * 0.5, 0.01)], s, grund, oben=grund))
    if gesicht:
        for name, m, k, d, tief in (('helm', stoff(CREME, 'kunststoff'), 0.66, 0.0, 0.62), ('visier', stoff('petrol2', 'kunststoff'), 0.47, 0.012, 0.6)):  # unten vom Rahmen verdeckt, wie in der Vorlage
            q = drehteil(name, [(r * k * math.cos(a), d + r * k * math.sin(a) * (0.1 if name == 'helm' else 0.12)) for a in (0, 0.4, 0.8, 1.2)], 48 if fein else 24, m, oben=m)
            q.data.transform(Matrix.Translation((r * 0.1, -r * tief, 0.014)))
            o.append(q)
    if fein:
        for i in range(8):
            n = drehteil('schraube', [(0.014, 0), (0.014, 0.006), (0.01, 0.009)], 12, ST, oben=ST)
            a = TAU * (i + 0.5) / 8
            n.data.transform(Matrix.Translation((r * 1.23 * math.sin(a), r * 1.23 * math.cos(a), 0.062)))
            o.append(n)
    return o


def scheibe(fein, r):
    """Gewölbtes Glas zum Bullauge, eigenes Stück, damit es die Karten dahinter nicht stört"""
    r, G = z(r), stoff('petrol5', 'glas')
    return drehteil('scheibe', [(r * 0.99, 0.05), (r * 0.7, 0.06), (r * 0.35, 0.066)], 64 if fein else 32, G, oben=G)


def lageduese(fein):
    """Kleiner Block mit zwei Trichtern, liegt flach"""
    o, ST = [quader('duese', (-0.075, 0.075), (-0.04, 0.04), (-0.01, 0.035), stoff(TINTE, 'metall'), 0.012, 3 if fein else 2)], stoff(STAHL, 'metall')
    for x in (-0.034, 0.034):
        d = huelle(drehteil('trichter', [(0.014, 0.03), (0.026, 0.052)], 24 if fein else 12, ST), 0.004)
        d.data.transform(Matrix.Translation((x, 0, 0)))
        o.append(d)
    return o


def luke(fein, r, farbe):
    """Runder Einstieg mit Griff und Schraubenkranz, liegt flach, r in Zellen"""
    r, M, ST = z(r), stoff(farbe), stoff(STAHL, 'metall')
    p = [(r, -0.03), (r, 0.03), (r * 0.86, 0.045), (r * 0.8, 0.03), (r * 0.3, 0.04)]
    o = [fasen(drehteil('luke', p, 96 if fein else 32, M, oben=M), 0.01, 3 if fein else 2), rohr('griff', [(-0.12, 0, 0.03), (-0.12, 0, 0.085), (0.12, 0, 0.085), (0.12, 0, 0.03)], 0.014, stoff(DUNKEL, 'metall'), 16 if fein else 8)]
    if fein:
        for i in range(12):
            n = drehteil('schraube', [(0.013, 0), (0.013, 0.006), (0.009, 0.009)], 12, ST, oben=ST)
            n.data.transform(Matrix.Rotation(TAU * i / 12, 4, 'Z') @ Matrix.Translation((r * 0.93, 0, 0.036)))
            o.append(n)
    return o


def rumpf(fein, w, unten, oben, farbe, fugen=(), baender=(), kopf=None, fuss=None, stoesse=8, klasse='lack', einzug=0.0):
    """Zylinder zwischen zwei Höhen (Zellen von unten). kopf, fuss: (Höhe, Farbe, Klasse) der Endringe. fugen: Höhen der Rundnähte.
    baender: (von, bis, Farbe). einzug: Mantel so viel schmaler als die Breite, in Zellen"""
    R, u, o_ = z(w / 2 - einzug), z(unten), z(oben)
    kopf, fuss = kopf or (0.12, farbe, klasse), fuss or (0.12, farbe, klasse)
    haut, seg = R - 0.014, 160 if fein else 56 if w > 4 else 48 if w > 2 else 32
    KO, FU, L, g = stoff(*kopf[1:]), stoff(*fuss[1:]), stoff(farbe, klasse), 0.012 if fein else 0
    a, b, r = u + z(fuss[0]), o_ - z(kopf[0]), lambda _: haut
    p = [(R * 0.3, u + 0.05, FU), (R - 0.12, u + 0.05), (R - 0.09, u), (R, u), (R, a), (haut - g, a, stoff(FUGE(farbe), klasse) if fein else L), (haut - g, b), (R, b, KO), (R, o_), (R - 0.09, o_), (R - 0.12, o_ - 0.05), (R * 0.3, o_ - 0.05)]
    aus = [fasen(drehteil('rumpf', p, seg, FU, unten=FU, oben=KO), 0.012 if not fein else 0.008, 1 if not fein else 3)]
    if fein:
        grenzen = [a, *sorted(z(f) for f in fugen), b]
        for i, (x, y) in enumerate(zip(grenzen, grenzen[1:])):
            aus += bleche(r, x, y, [360 / stoesse * (j + 0.5 * (i % 2)) + 13 for j in range(stoesse)], farbe, klasse)
        aus += [drehteil('band', [(haut + 0.0015, z(x)), (haut + 0.0015, z(y))], seg, stoff(f)) for x, y, f in baender]
        n = round(w * 9)
        aus += [nieten(r, q, n, mische(farbe, 'kohle', 0.4), klasse) for q in (a + 0.06, b - 0.06)]
        aus += [nieten(lambda _: R, q, n // 2, DUNKEL, 'metall', 0.016) for q, k in ((u + z(fuss[0]) / 2, fuss), (o_ - z(kopf[0]) / 2, kopf)) if k[2] == 'metall']
    return aus


def tafel(fein, w, x, unten, breite, hoch, farbe, zeichen=(), seite=0, einzug=0.0, klasse='lack'):
    """Gewölbtes Schild auf dem Mantel, x ist seine Mitte. zeichen: Aufmalungen aus bild() und wort(), nur im feinen Netz"""
    R = z(w / 2 - einzug) - 0.014
    a = winkel(x, w) + seite
    aus = [wickle(quader('tafel', (-z(breite / 2), z(breite / 2)), (-0.014, 0.004), (z(unten), z(unten + hoch)), stoff(farbe, klasse), 0.007, 2 if fein else 1), lambda _: R, a)]
    if fein:
        for q in zeichen:
            o = q()
            o.data.transform(Matrix.Translation((0, -0.0135, 0)))
            aus.append(wickle(o, lambda _: R, a, 1.5, 0.05))
    return aus


def bild(punkte, farbe, dx=0.0, unten=0.0, klasse='lack', dicke=0.004):
    """Aufgemalte Fläche für tafel(), Punkte in Zellen"""
    return lambda: flaeche('bild', [(z(px + dx), z(py + unten)) for px, py in punkte], dicke, stoff(farbe, klasse))


def wort(text, gross, farbe, dx=0.0, unten=0.0, klasse='lack'):
    def bau():
        s = schrift(text, z(gross), 0.004, stoff(farbe, klasse))
        s.data.transform(Matrix.Translation((z(dx), 0, z(unten))))
        return s
    return bau


def funke(r, hoehe, gross, farbe, seite=0):
    """Zeichen der Feststoffbooster, wie spark()"""
    aus, G = [], z(gross)
    for i in range(12):
        a, q, b = i * TAU / 12, G * (0.62 if i % 2 else 1), G * 0.065
        c, s = math.cos(a), math.sin(a)
        aus.append(flaeche('strahl', [(t * c - v * s, t * s + v * c) for t, v in ((G * 0.26, -b), (q, -b), (q, b), (G * 0.26, b))], 0.004, stoff('gold3' if i % 2 else farbe)))
    aus.append(flaeche('kern', [(G * 0.16 * math.cos(TAU * i / 24), G * 0.16 * math.sin(TAU * i / 24)) for i in range(24)], 0.004, stoff(farbe)))
    for o in aus:
        o.data.transform(Matrix.Translation((0, 0, z(hoehe))))
        wickle(o, r, seite, 1.5, 0.05)
    return aus


def knittern(o, seed=7, tief=0.009):
    """Zerknittert ein feines Netz mit festem Startwert und färbt die Knicke in drei Goldtönen"""
    zufall = random.Random(seed)
    bm = bmesh.new()
    bm.from_mesh(o.data)
    bm.normal_update()
    for v in bm.verts:
        v.co += v.normal * zufall.uniform(-tief, tief * 0.4)
    bmesh.ops.triangulate(bm, faces=bm.faces)
    for f in bm.faces:
        f.material_index = zufall.choice((0, 0, 1, 1, 2))
    bm.to_mesh(o.data)
    bm.free()
    o.data.materials.clear()
    for t in (stoff(GOLD, 'metall'), stoff(mische(GOLD, 'gold4', 0.4), 'metall'), stoff(mische(GOLD, 'gold1', 0.28), 'metall')):
        o.data.materials.append(t)
    return o


def folie(name, x, y, h, fein, seed=7, schritt=0.06):
    """Goldfolie über einem Quader: grob glatt, fein zerknittert"""
    zufall = random.Random(seed)
    o = quader(name, x, y, h, stoff(GOLD, 'metall'), 0.02, 2 if fein else 1)
    if not fein:
        return o
    anwenden(o)
    bm = bmesh.new()
    bm.from_mesh(o.data)
    grenzen = [(min(v.co[i] for v in bm.verts), max(v.co[i] for v in bm.verts)) for i in range(3)]
    for achse, (lo, hi) in enumerate(grenzen):
        for k in range(1, int((hi - lo) / schritt)):
            n = Vector([zufall.uniform(-0.3, 0.3) + (i == achse) for i in range(3)]).normalized()
            m = Vector([(a + b) / 2 for a, b in grenzen])
            m[achse] = lo + k * schritt
            bmesh.ops.bisect_plane(bm, geom=[*bm.verts, *bm.edges, *bm.faces], dist=1e-5, plane_co=m, plane_no=n)
    bm.to_mesh(o.data)
    bm.free()
    return knittern(o, seed)


def gestell(fein, w, h):
    """Traggestell der Nutzlasten, wie cradle(): Deckring, Bodenring, je zwei Pfosten links und rechts"""
    R, H, ST, M = z(w / 2), z(h), stoff(STAHL, 'metall'), stoff(GLOCKE, 'metall')
    seg, aus = 160 if fein else 48, []
    for u, o in ((0, z(0.28)), (H - z(0.24), H)):
        aus.append(fasen(drehteil('ring', [(R * 0.3, u), (R, u), (R, o), (R * 0.3, o)], seg, ST, unten=ST, oben=ST), 0.014, 3 if fein else 1))
        if fein:
            aus.append(nieten(lambda _: R, (u + o) / 2, 32, DUNKEL, 'metall', 0.016))
    for seite in (90, 270):
        for v in (-5, 5):
            q = quader('pfosten', (-0.04, 0.04), (-R + 0.01, -R + 0.09), (z(0.2), H - z(0.2)), M, 0.014, 3 if fein else 2)
            q.data.transform(Matrix.Rotation(math.radians(seite + v), 4, 'Z'))
            aus.append(q)
    return aus


def leerfracht(fein, w, h, name):
    """Nutzlast abgeladen, wie hold(): Gestell mit dunkler Trommel und Aufschrift"""
    R = z(w / 2 - 0.18) - 0.03
    I = stoff(mische(TINTE, 'stahl2', 0.25), 'metall')
    aus = gestell(fein, w, h) + [drehteil('trommel', [(R, z(0.24)), (R, z(h - 0.2))], 160 if fein else 48, I)]
    if fein:
        aus += [schild(lambda _: R, t, h / 2 + d, 0.28, mische('papier', TINTE, 0.35), w / 2, w, 'metall', s) for s in (0, 180) for t, d in ((name, 0.2), ('LEER', -0.2))]
    return aus


def verkleidung(id):
    """Zwischenstück um ein Triebwerk, unter dem noch eine Stufe hängt, wie hull()"""
    T = Teil(id, 'Bleche, Fugen und Schlitze gebacken, innen offen')
    w, h, R, H = T.m['w'], T.m['h'], z(T.m['w'] / 2), z(T.m['h'])
    r, F, I = lambda _: R - 0.004, stoff('fels5'), stoff('fels3', 'metall')

    def mantel(fein):
        g, d = 0.012 if fein else 0, 0.03
        p = [(R - d, 0, F), (R - 0.004, 0), (R - 0.004 - g, 0.004, stoff(FUGE('fels5')) if fein else F), (R - 0.004 - g, H - 0.004), (R - 0.004, H, F), (R - d, H, I)]
        if not fein:  # vier Flächenringe genügen, der Rest kommt aus den Karten
            p = [(R - d, 0, F), (R - 0.004, 0), (R - 0.004, H), (R - d, H, I)]
        o = [drehteil('mantel', p, 160 if fein else 56 if w > 4 else 48 if w > 2 else 32, F, geschlossen=True)]
        if fein:
            gr = [0.004] + [H * (5 - 2 * i) / 6 for i in (2, 1, 0)] + [H - 0.004]
            for i, (a, b) in enumerate(zip(gr, gr[1:])):
                o += bleche(r, a, b, [q + 24 * (i % 2) for q in (24, 114, 204, 294)], 'fels5')
            n = round(math.pi * w)
            for i in range(n):
                q = quader('schlitz', (-z(0.08), z(0.08)), (-0.002, 0.004), (H - z(0.44), H - z(0.14)), stoff(mische('fels5', 'kohle', 0.75)))
                o.append(wickle(q, r, 360 * (i + 0.5) / n))
            o += [nieten(r, q, n * 3, mische('fels5', DUNKEL, 0.5), gross=0.014) for q in (0.05, H - 0.04)]
        return o
    T.stueck('mantel', mantel)
    T.fertig()


def triebwerk(id, ring, block, glocken, text=None, extra=None, rippen_seg=48):
    """Triebwerk mit Schubring. block: (Halbmesser, von, bis) von oben, glocken: (x, y, oben, Hals, Mund, Höhe, Farbe, Rippen)"""
    T = Teil(id, text or 'Spannringe als Geometrie, Kühlröhrchen gebacken')
    h, S = T.m['h'], stoff('schiefer', 'metall')
    schubring(T, ring)

    def kern(fein):
        rb, a, b = block
        p = [(z(rb * 0.7), z(h - b)), (z(rb), z(h - b)), (z(rb), z(h - a) + 0.02)]
        o = [fasen(drehteil('block', p, 64 if fein else 32, S, unten=S), 0.03, 3 if fein else 2)]
        if fein and rb > 0.6:
            o.append(nieten(lambda _: z(rb), z(h - (a + b) / 2), round(16 * rb), STAHL, 'metall', 0.014))
        return o
    T.stueck('block', kern)
    for name, bau in (extra or {}).items():
        T.stueck(name, bau)
    for i, (x, y, oben, a, b, hoch, farbe, n) in enumerate(glocken):
        T.stueck(f'glocke{i + 1}', lambda fein, x=x, y=y, oben=oben, a=a, b=b, hoch=hoch, farbe=farbe, n=n: [bewege(o, (z(x), z(y), z(h - oben - hoch))) for o in glocke(fein, a, b, hoch, farbe, n, rippen_seg)])
    T.fertig()


def kugeltank(fein, x, y, hoehe, gross, zu):
    """Goldener Kugeltank mit Gurt und Zuleitung nach oben bis zur Höhe zu"""
    r, n, G = z(gross), 9, stoff(GOLD, 'metall')
    p = [(r * math.sin(math.pi * (i + 0.6) / n), -r * math.cos(math.pi * (i + 0.6) / n)) for i in range(n - 1)]
    k = runden(drehteil('kugel', p, 32 if fein else 16, G, unten=G, oben=G), 2 if fein else 1)
    g = fasen(drehteil('gurt', [(r - 0.006, -0.02), (r + 0.006, -0.02), (r + 0.006, 0.02), (r - 0.006, 0.02)], 48 if fein else 24, stoff(DUNKEL, 'metall')), 0.004, 1)
    ort = (z(x), z(y), z(hoehe))
    return [bewege(k, ort), bewege(g, ort), rohr('zuleitung', [(z(x), z(y), z(hoehe) + r * 0.75), (z(x), z(y), z(zu))], 0.03, stoff(STAHL, 'metall'), 16 if fein else 8)]


def nase(id, spitze):
    """Raketenspitze wie cone(): Halbmesser wächst mit k^0,66 von der Spitze zum Fuß"""
    T = Teil(id, 'Farbgrenze, Fugen und Nieten gebacken, Fußring als Geometrie')
    w, h = T.m['w'], T.m['h']
    halb = lambda k: spitze + (w / 2 - spitze) * k ** 0.66
    punkte = lambda n: [(z(halb(i / n)), z(h * (1 - i / n))) for i in range(n, -1, -1)]
    genau, F, ST = radius_aus(punkte(60)), z(0.18), stoff(STAHL, 'metall')
    r = lambda q: genau(q) - 0.004

    def huetchen(fein):
        g, n = 0.01 if fein else 0, 40 if fein else 12
        grenze, R = z(h * 0.38), z(w / 2)
        ks = sorted({*(q for _, q in punkte(n) if F + 0.03 < q < z(h) - 0.01 and abs(q - grenze) > 0.03), F + 0.001, grenze})
        p = [(R * 0.3, 0.05, ST), (R - 0.12, 0.05), (R - 0.09, 0), (R, 0), (genau(F), F)]
        p += [(r(q) - g, q, stoff(FUGE(CREME) if fein and q < grenze else FUGE(ORANGE) if fein else CREME if q < grenze else ORANGE)) for q in ks]
        p += [(z(spitze) * 0.96, z(h) - 0.012, stoff(ORANGE)), (z(spitze) * 0.8, z(h))]
        o = [fasen(drehteil('haube', p, 160 if fein else 56 if w > 4 else 48 if w > 2 else 32, ST, unten=ST, oben=stoff(ORANGE)), 0.008, 1 if not fein else 2, 40)]
        if fein:
            fugen = [22.5, 157.5, 202.5, 337.5] if w > 2 else [40, 140, 220, 320]
            o += bleche(r, F + 0.004, grenze, fugen, CREME, hoch=0.06)
            o += bleche(r, grenze, z(h) - 0.02, [0, 120, 240], ORANGE, hoch=0.06)
            o.append(nieten(r, z(h * 0.3), 4 * w, mische(CREME, DUNKEL, 0.5)))
            o.append(nieten(lambda q: float(np.interp(q, [0, F], [R, genau(F)])), F / 2, 4 * w, DUNKEL, 'metall', 0.014))
        return o
    T.stueck('haube', huetchen)
    T.fertig()


def booster(id, einzug, duese, gold, feld, zeichen, fugen, trichter, text=None):
    """Feststoffbooster. Alle Höhen in Zellen von oben: duese = Länge der Düse, gold = Bänder, feld = helles Feld, zeichen = (Mitte, Größe)"""
    T = Teil(id, 'Bänder, Feld, Funke und Schrift gebacken, Düse hohl')
    w, h = T.m['w'], T.m['h']
    r, D = lambda _: z(w / 2 - einzug) - 0.0125, stoff(DUNKEL, 'metall')

    def mantel(fein):
        o = rumpf(fein, w, duese, h, 'rot3', [h - f for f in fugen], [(h - b, h - a, GOLD) for a, b in gold] + [(h - feld[1], h - feld[0], CREME)], stoesse=4 if w < 3 else 6, einzug=einzug)
        if fein:
            for s in (0, 180):
                o += funke(r, h - zeichen[0], zeichen[1], 'rot3', s)
                if text:
                    o.append(schild(r, text[0], h - text[1], text[2], TINTE, w / 2, w, seite=s))
        return o

    def duese_(fein):
        s, (a, b) = 120 if fein else 40 if w > 2 else 28, trichter
        o = [huelle(drehteil('duese', [(z(b), 0, stoff(mische(DUNKEL, 'kohle', 0.4), 'metall')), (z(b + (a - b) * 0.12), z(duese * 0.12), D), (z((a + b) / 2), z(duese / 2)), (z(a), z(duese) + 0.03)], s, D), 0.04)]
        R = z((a + b) / 2)
        o.append(fasen(drehteil('ring', [(R - 0.01, z(duese / 2) - 0.02), (R + 0.014, z(duese / 2) - 0.02), (R + 0.014, z(duese / 2) + 0.02), (R - 0.01, z(duese / 2) + 0.02)], s, stoff(GLOCKE, 'metall')), 0.005, 2 if fein else 1))
        return o
    T.stueck('mantel', mantel)
    T.stueck('duese', duese_)
    T.fertig()


def prisma(name, punkte, y, mat, fase=0.0, seg=1):
    """Drei- oder Viereck in x und Höhe (m), zwischen zwei Tiefen y"""
    bm = bmesh.new()
    a, b = ([bm.verts.new((px, t, ph)) for px, ph in punkte] for t in y)
    n = len(punkte)
    bm.faces.new(a)
    bm.faces.new(b[::-1])
    for i in range(n):
        bm.faces.new((a[i], b[i], b[(i + 1) % n], a[(i + 1) % n]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    o = werk_objekt(name, bm, [mat])
    return fasen(o, fase, seg) if fase else o


def scheiben(name, r, y, mat, seg, ort, fase=0.0, stufen=1):
    """Kurzer Zylinder, Achse nach vorn, zwischen zwei Tiefen y, Mitte bei (x, Höhe) in Metern"""
    o = drehteil(name, [(r, -max(y)), (r, -min(y))], seg, mat, unten=mat, oben=mat)
    o.data.transform(Matrix.Translation((ort[0], 0, ort[1])) @ Matrix.Rotation(math.pi / 2, 4, 'X'))
    return fasen(o, fase, stufen) if fase else o


def leer(id, name):
    """Leeres Traggestell einer Nutzlast, mit Trommel und Aufschrift wie hold(). Ohne Namen bleibt es offen, wie cradle()"""
    T = Teil(id, 'Zustand nach dem Abladen')
    w, h = T.m['w'], T.m['h']
    T.stueck('gestell', lambda fein: leerfracht(fein, w, h, name) if name else gestell(fein, w, h))
    T.fertig()


def griffe(fein, w, hoehen):
    """Handläufe links und rechts am Frachtmodul, je zwei übereinander"""
    o, R = [], z(w / 2) - 0.014
    for h in hoehen:
        for seite in (62, 118, 242, 298):
            q = rohr('griff', [(-0.12, 0, 0), (-0.12, 0, 0.04), (0.12, 0, 0.04), (0.12, 0, 0)], 0.012, stoff(STAHL, 'metall'), 16 if fein else 6)
            o.append(aufsetzen(q, lambda _: R, h, seite))
    return o
