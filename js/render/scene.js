// Flugansicht: Himmel als Shader, davor Geländeschnitt, Bauwerke, Fahrzeuge, Flammen und Rauch als 2D-Zeichnung.
// Art Rules (style-guide.md): Farben, Radien, Striche und Dauern kommen aus tokens.js. Verläufe nur für Licht, Himmel, Füllstand, nie als Schmuck.
// Leuchten darf nur, was eingeschaltet ist. Teilchen brauchen eine Ursache, Details eine Funktion. Die Silhouette entscheidet. Symbole: 24er-Raster, 2 px, runde Enden.
import { P as FARBE, al, mix } from '../core/tokens.js';
import { TAU, clamp, lerp, smooth, wrapPi, hash2 } from '../core/util.js';
import { SITES, LAUNCH_THETA, surface, terrain, zoneMix, biomeAt, density, bodyAbs, isWater, slope } from '../data/bodies.js';
import { CELL } from '../data/parts.js';
import { unpackCraft } from '../game/state.js';
import { rocksNear, findNear } from '../game/rocks.js';
import { makeSky } from './skygl.js';
import { Particles } from './particles.js';
import { drawPart, legArt, shroud, budget, tint, disc, roverArt, CREAM, ORANGE } from './rocketart.js';
import { drawSuit, JOB, jobOf } from './people.js';
import { drawSample, drawFind } from './itemart.js';
import { drawBase, drawStation, drawSat, CW } from './baseart.js';
import { neigung } from './atelier.js';
import * as P from './spaceport.js';
import { light, lampAngle, pattern } from './material.js';
import { Film, LEVEL, tuning, veil } from './film.js';

const { cos, sin, abs, min, max, hypot, atan2, sqrt, PI } = Math;

/** Sonnenstand am Ort: 0 = rechts am Horizont, PI/2 = im Zenit. Die Nacht ist verkürzt, damit man nicht wochenlang im Dunkeln steht. */
export function sunAngle(b, th, ut) {
  const p = bodyAbs(b, ut), l = hypot(p.x, p.y) || 1, sx = -p.x / l, sy = -p.y / l, ex = -sin(th), ey = cos(th), ux = cos(th), uy = sin(th);
  let f = atan2(sx * ux + sy * uy, sx * ex + sy * ey) / TAU - 0.25; f -= Math.round(f);
  const d = abs(f) <= 0.36 ? f * (0.25 / 0.36) : Math.sign(f) * (0.25 + (abs(f) - 0.36) * (0.25 / 0.14));
  return (0.25 + d) * TAU;
}
/** Himmelshelligkeit durch Luft, 1 = Taghimmel am Boden. */
export const airGlow = (b, alt) => { if (!b.atmo || alt >= b.atmo.h) return 0; return min(1, (density(b, max(0, alt)) / min(b.atmo.rho0, 1)) ** 0.42) * smooth(b.atmo.h, b.atmo.h * 0.8, alt); };

// Düsen je Triebwerk: [Mitte in Zellen, Mundbreite]
const NOZ = { foehn: [[2, 3]], zephir: [[1, 1.7]], mistral: [[2, 3.5]], bora: [[1.05, 1.8], [2.95, 1.8]], orkan: [[1.05, 1.9], [3, 1.7], [4.95, 1.9]], passat: [[3, 5.4]], polarlicht: [[2, 3.3]], irrlicht: [[2, 3.4]], boeller: [[1, 1.6]], kanone: [[2, 3.2]] };
const FX = {
  kerosin: { a: FARBE.gold3, b: FARBE.gold4, c: FARBE.gold5, len: 6.6, smoke: 0.8, col: FARBE.fels5 },
  fest: { a: FARBE.rot4, b: FARBE.gold3, c: FARBE.gold5, len: 7.6, smoke: 1.35, col: FARBE.papier },
  blau: { a: FARBE.see4, b: FARBE.see5, c: FARBE.creme, len: 4.6, smoke: 0.12, col: FARBE.stahl5 },
  gruen: { a: FARBE.petrol4, b: FARBE.petrol5, c: FARBE.creme, len: 4.8, smoke: 0, col: FARBE.stahl5 },
  ion: { a: FARBE.see5, b: FARBE.see6, c: FARBE.creme, len: 5, smoke: 0, col: FARBE.stahl5 },
};

/** Flamme in Rasterzellen, y nach unten ab Düsenmund. */
export function plume(c, x, y, w, k, p, fx, t, seed = 0) {
  const f = FX[fx] ?? FX.kerosin, vac = 1 - clamp(p * 1.6, 0, 1), fl = 1 + 0.07 * sin(t * 61 + seed * 5) + 0.05 * sin(t * 97 + seed), L = w * f.len * (0.45 + 0.55 * k) * fl * (fx === 'ion' ? 1.75 : lerp(1, 0.95, vac));
  const shape = (ws, we, len, g0, g1) => { const g = c.createLinearGradient(0, y, 0, y + len); g.addColorStop(0, g0); g.addColorStop(1, g1); c.fillStyle = g; c.beginPath(); c.moveTo(x - ws / 2, y); c.bezierCurveTo(x - ws / 2 - we * 0.32, y + len * 0.25, x - we / 2, y + len * 0.62, x - we * 0.1, y + len); c.quadraticCurveTo(x, y + len * 1.04, x + we * 0.1, y + len); c.bezierCurveTo(x + we / 2, y + len * 0.62, x + ws / 2 + we * 0.32, y + len * 0.25, x + ws / 2, y); c.fill(); };
  if (fx === 'ion') { for (let i = -3; i <= 3; i++) shapeBeam(c, x + i * w * 0.13, y, w * 0.05, L * (1 - abs(i) * 0.06), f); return; }
  if (vac > 0.02) { // Im Vakuum quillt der Strahl weit auf und verliert sich
    const fan = (we, len, col, a) => { const g = c.createLinearGradient(0, y, 0, y + len); g.addColorStop(0, al(col, a)); g.addColorStop(0.22, al(col, a * 0.42)); g.addColorStop(0.6, al(col, a * 0.1)); g.addColorStop(1, al(col, 0)); c.fillStyle = g; c.beginPath(); c.moveTo(x - w * 0.47, y); c.bezierCurveTo(x - w * 0.62, y + len * 0.08, x - we * 0.42, y + len * 0.3, x - we / 2, y + len); c.lineTo(x + we / 2, y + len); c.bezierCurveTo(x + we * 0.42, y + len * 0.3, x + w * 0.62, y + len * 0.08, x + w * 0.47, y); c.fill(); };
    c.save(); c.globalCompositeOperation = 'lighter'; const q = vac * (0.45 + 0.55 * k); for (let i = 0; i < 7; i++) { const u = i / 6; fan(w * lerp(0.7, lerp(1.5, 5.6, vac), u ** 1.35), L * lerp(1.05, 1.9, u), u < 0.25 ? f.c : u < 0.6 ? f.b : f.a, lerp(0.3, 0.13, u) * q); } c.restore();
  }
  if (vac < 0.98) { c.globalAlpha = 1 - vac * 0.85; shape(w * 0.98, w * 1.3, L, al(f.a, .95), al(f.a, 0)); shape(w * 0.86, w * 0.94, L * 0.7, al(f.b, 1), al(f.b, .1)); c.globalAlpha = 1; }
  c.save(); c.globalCompositeOperation = 'lighter'; shape(w * 0.62, w * lerp(0.4, 0.7, vac), L * lerp(0.44, 0.34, vac), al(f.c, .95), al(f.c, 0));
  if (vac < 0.7 && fx !== 'fest') for (let i = 0; i < 4; i++) { const q = y + w * (0.62 + i * 0.86) * fl, r = w * (0.2 - i * 0.034); c.fillStyle = al(f.c, 0.5 * (1 - vac) * k); c.beginPath(); c.moveTo(x, q - r * 1.5); c.lineTo(x + r, q); c.lineTo(x, q + r * 1.5); c.lineTo(x - r, q); c.fill(); }
  c.restore();
}
function shapeBeam(c, x, y, w, L, f) { const g = c.createLinearGradient(0, y, 0, y + L); g.addColorStop(0, al(f.c, .9)); g.addColorStop(0.3, al(f.b, .6)); g.addColorStop(1, al(f.a, 0)); c.fillStyle = g; c.fillRect(x - w, y, w * 2, L); }

/** Fahrzeug ohne Flammen, ctx auf Zellen skaliert mit Ursprung im Schwerpunkt. */
export function drawCraftBody(c, v, s, comp = true, lit = undefined) {
  const live = v.live;
  for (const p of live) if (p.d.leg) { c.save(); c.translate(p.flip ? p.x + p.d.w : p.x, -(p.y + p.d.h)); if (p.flip) c.scale(-1, 1); legArt(c, p.d, p.dep, comp ? p.comp ?? 0 : 0, lit); c.restore(); }
  for (const p of live) if (p.d.side && !p.d.leg) drawPart(c, p.d, p.x, p.y, p.flip, s, '', lit);
  for (const p of live) if (!p.d.side) { if (p.d.chute && p.chute >= 2 && p.chute < 4) { c.save(); c.globalAlpha = 0.55; drawPart(c, p.d, p.x, p.y, p.flip, s, '', lit); c.restore(); continue; } drawPart(c, p.d, p.x, p.y, p.flip, s, p.d.load && !p.load ? 'leer' : '', lit); }
  for (const p of live) if (p.d.eng && !p.d.eng.solid && !p.on && v.blocked(p)) shroud(c, p.x, p.y, p.d.w, p.d.h - 0.35, s, lit);
}

/** Geländelinie eines Bilds: Ort im Bild, Winkel und Höhe je Stützpunkt. Die Felder bleiben bestehen und wachsen nur, damit beim Flug kein Abfall entsteht. */
class Linie {
  constructor() { this.n = 0; this.platz = 0; }
  beginne(n) { this.n = 0; if (n <= this.platz) return; this.platz = n + 512; for (const k of 'xydh') this[k] = new Float64Array(this.platz); }
  add(x, y, d, h) { const i = this.n++; this.x[i] = x; this.y[i] = y; this.d[i] = d; this.h[i] = h; }
}
export class FlightView {
  constructor(root, game, mission) {
    this.g = game; this.m = mission; this.root = root;
    this.skyCv = root.appendChild(document.createElement('canvas')); this.cv = root.appendChild(document.createElement('canvas'));
    for (const c of [this.skyCv, this.cv]) c.className = 'vollbild';
    this.sky = makeSky(this.skyCv); this.skyCv = this.sky.cv; this.c = this.cv.getContext('2d'); this.film = this.sky.film = new Film(this.sky.gl, this.skyCv, this.cv, LEVEL[game.S.set.grafik] ?? 3);
    this.fx = new Particles(game.S.set.grafik === 'niedrig' ? 170 : 430);
    this.view = { x: 0, y: 0, z: 8, ax: 0, ay: 0, ux: 0, uy: -1, ex: 1, ey: 0, th: 0, w: 1, h: 1 };
    this.plain = game.S.set.grafik === 'niedrig'; this.zoom = 1; this.shake = 0; this.t = 0; this.anchor = { x: 0.5, y: 0.5 }; this.fo = null; this.skyScale = { hoch: 0.72, mittel: 0.5, niedrig: 0.34 }[game.S.set.grafik] ?? 0.6; this.skyN = 0; this.slow = 0;
    this.tc = new Map(); this.linie = new Linie(); this.tcKey = ''; this.ships = new Map(); this.em = 0; this.dark = 0; this.flash = 0; this.arm = mission.f.craft.landed && mission.f.craft.body.id === 'erde' ? 1 : 0; this.gone = null;
    this.wire(); this.resize();
  }
  /** Sonnenlicht für alles, was aufrecht am Boden steht, und für frei Schwebendes nach seiner Lage im Bild */
  lit = (flip = false) => light(this.sunLit ?? 2.15, 0, (this.air ?? 1) * (this.day ?? 1), flip);
  frei = (c) => light(this.sunLit ?? 2.15, neigung(c), 0);
  destroy() { for (const o of this.off) o(); this.skyCv.remove(); this.cv.remove(); const e = this.sky.gl?.getExtension('WEBGL_lose_context'); this.sky.dead = true; e?.loseContext(); }
  resize() { const d = min(window.devicePixelRatio || 1, 2), w = this.root.clientWidth || 1, h = this.root.clientHeight || 1; this.dpr = d; this.cv.width = Math.round(w * d); this.cv.height = Math.round(h * d); this.view.w = this.cv.width; this.view.h = this.cv.height; }

  // ---------- Ereignisse aus der Simulation ----------
  wire() {
    const f = this.m.f, S = (o) => this.fx.add(o), R = () => Math.random() * 2 - 1;
    this.off = [
      f.on('explosion', (e) => {
        const c = f.craft, near = hypot(e.x - c.x, e.y - c.y) < 4000; if (!near) return; const n = min(16, 5 + e.size * 3 + e.fuel / 700), sz = e.size * (1 + min(2.4, e.fuel / 2600)), rho = density(c.body, c.alt), vx = e.vx * 0.55, vy = e.vy * 0.55;
        for (let i = 0; i < n; i++) S({ k: 'fire', x: e.x + R() * sz, y: e.y + R() * sz, vx: vx + R() * 13, vy: vy + R() * 13, life: 0.5 + Math.random() * 0.7, r0: sz * 0.4, r1: sz * (1 + Math.random()), drag: 1.8, front: true, light: true, a: 0.95, fade: 0.5 });
        if (rho > 0.01) for (let i = 0; i < n * 0.7; i++) S({ k: 'puff', col: i % 3 ? FARBE.stahl2 : FARBE.stahl3, x: e.x + R() * sz, y: e.y + R() * sz, vx: vx * 0.5 + R() * 9, vy: vy * 0.5 + R() * 9, life: 1.6 + Math.random() * 1.8, r0: sz * 0.5, r1: sz * 2.6, drag: 1.5, a: 0.85, g: -0.12 });
        for (let i = 0; i < 7; i++) S({ k: 'chunk', col: [CREAM, ORANGE, FARBE.schiefer, FARBE.fels4][i % 4], x: e.x, y: e.y, vx: vx + R() * 24, vy: vy + R() * 24, life: 2.5 + Math.random() * 2, r0: 0.16 + Math.random() * 0.3, r1: 0.2, g: 1, drag: rho * 0.25, vr: R() * 9, hit: 1, front: true, fade: 0.3 });
        for (let i = 0; i < 12; i++) S({ k: 'spark', col: FARBE.gold4, x: e.x, y: e.y, vx: vx + R() * 46, vy: vy + R() * 46, life: 0.35 + Math.random() * 0.6, r0: 0.09, r1: 0.03, g: 1, front: true, light: true });
        S({ k: 'ring', col: FARBE.gold5, x: e.x, y: e.y, vx, vy, life: 0.4, r0: sz * 0.5, r1: sz * 4.5, front: true, light: true, a: 0.7 }); this.shake = min(1.4, this.shake + 0.25 + sz * 0.07); this.flash = min(0.7, this.flash + sz * 0.05);
      }),
      f.on('trennung', ({ out }) => { const c = f.craft; for (const d of out) { const q = d.at((d.box.x0 + d.box.x1) / 2, d.box.y1); for (let i = 0; i < 12; i++) S({ k: 'puff', col: FARBE.stahl5, x: q.x + R() * 1.4, y: q.y + R() * 1.4, vx: c.vx + R() * 7, vy: c.vy + R() * 7, life: 0.5 + Math.random() * 0.5, r0: 0.25, r1: 1.3, drag: 1.2, a: 0.8, front: true }); } this.shake = min(1, this.shake + 0.22); }),
      f.on('stoss', ({ v }) => { if (v > 0.6) this.dust(min(26, 5 + v * 4), min(9, 2 + v), f.craft); this.shake = min(1, this.shake + v * 0.035); }),
      f.on('soi', () => { this.fx.clear(); this.fo = null; }),
      f.on('schirm', ({ voll }) => { this.shake = min(1, this.shake + (voll ? 0.5 : 0.25)); }),
      f.on('zerstoert', ({ c }) => { this.gone = { body: c.body, x: c.x, y: c.y }; }),
      this.m.on('ausgesetzt', ({ s }) => { const c = f.craft; this.sat = { x: c.x + cos(c.dir) * 5, y: c.y + sin(c.dir) * 5, dx: cos(c.dir) * 0.9 - sin(c.dir) * 0.35, dy: sin(c.dir) * 0.9 + cos(c.dir) * 0.35, ox: cos(c.dir) * 5, oy: sin(c.dir) * 5, age: 0, s }; }),
    ];
  }
  /** Staub oder Gischt am Boden unter dem Fahrzeug. */
  dust(n, v, c, spread = 1) {
    const b = c.body, th = c.th, wet = isWater(b, th), R = b.R + surface(b, th), col = wet ? FARBE.creme : (biomeAt(b, th)?.col[0] ?? FARBE.fels5), rho = density(b, 0), ex = -sin(th), ey = cos(th), ux = cos(th), uy = sin(th), w = (c.box ? (c.box.x1 - c.box.x0) * 0.2 : 1) * spread;
    for (let i = 0; i < n; i++) { const s = Math.random() * 2 - 1, k = 0.4 + Math.random(), up = rho > 0.02 ? 0.3 : 0.55; this.fx.add({ k: 'puff', col, x: R * ux + ex * s * w, y: R * uy + ey * s * w, vx: (ex * Math.sign(s) * k + ux * up * k) * v, vy: (ey * Math.sign(s) * k + uy * up * k) * v, life: rho > 0.02 ? 1.2 + Math.random() * 1.6 : 0.9 + Math.random() * 1.5, r0: 0.35, r1: rho > 0.02 ? 2.6 : 1.1, drag: rho > 0.02 ? 1.4 : 0, g: rho > 0.02 ? 0.05 : 1, a: 0.75, hit: rho > 0.02 ? 0 : 2, front: Math.random() < 0.4 }); }
  }

  // ---------- Bild ----------
  frame(dt) {
    this.t += dt; const f = this.m.f, c = f.craft, w = this.m.walk, ro = this.m.rover, b = c.body, V = this.view, ex = f.phys && !c.landed && !f.over ? f.acc : 0;
    this.dt = dt; this.warp = f.lastWarpTotal;
    // Worauf schaut die Kamera?
    let px, py, size, wide;
    if (w) { const who = ro ?? w, r = b.R + surface(b, who.th) + who.h + (ro ? 0.9 : 0.9); px = r * cos(who.th); py = r * sin(who.th); size = ro ? 3 : 2; wide = 3; }
    else {
      const bx = c.box, mid = [(bx.x0 + bx.x1) / 2, (bx.y0 + bx.y1) / 2], want = { x: mid[0] * CELL - c.ucx, y: mid[1] * CELL - c.ucy };
      if (!this.fo) this.fo = { ...want, h: (bx.y1 - bx.y0) * CELL }; const k = 1 - Math.exp(-dt * 2.2); this.fo.x += (want.x - this.fo.x) * k; this.fo.y += (want.y - this.fo.y) * k; this.fo.h += ((bx.y1 - bx.y0) * CELL - this.fo.h) * k;
      const nx = cos(c.dir), ny = sin(c.dir); px = c.x + c.vx * ex - this.fo.x * ny + this.fo.y * nx; py = c.y + c.vy * ex + this.fo.x * nx + this.fo.y * ny; size = max(5, this.fo.h); wide = max(6, (bx.x1 - bx.x0) * CELL);
    }
    V.th = atan2(py, px); V.x = px; V.y = py; V.rc = hypot(px, py); V.ux = cos(V.th); V.uy = sin(V.th); V.ex = -V.uy; V.ey = V.ux;
    const gh = b.terr ? surface(b, V.th) : 0, agl = V.rc - b.R - gh, alt = V.rc - b.R; this.agl = agl; this.alt = alt; this.gh = gh;
    // Automatischer Bildausschnitt
    let z = min(V.h * min(V.h > V.w ? 0.26 : 0.36, (this.frei ?? 1) * 0.86) / size, V.w * 0.5 / wide, (w ? (ro ? 24 : 34) : 26) * this.dpr);
    if (!w && b.terr && !f.over) { const chute = c.chutes.some((h) => h.chute >= 2 && h.chute < 4 && h.dep > 0); const big = c.chutes.some((h) => h.d.chute > 2000); if (chute) z = min(z, V.h * this.anchor.y * 0.88 / (size * 0.5 + (big ? 24 : 18.5)), V.w * 0.9 / (big ? 30 : 18));
      // Bodennah weit genug hinaus, damit der Boden ins Bild kommt; weiter oben brächte das nichts, also wieder heran
      if (!c.landed) { const low = z * (c.vv >= 0 ? 0.46 : chute ? 0.85 : 0.17), out = V.h * 0.48 / low; z = lerp(max(min(z, V.h * 0.48 / (agl + size * 0.3 + 2)), low), z * (chute ? 1 : 0.85), smooth(out * 1.4, out * 4.5, agl)); } }
    z = clamp(z * this.zoom, 0.35 * this.dpr, 70 * this.dpr); if (!this.zs || dt > 0.4) this.zs = z; this.zs *= Math.exp(Math.log(z / this.zs) * (1 - Math.exp(-dt * (this.quick ?? 2.6)))); V.z = this.zs;
    // Wackeln durch Schub und Einschläge
    const th = f.thrusting && !w && !f.over ? min(1, (c.tF ?? 0) / c.mass / 30) * (0.25 + 0.75 * airGlow(b, alt)) : 0; this.shake = max(0, this.shake - dt * 1.3); const sh = (this.shake ** 1.4 * 10 + th * 1.5) * this.dpr * (this.g.S.set.ruhig ? 0 : 1);
    V.ax = V.w * this.anchor.x + (Math.random() - 0.5) * sh; V.ay = V.h * this.anchor.y + (Math.random() - 0.5) * sh;
    budget(this.slow > 8 ? 2 : 7); this.drawSky(b, alt, agl, dt); this.world(dt); if (this.film.on) this.film.draw(dt, this.look(b)); budget(Infinity);
  }

  drawSky(b, alt, agl, dt) {
    const V = this.view, sun = sunAngle(b, V.th, this.m.f.ut); this.sun = sun; const el = sin(sun), day = smooth(-0.18, 0.2, el), air = airGlow(b, alt); this.air = air; this.day = day;
    this.sunLit = lampAngle(sun, b.terr && alt < 4000 || air > 0.3); this.night = 1 - day; this.dark = (1 - day) * (0.47 + 0.1 * air); this.dusk = Math.exp(-abs(el) * 6) * air;
    // Horizont knapp über der Geländekante halten, in der Höhe ins untere Bilddrittel
    const line = (V.ay + agl * V.z) / V.h, yh = clamp(line - 0.5 - 0.055, -0.05, V.h > V.w ? 0.12 : 0.15); this.yh = this.yh === undefined ? yh : lerp(this.yh, yh, 1 - Math.exp(-dt * 5));
    this.skyN++; const every = this.warp > 60 ? 1 : air > 0.5 && agl < 60 ? 3 : 2; if (this.skyN % every && !this.fresh && !(this.film.on && !this.film.sky)) return; this.fresh = false;
    // Wird das Bild zäh, rechnet der Himmel gröber
    if (dt > 0.034 && dt < 0.3) this.slow += min(4, dt / 0.034); else this.slow = max(0, this.slow - 0.35); if (this.slow > 26 && tuning.auto) { this.slow = 0; if (this.skyScale > 0.42 && !(this.film.on && dt > 0.045)) this.skyScale *= 0.78; else if (!this.film.lower() && this.skyScale > 0.24) this.skyScale *= 0.78; else this.fresh = true; }
    const s = this.skyScale, zm = b.zones ? zoneMix(b, V.th) : null, hill = zm ? mix(zm[1].col[1], zm[0].col[1], zm[2]) : b.col[1], sea = b.liquid && gHeight(b, V.th) < 0;
    this.sky.draw({ body: b, th: V.th, h: max(alt - (b.terr ? min(this.gh, alt) : 0) * (alt < 4000 ? 1 : 0), 6), sun, yh: this.yh, time: this.t, w: max(2, Math.round(V.w * s)), hgt: max(2, Math.round(V.h * s)), dens: air, hill, hills: b.terr && !sea ? min(700, b.terr.L[1] * 0.9 + 80) : 0, near: this.neighbor(b, s) });
  }
  /** Der größte Himmelskörper am Himmel als Kreis im Bild. */
  neighbor(b, s) {
    const V = this.view, ut = this.m.f.ut; let list = [];
    if (b.par && !b.par.star) list.push([b.par, () => { const t = b.ph + b.n * ut; return { x: -b.a * cos(t) - V.x, y: -b.a * sin(t) - V.y }; }]);
    for (const k of b.children) if (!b.star) list.push([k, () => { const t = k.ph + k.n * ut; return { x: k.a * cos(t) - V.x, y: k.a * sin(t) - V.y }; }]);
    let best = null; for (const [k, fn] of list) { const p = fn(), d = hypot(p.x, p.y), a = k.R / d; if (!best || a > best.a) best = { k, p, d, a }; }
    if (!best) return null; const dl = atan2(best.p.x * V.ex + best.p.y * V.ey, best.p.x * V.ux + best.p.y * V.uy), q = dl / (PI / 2); if (abs(q) > 1.35) return null;
    const r = V.h * 0.65 * (best.a * 2) ** 0.8 * s * (V.h > V.w ? 0.6 : 1); return { id: best.k.id, x: q * 0.46 * V.w * s, y: (-this.yh + (1 - abs(q) ** 2.2) * 0.62 + (abs(q) > 1 ? -(abs(q) - 1) * 0.9 : 0.02)) * V.h * s, r: min(r, V.h * s * 0.42), a: 1 };
  }

  X(x, y) { const V = this.view; return V.ax + ((x - V.x) * V.ex + (y - V.y) * V.ey) * V.z; }
  Y(x, y) { const V = this.view; return V.ay - ((x - V.x) * V.ux + (y - V.y) * V.uy) * V.z; }
  /** Zeichnet in Metern an einem Ort auf dem Himmelskörper, y nach unten, aufrecht zur Senkrechten. */
  place(th, r, fn, tilt = 0) { const c = this.c, x = r * cos(th), y = r * sin(th); c.save(); c.translate(this.X(x, y), this.Y(x, y)); c.rotate(wrapPi(th - this.view.th) - tilt); c.scale(this.view.z, this.view.z); fn(c); c.restore(); }
  seen(th, r, m) { const x = r * cos(th), y = r * sin(th), X = this.X(x, y), Y = this.Y(x, y), q = m * this.view.z; return X > -q && X < this.view.w + q && Y > -q && Y < this.view.h + q; }

  height(i, ds) { let h = this.tc.get(i); if (h === undefined) { h = terrain(this.m.f.craft.body, i * ds / this.m.f.craft.body.R); this.tc.set(i, h); } return h; }

  world(dt) {
    const c = this.c, V = this.view, f = this.m.f, cr = f.craft, b = cr.body, S = this.g.S; c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, V.w, V.h);
    const low = b.terr && (V.rc - b.R - b.maxTerr) * V.z < V.h; this.emit(dt); this.fx.update(min(dt * (this.warp > 1 ? min(this.warp, 3) : 1), 0.12), { g: b.mu / V.rc ** 2, body: b });
    const wear = (q, x, y, w, h, k = 1) => { const m = this.plain ? null : pattern(q, 0, this.sunLit, 0, 0, 14); if (!m) return; q.save(); q.globalAlpha = k * 0.3; q.globalCompositeOperation = 'source-atop'; q.fillStyle = m; q.fillRect(x, y, w, h); q.restore(); };
    const O = { t: this.t, night: this.night, film: this.film.level > 2, wear, lamps: this.lamps = [], lit: this.plain ? undefined : this.lit }; this.O = O;
    if (low) { this.behind(b, O); this.ground(b); this.onGround(b, O, S); }
    this.fx.draw(c, V, false, false);
    this.orbitThings(cr, b, S, dt);
    for (const d of f.debris) this.craft(d, 0);
    const glowing = [];
    if (!f.over) { this.chutes(cr); this.craft(cr, f.phys && !cr.landed ? f.acc : 0); glowing.push(cr); }
    if (this.m.walk) this.people(b);
    this.fx.draw(c, V, true, false);
    // Nacht und Dämmerung legen sich nur auf Gezeichnetes, der Himmel dahinter bleibt
    if (this.dark > 0.02) { c.save(); c.globalCompositeOperation = 'source-atop'; c.fillStyle = al(FARBE.see1, this.dark); c.fillRect(0, 0, V.w, V.h); c.restore(); }
    if (this.dusk > 0.04) { c.save(); c.globalCompositeOperation = 'source-atop'; c.fillStyle = al(FARBE.rost3, this.dusk * 0.2); c.fillRect(0, 0, V.w, V.h); c.restore(); }
    if (low && this.night > 0.3) { this.lights(b); if (this.lamps?.length) { const v = this.m.f.craft, X = this.X(v.x, v.y), Y = this.Y(v.x, v.y), R = max(v.box.y1 - v.box.y0, 4) * CELL * V.z * 0.5, cs = cos(v.dir - V.th), sn = sin(v.dir - V.th); P.glimmen(c, this.lamps, this.night, 0, (x, y) => { const p = x - X, q = y - Y; return Math.abs(p * cs + q * sn) < R * 0.35 && Math.abs(q * cs - p * sn) < R * 1.1; }); } }
    this.lamps = null;
    for (const v of [...f.debris.filter((d) => d.live.some((p) => p.fire > 0 || (p.on && p.d.eng?.solid && p.fuel > 0))), ...glowing]) this.flames(v, v === cr && f.phys && !cr.landed ? f.acc : 0);
    if (!f.over) this.plasma(cr);
    this.fx.draw(c, V, false, true); this.fx.draw(c, V, true, true);
    if (this.flash > 0.01) { c.fillStyle = al(FARBE.gold5, this.flash); c.fillRect(0, 0, V.w, V.h); this.flash = max(0, this.flash - dt * 1.6); }
  }

  // ---------- Boden ----------
  ground(b) {
    const c = this.c, V = this.view, want = 3.2 * this.dpr / V.z; let ds = 0.125; while (ds < want) ds *= 2;
    const key = b.id + ds + (SITES[b.id]?.length ?? 0); if (key !== this.tcKey || this.tc.size > 9000) { this.tc.clear(); this.tcKey = key; }
    const xm = (max(V.ax, V.w - V.ax) + 60) / V.z / b.R, dm = xm >= 0.98 ? PI : min(PI, Math.asin(xm) * 1.03 + 2 * ds / b.R), s0 = V.th * b.R, i0 = Math.floor((s0 - dm * b.R) / ds), i1 = Math.ceil((s0 + dm * b.R) / ds), pts = this.linie; let lo = 1e9, hi = -1e9, water = false;
    pts.beginne(i1 - i0 + 1); for (let i = i0; i <= i1; i++) { const h = this.height(i, ds), d = i * ds / b.R - V.th, r = b.R + h, x = V.ax + r * sin(d) * V.z, y = V.ay - (r * cos(d) - V.rc) * V.z; pts.add(x, y, d, h); if (y < lo) lo = y; if (y > hi) hi = y; if (b.liquid && h < 0) water = true; }
    if (lo > V.h + 30 && !water) return; const full = dm >= PI, cyc = V.ay + V.rc * V.z, zm = zoneMix(b, V.th), col = [0, 1, 2].map((k) => mix(zm[1].col[k], zm[0].col[k], zm[2])); this.gcol = col;
    if (water) { // Meer: Fläche vom Wasserspiegel bis tief hinunter, der Meeresboden kommt davor
      const L = b.liquid.col, y0 = V.ay - (b.R - V.rc) * V.z, g = c.createLinearGradient(0, y0, 0, y0 + 260 * V.z ** 0.5); g.addColorStop(0, L[0]); g.addColorStop(0.25, L[1]); g.addColorStop(1, L[2]); c.fillStyle = g; c.beginPath(); let on = false;
      for (let i = 0; i < pts.n; i++) { const x = pts.x[i], d = pts.d[i], h = pts.h[i], wv = h < 0 ? sin(d * b.R * 0.5 + this.t * 1.4) * 0.16 + sin(d * b.R * 0.21 - this.t) * 0.2 : 0, yy = V.ay - ((b.R + wv) * cos(d) - V.rc) * V.z; if (!on) { c.moveTo(x, yy); on = true; } else c.lineTo(x, yy); } c.lineTo(V.w + 80, V.h + 80); c.lineTo(-80, V.h + 80); c.fill();
      c.strokeStyle = al(FARBE.creme, 0.55); c.lineWidth = max(1, 0.14 * V.z); c.beginPath(); on = false; for (let i = 0; i < pts.n; i++) { const x = pts.x[i], d = pts.d[i], h = pts.h[i]; if (h >= 0) { on = false; continue; } const wv = sin(d * b.R * 0.5 + this.t * 1.4) * 0.16 + sin(d * b.R * 0.21 - this.t) * 0.2, yy = V.ay - ((b.R + wv) * cos(d) - V.rc) * V.z; if (on) c.lineTo(x, yy); else { c.moveTo(x, yy); on = true; } } c.stroke();
    }
    // Umriss einmal je Bild, danach füllen, schneiden und ziehen alle Schichten denselben Pfad
    const kante = (p, dy) => { const q = dy * V.z; p.moveTo(pts.x[0], pts.y[0] + q); for (let i = 1; i < pts.n; i++) p.lineTo(pts.x[i], pts.y[i] + q); return p; }, rand = kante(new Path2D(), 0), feld = new Path2D(rand); if (full) feld.closePath(); else if (cyc < 9000) feld.lineTo(V.ax, cyc); else { feld.lineTo(V.w + 80, V.h + 80); feld.lineTo(-80, V.h + 80); }
    const bio0 = biomeAt(b, V.th), soil = bio0?.plants === 'gras' || bio0?.plants === 'tanne' ? [FARBE.sand2, FARBE.haut2, FARBE.haut1] : col;
    const top = tint(soil[1], soil === col ? -0.16 : 0.06), g = c.createLinearGradient(0, lo, 0, max(lo + 90, min(V.h + 40, lo + 46 * V.z))); g.addColorStop(0, top); g.addColorStop(0.35, mix(soil[1], soil[2], 0.45)); g.addColorStop(1, tint(soil[2], -0.12)); c.fillStyle = g; c.fill(feld);
    if (V.z > 0.9 * this.dpr) { // Schichten im Boden und eingeschlossene Steine
      c.save(); c.clip(feld); c.lineJoin = 'round';
      for (const [dep, k, deck] of [[2.6, 1.1, 0.35], [6.5, 1.6, 0.3], [13, 2.4, 0.26], [24, 3, 0.22]]) { c.strokeStyle = tint(soil[2], dep > 10 ? 0.14 : -0.3); c.globalAlpha = deck; c.lineWidth = k * V.z; c.beginPath(); kante(c, dep).stroke(); }
      c.globalAlpha = 1; const cell = 5, k0 = Math.floor((s0 - V.w * 0.6 / V.z) / cell), k1 = Math.ceil((s0 + V.w * 0.6 / V.z) / cell);
      if (k1 - k0 < 420) for (let k = k0; k <= k1; k++) for (let j = 0; j < 3; j++) { const q = hash2(k, j * 7 + 11); if (q > 0.42) continue; const s = (k + hash2(k, j + 40)) * cell, th = s / b.R, h = this.height(Math.round(s / ds), ds), r = b.R + h - 1.7 - hash2(k, j + 70) * 17, X = this.X(r * cos(th), r * sin(th)), Y = this.Y(r * cos(th), r * sin(th)), R = (0.22 + q * 1.5) * V.z; if (R < 1.4 || Y > V.h + R) continue; c.fillStyle = tint(soil[2], q < 0.12 ? 0.3 : -0.35); c.beginPath(); c.ellipse(X, Y, R * 1.35, R * 0.8, q * 2.4 - 0.5, 0, TAU); c.fill(); }
      c.restore();
    }
    this.relief(b, feld);
    const lw = clamp(0.62 * V.z, 2.2 * this.dpr, 15 * this.dpr); c.lineJoin = 'round'; c.save(); c.clip(feld); c.strokeStyle = col[1]; c.lineWidth = lw * 2; c.stroke(rand); c.strokeStyle = col[0]; c.lineWidth = lw * 0.8; c.stroke(rand); c.restore();
  }

  /** Körniger Boden: ein Relief, das dem Sonnenstand folgt, fest mit dem Gelände verbunden */
  relief(b, feld) {
    const c = this.c, V = this.view, zz = V.z / this.dpr, a = this.plain ? 0 : smooth(0.8, 3, zz); if (a <= 0.02) return; const T = 2 ** Math.round(Math.log2(560 * this.dpr / V.z)), q = T * V.z, s = ((V.th * b.R) % T + T) % T, m = pattern(c, 1, this.sunLit, V.ax - s * V.z, V.ay + ((V.rc - b.R) * V.z) % q, q); if (!m) return;
    c.save(); c.globalAlpha = a * 0.2; c.fillStyle = m; c.fill(feld); c.restore();
  }
  /** Angaben für den Filmdurchgang: Sonne, Lampen, Triebwerksschein, nasse Flächen, Stimmung */
  look(b) {
    const V = this.view, f = this.m.f, cr = f.craft, u = (x) => x / V.w, w = (y) => 1 - y / V.h, lights = [], wet = [], P0 = (th, r) => { const x = r * cos(th), y = r * sin(th); return [this.X(x, y), this.Y(x, y)]; };
    const haze = b.atmo ? this.air : 0, over = [[FARBE.see1, this.dark], [FARBE.rost4, this.dusk > 0.04 ? this.dusk * 0.2 : 0]];
    if (!f.over && f.thrusting && haze > 0.02) { const on = cr.live.filter((e) => e.on && e.d.eng && cr.hasFuel(e)); if (on.length) { const q = cr.at((cr.box.x0 + cr.box.x1) / 2, cr.box.y0 - 3), k = on.some((e) => e.d.eng.solid) ? 1 : f.ctl.throttle; lights.push({ x: u(this.X(q.x, q.y)), y: w(this.Y(q.x, q.y)), r: min(0.62, (8 + sqrt(on.reduce((a, e) => a + e.d.eng.fv, 0)) / 26) * V.z / V.h), k: k * haze * lerp(0.12, 0.5, this.night) * (0.94 + 0.06 * sin(this.t * 39)), col: ['blau', 'ion'].includes(on[0].d.eng.fx) ? [0.45, 0.66, 1] : [1, 0.62, 0.3] }); } }
    if (b.id === 'erde' && this.alt < 3000) {
      const r = b.R + surface(b, LAUNCH_THETA), [x, y] = P0(LAUNCH_THETA, r); if (this.night > 0.3) for (const s of [-28, 30]) { const lx = x + s * V.z, ly = y - 13.5 * V.z; if (lx > -V.w * 0.3 && lx < V.w * 1.3 && ly > -V.h * 0.4 && ly < V.h * 1.2) { const dx = -Math.sign(s), l = hypot(1, 0.24); lights.push({ x: u(lx), y: w(ly), r: 46 * V.z / V.h, k: 0.85 * this.night, col: [1, 0.93, 0.76], dir: [dx / l, -0.24 / l], cos: [0.8, 0.97] }); } }
      if (y > -20 && y < V.h * 1.1 && V.z > 3 * this.dpr) wet.push({ top: w(y + 0.02 * V.z), bottom: w(y + 1.7 * V.z), mirror: w(y), k: 0.95, x0: x, scale: V.z, depth: 3.4, stretch: 2.6, col: veil(FARBE.stahl4, ...over) });
    }
    if (b.liquid && this.agl < 400) { const y = V.ay + (V.rc - b.R) * V.z; if (y < V.h * 1.05 && y > -V.h && V.z > 0.6) wet.push({ top: w(y + 0.3 * V.z), bottom: w(y + min(26 * V.z, V.h * 0.45)), mirror: w(y), k: 0.9, x0: V.ax - ((V.th * b.R) % 4096) * V.z, scale: V.z * 0.7, depth: min(26, V.h * 0.45 / V.z), stretch: 1, col: veil(mix(b.liquid.col[0], b.liquid.col[1], 0.5), ...over) }); }
    const s = this.sky.sunAt, vac = haze < 0.05;
    return { day: this.day, air: haze, sun: s && { ...s, on: s.on * (vac ? 1 : lerp(0.9, 1.2, min(1, this.dusk * 2))) }, sunCol: this.dusk > 0.25 ? [1, 0.66, 0.36] : [1, 0.92, 0.74], lights, wet, con: vac ? 0.78 : lerp(0.6, 0.8, this.night) };
  }

  /** Was hinter der Geländekante steht: Gebäude, Türme, Bäume in zweiter Reihe. */
  behind(b, O) {
    if (b.id !== 'erde') return; const r = b.R + surface(b, LAUNCH_THETA), steht = [], at = (x, fn, m = 60, links = 30, rechts = 30, hoch = 30) => { const th = LAUNCH_THETA + x / b.R; if (this.seen(th, r, m)) { this.place(th, r, fn); steht.push([x - links, x + rechts, hoch]); } }, kegel = O.film ? 4 : 36;
    at(-168, (c) => P.hall(c, { ...O, open: 0.12 }), 70, 30, 30, 60); at(-96, (c) => P.waterTower(c, O), 40, 10, 10); at(152, (c) => P.control(c, O), 60, 28, 28, 44); at(212, (c) => P.lab(c, O), 50, 26, 26); at(262, (c) => P.museum(c, O), 50, 24, 32); at(-232, (c) => P.quarters(c, O), 50, 24, 30);
    at(52, (c) => P.sphereTank(c, FARBE.petrol3, 'O2', O), 20, 7, 7, 14); at(64, (c) => P.sphereTank(c, ORANGE, 'RP1', O), 20, 7, 7, 14); at(-28, (c) => P.floodlight(c, O, 1), 30, 4, kegel, 18); at(30, (c) => P.floodlight(c, O, -1), 30, kegel, 4, 18);
    const c0 = this.m.f.craft, near = c0.landed && abs(wrapPi(c0.th - LAUNCH_THETA)) * b.R < 6 && !this.m.left; this.arm = clamp(this.arm + (near && !this.m.f.thrusting ? 1 : -1.4) * this.dt * 0.7, 0, 1); this.padH ??= near ? (c0.box.y1 - c0.box.y0) * CELL : 20; this.padW ??= near ? -c0.box.x0 * CELL : 3;
    at(0, (c) => P.tower(c, this.padH, max(2.2, this.padW), this.arm, O), 60, max(2.2, this.padW) + 10, 8, this.padH + 18);
    // Wetter und Rost auf allen Gebäuden. Dazwischen ist nichts gemalt, also auch nichts zu altern: nur die Spalten, in denen etwas steht, jede genau einmal.
    if (this.seen(LAUNCH_THETA, r, 260) && steht.length) this.place(LAUNCH_THETA, r, (c) => { steht.sort((p, q) => p[0] - q[0]); let [x0, x1, h] = steht[0]; const male = () => { const a = max(x0, -262), e = min(x1, 298), t = min(h, 70); if (e > a) O.wear(c, a, -t, e - a, t + 2, 0.5); }; for (const [a, e, t] of steht) { if (a > x1) { male(); x0 = a; x1 = e; h = t; } else { x1 = max(x1, e); h = max(h, t); } } male(); });
  }

  onGround(b, O, S) {
    const V = this.view, zz = V.z / this.dpr;
    if (b.id === 'erde') { const r = b.R + surface(b, LAUNCH_THETA); if (this.seen(LAUNCH_THETA, r, 60)) this.place(LAUNCH_THETA, r, (q) => P.pad(q, O)); }
    // Pflanzen und Brocken an festen, zufällig wirkenden Stellen
    const cell = zz > 2.2 ? 7 : 28, half = (max(V.ax, V.w - V.ax) + V.w * 0.08) / V.z, s0 = V.th * b.R;
    if (zz > 0.8 && half / cell < 260) for (let k = Math.floor((s0 - half) / cell); k <= (s0 + half) / cell; k++) {
      const q = hash2(k, b.R | 0); if (q > 0.72) continue; const s = (k + hash2(k, 3)) * cell, th = wrapPi(s / b.R), bio = biomeAt(b, th); if (isWater(b, th)) continue; let site = false; for (const w of SITES[b.id] ?? []) if (abs(wrapPi(w.th - th)) * b.R < (b.id === 'erde' ? 290 : 75)) site = true;
      const r = b.R + surface(b, th), pl = bio.plants, big = hash2(k, 5);
      if (pl) { if (site) { if (abs(wrapPi(LAUNCH_THETA - th)) * b.R > 40 && zz > 5) this.place(th, r, (x) => P.grass(x, 0.35 + big * 0.35, k, bio.col[0], this.t)); continue; }
        if (pl === 'tanne' && q < 0.5) this.place(th, r + 0.1 - 0.4, (x) => P.fir(x, 5 + big * 9, k & 7, O)); else if (pl === 'kaktus' && q < 0.2) this.place(th, r - 0.1, (x) => P.cactus(x, 1.6 + big * 2.6, O)); else if (pl === 'gras' && q < 0.12) this.place(th, r - 0.2, (x) => P.tree(x, 5 + big * 6, k & 7, this.t, O)); else if (zz > 5) this.place(th, r, (x) => P.grass(x, 0.35 + big * 0.5, k, bio.col[0], this.t)); }
      else if (!site && q < 0.5) { const R = 0.18 + 1.5 * big ** 5 + (big > 0.985 ? 1.6 : 0); if (R * V.z > 2) this.place(th, r - R * 0.05, (x) => P.boulder(x, R, k, tint(bio.col[0], 0.05), bio.col[1], tint(bio.col[2], 0.05), O), slope(b, th, 1)); }
    }
    // Basen mit Blick ins Untergeschoss
    for (const x of S.bases) if (x.body === b.id) { const r = b.R + surface(b, x.th); if (this.seen(x.th, r, 90)) this.place(x.th, r, (q) => { q.scale(0.8, 0.8); drawBase(q, x, { t: this.t, S, lit: this.lit, sun: 0.7, rock: this.gcol?.[1], dust: this.gcol?.[0] }); }); }
    for (const s of S.ships) if (s.landed && s.body === b.id && this.seen(s.landed.th, b.R + surface(b, s.landed.th), 50)) { let v = this.ships.get(s.id); if (!v) this.ships.set(s.id, v = unpackCraft(s, this.m.f.ut)); this.craft(v, 0); }
    for (const w of S.flags) if (w.body === b.id && zz > 1.4) { const r = b.R + surface(b, w.th); if (this.seen(w.th, r, 6)) this.place(w.th, r, (q) => P.flag(q, 2.5, this.t, b.atmo ? 1 : 0.12, w.client)); }
    for (const w of S.rovers) if (w.body === b.id && !(this.m.rover?.ref === w)) { const r = b.R + surface(b, w.th); if (this.seen(w.th, r, 6)) this.place(w.th, r + 0.42, (q) => { q.scale(0.5, 0.5); roverArt(q, 0, null, 0, this.lit); }, slope(b, w.th, 1.5)); }
    // Proben und Fundstücke
    if (zz > 6) { const list = rocksNear(b, V.th, half + 6, S.taken?.[b.id]); for (const q of list) if (!q.wet) this.place(q.th, b.R + surface(b, q.th) + q.size * 0.55, (x) => drawSample(x, q.s, q.size, this.lit()), slope(b, q.th, 1)); }
    const fd = findNear(b, V.th, half + 8, { finds: S.finds, held: this.m.held }); if (fd && zz > 2) this.place(fd.th, b.R + surface(b, fd.th) + 0.85, (x) => drawFind(x, fd.find.form, 0.95, this.lit()));
  }
  /** Lichter bei Nacht: Flutlicht auf der Rampe, Fenster leuchten schon im Gebäude selbst. */
  lights(b) {
    const c = this.c, glow = (th, r, R, col, a, flat = 1) => { const x = r * cos(th), y = r * sin(th), X = this.X(x, y), Y = this.Y(x, y), q = R * this.view.z; if (X < -q || X > this.view.w + q || Y < -q || Y > this.view.h + q) return; for (const [op, m] of [['source-atop', 1], ['lighter', 0.3 * this.air]]) { if (m < 0.02) continue; c.globalCompositeOperation = op; const g = c.createRadialGradient(X, Y, 0, X, Y, q); g.addColorStop(0, al(col, a * m)); g.addColorStop(0.35, al(col, a * m * 0.5)); g.addColorStop(1, al(col, 0)); c.fillStyle = g; c.save(); c.translate(X, Y); c.scale(1, flat); c.translate(-X, -Y); c.fillRect(X - q, Y - q, q * 2, q * 2); c.restore(); } };
    c.save(); const k = this.night;
    if (b.id === 'erde') { const r = b.R + 12; glow(LAUNCH_THETA, r + 9, 34, FARBE.gold5, 0.34 * k); for (const [x, h] of [[-168, 16], [152, 8], [212, 8], [262, 8], [-232, 6]]) glow(LAUNCH_THETA + x / b.R, r + h, 26, FARBE.gold4, 0.2 * k); }
    for (const x of this.g.S.bases) if (x.body === b.id) { const r = b.R + surface(b, x.th); glow(x.th, r + 3, 30, FARBE.gold5, 0.34 * k); for (const key of Object.keys(x.grid)) { const [gx, gy] = key.split(',').map(Number); if (gy > 0) glow(x.th + gx * CW * 0.8 / b.R, r - gy * 6.4 + 2, 9, FARBE.gold4, 0.22 * k); } }
    const w = this.m.walk; if (w) { const r = b.R + surface(b, w.th) + w.h + 1; glow(w.th + w.face * 2.6 / b.R, r - 0.95, 6.5, FARBE.creme, 0.66 * k, 0.24); } c.restore();
  }

  // ---------- Fahrzeuge ----------
  craft(v, ex) {
    const c = this.c, V = this.view, x = v.x + v.vx * ex, y = v.y + v.vy * ex, X = this.X(x, y), Y = this.Y(x, y), s = V.z * CELL, big = max(v.box.y1 - v.box.y0, 8) * s * 1.5; if (X < -big || X > V.w + big || Y < -big || Y > V.h + big) return;
    if (big < 7 * this.dpr) { disc(c, X, Y, 2.4 * this.dpr, CREAM); return; }
    c.save(); c.translate(X, Y); c.rotate(wrapPi(v.dir - V.th)); c.scale(s, s); c.translate(-v.ucx / CELL, v.ucy / CELL); const tilt = wrapPi(v.dir - V.th); drawCraftBody(c, v, s, true, this.plain ? undefined : (flip) => light(this.sunLit, tilt, this.air * this.day, flip)); c.restore();
  }
  flames(v, ex) {
    const c = this.c, V = this.view, f = this.m.f, main = v === f.craft, k = main ? f.ctl.throttle : 0, p = clamp((v.rho ?? density(v.body, v.alt)) / 1.225, 0, 1.4), s = V.z * CELL, on = v.live.filter((e) => e.on && e.d.eng && v.hasFuel(e) && (e.d.eng.solid || k > 0)); if (!on.length) return;
    if (main && !f.phys && !f.thrusting) return;
    const x = v.x + v.vx * ex, y = v.y + v.vy * ex; c.save(); c.translate(this.X(x, y), this.Y(x, y)); c.rotate(wrapPi(v.dir - V.th));
    if (this.night > 0.15 || !v.body.atmo) { const R = min(90, 14 + sqrt(on.reduce((a, e) => a + e.d.eng.fv, 0)) / 14) * V.z, yy = (v.ucy - v.box.y0 * CELL + 3) * V.z, g = c.createRadialGradient(0, yy, 0, 0, yy, R), q = 0.42 * max(0.25, this.night) * (0.92 + 0.08 * sin(this.t * 47)); g.addColorStop(0, al(FARBE.gold4, q)); g.addColorStop(0.4, al(FARBE.gold3, q * 0.32)); g.addColorStop(1, al(FARBE.rot4, 0)); c.globalCompositeOperation = 'lighter'; c.fillStyle = g; c.fillRect(-R, yy - R, R * 2, R * 2); c.globalCompositeOperation = 'source-over'; }
    c.scale(s, s); c.translate(-v.ucx / CELL, v.ucy / CELL);
    for (const e of on) { const kk = e.d.eng.solid ? 1 : k, gim = main && !e.d.eng.solid ? clamp((f.ctl.acc ?? 0) * 0.09, -0.12, 0.12) : 0; for (const [nx, w] of NOZ[e.d.id] ?? [[e.d.w / 2, e.d.w * 0.8]]) { c.save(); c.translate(e.x + nx, -e.y - 0.1); c.rotate(gim); plume(c, 0, 0, w, kk, p, e.d.eng.fx, this.t, e.x + nx); c.restore(); } }
    c.restore();
  }
  chutes(v) {
    const c = this.c, V = this.view; for (const h of v.chutes) if (h.chute >= 2 && h.dep > 0.002) {
      const a = v.at(h.x + h.d.w / 2, h.y + h.d.h), X = this.X(a.x, a.y), Y = this.Y(a.x, a.y), sp = v.speed, open = h.chute === 2 ? 0.16 : h.chute === 3 ? 0.2 + 0.8 * smooth(0, 1, h.dep) : h.dep * 0.8;
      let dx = -v.vx, dy = -v.vy; if (sp < 1.5) { dx = V.ux; dy = V.uy; } const l = hypot(dx, dy); let ang = atan2((dx * V.ex + dy * V.ey) / l, (dx * V.ux + dy * V.uy) / l); if (h.chute === 4) ang = lerp(1.35, ang, h.dep);
      ang += sin(this.t * 1.3 + h.x) * 0.05; const n = h.d.chute > 2000 ? 3 : 1;
      for (let i = 0; i < n; i++) { const off = n > 1 ? (i - 1) * 0.42 * open : h.d.side ? (h.flip ? -0.3 : 0.3) * open : 0, R = (n > 1 ? 7.6 : 8.4) * open, L = (n > 1 ? 16 : 12.5) * (0.6 + 0.4 * open); c.save(); c.translate(X, Y); c.rotate(ang + off); c.scale(V.z, V.z); canopy(c, R, L, this.t + i * 2, h.d.id === 'schirmr'); c.restore(); }
    }
  }
  /** Glühende Luft beim Eintritt. */
  plasma(v) {
    const T = v.heat ?? 0, k = clamp((T - 900) / 950, 0, 1); if (k <= 0.01 || !(v.rho > 0) || v.speed < 500) return; const c = this.c, V = this.view, vx = v.vx / v.speed, vy = v.vy / v.speed, a = atan2(vx * V.ex + vy * V.ey, vx * V.ux + vy * V.uy);
    const len = (v.box.y1 - v.box.y0) * CELL, rel = v.dir - V.th - a, cr = cos(rel), sr = sin(rel), mid = (v.box.y0 + v.box.y1) / 2 * CELL - v.ucy, w = (v.box.x1 - v.box.x0) * CELL * 0.62 + 0.6 + sr * sr * len * 0.4;
    const off = mid * cr + abs(cr) * len / 2 + abs(sr) * w * 0.4, lat = mid * sr + sr * cr * abs(cr) * len / 2; c.save(); c.translate(V.ax, V.ay); c.rotate(a); c.scale(V.z, V.z); c.translate(lat, 0); c.globalCompositeOperation = 'lighter';
    // Weiche Ellipse mit verschobenem Brennpunkt: vorn hell, nach hinten auslaufend
    const blob = (y, rx, ry, fo, stops) => { c.save(); c.translate(0, y); c.scale(rx, ry); const g = c.createRadialGradient(0, -fo, 0, 0, 0, 1); for (const [p, col, q] of stops) g.addColorStop(p, al(col, q * k)); c.fillStyle = g; c.beginPath(); c.arc(0, 0, 1, 0, TAU); c.fill(); c.restore(); };
    const fl = 1 + 0.04 * sin(this.t * 43) + 0.03 * sin(this.t * 71), T0 = (len * 1.2 + w * 1.6) * (0.9 + 1.5 * k) * fl, lead = w * 0.9 + 0.3, fo = (L) => clamp(1 - lead / L, 0.5, 0.97);
    blob(T0 * fo(T0) - off - lead * 0.4, w * 2.3, T0, fo(T0), [[0, FARBE.gold3, 0.5], [0.25, FARBE.rot4, 0.32], [0.6, FARBE.rot3, 0.13], [1, FARBE.rot2, 0]]);
    blob(T0 * 0.6 * fo(T0 * 0.6) - off - lead * 0.25, w * 1.5, T0 * 0.6, fo(T0 * 0.6), [[0, FARBE.gold4, 0.6], [0.4, FARBE.rot4, 0.28], [1, FARBE.rot3, 0]]);
    blob(w * 0.1 - off, w * 1.3, w * 0.6 + 0.35, 0.45, [[0, FARBE.creme, 1], [0.35, FARBE.gold4, 0.7], [1, FARBE.rot4, 0]]);
    c.lineCap = 'round'; for (let i = 0; i < 7; i++) { const u = hash2(i, Math.floor(this.t * 24)) * 2 - 1, L = len * (0.8 + 2.6 * hash2(i, Math.floor(this.t * 24) + 9)); c.strokeStyle = al(hash2(i, 4) < 0.5 ? FARBE.gold3 : FARBE.gold4, 0.26 * k); c.lineWidth = 0.05 + 0.09 * hash2(i, 5); c.beginPath(); c.moveTo(u * w, -off * 0.3); c.lineTo(u * w * 1.15, -off * 0.3 + L); c.stroke(); }
    c.restore(); if (Math.random() < k * 0.8) { const s = Math.random() * 2 - 1; this.fx.add({ k: 'spark', col: FARBE.rost5, x: v.x - vy * s * w, y: v.y + vx * s * w, vx: v.vx * 0.86 + s * -vy * 9, vy: v.vy * 0.86 + s * vx * 9, life: 0.4, r0: 0.08, r1: 0.02, len: 0.012, light: true, front: true }); }
  }

  orbitThings(cr, b, S, dt) {
    const c = this.c, V = this.view;
    if (this.m.docked && !cr.landed) { c.save(); const q = cr.at(0, cr.box.y1), a = wrapPi(cr.dir - V.th); c.translate(this.X(q.x, q.y), this.Y(q.x, q.y)); c.rotate(a + PI / 2); c.scale(V.z, V.z); drawStation(c, this.m.docked, this.t, this.frei); c.restore(); }
    if (this.sat) { const s = this.sat; s.age += dt * min(4, this.warp); if (s.age > 40 || this.warp > 60 || cr.landed) this.sat = null; else { c.save(); c.translate(this.X(cr.x + s.ox + s.dx * s.age, cr.y + s.oy + s.dy * s.age), this.Y(cr.x + s.ox + s.dx * s.age, cr.y + s.oy + s.dy * s.age)); c.rotate(s.age * 0.05); c.scale(V.z, V.z); drawSat(c, this.t, this.frei); c.restore(); } }
  }

  // ---------- Leute draußen ----------
  people(b) {
    const w = this.m.walk, ro = this.m.rover, p = this.g.person(w.who), col = JOB[jobOf(p)], r = b.R + surface(b, w.th);
    if (ro) { this.place(ro.th, b.R + surface(b, ro.th) + ro.h + 0.42, (c) => { c.rotate(-ro.rot + 0); c.scale(0.5, 0.5); roverArt(c, ro.spin, (q) => { q.save(); q.translate(0.05, -0.5); q.scale(1.75, 1.75); drawSuit(q, { sit: true, col, t: this.t, lit: this.lit }); q.restore(); }, ro.squash, this.lit); }); return; }
    this.place(w.th, r + w.h, (c) => drawSuit(c, { step: w.step, ground: w.ground, face: w.face, act: w.act > 0 ? w.act : 0, jet: w.jetOn ? 1 : 0, vy: w.vy, col, t: this.t, lit: this.lit }), w.ground ? w.tilt * 0.35 : 0);
    if (w.ground && abs(w.vx) > 1.2 && Math.random() < 0.3) { const rr = r; this.fx.add({ k: 'puff', col: this.gcol?.[0] ?? FARBE.fels5, x: rr * cos(w.th), y: rr * sin(w.th), vx: V0(w, -0.4)[0], vy: V0(w, -0.4)[1], life: 0.7, r0: 0.08, r1: 0.34, g: b.atmo ? 0 : 0.6, a: 0.6 }); }
  }

  // ---------- Teilchen aus Triebwerken ----------
  emit(dt) {
    const f = this.m.f; if (f.over || this.warp > 12) return;
    for (const v of [f.craft, ...f.debris]) {
      const main = v === f.craft, k = main ? f.ctl.throttle : 0, on = v.live.filter((e) => e.on && e.d.eng && (e.d.eng.solid ? e.fuel > 1 : main && k > 0 && v.hasFuel(e))); const rho = v.rho ?? density(v.body, v.alt);
      if (on.length) {
        const nx = cos(v.dir), ny = sin(v.dir), b = v.body, air = clamp(rho / 0.5, 0, 1);
        for (const e of on) {
          const fx = FX[e.d.eng.fx] ?? FX.kerosin, kk = e.d.eng.solid ? 1 : k, q = v.at(e.x + e.d.w / 2, e.y), w = e.d.w * CELL, dn = b.terr ? hypot(q.x, q.y) - b.R - surface(b, atan2(q.y, q.x)) : 1e9;
          if (fx.smoke && air > 0.03) { const rate = 26 * fx.smoke * (0.4 + 0.6 * kk) * min(1, 0.4 + v.speed / 60); let n = rate * dt + Math.random() - 0.5; n = max(0, Math.round(n)); for (let i = 0; i < min(5, n); i++) { const s = Math.random(), back = -(v.speed * dt * s), j = (Math.random() - 0.5) * w * 0.4, ox = -nx * w * 3.4 - ny * j, oy = -ny * w * 3.4 + nx * j; this.fx.add({ k: 'puff', col: fx.col, x: q.x + ox + (v.speed > 1 ? v.vx / v.speed * back : 0), y: q.y + oy + (v.speed > 1 ? v.vy / v.speed * back : 0), vx: v.vx * 0.06 - nx * 14 + (Math.random() - 0.5) * 5, vy: v.vy * 0.06 - ny * 14 + (Math.random() - 0.5) * 5, life: (e.d.eng.solid ? 3.4 : 1.9) * (0.7 + Math.random() * 0.6), r0: w * 0.6, r1: w * (e.d.eng.solid ? 3.8 : 3.1), drag: 1.3, a: 0.62 * air ** 0.5 * min(1, fx.smoke + 0.3), g: -0.03, wind: 0.6, hit: v.agl < 70 ? 2 : 0 }); } }
          // Strahl trifft Boden: Rauch und Staub rollen zur Seite weg
          const reach = w * 7; if (dn < reach && dn > -2) { const th = atan2(q.y, q.x), up = nx * cos(th) + ny * sin(th); if (up > 0.6) { const s = (1 - dn / reach) * kk, wet = isWater(b, th), pad = b.id === 'erde' && abs(wrapPi(th - LAUNCH_THETA)) * b.R < 30, col = wet ? FARBE.creme : pad ? FARBE.papier : this.gcol?.[0] ?? FARBE.fels5; let n = Math.round(46 * s * dt * (0.5 + w * 0.4) + Math.random() * 0.8); for (let i = 0; i < min(6, n); i++) { const sd = Math.random() < 0.5 ? -1 : 1, sp = (8 + Math.random() * 20) * (0.5 + s), R = b.R + surface(b, th) + 0.3, ex = -sin(th), ey = cos(th), ux = cos(th), uy = sin(th), lift = air > 0.05 ? 0.16 + Math.random() * 0.3 : 0.1 + Math.random() * 0.3; this.fx.add({ k: 'puff', col, x: R * ux + ex * sd * w * 0.5, y: R * uy + ey * sd * w * 0.5, vx: (ex * sd + ux * lift) * sp, vy: (ey * sd + uy * lift) * sp, life: air > 0.05 ? 1.5 + Math.random() * 1.8 : 0.8 + Math.random() * 1.3, r0: w * 0.3, r1: air > 0.05 ? w * 1.7 : w * 0.7, drag: air > 0.05 ? 1.1 : 0, g: air > 0.05 ? -0.03 : 0.9, hit: air > 0.05 ? 0 : 2, a: 0.7 * min(1, 0.35 + s), front: Math.random() < 0.35 }); } } }
        }
      }
      // Steuerdüsen im Vakuum
      if (main && rho < 0.02 && !v.landed && abs(f.ctl.acc) > 0.12 && this.warp < 5 && Math.random() < dt * 34) { const s = Math.sign(f.ctl.acc), q = v.at(s > 0 ? v.box.x0 : v.box.x1, v.box.y1 - 2), nx = cos(v.dir), ny = sin(v.dir); this.fx.add({ k: 'puff', col: FARBE.creme, x: q.x, y: q.y, vx: v.vx + ny * s * 7, vy: v.vy - nx * s * 7, life: 0.3, r0: 0.09, r1: 0.55, a: 0.7, front: true }); }
    }
  }
}
const V0 = (w, k) => [-sin(w.th) * w.vx * k, cos(w.th) * w.vx * k];
const gHeight = (b, th) => terrain(b, th);

function canopy(c, R, L, t, plain) {
  const n = 7, H = R * 0.72; c.lineCap = 'round'; for (const [farbe, b] of [[al(FARBE.stahl1, 0.6), 0.13], [al(CREAM, 0.8), 0.06]]) { c.strokeStyle = farbe; c.lineWidth = b; for (let i = 0; i <= n; i++) { const x = lerp(-R, R, i / n); c.beginPath(); c.moveTo(0, 0); c.lineTo(x, -L + sin(t * 3 + i) * 0.12); c.stroke(); } } // hell auf dunkel: bei Tag wie bei Nacht zu sehen
  for (let i = 0; i < n; i++) { const a = lerp(-1, 1, i / n), b = lerp(-1, 1, (i + 1) / n), ta = a * abs(a) ** 0.12, tb = b * abs(b) ** 0.12; c.fillStyle = tint(i % 2 ? CREAM : plain ? FARBE.petrol4 : ORANGE, i > n * 0.55 ? -0.14 : i < 2 ? 0.1 : 0); c.beginPath(); c.moveTo(ta * R, -L); c.bezierCurveTo(ta * R, -L - H * 0.75, ta * R * 0.6, -L - H, 0, -L - H); c.bezierCurveTo(tb * R * 0.6, -L - H, tb * R, -L - H * 0.75, tb * R, -L); c.quadraticCurveTo((ta + tb) / 2 * R, -L - R * 0.12, ta * R, -L); c.fill(); }
}
