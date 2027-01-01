// Titelbild: eine Basis auf dem Mond, Erdaufgang, Besuch.
// Art Rules (style-guide.md): Farben, Radien, Striche und Dauern kommen aus tokens.js. Verläufe nur für Licht, Himmel, Füllstand, nie als Schmuck.
// Leuchten darf nur, was eingeschaltet ist. Teilchen brauchen eine Ursache, Details eine Funktion. Die Silhouette entscheidet. Symbole: 24er-Raster, 2 px, runde Enden.
import { BODIES } from '../data/bodies.js';
import { PRESETS } from '../data/presets.js';
import { makePerson } from '../data/people.js';
import { rng, hash2, clamp } from '../core/util.js';
import { makeSky } from './skygl.js';
import { drawBase } from './baseart.js';
import { drawRows, roverArt, tint } from './rocketart.js';
import { legArt } from './rocketart.js';
import { PARTS } from '../data/parts.js';
import { drawSuit, JOB } from './people.js';
import { boulder, flag } from './spaceport.js';
import { light, pattern } from './material.js';
import { Film, LEVEL } from './film.js';
import { endgueltig } from './atelier.js';

export class TitleView {
  constructor(el, grafik = 'hoch') {
    this.el = el; this.a = el.appendChild(document.createElement('canvas')); this.b = el.appendChild(document.createElement('canvas')); for (const c of [this.a, this.b]) c.className = 'vollbild';
    this.sky = makeSky(this.a); this.a = this.sky.cv; this.c = this.b.getContext('2d'); this.film = this.sky.film = new Film(this.sky.gl, this.a, this.b, LEVEL[grafik] ?? 3); this.grund = document.createElement('canvas'); this.fest = false; this.t = 0; this.n = 0; const r = rng(4711), names = new Set(), crew = Array.from({ length: 5 }, (_, i) => makePerson(r, i + 1, names));
    this.S = { crew, tech: [] }; const g = {}; for (const [m, x, y] of [['zentrale', 0, 0], ['gewaechs', 1, 0], ['solar', 2, 0], ['solar', 3, 0], ['quartier', 0, 1], ['labor', 1, 1], ['lager', 2, 1], ['mine', 1, 2], ['schmelze', 0, 2], ['reaktor', 2, 2], ['quartier', 3, 1], ['raffinerie', 3, 2], ['rampe', 4, 0]]) g[x + ',' + y] = { m, t: 0 };
    this.base = { id: 'b', body: 'mond', th: 0.4, grid: g, crew: crew.map((p) => p.id), res: { material: 20, vorrat: 9, wasser: 6, erz: 4, treibstoff: 12 }, storm: 0, samples: [], orders: [] };
    this.rows = PRESETS.find((p) => p.id === 'mondfalke').rows.filter((r) => r[2] >= 16).map((r) => [r[0], r[1], r[2] - 16, r[3]]); this.resize();
  }
  destroy() { this.sky.dead = true; this.sky.gl?.getExtension('WEBGL_lose_context')?.loseContext(); }
  resize() { const d = Math.min(devicePixelRatio || 1, 2); this.w = this.el.clientWidth || 1; this.h = this.el.clientHeight || 1; this.d = d; this.b.width = this.w * d; this.b.height = this.h * d; this.sw = Math.round(this.w * 0.75); this.sh = Math.round(this.h * 0.75); this.n = 0; this.fest = false; }
  land(c, { W, H, gy, s, x0, top, col, sun }) {
    const path = (dy) => { c.beginPath(); c.moveTo(-10, H + 10); for (let x = -10; x <= W + 10; x += 10) c.lineTo(x, top(x) + dy); c.lineTo(W + 10, H + 10); c.closePath(); };
    const g = c.createLinearGradient(0, gy, 0, H); g.addColorStop(0, tint(col[1], -0.12)); g.addColorStop(0.3, col[2]); g.addColorStop(1, tint(col[2], -0.5)); path(0); c.fillStyle = g; c.fill();
    c.save(); path(0); c.clip(); for (const [d, k] of [[34, -0.32], [78, 0.1], [128, -0.34], [196, 0.06], [280, -0.3]]) { path(d); c.strokeStyle = tint(col[2], k); c.globalAlpha = 0.4; c.lineWidth = 13; c.stroke(); } c.globalAlpha = 1; for (let i = 0; i < 46; i++) { c.fillStyle = tint(col[2], i % 4 ? -0.42 : 0.2); c.beginPath(); c.ellipse(hash2(i, 1) * W, gy + 26 + hash2(i, 2) * (H - gy), 4 + hash2(i, 3) * 10, 3 + hash2(i, 4) * 5, hash2(i, 5) * 2, 0, 7); c.fill(); }
    const m = pattern(c, 1, sun, 0, gy, s * 34); if (m) { path(0); c.globalAlpha = 0.2; c.fillStyle = m; c.fill(); c.globalAlpha = 1; }
    path(0); c.strokeStyle = col[0]; c.lineWidth = 11; c.stroke(); c.restore();
    for (let i = 0; i < 13; i++) { const x = hash2(i, 8) * W, r = 2.5 + hash2(i, 9) ** 3 * 13; if (Math.abs(x - x0 - s * 20) < s * 28) continue; c.save(); c.translate(x, top(x) + 2); boulder(c, r, i, tint(col[0], 0.06), col[1], tint(col[2], 0.04), { lit: (f) => light(sun, 0, 0, f) }); c.restore(); }
  }
  frame(dt) {
    this.t += dt; const c = this.c, W = this.w, H = this.h, tall = H > W, gy = H * (tall ? 0.53 : 0.63), s = tall ? clamp(W / 46, 7, 13) : clamp(W / 118, 7.5, 17), t = this.t, B = BODIES.mond, col = B.biomes.hochland.col, sun = 2.45;
    if (this.n++ % 5 === 0) this.sky.draw({ body: B, th: 0.6, h: 8, sun, yh: gy / H - 0.5 - 0.075, time: t, w: this.sw, hgt: this.sh, dens: 0, hill: col[1], hills: tall ? 480 : 310, near: { id: 'erde', x: this.sw * (tall ? 0.325 : 0.2), y: this.sh * (tall ? 0.352 : 0.27), r: this.sh * (tall ? 0.044 : 0.115), a: 1 } });
    const x0 = tall ? W * 0.53 : W * 0.56, top = (x) => gy + (Math.sin(x * 0.011) * 3 + Math.sin(x * 0.027 + 1) * 1.6) * Math.min(1, Math.abs(x - x0 - s * 14) / (s * 30));
    // Hügel, Schichten, Steine und Brocken stehen still und werden nur einmal gemalt
    if (!this.fest) { const g = this.grund; g.width = this.b.width; g.height = this.b.height; const x = g.getContext('2d'); x.setTransform(this.d, 0, 0, this.d, 0, 0); this.fest = endgueltig(() => this.land(x, { W, H, gy, s, x0, top, col, sun })); }
    c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'copy'; c.drawImage(this.grund, 0, 0); c.globalCompositeOperation = 'source-over'; c.setTransform(this.d, 0, 0, this.d, 0, 0);
    // Basis samt Untergeschoss
    c.save(); c.translate(x0, gy + 1); c.scale(s * 0.8, s * 0.8); drawBase(c, this.base, { t, S: this.S, sun: 0.9, rock: col[1], dust: col[0], power: 1 }); c.restore();
    // Rakete, Flagge, Leute
    const lx = tall ? W * 0.16 : x0 - s * 15; c.save(); c.translate(lx, gy + 1); c.scale(s * 0.5, s * 0.5); c.translate(0, -2.6); for (const r of this.rows) if (PARTS[r[0]].leg) { c.save(); const d = PARTS[r[0]]; c.translate(r[3] ? r[1] + d.w : r[1], -(r[2] + d.h)); if (r[3]) c.scale(-1, 1); legArt(c, d, 1, 0, (f) => light(sun, 0, 0, f)); c.restore(); } drawRows(c, this.rows.filter((r) => !PARTS[r[0]].leg), s * 0.5 * this.d, (f) => light(sun, 0, 0, f)); c.restore();
    c.save(); c.translate(lx + s * 5.6, gy); c.scale(s, s); flag(c, 2.7, t, 0.12); c.restore();
    c.save(); c.translate(lx + s * 7.2, gy); c.scale(s, s); drawSuit(c, { step: 0, ground: true, face: -1, act: Math.sin(t * 2.2) > 0 ? 0.55 + 0.35 * Math.sin(t * 9) : 0, col: JOB.flug, t }); c.restore();
    if (!tall) { const rx = lx - s * 7 - ((t * 2.2) % 60) * s * 0.9; for (const x of [rx, rx + s * 54]) { if (x < -60 || x > lx - s * 6) continue; c.save(); c.translate(x, top(x) - s * 0.42); c.scale(-s * 0.5, s * 0.5); roverArt(c, t * 5, (q) => { q.save(); q.translate(0.05, -0.5); q.scale(1.75, 1.75); drawSuit(q, { sit: true, col: JOB.technik, t }); q.restore(); }); c.restore(); } }
    if (this.film.on) { this.film.draw(dt, { day: 1, air: 0, sun: this.sky.sunAt, con: 0.78 }); if (this.film.watch(dt)) this.n = 0; }
  }
}
