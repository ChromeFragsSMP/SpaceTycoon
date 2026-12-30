"""Himmelskörper: Ikosaeder, Rauschen über die Raumrichtung, Verschiebung, Verringerung, drei Stufen in einer Datei.

Startwert, Oktaven, Farbrampe und Merkmale jeder Welt stehen in planets.json (erzeugt mit npm run stil). Gerechnet wird mit denselben Formeln
wie im Spiel (js/ego/planet.js), darum liegen Kontinente, Krater und Bänder am selben Ort. Zufall gibt es nicht, nur den Startwert.

  <id>_LOD0/1/2   Oberfläche, Radius 1, Pol oben. Alle drei teilen sich Abwicklung und Karten, sie sehen gleich aus und wechseln ohne Sprung
  <id>_wolken     eigene Schale mit durchsichtiger Karte
  <id>_ring       Ringscheibe

Der Luftsaum ist nicht gebacken, er bleibt ein Fresnel-Shader im Spiel.

Abwicklung: sechs Würfelseiten in zwei Streifen, Bildpunkte in gleichen Winkeln. Kein gestauchter Pol, überall fast gleiche Dichte.
Die Eckennormalen zeigen genau vom Mittelpunkt weg, alles Relief steckt in der Normalkarte. So stimmt das Licht auch auf der gröbsten Stufe.
"""
import bpy, bmesh, json, math, os, struct, sys, time, zlib
import numpy as np
from mathutils import Vector
import werk
from werk import HIER, KLASSE, hexrgb, linear, waehle

WELTEN = json.load(open(os.path.join(HIER, 'planets.json'), encoding='utf-8'))
F = np.float32
STUFEN = (44000, 7800, 1250)      # Dreiecke vor dem Schnitt entlang der Kartenränder
GAS = (6, 5, 4)                   # Gasriesen haben keinen Boden: glatte Kugeln mit 20.480, 5.120 und 1.280 Dreiecken
WOLKEN = 1.018                    # Radius der Wolkenschale, wie PLANET.wolken
RAND = 48                         # Überstand beim Rechnen in Bildpunkten, für Verdeckung und Kartenrand
FEIN = 2                          # Stützstellen je Bildpunkt und Richtung
# Je Seite: vorn, rechts, oben. Nebeneinanderliegende Seiten hängen auch auf der Kugel zusammen.
SEITEN = [[((1, 0, 0), (0, 1, 0), (0, 0, 1)), ((0, 1, 0), (-1, 0, 0), (0, 0, 1)), ((-1, 0, 0), (0, -1, 0), (0, 0, 1))],
          [((0, 0, 1), (0, -1, 0), (1, 0, 0)), ((0, -1, 0), (0, 0, -1), (1, 0, 0)), ((0, 0, -1), (0, 1, 0), (1, 0, 0))]]


# ---------- Rauschen, Zeile für Zeile wie der Shader ----------
fract = lambda x: x - np.floor(x)


def smoothstep(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


class Rauschen:
    """px: Abstand der Stützstellen im Bogenmaß. Was feiner ist, wird durch seinen Mittelwert ersetzt und flimmert nicht."""
    def __init__(self, seed, oktaven, px):
        self.s, self.okt, self.px = F(seed * 0.013), oktaven, px

    def achsen(self, i):
        return [fract(i[k] * F(f) + self.s) for k, f in enumerate((0.1031, 0.1030, 0.0973))]

    @staticmethod
    def wuerfle(a, b, c):
        d = a * (b + F(33.33)) + b * (a + F(33.33)) + c * (c + F(33.33))
        return fract((a + b + 2 * d) * (c + d))

    def vn(self, p):
        i = np.floor(p)
        f = p - i
        f = f * f * f * (f * (f * 6 - 15) + 10)
        a, b = self.achsen(i), self.achsen(i + 1)
        h = self.wuerfle
        x = lambda y, z: (lambda l, r: l + (r - l) * f[0])(h(a[0], y, z), h(b[0], y, z))
        y = lambda z: (lambda l, r: l + (r - l) * f[1])(x(a[1], z), x(b[1], z))
        l, r = y(a[2]), y(b[2])
        return l + (r - l) * f[2]

    def fbm(self, p, mal):
        """mal: Vergrößerung, mit der p aus der Richtung entstand"""
        s, a, n = F(0), 0.5, 0.0
        for _ in range(self.okt):
            s = s + F(a) * (self.vn(p) if self.px * mal < 1 else F(0.5))
            n += a
            p, mal, a = p * F(2.03) + F(17.1), mal * 2.03, a * 0.55
        return s / F(n)

    def krater(self, p, zufall=False):
        """Abstand zum nächsten Krater in Kraterradien, dazu dessen Zufallswert"""
        i = np.floor(p)
        f = p - i
        d, r = np.full(p.shape[1], 9, F), None
        if zufall:
            r = np.zeros(p.shape[1], F)
        ax = {(g, o): self.achsen(i + F(g + o)) for g in (-1, 0, 1) for o in (0, 7.7, 15.1, 31, 3, 51)}
        for x in (-1, 0, 1):
            for y in (-1, 0, 1):
                for w in (-1, 0, 1):
                    h = lambda o: self.wuerfle(ax[x, o][0], ax[y, o][1], ax[w, o][2])
                    rr = F(0.16) + F(0.34) * h(31) * h(3)
                    e = sum((g + F(0.2) + F(0.6) * h(o) - f[k]) ** 2 for k, (g, o) in enumerate(((x, 0), (y, 7.7), (w, 15.1))))
                    e = np.sqrt(e) / rr
                    n = e < d
                    if zufall:
                        r = np.where(n, h(51), r)
                    d = np.where(n, e, d)
        return d, r

    def napf(self, p):
        """Kraterform: Mulde mit aufgeworfenem Rand"""
        d = self.krater(p)[0]
        return np.exp(-(d - F(0.88)) ** 2 * 26) * F(0.42) - (1 - smoothstep(0.2, 0.86, d))


# ---------- Welt ----------
class Welt:
    def __init__(self, id):
        self.id, self.w = id, WELTEN[id]
        self.m = self.w['merkmale']
        self.gas = self.m['baender'] > 0
        self.rampe = [np.array(hexrgb(c), F)[:, None] for c in self.w['rampe']]
        self.tafel = self._tafel()

    def _tafel(self, n=1024):
        """Farbe je Längengrad, in der vierten Spalte 1 für Land, 0,5 für Wasser. Wie zoneMix() in bodies.js"""
        zs = self.w['zonen']
        if not zs:
            return np.array([[*hexrgb(self.w['rampe'][1]), 1]] * n, F)
        aus = np.zeros((n, 4), F)
        for i in range(n):
            d = ((i + 0.5) / n * 360 - 180 + 90) % 360
            j = next((k for k, q in enumerate(zs) if d < q['bis']), len(zs) - 1)
            von, z1 = zs[j - 1]['bis'] if j else 0, zs[j]
            vor, nach = zs[j - 1], zs[(j + 1) % len(zs)]
            z2, w, s = z1, 1.0, lambda t: float(smoothstep(0, 1, np.float64(t)))
            if len(zs) > 1:
                if d - von < vor['uebergang'] and vor['art'] != z1['art']:
                    z2, w = vor, s(0.5 + (d - von) / vor['uebergang'] / 2)
                elif z1['bis'] - d < z1['uebergang'] and nach['art'] != z1['art']:
                    z2, w = nach, s(0.5 + (z1['bis'] - d) / z1['uebergang'] / 2)
            h = z1['hoehe'] * w + z2['hoehe'] * (1 - w)
            nass = self.w['wasser'] and h < -150
            a, e, l = (np.array(hexrgb(c)) for c in (z1['mittel'], z2['mittel'], z1['hell']))
            aus[i, :3] = hexrgb(self.w['wasser'][1 if h < -600 else 0]) if nass else (a * w + e * (1 - w)) * 0.7 + l * 0.3
            aus[i, 3] = 0.5 if nass else 1
        return aus

    def zone(self, r, q, gross):
        w = (gross - F(0.5)) * F(self.m['verzerrung']) * smoothstep(0, 0.22, np.abs(q[2]))
        x = fract((np.arctan2(q[1], q[0]) + w) / F(math.tau) + F(0.5)) * 1024 - F(0.5)
        i = np.floor(x).astype(np.int64)
        f = x - i
        return (self.tafel[i % 1024] * (1 - f)[:, None] + self.tafel[(i + 1) % 1024] * f[:, None]).T

    def rechne(self, q, px, farbe=True):
        """Höhe von 0 bis 1, dazu Farbe und Wasser. q: Richtungen als Spalten, Pol = Z"""
        n, teile = q.shape[1], []
        for a in range(0, n, 32768):
            teile.append(self._rechne(q[:, a:a + 32768].astype(F), Rauschen(self.w['seed'], self.w['oktaven'], px), farbe))
        return [np.concatenate(t, axis=-1) if t[0] is not None else None for t in zip(*teile)]

    def _rechne(self, q, r, farbe):
        m, fbm = self.m, r.fbm
        breite, t = q[2], fbm(q * 9 + 11, 9)
        if self.gas:
            return np.zeros(q.shape[1], F), self._baender(q, r, t) if farbe else None, np.zeros(q.shape[1], F)
        gross, mittel, fein = fbm(q * F(2.6) + 3, 2.6), fbm(q * 20 + 31, 20), fbm(q * 46 + 5, 46)
        z = self.zone(r, q, gross)
        land = smoothstep(0.6, 0.95, z[3])
        h = F(0.46) + (gross - F(0.5)) * F(0.7) + (t - F(0.5)) * F(0.75) + (mittel - F(0.5)) * F(0.4) + (fein - F(0.5)) * F(0.26)
        if m['krater']:
            h = h + (r.napf(q * 5) * F(0.26) + r.napf(q * 17 + 9) * F(0.13)) * F(m['krater'])
        linien = np.abs(fbm(q * 4 + 21, 4) - F(0.5)) * 2 if m['risse'] else None
        if m['risse']:
            h = h - F(0.16 * m['risse']) * (1 - smoothstep(0.012, 0.06, linien))
        grob = np.clip(h, 0.04, 1) * land
        if m['krater'] and farbe:  # die kleinsten Krater hatten bisher nur Farbe. Im Netz wären sie kleiner als ein Dreieck, darum stehen sie nur in der Normalkarte
            h = h + r.napf(q * 44 + 4) * F(0.045 * m['krater'])
        h = np.clip(h, 0.04, 1) * land
        if not farbe:
            return h, None, None
        nass = z[3] < 0.75
        ton = (t - F(0.5)) * F(1.5) + (mittel - F(0.5)) * F(0.8) + (fein - F(0.5)) * F(0.7)
        c = z[:3] * (1 + ton * F(0.75))
        c = c + (1 - c) * F(0.25) * np.clip(ton, 0, 1)
        for mal, plus, k in ((5, 0, 1), (17, 9, 0.8), (44, 4, 0.55)) if m['krater'] else ():
            d, zu = r.krater(q * mal + plus, True)
            k *= m['krater']
            c = c * (1 + (F(0.6) + F(0.25) * zu - 1) * (1 - smoothstep(0.55, 0.85, d)) * F(k))
            c = c + (1 - c) * F(0.36) * smoothstep(0.7, 0.84, d) * (1 - smoothstep(0.92, 1.2, d)) * F(k)
        c = c * (F(0.82) + F(0.22) * smoothstep(0.12, 0.55, grob))
        c = np.where(nass, z[:3] * (F(0.72) + F(0.4) * fbm(q * 5, 5)), c)
        if m['risse']:
            l2 = np.abs(fbm(q * 9 + 41, 9) - F(0.5)) * 2
            k = np.clip((1 - smoothstep(0.012, 0.05, linien)) + F(0.7) * (1 - smoothstep(0.01, 0.06, l2)), 0, 1) * F(m['risse'])
            c = c + (self.rampe[2] - c) * k
        nass = nass.astype(F)
        if m['eiskappe'] is not None:
            k = smoothstep(m['eiskappe'] - 0.02, m['eiskappe'] + 0.02, np.abs(breite) + (t - F(0.5)) * F(0.16))
            c = c + (np.array(hexrgb('stahl5'), F)[:, None] * F(1.11) - c) * k
            nass = nass * (1 - k)
        if m['dunst']:
            w = fbm(np.stack([q[0] * F(1.7), q[1] * F(1.7), breite * F(4.2)]), 4.2)
            k = np.clip(F(0.5) + (w - F(0.5)) * F(1.7) + F(0.18) * np.sin(breite * 11 + w * 6), 0, 1)
            c = c + (self._rampe(k, 0.8, 1) - c) * F(m['dunst'])
            nass = nass * 0
        c = c * (1 - nass * F(0.352))  # tiefes Wasser schluckt Licht: 42 % wie im Shader, hier in sRGB
        return h, np.clip(c, 0, 1), nass

    def _rampe(self, k, dunkel, art):
        """Von dunkel über mittel nach hell. art 1: unten die abgedunkelte Mitte (Dunst), art 2: unten die dritte Farbe (Gas)"""
        unten = self.rampe[art] * F(dunkel)
        return np.where(k < 0.5, unten + (self.rampe[1] - unten) * k * 2, self.rampe[1] + (self.rampe[0] - self.rampe[1]) * (k * 2 - 1))

    def _baender(self, q, r, t):
        m, b = self.m, q[2]
        w = r.fbm(np.stack([q[0] * F(2.2), q[1] * F(2.2), b * 7]), 7) - F(0.5)
        w = w + (r.fbm(np.stack([q[0] * 7, q[1] * 7, b * 26]) + w * 3, 26) - F(0.5)) * F(0.35)
        y = b * F(m['baender']) + w * F(m['wirbel'])
        c = self._rampe(np.clip(F(0.5) + F(0.3) * np.sin(y * F(6.28)) + F(0.2) * np.sin(y * F(15.1) + F(1.3)) + (t - F(0.5)) * F(0.35), 0, 1), 1.1, 2)
        if m['fleck']:
            o = np.array((0.75, 0.55, -0.36))
            s = q - (o / np.linalg.norm(o)).astype(F)[:, None]
            e = np.sqrt(s[0] ** 2 + s[1] ** 2 + (s[2] * F(2.1)) ** 2)
            c = c + (np.array(hexrgb('rost3'), F)[:, None] * F(1.21) - c) * (1 - smoothstep(0.13, 0.21, e))
            c = c + (np.array(hexrgb('rost4'), F)[:, None] * F(1.2) - c) * (1 - smoothstep(0.04, 0.11, e)) * F(0.7)
        return np.clip(c, 0, 1)

    def wolken(self, q, px):
        aus = []
        for a in range(0, q.shape[1], 32768):
            p, r = q[:, a:a + 32768].astype(F), Rauschen(self.w['seed'], 6, px)
            s = p + F(0.24) * (np.stack([r.fbm(p * F(2.3) + k, 2.3) for k in (71, 83, 97)]) - F(0.5))
            g, f = r.fbm(np.stack([s[0] * F(3.4), s[1] * F(3.4), s[2] * 6]) + 61, 6), r.fbm(s * 13 + 31, 13)
            aus.append(smoothstep(0.47, 0.70, g * F(0.72) + f * F(0.28) + F((self.m['wolken'] - 0.5) * 0.22)) * (F(0.55) + F(0.45) * smoothstep(0.3, 0.7, f)))
        return np.concatenate(aus)


# ---------- Karten ----------
class Blatt:
    """Aufteilung einer Karte: zwei Streifen zu drei Würfelseiten mit n Bildpunkten Kante. Breite 2048 oder 1536"""
    def __init__(self, breite):
        self.b = breite
        self.n, self.h, self.x0, y = (w * breite // 1024 for w in (340, 704, 2, 4))
        self.y = (y, self.h - y - self.n)

    def richtung(self, seite):
        """Raster einer Seite mit Überstand: Richtungen und die beiden Winkel"""
        v, r, o = (np.array(x, np.float64)[:, None, None] for x in seite)
        w = (np.arange((self.n + 2 * RAND) * FEIN) + 0.5) / FEIN - RAND
        w = (w / self.n - 0.5) * math.pi / 2
        a, b = np.meshgrid(w, -w)
        q = v + np.tan(a) * r + np.tan(b) * o
        return q / np.linalg.norm(q, axis=0), a, b

    def lege(self, ziel, s, i, bild):
        """Seite samt Rand eintragen. Zum Nachbarn im Streifen hin wird genau an der Kante geschnitten."""
        n, oben, hoch = self.n, self.y[s], min(self.y[0], (self.y[1] - self.y[0] - self.n) // 2)
        l, r = self.x0 if i == 0 else 0, self.b - self.x0 - 3 * n if i == 2 else 0
        x = self.x0 + i * n
        ziel[oben - hoch:oben + n + hoch, x - l:x + n + r] = bild[RAND - hoch:RAND + n + hoch, RAND - l:RAND + n + r]


def halb(a, k=FEIN):
    """Mittelt k mal k Werte. Die letzten zwei Achsen sind Zeile und Spalte."""
    h, b = a.shape[-2:]
    return a.reshape(*a.shape[:-2], h // k, k, b // k, k).mean((-3, -1))


def weich(a, r):
    """Zweimal gleitendes Mittel, nahe an einer Glockenkurve"""
    for _ in range(2):
        for achse in (0, 1):
            s = np.cumsum(np.pad(a, [(r + 1, r) if k == achse else (0, 0) for k in (0, 1)], 'edge'), axis=achse, dtype=np.float64)
            n = a.shape[achse]
            a = (np.take(s, range(2 * r + 1, 2 * r + 1 + n), achse) - np.take(s, range(n), achse)) / (2 * r + 1)
    return a


def neige(h, seite, blatt, k):
    """Normalen im Tangentenraum: X entlang der Karte nach rechts, Y senkrecht dazu. k: Steigung je Höhe und Bogenmaß"""
    n = h.shape[0]
    w = (np.arange(n) + 0.5 - RAND) / blatt.n * math.pi / 2 - math.pi / 4
    v, r, o = (np.array(x, np.float64)[:, None, None] for x in seite)
    a, b = np.meshgrid(w, -w)
    d = v + np.tan(a) * r + np.tan(b) * o
    l = np.linalg.norm(d, axis=0)
    d = d / l
    ab = lambda e, t: (lambda x: x - d * (d * x).sum(0))(e * (1 + np.tan(t) ** 2)) / l  # Ableitung der Richtung nach dem Winkel
    A, B = ab(r, a), ab(o, b)
    s = math.pi / 2 / blatt.n
    ha, hb = np.gradient(h, s, axis=1), -np.gradient(h, s, axis=0)
    E = np.sqrt((A * A).sum(0))
    q = (A * B).sum(0) / E
    g1 = ha / E
    g2 = (hb - q * g1) / np.sqrt(np.maximum((B * B).sum(0) - q * q, 1e-9))
    x, y = (-np.clip(g, -11.1, 11.1) * k for g in (g1, g2))
    return np.stack([x, y])


def normalbild(pfad, n):
    """Steigung in Rot und Grün, Blau immer 1, gestreckt wird im Shader. Stufen von 1/64 sieht niemand, sie sparen ein Drittel der Datei."""
    a = np.full((*n.shape[:2], 3), 255, np.uint8)
    a[:, :, :2] = 128 + 2 * np.round(n * 63.75)
    werk.png(pfad, a)


byte = lambda a: np.clip(np.round(a * 255), 0, 255).astype(np.uint8)


def backe(welt, ordner, breite):
    """Rechnet Farbe, Normalen und Oberfläche (Rot Verdeckung, Grün Rauheit), dazu die Höhenkarte zum Nachsehen"""
    os.makedirs(ordner, exist_ok=True)
    blatt, id = Blatt(breite), welt.id
    b, h = blatt.b, blatt.h
    farbe, normal, glatt, hoehe = np.zeros((h, b, 3), F), np.zeros((h, b, 2), F), np.zeros((h, b, 3), F), np.zeros((h, b), F)
    wolke, wnormal = np.zeros((h, b), F), np.zeros((h, b, 2), F)
    px = math.pi / 2 / blatt.n / FEIN
    for s, streifen in enumerate(SEITEN):
        for i, seite in enumerate(streifen):
            q = blatt.richtung(seite)[0]
            form, flach = q.shape[1:], q.reshape(3, -1)
            H, C, N = welt.rechne(flach, px)
            blatt.lege(farbe, s, i, halb(C.reshape(3, *form)).transpose(1, 2, 0))
            if not welt.gas:
                H = halb(H.reshape(form)).astype(np.float64)
                blatt.lege(hoehe, s, i, H)
                blatt.lege(normal, s, i, neige(H, seite, blatt, 0.09 * welt.w['neigung']).transpose(1, 2, 0))
                senke = 0.9 * np.maximum(weich(H, max(1, breite // 512)) - H, 0) + 0.9 * np.maximum(weich(H, breite // 128) - H, 0)
                nass = halb(N.reshape(form))
                blatt.lege(glatt, s, i, np.stack([1 - np.minimum(senke, 0.4), 1 - 0.66 * nass, 0 * nass], 2))
            if welt.m['wolken']:
                W = halb(welt.wolken(flach, px).reshape(form)).astype(np.float64)
                blatt.lege(wolke, s, i, smoothstep(0.12, 0.86, W))
                blatt.lege(wnormal, s, i, neige(weich(W, 1), seite, blatt, 0.008).transpose(1, 2, 0))
    aus, pfad = {}, lambda art: os.path.join(ordner, f'{id}_{art}.png')
    aus['farbe'] = pfad('farbe')
    fehler = palettenbild(aus['farbe'], byte(farbe))
    if not welt.gas:
        aus['normal'], aus['ao'] = pfad('normal'), pfad('ao')
        normalbild(aus['normal'], normal)
        werk.png(aus['ao'], byte(halb(glatt.transpose(2, 0, 1), 2).transpose(1, 2, 0)))
        werk.png(pfad('hoehe'), byte(hoehe))
    if welt.m['wolken']:
        aus['wolken'], aus['wolken_normal'] = pfad('wolken'), pfad('wolken_normal')
        alpha = byte(wolke)
        rgb = byte(np.array(hexrgb('stahl5')) * 1.03)
        schreibe(aus['wolken'], alpha, 3, block(b'PLTE', bytes(rgb.tolist() * 256)) + block(b'tRNS', bytes(range(256))))
        normalbild(aus['wolken_normal'], halb(wnormal.transpose(2, 0, 1), 2).transpose(1, 2, 0))
    print(f'[{id}]   Karten {b} x {h}, Farbfehler der Palette {fehler:.2f} von 255, ' + ', '.join(f'{k} {os.path.getsize(p) // 1024} kB' for k, p in aus.items()))
    return aus


block = lambda t, d: struct.pack('>I', len(d)) + t + d + struct.pack('>I', zlib.crc32(t + d))


def schreibe(pfad, index, art, mehr=b''):
    """8-Bit-PNG mit einem Wert je Bildpunkt, bei art 3 mit Farbtafel in mehr"""
    h, b = index.shape
    roh = np.concatenate([np.zeros((h, 1), np.uint8), index], 1).tobytes()
    with open(pfad, 'wb') as d:
        d.write(b'\x89PNG\r\n\x1a\n' + block(b'IHDR', struct.pack('>IIBBBBB', b, h, 8, art, 0, 0, 0)) + mehr + block(b'IDAT', zlib.compress(roh, 9)) + block(b'IEND', b''))


def palettenbild(pfad, a):
    """Farbkarte mit 256 Farben. Eine Welt hat nur wenige Rampen, das genügt, und die Datei wird dreimal so klein. Gibt den mittleren Fehler zurück."""
    h, b = a.shape[:2]
    p = a.reshape(-1, 3).astype(np.int64)
    voll, zurueck, zahl = np.unique(p[:, 0] << 16 | p[:, 1] << 8 | p[:, 2], return_inverse=True, return_counts=True)
    v = np.stack([voll >> 16, voll >> 8 & 255, voll & 255], 1).astype(F)
    kaesten = [np.arange(len(v))]  # Kasten mit der größten Streuung teilen, dann die Mitten nachziehen
    streu = lambda k: ((v[k] - np.average(v[k], axis=0, weights=zahl[k])) ** 2 * zahl[k][:, None]).sum(0)
    wert = [streu(kaesten[0])]
    while len(kaesten) < min(256, len(v)):
        j = int(np.argmax([w.max() for w in wert]))
        k, w = kaesten.pop(j), wert.pop(j)
        if w.max() <= 0:
            kaesten.append(k)
            wert.append(w)
            break
        k = k[np.argsort(v[k][:, int(w.argmax())], kind='stable')]
        c = np.cumsum(zahl[k])
        t = int(np.clip(np.searchsorted(c, c[-1] / 2), 1, len(k) - 1))
        for q in (k[:t], k[t:]):
            kaesten.append(q)
            wert.append(streu(q))
    mitte = np.array([np.average(v[k], axis=0, weights=zahl[k]) for k in kaesten], F)

    def naechste():
        n = np.empty(len(v), np.int64)
        for i in range(0, len(v), 20000):
            n[i:i + 20000] = ((v[i:i + 20000, None] - mitte[None]) ** 2).sum(2).argmin(1)
        return n
    for _ in range(4):
        n = naechste()
        g = np.bincount(n, zahl, len(mitte))
        for k in range(3):
            mitte[:, k] = np.where(g > 0, np.bincount(n, zahl * v[:, k], len(mitte)) / np.maximum(g, 1), mitte[:, k])
    mitte = np.round(mitte[np.argsort(mitte @ np.array((0.3, 0.59, 0.11)))])
    n = naechste()
    schreibe(pfad, n[zurueck.ravel()].reshape(h, b).astype(np.uint8), 3, block(b'PLTE', mitte.astype(np.uint8).tobytes()))
    return float((np.abs(v - mitte[n]).mean(1) * zahl).sum() / zahl.sum())


# ---------- Netze ----------
def netz_zu_objekt(name, bm):
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(o)
    return o


def ecken(me):
    c = np.empty(len(me.vertices) * 3, F)
    me.vertices.foreach_get('co', c)
    return c.reshape(-1, 3).astype(np.float64)


def rohkugel(welt, name, teilung, ziel, oeffnen=False):
    """Ikosaeder unterteilen, um die Höhe verschieben, verringern: der ganze Weg als Modifier-Stapel. oeffnen: Stapel nicht anwenden"""
    bm = bmesh.new()
    bmesh.ops.create_icosphere(bm, subdivisions=teilung, radius=1)
    o = netz_zu_objekt(name, bm)
    if not welt.w['relief']:
        return o
    c = ecken(o.data)
    c /= np.linalg.norm(c, axis=1, keepdims=True)
    px = math.radians(63.4) / 2 ** (teilung - 1)
    h = welt.rechne(c.T, px, farbe=False)[0]
    g = o.vertex_groups.new(name='hoehe')
    for i, w in enumerate(h.tolist()):
        g.add([i], w, 'REPLACE')
    m = o.modifiers.new('Relief', 'DISPLACE')
    m.vertex_group, m.strength, m.mid_level, m.direction = 'hoehe', welt.w['relief'], 0, 'NORMAL'
    m = o.modifiers.new('Verringern', 'DECIMATE')
    m.ratio, m.use_collapse_triangulate = min(1, ziel / len(o.data.polygons)), True
    if not oeffnen:
        waehle([o], o)
        for n in [m.name for m in o.modifiers]:
            bpy.ops.object.modifier_apply(modifier=n)
        o.vertex_groups.clear()
        entfalte(o)
    return o


steil = lambda f: f.normal.dot(f.calc_center_median().normalized()) < 0.8


def entfalte(o):
    """Das Verringern faltet hin und wieder ein Dreieck um. Dessen Ecken rücken zur Mitte ihrer Nachbarn, die Höhe bleibt."""
    bm = bmesh.new()
    bm.from_mesh(o.data)
    for _ in range(30):
        bm.normal_update()
        v = {v for f in bm.faces if steil(f) for v in f.verts}
        if not v:
            break
        neu = {q: sum((e.other_vert(q).co for e in q.link_edges), Vector()).normalized() * q.co.length for q in v}
        for q, c in neu.items():
            q.co = q.co.lerp(c, 0.5).normalized() * c.length
    bm.to_mesh(o.data)
    bm.free()


def wickle(o, blatt, radius):
    """Netz an den zwölf Würfelkanten schneiden, jede Seite bekommt ihren Platz auf dem Blatt. Normalen zeigen vom Mittelpunkt weg.
    radius: glatte Kugel dieses Halbmessers, None lässt das Relief stehen"""
    bm = bmesh.new()
    bm.from_mesh(o.data)
    kante = sum(e.calc_length() for e in bm.edges) / len(bm.edges)
    for v in bm.verts:  # Ecken nahe an einer Schnittebene rücken auf sie, sonst entstehen Splitter
        g = [abs(x) for x in v.co]
        for a, b in ((0, 1), (0, 2), (1, 2)):
            if abs(g[a] - g[b]) < 0.2 * kante and max(g[a], g[b]) > g[3 - a - b] - 0.2 * kante:
                c = 3 - a - b
                alle = (a, b, c) if max(g) - min(g) < 0.2 * kante else (a, b)
                m = sum(abs(v.co[k]) for k in alle) / len(alle)
                for k in alle:
                    v.co[k] = math.copysign(m, v.co[k])
    for a, b in ((0, 1), (0, 2), (1, 2)):
        for v in (1, -1):
            n = Vector((0, 0, 0))
            n[a], n[b] = 1, -v
            c = 3 - a - b
            f = [f for f in bm.faces if min(max(abs(q.co[a]), abs(q.co[b])) - abs(q.co[c]) for q in f.verts) > -2.2 * kante and any((q.co @ n) > 1e-6 for q in f.verts) and any((q.co @ n) < -1e-6 for q in f.verts)]
            bmesh.ops.bisect_plane(bm, geom=f + list({e for x in f for e in x.edges}) + list({q for x in f for q in x.verts}), dist=2e-6, plane_co=(0, 0, 0), plane_no=n)
    bmesh.ops.triangulate(bm, faces=[f for f in bm.faces if len(f.verts) > 3])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    naht = lambda q: min(abs(abs(q.co[a]) - abs(q.co[b])) for a, b in ((0, 1), (0, 2), (1, 2)))
    for _ in range(40):  # Der Schnitt lässt einzelne umgeklappte Splitter zurück: kürzeste Kante schließen, die Ecke auf der Naht bleibt stehen
        bm.normal_update()
        f = next((f for f in bm.faces if f.normal.dot(f.calc_center_median().normalized()) < 0.3), None)
        if not f:
            break
        e = min(f.edges, key=lambda e: e.calc_length())
        bmesh.ops.pointmerge(bm, verts=list(e.verts), merge_co=min(e.verts, key=naht).co.copy())
    uv = bm.loops.layers.uv.new('Karte')
    lage = [(s, i, *(Vector(x) for x in seite)) for s, st in enumerate(SEITEN) for i, seite in enumerate(st)]
    for f in bm.faces:
        m = f.calc_center_median()
        s, i, v, r, h = max(lage, key=lambda l: l[2] @ m)
        for l in f.loops:
            p, t = l.vert.co, l.vert.co @ v
            x, y = (math.atan(p @ e / t) / (math.pi / 2) + 0.5 for e in (r, h))
            l[uv].uv = ((blatt.x0 + (i + x) * blatt.n) / blatt.b, 1 - (blatt.y[s] + (1 - y) * blatt.n) / blatt.h)
        f.smooth = True
    bm.to_mesh(o.data)
    bm.free()
    c = ecken(o.data)
    n = c / np.linalg.norm(c, axis=1, keepdims=True)
    if radius:
        o.data.vertices.foreach_set('co', (n * radius).astype(F).ravel())
    normalen(o.data, n)


def normalen(me, n):
    if hasattr(me, 'use_auto_smooth'):  # Blender 4.0
        me.use_auto_smooth = True
    me.normals_split_custom_set_from_vertices(n.tolist())
    me.update()


def ringscheibe(id, r):
    """Flache Scheibe in 144 Teilen, geneigt wie im Spiel: Karte quer von innen nach außen, längs einmal herum"""
    N, bm = 144, bmesh.new()
    ex, ey = 1.15, 0.35
    R = np.array([[1, 0, 0], [0, math.cos(ex), -math.sin(ex)], [0, math.sin(ex), math.cos(ex)]]) @ np.array([[math.cos(ey), 0, math.sin(ey)], [0, 1, 0], [-math.sin(ey), 0, math.cos(ey)]])
    v = [[bm.verts.new(R @ np.array((k * math.cos(w), k * math.sin(w), 0))) for w in np.arange(N) / N * math.tau] for k in (r['innen'], r['aussen'])]
    uv = bm.loops.layers.uv.new('Karte')
    for i in range(N):
        j = (i + 1) % N
        f = bm.faces.new((v[0][i], v[1][i], v[1][j], v[0][j]))
        for l, u in zip(f.loops, ((0, i), (1, i), (1, i + 1), (0, i + 1))):
            l[uv].uv = (u[0], u[1] / N)
        f.smooth = True
    bm.normal_update()
    o = netz_zu_objekt(id + '_ring', bm)
    normalen(o.data, np.repeat((R @ np.array((0, 0, 1)))[None], len(o.data.vertices), 0))
    return o


# ---------- Werkstoffe ----------
def werkstoff(name, karten, durchsichtig=False, beidseitig=False):
    """Klasse Stoff: ganz matt. Die Karten können Wasser glätten, metallisch wird nichts."""
    m = bpy.data.materials.new(name)
    m.use_nodes, m.use_backface_culling = True, not beidseitig
    nt, bsdf = m.node_tree, m.node_tree.nodes['Principled BSDF']
    bsdf.inputs['Roughness'].default_value, bsdf.inputs['Metallic'].default_value = KLASSE['stoff']

    def bild(art):
        t = nt.nodes.new('ShaderNodeTexImage')
        t.image = bpy.data.images.load(karten[art])
        t.image.colorspace_settings.name = 'sRGB' if art == 'farbe' else 'Non-Color'
        t.extension = 'EXTEND'
        return t
    f = bild('farbe')
    nt.links.new(f.outputs['Color'], bsdf.inputs['Base Color'])
    if durchsichtig:
        nt.links.new(f.outputs['Alpha'], bsdf.inputs['Alpha'])
        if hasattr(m, 'surface_render_method'):
            m.surface_render_method = 'BLENDED'
        else:
            m.blend_method = 'BLEND'
    if 'normal' in karten:
        nm = nt.nodes.new('ShaderNodeNormalMap')
        nt.links.new(bild('normal').outputs['Color'], nm.inputs['Color'])
        nt.links.new(nm.outputs[0], bsdf.inputs['Normal'])
    if 'ao' in karten:
        t, g = nt.nodes.new('ShaderNodeSeparateColor'), nt.nodes.new('ShaderNodeGroup')
        nt.links.new(bild('ao').outputs['Color'], t.inputs[0])
        g.node_tree = werk.gltf_gruppe()
        nt.links.new(t.outputs[0], g.inputs['Occlusion'])
        mal = nt.nodes.new('ShaderNodeMath')
        mal.operation = 'MULTIPLY'
        mal.inputs[1].default_value = KLASSE['stoff'][0]
        nt.links.new(t.outputs[1], mal.inputs[0])
        nt.links.new(mal.outputs[0], bsdf.inputs['Roughness'])
    return m


# ---------- Ablauf ----------
def baue(id, bemerkung, breite=2048):
    t0, a, welt = time.time(), werk.argumente(), Welt(id)
    bpy.ops.wm.read_factory_settings(use_empty=True)
    ordner, blatt = os.path.join(HIER, 'karten'), Blatt(breite)
    karten = {k: p for k in ('farbe', 'normal', 'ao', 'wolken', 'wolken_normal') if os.path.exists(p := os.path.join(ordner, f'{id}_{k}.png'))}
    if not a['schnell'] and not ('--netz' in sys.argv and karten):  # --netz: Karten vom letzten Mal behalten, nur die Netze neu bauen
        karten = backe(welt, ordner, breite)
    stufen = []
    for k in range(3):
        o = rohkugel(welt, f'{id}_LOD{k}', 8 if welt.w['relief'] else GAS[k], STUFEN[k])
        wickle(o, blatt, None if welt.w['relief'] else 1)
        stufen.append(o)
    teile, zusatz = [*stufen], []
    if karten:
        boden = werkstoff('stoff', {k: karten[k] for k in ('farbe', 'normal', 'ao') if k in karten})
        for o in stufen:
            o.data.materials.append(boden)
    if welt.m['wolken']:
        o = rohkugel(Glatt, id + '_wolken', 5, 0)
        wickle(o, blatt, WOLKEN)
        if karten:
            o.data.materials.append(werkstoff('stoff_wolken', {'farbe': karten['wolken'], 'normal': karten['wolken_normal']}, True))
        zusatz.append(o)
    if r := welt.w.get('ringe'):
        o, p = ringscheibe(id, r), os.path.join(ordner, id + '_ring.png')
        os.makedirs(ordner, exist_ok=True)
        rgb = bytes(byte(np.array([(linear(x) * y * y) ** (1 / 2.2) for x, y in zip(hexrgb(r['farbe']), hexrgb('sand4'))])).tolist())
        schreibe(p, np.repeat(np.array(r['dichte'], np.uint8)[None], 4, 0), 3, block(b'PLTE', rgb * 256) + block(b'tRNS', bytes(range(256))))
        karten['ring'] = p
        o.data.materials.append(werkstoff('stoff_ring', {'farbe': p}, True, True))
        zusatz.append(o)
    teile += zusatz
    pruefung = {o.name: werk.pruefe(o, (1024, 1024) if o.name.endswith('_ring') else (blatt.b, blatt.h)) for o in teile}
    for o in teile:
        pruefe_kugel(o)
    ausgabe(welt, a, teile, stufen, zusatz, pruefung, karten, blatt, bemerkung, t0)


class Glatt:
    w = {'relief': 0}


def pruefe_kugel(o):
    """Geschlossen und nirgends umgestülpt?"""
    bm = bmesh.new()
    bm.from_mesh(o.data)
    if o.name.endswith('_ring'):
        bm.free()
        return
    offen = sum(len(e.link_faces) != 2 for e in bm.edges)
    kipp = min(f.normal.dot(f.calc_center_median().normalized()) for f in bm.faces)
    bm.free()
    if offen or kipp < 0:
        print(f'WARNUNG: {o.name}: {offen} offene Kanten, steilste Fläche {kipp:.2f}')


def ausgabe(welt, a, teile, stufen, zusatz, pruefung, karten, blatt, bemerkung, t0):
    id, ziel = welt.id, a['ziel']
    os.makedirs(ziel, exist_ok=True)
    wurzel = bpy.data.objects.new(id, None)
    bpy.context.scene.collection.objects.link(wurzel)
    for o in teile:
        o.parent = wurzel
    waehle([wurzel, *teile], wurzel)
    pfad, draco = os.path.join(ziel, id + '.glb'), werk.draco_da()
    bpy.ops.export_scene.gltf(filepath=pfad, export_format='GLB', use_selection=True, export_apply=True, export_yup=True, export_cameras=False, export_lights=False, export_extras=False,
                              export_tangents=not welt.gas, export_animations=False, export_image_format='AUTO', export_draco_mesh_compression_enable=draco,
                              **(dict(export_draco_mesh_compression_level=6, export_draco_position_quantization=14, export_draco_normal_quantization=12, export_draco_texcoord_quantization=14, export_draco_generic_quantization=10) if draco else {}))
    draco = werk.hat_draco(pfad)
    if not draco:
        print('WARNUNG: Diese Blender-Ausgabe hat keine Draco-Bibliothek, das .glb bleibt unkomprimiert. Bitte Blender von blender.org nehmen.')
    kante, je = (blatt.b, blatt.h), [pruefung[o.name]['dreiecke'] for o in stufen]
    eintrag = {'datei': id + '.glb', 'name': welt.w['name'], 'lod': [[o.name] for o in stufen], 'zusatz': [o.name for o in zusatz], 'klassen': sorted({m.name for o in teile for m in o.data.materials}), 'ersetzt': f"js/{welt.w['quelle']}: {welt.w['vorlage']}",
               'dreiecke': sum(p['dreiecke'] for p in pruefung.values()), 'stufen': je, 'ecken': [len(o.data.vertices) for o in stufen], 'vielecke': sum(p['vielecke'] for p in pruefung.values()), 'uv_doppelt': sum(p['uv_doppelt'] for p in pruefung.values()), 'mass': pruefung[stufen[0].name]['mass'],
               'karten': {'farbe': kante, **({} if welt.gas else {'normal': kante, 'ao': (kante[0] // 2, kante[1] // 2)})} if not a['schnell'] else None, 'dichte': round(blatt.n / (math.pi / 2)), 'kB': round(os.path.getsize(pfad) / 1024), 'draco': draco,
               'animationen': [], 'blender': bpy.app.version_string, 'bemerkung': bemerkung}
    werk.verzeichnis(ziel, id, eintrag)
    if a['blend']:
        s = bpy.data.collections.new('Aufbau (Modifier offen)')
        bpy.context.scene.collection.children.link(s)
        if welt.w['relief']:  # grober als beim Bau, damit die Datei klein bleibt
            o = rohkugel(welt, id + ' Aufbau', 6, 8000, oeffnen=True)
            bpy.context.scene.collection.objects.unlink(o)
            s.objects.link(o)
            o.location.x = 2.6
        for k, o in enumerate(stufen):
            o.hide_viewport = o.hide_render = k > 0
        for bild in bpy.data.images:
            if bild.filepath:
                bild.filepath = '//karten/' + os.path.basename(bild.filepath)
        bpy.data.orphans_purge(do_recursive=True)
        bpy.context.preferences.filepaths.save_version = 0
        bpy.ops.wm.save_as_mainfile(filepath=os.path.join(HIER, id + '.blend'), compress=True, relative_remap=False)
    print(f"[{id}] fertig: {' + '.join(map(str, je))} Dreiecke, {kante[0]} x {kante[1]} px, {eintrag['kB']} kB, {time.time() - t0:.0f} s")
