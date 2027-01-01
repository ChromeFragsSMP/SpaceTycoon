// Querschnitt einer Basis: Himmel, Gelände, Erdreich, Module. Maßeinheit Meter, Ursprung auf der Bodenlinie unter der Zentrale.
// Art Rules (style-guide.md): Farben, Radien, Striche und Dauern kommen aus tokens.js. Verläufe nur für Licht, Himmel, Füllstand, nie als Schmuck.
// Leuchten darf nur, was eingeschaltet ist. Teilchen brauchen eine Ursache, Details eine Funktion. Die Silhouette entscheidet. Symbole: 24er-Raster, 2 px, runde Enden.
import { P as FARBE, al, mix, schrift, FORM } from '../core/tokens.js';
import { BODIES } from '../data/bodies.js';
import { MODULES, GRID_X, GRID_Y } from '../data/modules.js';
import { drawBase, drawModule, cellTop, CW, CH, GAP } from './baseart.js';
import { drawPlanet } from './skygl.js';
import { drawRows } from './rocketart.js';
import { biomeOf, iceOf, at, why, report } from '../game/base.js';
import { PARTS } from '../data/parts.js';
import { light, pattern } from './material.js';
import { Film, LEVEL } from './film.js';
import { endgueltig } from './atelier.js';
import { clamp, hash2, noise1, wrapPi, TAU } from '../core/util.js';

const SKY = 23, DEEP = GAP + GRID_Y * CH + 5, HALF = (GRID_X + 0.5) * CW + 2;

export class BaseView {
  constructor(root, game, base) {
    this.root = root; this.g = game; this.b = base; this.cv = root.appendChild(document.createElement('canvas')); this.cv.className = 'gelaende'; this.c = this.cv.getContext('2d');
    // Der Filmdurchgang bekommt eine eigene Leinwand, geklickt wird weiter auf die Zeichnung
    const q = game.S.set.grafik, f = this.fv = document.createElement('canvas'); f.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none'; let gl = null; if (LEVEL[q] !== 0) try { gl = f.getContext('webgl', { alpha: false, antialias: false, depth: false, powerPreference: 'high-performance' }); } catch { /* dann ohne */ }
    root.insertBefore(f, this.cv); this.plain = q === 'niedrig'; this.film = new Film(gl, f, this.cv, Math.min(2, LEVEL[q] ?? 2)); f.style.display = this.film.on ? '' : 'none';
    this.t = 0; this.cx = 0; this.pick = null; this.sel = null; this.hover = null; this.dust = Array.from({ length: 70 }, (_, i) => ({ x: hash2(i, 1), y: hash2(i, 2), v: 0.4 + hash2(i, 3) })); this.resize();
  }
  destroy() { this.cv.remove(); this.fv.remove(); this.film.gl?.getExtension('WEBGL_lose_context')?.loseContext(); }
  setBase(b) { this.b = b; this.sel = null; this.resize(); }
  resize() {
    const d = Math.min(devicePixelRatio || 1, 2); this.w = this.root.clientWidth || 1; this.h = this.root.clientHeight || 1; this.d = d; this.cv.width = Math.round(this.w * d); this.cv.height = Math.round(this.h * d); this.fit();
  }
  /** Belegte Spalten und Ebenen samt Rand in Feldern. Parkt nebenan ein Schiff, gehört es mit ins Bild. */
  extent(rim) {
    let x0 = 0, x1 = 0, y = 1; for (const k of Object.keys(this.b.grid)) { const [a, q] = k.split(',').map(Number); x0 = Math.min(x0, a); x1 = Math.max(x1, a); y = Math.max(y, q); }
    const side = this.g.S.ships.map((o) => this.parked(o)); return { l: Math.max(-HALF, (x0 - 0.5 - rim - (side.includes(-1) ? 1 : 0)) * CW), r: Math.min(HALF, (x1 + 0.5 + rim + (side.includes(1) ? 1 : 0)) * CW), deep: Math.min(DEEP, GAP + (y + rim) * CH + 3) };
  }
  /** Seite, auf der ein gelandetes Schiff neben der Basis steht: -1, 1 oder 0 */
  parked(o) { if (!o.landed || o.body !== this.b.body) return 0; const d = wrapPi(o.landed.th - this.b.th) * BODIES[o.body].R; return Math.abs(d) < 420 ? (d > 0 ? 1 : -1) : 0; }
  /** Maßstab und Ausschnitt so wählen, dass die Basis das Bild füllt und Platz zum Anbauen bleibt. */
  fit() {
    const e = this.extent(this.w < 560 ? 1 : 2), all = Math.min(this.w / (2 * HALF), this.h / (SKY + DEEP)), near = Math.min(this.w / (e.r - e.l), this.h / (SKY + e.deep), 9.5); this.s = Math.max(all, near, Math.min(5.4, this.h / 46));
    const deep = Math.min(DEEP, e.deep + 9), need = (SKY + deep) * this.s; this.y0 = need <= this.h ? (this.h - need) * 0.45 + SKY * this.s : Math.max(17 * this.s, this.h - deep * this.s); this.cx = (e.l + e.r) / 2; this.back = null; this.move(0); this.count = this.size();
  }
  size() { return Object.keys(this.b.grid).length + this.g.S.ships.length / 1000; }
  /** Nach dem Anbau nur dann neu ausrichten, wenn ringsum kein Feld mehr frei zu sehen ist. */
  grown() { this.count = this.size(); const e = this.extent(1), q = this.w / 2 / this.s + 1; if (e.r - e.l < 2 * q && (e.l < this.cx - q || e.r > this.cx + q) || e.r - e.l >= 2 * q && this.s > 5.5 || this.y0 + e.deep * this.s > this.h + 4 * this.s) this.fit(); }
  get range() { return Math.max(0, HALF - this.w / 2 / this.s); }
  move(dx) { this.cx = clamp(this.cx - dx / this.s, -this.range, this.range); }
  X(x) { return this.w / 2 + (x - this.cx) * this.s; }
  Y(y) { return this.y0 + y * this.s; }
  /** Feld unter einem Bildpunkt oder null */
  cell(px, py) {
    const x = Math.round((px - this.X(0)) / this.s / CW), y = (py - this.y0) / this.s, r = y < 0 ? (y > -CH - 1.5 ? 0 : -1) : y < GAP ? 0 : 1 + Math.floor((y - GAP) / CH); return Math.abs(x) > GRID_X || r < 0 || r > GRID_Y ? null : { x, y: r };
  }

  /** Himmel und Erdreich ändern sich nicht und werden nur einmal gemalt. */
  paint() {
    const B = BODIES[this.b.body], bio = biomeOf(this.b), col = bio.col, S = this.s, W = Math.ceil(HALF * 2 * S + Math.max(0, this.w - HALF * 2 * S) + 4), H = this.h, cv = this.back = document.createElement('canvas'), seed = Math.round(this.b.th * 1000);
    this.bw = W; cv.width = Math.round(W * this.d); cv.height = Math.round(H * this.d); const c = cv.getContext('2d'); c.scale(this.d, this.d); const y0 = this.y0, mx = W / 2;
    // Himmel
    const g = c.createLinearGradient(0, 0, 0, y0); if (B.atmo && B.atmo.rho0 > 0.004) { g.addColorStop(0, B.atmo.sky[0]); g.addColorStop(1, B.atmo.sky[1]); } else { g.addColorStop(0, FARBE.see1); g.addColorStop(1, FARBE.see1); } c.fillStyle = g; c.fillRect(0, 0, W, y0 + 2);
    if (!B.atmo || B.atmo.rho0 < 0.004) for (let i = 0; i < W / 6; i++) { c.fillStyle = al(FARBE.see6, 0.15 + hash2(i, 5) * 0.75); const r = hash2(i, 6) > 0.93 ? 1.9 : 1; c.fillRect(hash2(i, 7) * W, hash2(i, 8) * y0, r, r); }
    const P = B.par.star ? null : B.par, clear = !B.atmo || B.atmo.rho0 < 0.05; if (P && (clear || B.id === 'titan')) { const r = clamp(P.R / B.a * 1000, 17, 165); c.save(); if (B.id === 'titan') c.globalAlpha = 0.25; drawPlanet(c, P.id, mx + W * 0.27, Math.max(r * 0.55, y0 - 13 * S - r * 0.3), r); c.restore(); }
    if (B.id === 'mars') { c.fillStyle = al(FARBE.creme, 0.9); c.beginPath(); c.arc(mx - W * 0.31, y0 - 17 * S, 7, 0, TAU); c.fill(); c.fillStyle = al(FARBE.see6, 0.25); c.beginPath(); c.arc(mx - W * 0.31, y0 - 17 * S, 26, 0, TAU); c.fill(); }
    // Ferne Höhenzüge
    for (const [k, amp, up, dark] of [[0, 7, 3.4, 0.5], [1, 4, 1.2, 0.72]]) { c.fillStyle = B.atmo && B.atmo.rho0 > 0.004 ? mix(col[1], B.atmo.haze ?? B.atmo.sky[1], k ? 0.35 : 0.62) : shade(col[1], dark); c.beginPath(); c.moveTo(0, y0 + 2); for (let x = 0; x <= W; x += 5) { const u = (x - mx) / S / (k ? 24 : 38) + 400, n = noise1(seed + k * 91, u, 4096) * 0.62 + noise1(seed + 7 + k, u * 2.7, 4096) * 0.28 + noise1(seed + 13 + k, u * 7.1, 4096) * 0.1; c.lineTo(x, y0 - (up + (n * 0.5 + 0.5) * amp) * S); } c.lineTo(W, y0 + 2); c.fill(); }
    // Erdreich
    const e = c.createLinearGradient(0, y0, 0, H); e.addColorStop(0, shade(col[1], 0.92)); e.addColorStop(0.3, shade(col[1], 0.7)); e.addColorStop(1, shade(col[2], 0.72)); c.fillStyle = e; c.fillRect(0, y0, W, H - y0);
    for (let k = 0; k < 7; k++) { const d0 = GAP + 3 + k * 6.5 + hash2(k, seed) * 2; c.fillStyle = k % 2 ? al(FARBE.see1, 0.075) : al(FARBE.creme, 0.045); c.beginPath(); for (let x = 0; x <= W; x += 8) { const y = y0 + (d0 + noise1(seed + k, (x - mx) / S / 21 + 300, 4096) * 1.6) * S; if (x) c.lineTo(x, y); else c.moveTo(x, y); } for (let x = W; x >= 0; x -= 8) c.lineTo(x, y0 + (d0 + 2.6 + noise1(seed + k + 40, (x - mx) / S / 17 + 300, 4096) * 1.3) * S); c.fill(); }
    const ice = iceOf(this.b), stone = (x, y, r, f) => { c.fillStyle = f; c.beginPath(); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU, q = r * (0.72 + 0.4 * hash2(i + x * 3, y * 7)); if (i) c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q * 0.7); else c.moveTo(x + q, y); } c.closePath(); c.fill(); };
    for (let i = 0; i < 90; i++) { const x = hash2(i, seed) * W, d = 1.6 + hash2(i, seed + 1) * DEEP, r = (0.25 + hash2(i, seed + 2) ** 3 * 1.5) * S, icy = hash2(i, seed + 3) < ice * 0.3; stone(x, y0 + d * S, icy ? r * 1.7 : r, icy ? al(FARBE.see6, 0.72) : hash2(i, 9) > 0.5 ? al(FARBE.see1, 0.2) : al(FARBE.creme, 0.085)); }
    const m = this.plain ? null : pattern(c, 1, 2.3, 0, y0, 34 * S); if (m) { c.globalAlpha = 0.18; c.fillStyle = m; c.fillRect(0, y0, W, H - y0); c.globalAlpha = 1; }
    c.fillStyle = col[0]; c.beginPath(); c.moveTo(0, y0 + 0.75 * S); for (let x = 0; x <= W; x += 6) c.lineTo(x, y0 - (noise1(seed + 60, (x - mx) / S / 5 + 200, 4096) * 0.16) * S); for (let x = W; x >= 0; x -= 6) c.lineTo(x, y0 + (0.72 + noise1(seed + 61, (x - mx) / S / 3 + 200, 4096) * 0.35) * S); c.fill();
    for (let i = 0; i < 26; i++) { const x = hash2(i, seed + 20) * W; stone(x, y0 - 0.08 * S, (0.16 + hash2(i, seed + 21) ** 3 * 0.8) * S, shade(col[i % 2], i % 3 ? 0.86 : 1.12)); }
  }

  /** Kasten in Gerätepunkten, in dem sich eine ruhige Basis regt: alle Module samt Antennen und Dampf. Der Rest des Bilds bleibt stehen. */
  kasten() {
    let x0 = 0, x1 = 0, y1 = 0; for (const k in this.b.grid) { const i = k.indexOf(','), a = +k.slice(0, i), q = +k.slice(i + 1); x0 = Math.min(x0, a); x1 = Math.max(x1, a); y1 = Math.max(y1, q); }
    const d = this.d, a = clamp(Math.floor(this.X((x0 - 0.5) * CW - 4) * d), 0, this.cv.width), b = clamp(Math.floor(this.Y(-CH - 6) * d), 0, this.cv.height); return [a, b, clamp(Math.ceil(this.X((x1 + 0.5) * CW + 4) * d), a, this.cv.width) - a, clamp(Math.ceil(this.Y(cellTop(y1) + CH + 2) * d), b, this.cv.height) - b];
  }
  frame(dt) {
    this.t += dt; if (this.count !== this.size()) this.grown(); const neu = !this.back; if (neu) this.paint(); const c = this.c, b = this.b, S = this.g.S, s = this.s, B = BODIES[b.body], col = biomeOf(b).col, r = report(S, b);
    // Liegt das Bild still, wird nur der Kasten um die Basis erneuert. Bauen, Zeigen, Schwenken und Sturm malen alles.
    const lage = `${this.cx}|${this.s}|${this.y0}|${this.w}|${this.h}|${this.d}|${this.count}|${this.sel?.x},${this.sel?.y}|${B.id}`, still = !neu && !this.pick && !this.hover && !(b.storm > 0) && lage === this.lage && b === this.gemalt; this.lage = lage; this.gemalt = null;
    const fertig = endgueltig(() => { c.save(); if (still) { const [x, y, bw, bh] = this.kasten(); c.setTransform(1, 0, 0, 1, 0, 0); c.beginPath(); c.rect(x, y, bw, bh); c.clip(); }
    c.setTransform(this.d, 0, 0, this.d, 0, 0); c.drawImage(this.back, this.X(0) - this.bw / 2, 0, this.bw, this.h);
    c.save(); c.translate(this.X(0), this.y0); c.scale(s, s);
    const e = S.ships.length ? this.extent(1) : null; for (const o of S.ships) { const side = this.parked(o); if (side) { const rows = o.parts.filter((q) => PARTS[q[0]]), lo = Math.min(...rows.map((q) => q[2])); c.save(); c.translate(side > 0 ? e.r - 6 : e.l + 6, 0); c.scale(0.9, 0.9); drawRows(c, rows.map((q) => [q[0], q[1], q[2] - lo, !!q[3]]), s * this.d * 0.9, (f) => light(2.3, 0, B.atmo ? 1 : 0, f)); c.restore(); break; } }
    drawBase(c, b, { t: this.t, S, sun: b.storm > 0 ? 0.15 : 0.85, rock: col[1], dust: col[0], power: r.power }); this.marks(c, r); c.restore(); c.restore(); }); if (fertig && !this.pick && !this.hover && !(b.storm > 0)) this.gemalt = b;
    c.setTransform(this.d, 0, 0, this.d, 0, 0);
    if (b.storm > 0) { c.fillStyle = B.id === 'titan' ? al(FARBE.gold2, 0.34) : al(FARBE.rost4, 0.36); c.fillRect(0, 0, this.w, this.y0); c.strokeStyle = al(FARBE.sand5, 0.4); c.lineWidth = FORM.strich; c.beginPath(); for (const q of this.dust) { q.x += dt * q.v * 0.7; if (q.x > 1.1) q.x -= 1.2; const x = q.x * this.w, y = q.y * this.y0; c.moveTo(x, y); c.lineTo(x - 26 * q.v, y + 2); } c.stroke(); }
    if (this.film.on) { this.film.draw(dt, { day: B.atmo && !b.storm ? 1 : 0.55, air: 0, con: 0.55 }); this.film.watch(dt); } const show = this.film.on ? '' : 'none'; if (this.fv.style.display !== show) this.fv.style.display = show; // nach einem Ausfall der Grafikkarte auch wieder einblenden
  }

  /** Baufelder, Auswahl, Störungen. Zeichnet in Metern. */
  marks(c) {
    const b = this.b, S = this.g.S, box = (x, y, g = 0.25) => { const l = (x - 0.5) * CW, t = cellTop(y); c.beginPath(); c.roundRect(l + g, t + g, CW - 2 * g, CH - 2 * g, 0.6); }, pulse = 0.65 + 0.35 * Math.sin(this.t * 4);
    if (this.pick) {
      const m = MODULES[this.pick]; for (let y = 0; y <= GRID_Y; y++) for (let x = -GRID_X; x <= GRID_X; x++) {
        const e = why(S, b, this.pick, x, y); if (e && !/fehlen|Budget/.test(e)) continue; const hot = this.hover?.x === x && this.hover?.y === y; box(x, y); c.fillStyle = e ? al(FARBE.gold3, 0.16) : hot ? al(FARBE.moos4, 0.42) : al(FARBE.moos4, 0.13 + 0.1 * pulse); c.fill(); c.setLineDash([0.9, 0.6]); c.strokeStyle = e ? FARBE.gold3 : FARBE.moos4; c.lineWidth = 0.28; c.stroke(); c.setLineDash([]);
        if (hot) { c.save(); c.globalAlpha = 0.72; c.translate((x - 0.5) * CW, cellTop(y)); drawModule(c, m.id, { t: this.t, y, on: true, body: b.body, seed: 1, sun: 0.8 }); c.restore(); } else { c.fillStyle = e ? FARBE.gold3 : FARBE.moos5; c.fillRect(x * CW - 1.1, cellTop(y) + CH / 2 - 0.22, 2.2, 0.44); c.fillRect(x * CW - 0.22, cellTop(y) + CH / 2 - 1.1, 0.44, 2.2); }
      }
    } else if (this.hover && at(b, this.hover.x, this.hover.y)) { box(this.hover.x, this.hover.y, 0.1); c.strokeStyle = al(FARBE.creme, 0.75); c.lineWidth = 0.25; c.stroke(); this.label(c, this.hover.x, this.hover.y); }
    if (this.sel && at(b, this.sel.x, this.sel.y)) { box(this.sel.x, this.sel.y, 0.05); c.strokeStyle = FARBE.gold3; c.lineWidth = 0.42; c.stroke(); }
    for (const [k, m] of Object.entries(b.grid)) { if (!m.off || m.t > 0) continue; const [x, y] = k.split(',').map(Number); c.fillStyle = al(FARBE.see1, 0.5); box(x, y, 0.4); c.fill(); c.fillStyle = FARBE.creme; c.font = schrift(1.7); c.textAlign = 'center'; c.fillText('aus', x * CW, cellTop(y) + CH / 2 + 0.6); }
  }
  label(c, x, y) { const m = at(this.b, x, y), k = 1 / this.s, t = MODULES[m.m].name; c.save(); c.translate(x * CW, cellTop(y) + (y ? CH + 0.6 : -0.6)); c.scale(k, k); c.font = schrift(12); const w = c.measureText(t).width + 18, up = y ? 0 : -25; c.fillStyle = al(FARBE.kohle, 0.9); c.beginPath(); c.roundRect(-w / 2, up, w, 25, FORM.radius); c.fill(); c.fillStyle = FARBE.creme; c.textAlign = 'center'; c.fillText(t, 0, up + 17); c.restore(); }
}
const shade = (h, k) => (k < 1 ? mix(h, FARBE.kohle, 1 - k) : mix(h, FARBE.creme, k - 1));
