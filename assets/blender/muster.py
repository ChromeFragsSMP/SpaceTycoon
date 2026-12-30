"""Wiederkehrende Baugruppen: Blechmantel, Nieten, Klappe, Lüftung, Leitung, Tank, Glocke.
Alle Lagen sind aus js/render/rocketart.js übernommen: x von links über die Breite w, hier als Winkel um die Achse."""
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
        seg = 160 if fein else 56 if w > 4 else 48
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
        T.stueck('klappen', lambda fein: [o for s in (0, 180) for o in klappe(r, w * 0.24, w, k + 0.42, 0.8 if gross else 0.58, 0.54, CREME, fein, seite=s) + schlitze(r, w * 0.48, w, k + 0.5, 0.7 if gross else 0.48, 0.38, 4, CREME, fein, seite=s)])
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
        p = [(R - 0.3, u), (R, u)]
        for f in (f2, f1):
            p += [(R, f - 0.018), (R - g, f - 0.01), (R - g, f + 0.004), (R, f + 0.012)] if fein else []
        p += [(R, o), (R - 0.1, o), (R - 0.13, o - 0.06), (R * 0.3, o - 0.06)]
        aus = [fasen(drehteil('ring', p, 160 if fein else 56 if w > 4 else 48, M, oben=stoff('schiefer', 'metall')), 0.012 if not fein else 0.006, 1 if not fein else 2)]
        if fein:
            aus.append(nieten(r, o - z(hoch * (0.5 if not text else 0.93)), 2 * w * 3, STAHL, 'metall'))
            if text:
                aus += [schild(r, text, h - hoch * 0.52, 0.42, CREME, w / 2, w, 'metall', s) for s in (0, 180)]
        return aus
    T.stueck('schubring', bau)
