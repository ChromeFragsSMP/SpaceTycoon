// Rauch, Staub, Funken, Trümmerteile. Orte in Metern relativ zum Himmelskörper, damit die Kamera frei bleibt.
// Art Rules (style-guide.md): Farben, Radien, Striche und Dauern kommen aus tokens.js. Verläufe nur für Licht, Himmel, Füllstand, nie als Schmuck.
// Leuchten darf nur, was eingeschaltet ist. Teilchen brauchen eine Ursache, Details eine Funktion. Die Silhouette entscheidet. Symbole: 24er-Raster, 2 px, runde Enden.
import { P as FARBE } from '../core/tokens.js';
import { TAU, clamp, lerp } from '../core/util.js';
import { surface } from '../data/bodies.js';
import { tint, poly } from './rocketart.js';

const sprites = new Map();
/** Flächige Rauchwolke: dunkler Grund, heller Kern, Glanz zur Sonne. */
function puff(col, v) {
  const k = col + v; let c = sprites.get(k); if (c) return c;
  c = document.createElement('canvas'); c.width = c.height = 96; const x = c.getContext('2d'); x.translate(48, 48); const L = [[0, 0, 30]];
  for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + v * 0.9; L.push([Math.cos(a) * 21, Math.sin(a) * 21, 15 + ((i * 5 + v * 3) % 7)]); }
  const lay = (dx, dy, s, f) => { x.fillStyle = f; x.beginPath(); for (const [a, b, r] of L) { x.moveTo(a * s + dx + r * s, b * s + dy); x.arc(a * s + dx, b * s + dy, r * s, 0, TAU); } x.fill(); };
  lay(1, 2, 1, tint(col, -0.17)); lay(-3, -4, 0.8, col); lay(-9, -11, 0.42, tint(col, 0.35));
  sprites.set(k, c); return c;
}

const VORGABE = { k: '', col: '', x: 0, y: 0, vx: 0, vy: 0, age: 0, life: 1, r0: 1, r1: 2, rot: 0, vr: 0, a: 1, g: 0, drag: 0, front: false, v: 0, hit: 0, wind: 0, light: false, fade: undefined, len: undefined };
export class Particles {
  constructor(max = 420) { this.max = max; this.p = []; this.frei = []; }
  clear() { for (const q of this.p) this.frei.push(q); this.p.length = 0; }
  /** Ausgediente Teilchen werden wiederverwendet. Darum setzt VORGABE jede Eigenschaft zurück, auch die seltenen. */
  add(o) { const P = this.p; if (P.length >= this.max) { for (let i = 0; i < 8; i++) this.frei.push(P[i]); P.copyWithin(0, 8); P.length -= 8; } const q = Object.assign(this.frei.pop() ?? {}, VORGABE); q.rot = Math.random() * 6.3; q.v = (Math.random() * 3) | 0; P.push(Object.assign(q, o)); }
  /** env: { g: Beschleunigung, rho, body } */
  update(dt, env) {
    const P = this.p; let n = 0;
    for (const q of P) {
      q.age += dt; if (q.age >= q.life) { this.frei.push(q); continue; }
      const r = Math.hypot(q.x, q.y) || 1, ux = q.x / r, uy = q.y / r, gg = env.g * q.g;
      q.vx -= ux * gg * dt; q.vy -= uy * gg * dt;
      const d = Math.exp(-q.drag * dt); q.vx *= d; q.vy *= d;
      if (q.wind) { q.vx += -uy * q.wind * dt; q.vy += ux * q.wind * dt; }
      q.x += q.vx * dt; q.y += q.vy * dt; q.rot += q.vr * dt;
      if (q.hit && env.body.terr) { const th = Math.atan2(q.y, q.x), h = env.body.R + surface(env.body, th), rr = Math.hypot(q.x, q.y); if (rr < h) { q.x = h * Math.cos(th); q.y = h * Math.sin(th); const vn = q.vx * ux + q.vy * uy; if (vn < 0) { const k = q.hit === 2 ? 1 : 1.35; q.vx -= vn * k * ux; q.vy -= vn * k * uy; q.vx *= 0.55; q.vy *= 0.55; q.vr *= 0.4; } } }
      P[n++] = q;
    }
    P.length = n;
  }
  /** view: Kamera mit toX/toY und z. light: nur selbstleuchtende Teilchen zeichnen. */
  draw(c, view, front, light) {
    for (const q of this.p) {
      if (!!q.front !== front || !!q.light !== light) continue;
      const dx = q.x - view.x, dy = q.y - view.y, X = view.ax + (dx * view.ex + dy * view.ey) * view.z, Y = view.ay - (dx * view.ux + dy * view.uy) * view.z, k = q.age / q.life, r = lerp(q.r0, q.r1, 1 - (1 - k) ** 2) * view.z;
      if (r < 0.25 || X < -r * 1.4 || X > view.w + r * 1.4 || Y < -r * 1.4 || Y > view.h + r * 1.4) continue;
      c.globalAlpha = clamp(q.a * (k < 0.08 ? k / 0.08 : 1) * (1 - k) ** (q.fade ?? 1), 0, 1);
      if (q.k === 'puff') { if (r < 3) { c.fillStyle = q.col; c.beginPath(); c.arc(X, Y, r, 0, TAU); c.fill(); } else { c.setTransform(Math.cos(q.rot) * r / 44, Math.sin(q.rot) * r / 44, -Math.sin(q.rot) * r / 44, Math.cos(q.rot) * r / 44, X, Y); c.drawImage(puff(q.col, q.v), -48, -48); c.setTransform(1, 0, 0, 1, 0, 0); } }
      else if (q.k === 'fire') { const f = k * 1.15; c.fillStyle = f < 0.18 ? FARBE.gold5 : f < 0.4 ? FARBE.gold4 : f < 0.68 ? FARBE.rot4 : f < 0.86 ? FARBE.rost3 : FARBE.sand1; c.beginPath(); c.arc(X, Y, r, 0, TAU); c.fill(); }
      else if (q.k === 'spark') { const s = q.len ?? 0.05, X2 = X - (q.vx * view.ex + q.vy * view.ey) * s * view.z, Y2 = Y + (q.vx * view.ux + q.vy * view.uy) * s * view.z; c.strokeStyle = q.col; c.lineWidth = Math.max(1, r * 2); c.lineCap = 'round'; c.beginPath(); c.moveTo(X, Y); c.lineTo(X2, Y2); c.stroke(); }
      else if (q.k === 'ring') { c.strokeStyle = q.col; c.lineWidth = Math.max(1, r * 0.09 * (1 - k)); c.beginPath(); c.arc(X, Y, r, 0, TAU); c.stroke(); }
      else if (q.k === 'chunk') { c.setTransform(Math.cos(q.rot) * r, Math.sin(q.rot) * r, -Math.sin(q.rot) * r, Math.cos(q.rot) * r, X, Y); poly(c, [[-1, -0.6], [0.7, -0.8], [1, 0.5], [-0.4, 0.8]], q.col); poly(c, [[-1, -0.6], [0.7, -0.8], [0.1, 0]], tint(q.col, 0.25)); c.setTransform(1, 0, 0, 1, 0, 0); }
    }
    c.globalAlpha = 1;
  }
}
