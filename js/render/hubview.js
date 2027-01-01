// Das Raumfahrtzentrum als begehbares Bild: zwei Häuserreihen, Straße, Betrieb. Einheit Meter.
// Art Rules (style-guide.md): Farben, Radien, Striche und Dauern kommen aus tokens.js. Verläufe nur für Licht, Himmel, Füllstand, nie als Schmuck.
// Leuchten darf nur, was eingeschaltet ist. Teilchen brauchen eine Ursache, Details eine Funktion. Die Silhouette entscheidet. Symbole: 24er-Raster, 2 px, runde Enden.
import { P as FARBE, al, FORM } from '../core/tokens.js';
import { BODIES, LAUNCH_THETA, density } from '../data/bodies.js';
import { CELL, PARTS } from '../data/parts.js';
import { clamp, smooth, hash2, TAU } from '../core/util.js';
import { makeSky } from './skygl.js';
import { sunAngle } from './scene.js';
import * as P from './spaceport.js';
import { drawRows, disc } from './rocketart.js';
import { drawIndoor } from './people.js';
import { light, lampAngle, pattern } from './material.js';
import { Film, LEVEL, veil } from './film.js';
import { endgueltig } from './atelier.js';

// Reihe 0 steht hinten, Reihe 1 vorn. x = Mitte, w = Breite, h = Höhe für die Beschilderung
export const HOUSES = [
  { id: 'halle', row: 0, x: -80, w: 46, h: 49, draw: 'hall' }, { id: 'flug', row: 0, x: -10, w: 40, h: 40, draw: 'pad' }, { id: 'kontrolle', row: 0, x: 60, w: 44, h: 29, draw: 'control' }, { id: 'labor', row: 0, x: 110, w: 40, h: 22, draw: 'lab' },
  { id: 'crew', row: 1, x: -11, w: 44, h: 13, draw: 'quarters' }, { id: 'auftraege', row: 1, x: 40, w: 32, h: 18, draw: 'office' }, { id: 'museum', row: 1, x: 92, w: 46, h: 23, draw: 'museum' },
];
const X0 = -112, X1 = 136, HINTEN = HOUSES.filter((b) => !b.row), VORN = HOUSES.filter((b) => b.row);
/** Häuser, deren bewegte Teile zusammen erneuert werden, weil sie einander verdecken */
const GRUPPEN = [[HINTEN[0]], [HINTEN[1]], [HINTEN[2], HINTEN[3]], ...VORN.filter((b) => P.REGT[b.id]).map((b) => [b])];

export class HubView {
  constructor(el, app) {
    this.el = el; this.app = app; this.a = el.appendChild(document.createElement('canvas')); this.b = el.appendChild(document.createElement('canvas')); for (const c of [this.a, this.b]) c.className = 'vollbild';
    this.sky = makeSky(this.a); this.a = this.sky.cv; this.c = this.b.getContext('2d'); const q = app.g.S.set.grafik; this.plain = q === 'niedrig'; this.film = this.sky.film = new Film(this.sky.gl, this.a, this.b, LEVEL[q] ?? 3); this.front = document.createElement('canvas'); this.hinten = document.createElement('canvas'); this.regung = document.createElement('canvas'); this.gruppen = GRUPPEN.map((l) => ({ l, row: l[0].row, takt: P.REGT[l[0].id].takt, war: null, kasten: null, flecken: null })); this.lawn = document.createElement('canvas'); this.t = Math.random() * 100; this.n = 0; this.cam = -8; this.vx = 0; this.hover = null; this.rows = null; this.resize();
  }
  destroy() { this.sky.dead = true; this.sky.gl?.getExtension('WEBGL_lose_context')?.loseContext(); }
  resize() {
    const d = Math.min(devicePixelRatio || 1, 2), W = this.w = this.el.clientWidth || 1, H = this.h = this.el.clientHeight || 1; this.d = d; this.b.width = W * d; this.b.height = H * d; this.sw = Math.max(2, Math.round(W * 0.7)); this.sh = Math.max(2, Math.round(H * 0.7)); this.n = 0; this.seen = null; this.bild = ''; this.fertig = [false, false]; this.lampen = [[], []];
    const tall = H > W * 1.05; this.tall = tall; this.s = tall ? clamp(H * 0.0072, 4.2, 8) : clamp(Math.max(W / (X1 - X0), H * 0.0066), 4, 11); this.y0 = H * (tall ? 0.575 : 0.69); this.y1 = H * (tall ? 0.725 : 0.885); this.hor = H * (tall ? 0.5 : 0.605);
    this.wide = W / this.s >= X1 - X0 - 1; this.pan(0);
  }
  pan(dx) { const half = this.w / 2 / this.s; this.cam = this.wide ? (X0 + X1) / 2 : clamp(this.cam - dx / this.s, X0 + half, X1 - half); }
  /** Bildschirmort eines Punkts in Reihe r */
  at(x, r = 0) { const k = r ? 1.12 : 1; return { x: this.w / 2 + (x - this.cam) * this.s * (r ? 1.06 : 1), y: r ? this.y1 : this.y0, s: this.s * k }; }
  /** Schilder: Lage über dem Dach oder unter dem Haus */
  labelPos(b) { const p = this.at(b.x, b.row); return b.row ? { x: p.x, y: p.y + 7, up: false } : { x: p.x, y: p.y - b.h * p.s - 6, up: true }; }
  hit(mx, my) { for (const b of [...HOUSES].reverse()) { const p = this.at(b.x, b.row); if (Math.abs(mx - p.x) < b.w * p.s * 0.52 && my < p.y + 10 && my > p.y - b.h * p.s) return b.id; } return null; }

  frame(dt, rows) {
    this.t += dt; if (Math.abs(this.vx) > 4) { this.pan(this.vx * dt); this.vx *= Math.exp(-dt * 4); }
    const c = this.c, W = this.w, H = this.h, S = this.app.g.S, t = this.t, E = BODIES.erde, sun = sunAngle(E, LAUNCH_THETA, S.ut), el = Math.sin(sun), day = smooth(-0.18, 0.2, el), night = 1 - day, up = lampAngle(sun, true), O = { t, night, film: this.film.level > 2, lamps: [], lit: this.plain ? undefined : (f) => light(up, 0, day, f) };
    if (this.n++ % 4 === 0 || this.app.clock) this.sky.draw({ body: E, th: LAUNCH_THETA + this.cam * 2e-6, h: 12, sun, yh: this.hor / H - 0.5, time: t, w: this.sw, hgt: this.sh, dens: min1((density(E, 12) / 1) ** 0.42), hill: FARBE.moos3, hills: 330, near: { id: 'mond', x: this.sw * 0.27, y: this.sh * 0.31, r: this.sh * 0.028, a: 0.9 } });
    // Beide Häuserreihen stehen fast still: Sie werden einmal gemalt und aufgehoben. Danach kommt nur neu, was sich regt (Regeln in spaceport.js).
    const top = Math.max(0, Math.floor(this.y1 - 27 * this.s * 1.12)), hh = Math.min(H, Math.ceil(this.y1 + 3 * this.s)) - top, steht = this.steht(O, up, rows); c.setTransform(this.d, 0, 0, this.d, 0, 0);
    if (steht && this.fertig[0]) { for (const g of this.gruppen) if (g.takt && g.takt(t) !== g.war) { g.war = g.takt(t); this.rege(g, this.hinten.getContext('2d'), O, up, rows); } c.globalCompositeOperation = 'copy'; c.drawImage(this.hinten, 0, 0, W, H); c.globalCompositeOperation = 'source-over'; for (const g of this.gruppen) if (!g.row && !g.takt) this.rege(g, c, O, up, rows); } else {
      const x = steht ? this.hinten.getContext('2d') : c; if (steht && (this.hinten.width !== this.b.width || this.hinten.height !== this.b.height)) { this.hinten.width = this.b.width; this.hinten.height = this.b.height; } x.setTransform(this.d, 0, 0, this.d, 0, 0);
      O.lamps = this.lampen[0] = []; const ok = endgueltig(() => { x.clearRect(0, 0, W, H); for (const b of HINTEN) this.house(x, b, O, rows); this.grund(x, up); }); if (steht) { this.fertig[0] = ok; c.clearRect(0, 0, W, H); c.drawImage(this.hinten, 0, 0, W, H); } for (const g of this.gruppen) g.war = g.kasten = null;
    }
    this.verkehr(c, this.y0 + (this.y1 - this.y0) * 0.3, 5.2, O, 1); this.trees(c, 0, O); this.folk(c, this.y0 + (this.y1 - this.y0) * 0.4, O, S);
    // Die vordere Reihe entsteht auf eigener Folie, damit Wetterspuren nur auf den Häusern landen
    if (this.plain) for (const b of VORN) this.house(c, b, O, rows); else {
      const f = this.front, fw = Math.round(W * this.d), fh = Math.round(hh * this.d), x = f.getContext('2d'); if (f.width !== fw || f.height !== fh) { f.width = fw; f.height = fh; this.fertig[1] = false; }
      if (!steht || !this.fertig[1]) { O.lamps = this.lampen[1] = []; this.fertig[1] = endgueltig(() => { x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, fw, fh); x.setTransform(this.d, 0, 0, this.d, 0, -top * this.d); for (const b of VORN) this.house(x, b, O, rows); this.wear(x, up, 1); }); c.drawImage(f, 0, top, W, fh / this.d); this.fertig[1] &&= steht; x.setTransform(1, 0, 0, 1, 0, 0); if (this.fertig[1]) for (const g of this.gruppen) if (g.row) { const [a, b, w, h] = this.kasten(g, rows); x.clearRect(a, b - top * this.d, w, h); } }
      else { c.drawImage(f, 0, top, W, fh / this.d); this.vorn(c, top, O, up, rows); } // Wo sich etwas regt, hat die Folie Löcher
    }
    O.lamps = null; const [fern, near] = this.lampen; this.trees(c, 1, O); this.street(c, this.y1 + (H - this.y1) * 0.55, 7.5, -1); this.verkehr(c, this.y1 + (H - this.y1) * 0.55, 7.5, O, -1); this.birds(c, day);
    if (night > 0.02) { c.save(); c.globalCompositeOperation = 'source-atop'; c.fillStyle = al(FARBE.see1, night * 0.56); c.fillRect(0, 0, W, H); c.restore(); this.lights(c, night); const d = this.d; P.glimmen(c, fern, night, 0, (x, y) => HOUSES.some((b) => { const p = this.at(b.x, 1); return b.row && Math.abs(x / d - p.x) < b.w * p.s * 0.5 && y / d > p.y - b.h * p.s; })); P.glimmen(c, near, night, top * d); }
    const dusk = Math.exp(-Math.abs(el) * 6); if (dusk > 0.05) { c.save(); c.globalCompositeOperation = 'source-atop'; c.fillStyle = al(FARBE.rost4, dusk * 0.17); c.fillRect(0, 0, W, H); c.restore(); }
    if (this.film.on) { this.film.draw(dt, this.look(day, night, dusk)); if (this.film.watch(dt)) this.n = 0; }
  }
  /** Hat sich seit dem vorigen Bild nichts geändert außer der Zeit? Beim Schwenken zeichnet alles unmittelbar, da lohnt kein Aufheben. Mit Grafik „sparsam“ auch:
   *  Dort sind die Häuser Vektoren, und angeschnittene Vektoren bekommen am Rand eines Kastens andere Kanten. */
  steht(O, up, rows) {
    if (this.plain) return false;
    const n = O.night, k = `${this.cam}|${this.w}|${this.h}|${this.d}|${this.hover}|${n > 0.3}${n > 0.4}${n > 0.45}|${O.film || n <= 0.3 ? '' : n}|${O.lit?.(false).key}|${Math.round(Math.cos(up) * 2)}|${!!this.app.g.S.sandbox}`, gleich = k === this.bild && rows === this.zeilen;
    if (!gleich) { this.bild = k; this.zeilen = rows; this.fertig[0] = this.fertig[1] = false; } return gleich;
  }
  /** Wetterspuren auf den hinteren Häusern, darunter die Wiese, davor die leere Straße */
  grund(c, up) {
    this.wear(c, up, 0); c.save(); c.globalCompositeOperation = 'destination-over'; c.drawImage(this.meadow(up), 0, 0, this.w, this.h); c.restore(); this.street(c, this.y0 + (this.y1 - this.y0) * 0.3, 5.2, 1);
  }
  /** Kasten einer Gruppe in Gerätepunkten: [links, oben, Breite, Höhe]. Über einem Haus unter dem Zeiger reicht der Lichtsaum weiter hinaus. */
  kasten(g, rows) {
    if (g.kasten) return g.kasten; const d = this.d, rand = g.l.some((q) => q.id === this.hover) ? 40 * d : 2; let a = 1e9, b = 1e9, e = -1e9, f = -1e9;
    for (const q of g.l) { const p = this.at(q.x, q.row), o = q.id === 'flug' ? this.ext(rows) : null, k = P.REGT[q.id].kasten(o, o && clamp(33 / (o.h + 8), 1, 2.3)); a = Math.min(a, p.x + k[0] * p.s); b = Math.min(b, p.y + k[1] * p.s); e = Math.max(e, p.x + k[2] * p.s); f = Math.max(f, p.y + k[3] * p.s); }
    a = clamp(Math.floor(a * d - rand), 0, this.b.width); b = clamp(Math.floor(b * d - rand), 0, this.b.height); g.flecken = g.l.map((q) => this.fleckbild(q)); return (g.kasten = [a, b, clamp(Math.ceil(e * d + rand), a, this.b.width) - a, clamp(Math.ceil(f * d + rand), b, this.b.height) - b]);
  }
  /** Hintere Reihe: Kasten leeren und dieselbe Zeichnung darin wiederholen */
  rege(g, x, O, up, rows) {
    const [a, b, w, h] = this.kasten(g, rows), d = this.d; if (!w || !h) return; O.lamps = null; let blatt = null;
    const ok = endgueltig(() => {
      // Ohne Filmlook ist der Lichtkegel an der Rampe eine gemalte Fläche. Angeschnitten bekäme sie andere Kanten, darum entsteht sie am Stück auf einem Nebenblatt.
      if (!O.film && O.night > 0.3 && g.l[0].draw === 'pad') { blatt = this.neben ??= document.createElement('canvas'); if (blatt.width !== this.b.width || blatt.height !== this.b.height) { blatt.width = this.b.width; blatt.height = this.b.height; } const y = blatt.getContext('2d'); y.setTransform(1, 0, 0, 1, 0, 0); y.clearRect(0, 0, blatt.width, blatt.height); y.setTransform(d, 0, 0, d, 0, 0); for (const q of g.l) this.house(y, q, O, rows); }
      x.save(); x.setTransform(1, 0, 0, 1, 0, 0); x.beginPath(); x.rect(a, b, w, h); x.clip(); x.clearRect(a, b, w, h); if (blatt) x.drawImage(blatt, a, b, w, h, a, b, w, h); x.setTransform(d, 0, 0, d, 0, 0); if (!blatt) g.l.forEach((q, i) => this.house(x, q, O, rows, g.flecken[i])); this.grund(x, up); x.restore();
    }); if (!ok) this.fertig[0] = false;
  }
  /** Vordere Reihe: Die Kästen entstehen an ihrer Stelle auf einer zweiten Folie, damit die erste unberührt bleibt und nicht jedes Mal neu übergeben werden muss */
  vorn(c, top, O, up, rows) {
    const d = this.d, oben = top * d, cv = this.regung, f = this.front; if (cv.width !== f.width || cv.height !== f.height) { cv.width = f.width; cv.height = f.height; } const x = cv.getContext('2d'); O.lamps = null; x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, cv.width, cv.height);
    for (const g of this.gruppen) { if (!g.row) continue; const [a, b, w, h] = this.kasten(g, rows); if (!w || !h) continue; if (!endgueltig(() => { x.save(); x.setTransform(1, 0, 0, 1, 0, 0); x.beginPath(); x.rect(a, b - oben, w, h); x.clip(); x.setTransform(d, 0, 0, d, 0, -oben); g.l.forEach((q, i) => this.house(x, q, O, rows, g.flecken[i])); this.wear(x, up, 1); x.restore(); })) this.fertig[1] = false; }
    c.save(); c.setTransform(1, 0, 0, 1, 0, 0); for (const g of this.gruppen) if (g.row && g.kasten[2] && g.kasten[3]) { const [a, b, w, h] = g.kasten; c.drawImage(cv, a, b - oben, w, h, a, b, w, h); } c.restore();
  }
  /** Schmutz, Kratzer und Relief auf allem, was schon gezeichnet ist */
  wear(c, sun, r) { const p = this.at(0, r), m = this.plain ? null : pattern(c, 0, sun, p.x, p.y, 15 * p.s); if (!m) return; c.save(); c.globalCompositeOperation = 'source-atop'; c.globalAlpha = 0.1; c.fillStyle = m; c.fillRect(0, 0, this.w, this.h); c.restore(); }
  meadow(sun) {
    const L = this.lawn, k = `${this.cam.toFixed(2)}|${Math.round(Math.cos(sun) * 2)}`; if (this.seen === k && L.width === this.b.width && L.height === this.b.height) return L; this.seen = k; L.width = this.b.width; L.height = this.b.height; const c = L.getContext('2d'); c.scale(this.d, this.d); this.land(c, this.w, this.h);
    const m = this.plain ? null : pattern(c, 1, sun, this.at(0, 1).x, this.y1, 40 * this.s); if (m) { c.globalAlpha = 0.1; c.fillStyle = m; c.fillRect(0, this.hor + 2, this.w, this.h); } return L;
  }
  /** Angaben für den Filmdurchgang: nasse Straßen, Scheinwerfer an der Rampe, Fensterschein */
  look(day, night, dusk) {
    const W = this.w, H = this.h, s = this.s, over = [[FARBE.see1, night * 0.56], [FARBE.rost4, dusk > 0.05 ? dusk * 0.17 : 0]], col = veil(FARBE.fels3, ...over), wet = [[this.y0 + (this.y1 - this.y0) * 0.3, 5.2 * s * 0.95 * 0.42, this.y0], [this.y1 + (H - this.y1) * 0.55, 7.5 * s * 1.15 * 0.42, this.y1]].map(([y, h, m]) => ({ top: 1 - (y + 2) / H, bottom: 1 - (y + h) / H, mirror: 1 - (y + m) / 2 / H, k: 1, x0: (W / 2 - this.cam * s) * this.d, scale: s * this.d, depth: h / s * 1.7, stretch: 3.4, col })), lights = [];
    if (night > 0.3) for (const [x, dir] of [[9, -1]]) { const p = this.at(x, 0); if (p.x > -60 && p.x < W + 200) { const l = Math.hypot(1, 0.2); lights.push({ x: p.x / W, y: 1 - (p.y - 13.5 * p.s) / H, r: 34 * p.s / H, k: 0.7 * night, col: [1, 0.93, 0.76], dir: [dir / l, -0.2 / l], cos: [0.82, 0.97] }); } }
    const s0 = this.sky.sunAt; return { day, air: day, sun: s0 && { ...s0, on: s0.on * Math.min(1, day * 1.4) }, sunCol: dusk > 0.35 ? [1, 0.66, 0.36] : [1, 0.92, 0.74], lights, wet, con: 0.6 + night * 0.15 };
  }
  land(c, W, H) {
    const s = this.s, g = c.createLinearGradient(0, this.hor, 0, H); g.addColorStop(0, FARBE.moos3); g.addColorStop(0.28, FARBE.moos3); g.addColorStop(1, FARBE.moos2); c.fillStyle = g; c.fillRect(0, this.hor + 2, W, H); 
    // Mähstreifen werden nach vorn breiter
    for (let i = 0; i < 9; i++) { const k = i / 9, y = this.hor + 2 + (H - this.hor) * k ** 1.7, y2 = this.hor + 2 + (H - this.hor) * ((i + 0.5) / 9) ** 1.7; c.fillStyle = al(FARBE.gold5, 0.055); c.fillRect(0, y, W, y2 - y); }
    c.fillStyle = al(FARBE.moos1, 0.16); for (let i = 0; i < 40; i++) { const q = hash2(i, 5), y = this.hor + (H - this.hor) * (0.08 + q * 0.9), x = this.w / 2 + ((hash2(i, 6) * 300 - 150) - this.cam) * s * (0.8 + q * 0.4); c.beginPath(); c.ellipse(x, y, (6 + 20 * q) * (0.5 + q), 2 + 3 * q, 0, 0, TAU); c.fill(); }
  }
  house(c, b, O, rows, fleck = null) {
    const p = this.at(b.x, b.row), S = this.app.g.S; if (p.x < -b.w * p.s || p.x > this.w + b.w * p.s) return; c.save(); if (fleck) { const m = c.getTransform(); c.save(); c.setTransform(1, 0, 0, 1, m.e, m.f); c.drawImage(fleck.cv, fleck.x, fleck.y); c.restore(); c.translate(p.x, p.y); } else { c.translate(p.x, p.y); this.fleck(c, b, p.s); } c.scale(p.s, p.s); if (this.hover === b.id) { c.shadowColor = al(FARBE.gold5, 0.75); c.shadowBlur = 22 * this.d; }
    if (b.draw === 'hall') P.hall(c, { ...O, open: this.hover === 'halle' ? 0.95 : 0.62, inside: (q) => { if (!rows?.length) return; q.save(); q.translate(-1, 0); q.scale(CELL, CELL); q.translate(-this.mid(rows), 0); drawRows(q, rows, p.s * CELL * this.d, O.lit); q.restore(); } });
    else if (b.draw === 'pad') { const o = this.ext(rows), k0 = clamp(33 / (o.h + 8), 1, 2.3); c.save(); c.scale(0.62, 1); P.pad(c, O); c.restore(); c.save(); c.scale(k0, k0); P.tower(c, o.h, o.l, this.hover === 'flug' ? 0.3 : 1, O); if (rows?.length) { c.save(); c.scale(CELL, CELL); drawRows(c, rows, p.s * k0 * CELL * this.d, O.lit); c.restore(); c.save(); c.globalAlpha = 0.5; for (let i = 0; i < 4; i++) { const k = (O.t * 0.22 + i / 4) % 1; c.globalAlpha = 0.45 * (1 - k); disc(c, o.r + 0.6 + k * 5, -o.h * 0.35 - k * 1.2, 0.35 + k * 1.3, FARBE.creme); } c.restore(); } c.restore(); c.save(); c.translate(19, 0); P.floodlight(c, O, -1); c.restore(); c.save(); c.translate(28, 0); P.sphereTank(c, FARBE.petrol3, 'O2', O); c.restore(); }
    else P[b.draw](c, { ...O, sandbox: S.sandbox }); c.restore();
    if (b.draw === 'control') { c.save(); c.translate(p.x + 31 * p.s, p.y); c.scale(p.s, p.s); P.flag(c, 9, O.t, 1); c.scale(1.6, 1.6); c.restore(); } if (b.draw === 'lab' && S) { c.save(); c.translate(p.x - 30 * p.s, p.y); c.scale(p.s, p.s); P.waterTower(c, O); c.restore(); }
  }
  fleck(c, b, s) { c.fillStyle = al(FARBE.kohle, 0.25); c.beginPath(); c.ellipse(b.w * s * 0.06, 2, b.w * s * 0.56, s * 1.7, 0, 0, TAU); c.fill(); }
  /** Bodenschatten als fertiges Bild. Ein angeschnittener Bogen bekäme im Ausschnitt etwas andere Kanten, ein Bild nicht. */
  fleckbild(b) { const p = this.at(b.x, b.row), d = this.d, x = Math.floor((p.x - b.w * p.s * 0.5) * d) - 2, y = Math.floor((p.y - p.s * 1.7) * d) - 2, cv = document.createElement('canvas'); cv.width = Math.ceil(b.w * p.s * 1.12 * d) + 6; cv.height = Math.ceil((p.s * 3.4 + 2) * d) + 6; const c = cv.getContext('2d'); c.setTransform(d, 0, 0, d, p.x * d - x, p.y * d - y); this.fleck(c, b, p.s); return { cv, x, y }; }
  mid(rows) { let a = 1e9, b = -1e9; for (const r of rows) { a = Math.min(a, r[1]); b = Math.max(b, r[1] + PARTS[r[0]].w); } return (a + b) / 2; }
  ext(rows) { if (!rows?.length) return { h: 16, l: 3, r: 2 }; let a = 1e9, b = -1e9, y = 0; for (const r of rows) { a = Math.min(a, r[1]); b = Math.max(b, r[1] + PARTS[r[0]].w); y = Math.max(y, r[2] + PARTS[r[0]].h); } return { h: y * CELL, l: Math.max(2.2, -a * CELL), r: b * CELL }; }
  street(c, y, w, dir) {
    const s = this.s * (dir < 0 ? 1.15 : 0.95), W = this.w; c.fillStyle = FARBE.fels3; c.fillRect(0, y, W, w * s * 0.42); c.fillStyle = FARBE.stahl3; c.fillRect(0, y, W, 2); c.fillStyle = FARBE.papier; for (let x = -((this.cam * s) % 34) - 34; x < W + 34; x += 34) c.fillRect(x, y + w * s * 0.2, 16, Math.max(1.5, s * 0.22));
  }
  /** Was auf der Straße fährt */
  verkehr(c, y, w, O, dir) {
    const s = this.s * (dir < 0 ? 1.15 : 0.95), L = 300 * s, x = ((dir > 0 ? this.t * 9 * s : -this.t * 12 * s) - this.cam * s) % L, X = (x + L * 2) % L - 24 * s; c.save(); c.translate(X, y + w * s * 0.33); c.scale(s * (dir > 0 ? 1 : -1), s);
    if (dir > 0) P.tieflader(c, O); else P.dienstbus(c, O, true); c.restore();
  }
  folk(c, y, O, S) { const l = S.crew.filter((p) => p.at === 'erde').slice(0, 7); l.forEach((p, i) => { const span = 60 + 20 * i, k = this.t * (1.1 + 0.13 * i) + i * 37, u = (k % (span * 2)), x = (u < span ? u : span * 2 - u) - span / 2 + (i - 3) * 22, q = this.at(x, 0); c.save(); c.translate(q.x, y + (i % 3) * 4); c.scale(this.s * 1.9, this.s * 1.9); drawIndoor(c, p, { pose: 'geht', t: O.t + i, face: u < span ? 1 : -1 }); c.restore(); }); }
  trees(c, row, O) { const n = row ? 13 : 20; for (let i = 0; i < n; i++) { const q = hash2(i, 20 + row), x = X0 - 8 + (X1 - X0 + 16) * (i + 0.5 + (q - 0.5) * 0.7) / n, p = this.at(x, row); if (HOUSES.some((b) => b.row === row && Math.abs(b.x - x) < b.w * 0.56 + 3) || p.x < -50 || p.x > this.w + 50) continue; c.save(); c.translate(p.x, p.y + 3 + q * 8 * (row ? -1 : 1)); c.scale(p.s, p.s); if (i % 3) P.tree(c, 7 + q * 5, i, O.t, O); else P.fir(c, 8 + q * 5, i, O); c.restore(); } }
  birds(c, day) { if (day < 0.4) return; c.strokeStyle = al(FARBE.stahl1, 0.75); c.lineWidth = FORM.strich; c.lineCap = 'round'; for (let i = 0; i < 6; i++) { const x = ((this.t * (22 + i) + i * 60) % (this.w + 400)) - 200 + (i % 3) * 18, y = this.h * 0.17 + Math.sin(this.t * 0.7 + i) * 9 + (i % 3) * 13, f = Math.sin(this.t * 9 + i * 2) * 3.4; c.beginPath(); c.moveTo(x - 7, y - f); c.quadraticCurveTo(x - 3, y - 2, x, y); c.quadraticCurveTo(x + 3, y - 2, x + 7, y - f); c.stroke(); } }
  lights(c, night) { c.save(); c.globalCompositeOperation = 'lighter'; for (const b of HOUSES) { const p = this.at(b.x, b.row), r = b.w * p.s * 0.75, y = p.y - b.h * p.s * 0.28, g = c.createRadialGradient(p.x, y, 0, p.x, y, r); g.addColorStop(0, al(FARBE.gold4, (this.film.on ? 0.17 : 0.3) * night)); g.addColorStop(1, al(FARBE.gold3, 0)); c.fillStyle = g; c.fillRect(p.x - r, y - r, r * 2, r * 2); } c.restore(); }
}
const min1 = (x) => Math.min(1, x);
