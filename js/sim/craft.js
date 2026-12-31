// Ein Fahrzeug im Raum: Raketenmodell plus Ort, Geschwindigkeit, Lage. Dazu die Physik eines Zeitschritts.
import { Vessel } from './vessel.js';
import { Orbit } from './orbit.js';
import { CELL } from '../data/parts.js';
import { density, pressure, surface, slope, isWater } from '../data/bodies.js';
import { clamp, wrapPi } from '../core/util.js';

const { cos, sin, hypot, abs, max, min, atan2, sign } = Math;

export class Craft extends Vessel {
  constructor(parts, name, links) {
    super(parts, name, links);
    this.body = null; this.x = this.y = this.vx = this.vy = 0;
    this.dir = -Math.PI / 2; this.w = 0;
    this.landed = null; this.rail = null; this.ev = null;
    this.ucx = this.cx; this.ucy = this.cy; // Schwerpunkt, auf den sich x/y beziehen
    this.touch = 0; this.rest = 0; this.contacts = 0;
    this.crew = []; this.samples = []; this.data = [];
    this.gee = 0; this.heat = 0; this.age = 0;
  }

  /** Übernimmt ein abgetrenntes Vessel als eigenes Fahrzeug. */
  static split(v, parent, ox, oy) {
    const c = new Craft(v.parts, parent.name, v.links);
    c.body = parent.body; c.dir = parent.dir; c.w = parent.w;
    const dx = c.cx - ox, dy = c.cy - oy, nx = cos(parent.dir), ny = sin(parent.dir), sx = -ny, sy = nx;
    const rx = dx * sx + dy * nx, ry = dx * sy + dy * ny;
    c.x = parent.x + rx; c.y = parent.y + ry;
    c.vx = parent.vx - parent.w * ry; c.vy = parent.vy + parent.w * rx;
    return c;
  }

  get r() { return hypot(this.x, this.y); }
  get alt() { return this.r - this.body.R; }
  get th() { return atan2(this.y, this.x); }
  get speed() { return hypot(this.vx, this.vy); }
  /** Steiggeschwindigkeit und Geschwindigkeit entlang der Oberfläche */
  get vv() { const r = this.r; return (this.x * this.vx + this.y * this.vy) / r; }
  get vh() { const r = this.r; return (this.x * this.vy - this.y * this.vx) / r; }
  /** Neigung gegen die Senkrechte, positiv nach rechts */
  get tilt() { return wrapPi(this.dir - this.th); }
  /** Höhe des tiefsten Punkts über Grund */
  get agl() {
    const b = this.body, nx = cos(this.dir), ny = sin(this.dir);
    let lo = Infinity;
    for (const q of this.hull) {
      const lx = q.x - this.ucx, ly = q.y - this.ucy, px = this.x - lx * ny + ly * nx, py = this.y + lx * nx + ly * ny;
      lo = min(lo, hypot(px, py) - b.R - surface(b, atan2(py, px)));
    }
    return lo;
  }

  orbit(ut) { return this.rail ?? new Orbit(this.body.mu, this.x, this.y, this.vx, this.vy, ut); }

  /** Verschiebt den Bezugspunkt mit, wenn sich der Schwerpunkt durch Treibstoffverbrauch oder Abwurf ändert. */
  syncCom() {
    const dx = this.cx - this.ucx, dy = this.cy - this.ucy;
    if (dx || dy) {
      const nx = cos(this.dir), ny = sin(this.dir), rx = -dx * ny + dy * nx, ry = dx * nx + dy * ny;
      this.x += rx; this.y += ry; this.vx -= this.w * ry; this.vy += this.w * rx;
      this.ucx = this.cx; this.ucy = this.cy;
    }
  }

  /** Weltposition eines Punkts in Teilekoordinaten (Zellen). */
  at(cx, cy, out = {}) {
    const lx = cx * CELL - this.ucx, ly = cy * CELL - this.ucy, nx = cos(this.dir), ny = sin(this.dir);
    out.x = this.x - lx * ny + ly * nx; out.y = this.y + lx * nx + ly * ny;
    return out;
  }

  /** Stellt das Fahrzeug aufrecht auf den Boden. */
  placeOn(body, th) {
    this.body = body; this.dir = th; this.w = 0; this.vx = this.vy = 0; this.rail = null;
    this.ucx = this.cx; this.ucy = this.cy;
    const feet = this.feet(); let lo = Infinity;
    for (const q of [...this.hull, ...feet]) lo = min(lo, q.y);
    let r = body.R + surface(body, th) + (this.cy - lo) + 0.01;
    this.x = r * cos(th); this.y = r * sin(th);
    this.landed = { th, r, tilt: 0 };
  }

  /** Neu absetzen, nachdem sich Masse oder Gelände unter dem stehenden Fahrzeug geändert haben. */
  placeOnKeep() {
    if (!this.landed || !this.body) return;
    if (Math.abs(this.landed.tilt ?? 0) > 0.5) return;
    this.placeOn(this.body, this.landed.th);
  }

  feet() {
    const f = [];
    for (const p of this.legs) if (p.dep > 0.5) {
      const l = p.d.leg, k = p.dep;
      f.push({ x: (p.flip ? p.x - l.out * k + p.d.w : p.x + l.out * k) * CELL, y: (p.y - l.ext * k) * CELL, p, leg: true });
    }
    return f;
  }

  /** Höchste verfügbare Drehbeschleunigung. */
  turnRate(throttle, rho) {
    let t = this.wheel;
    for (const e of this.live) if (e.on && !e.d.eng.solid && throttle > 0) t += e.d.eng.fv * throttle * sin(e.d.eng.gim) * abs((e.y + 1) * CELL - this.cy);
    if (rho > 0 && this.fins) { const q = 0.5 * rho * (this.vx ** 2 + this.vy ** 2); t += min(q, 40e3) * this.fins * 1.4 * abs(this.box.y0 * CELL - this.cy) * 0.35; }
    return clamp(t / this.I, 0.1, 1.8);
  }
}

/** Bodenkontakt: Feder, Dämpfer, Reibung an Hüllpunkten und Landefüßen. */
export function contact(c, dt, hits) {
  const b = c.body, nx = cos(c.dir), ny = sin(c.dir);
  let fx = 0, fy = 0, tq = 0, n = 0;
  for (const p of c.legs) p.comp = 0;
  const pts = c.legs.length ? [...c.hull, ...c.feet()] : c.hull;
  for (const q of pts) {
    const lx = q.x - c.ucx, ly = q.y - c.ucy, ox = -lx * ny + ly * nx, oy = lx * nx + ly * ny, px = c.x + ox, py = c.y + oy;
    const pr = hypot(px, py), th = atan2(py, px), h = surface(b, th), pen = h - (pr - b.R);
    if (pen <= 0) { q.p.hit = false; continue; }
    const sl = slope(b, th, 1), cs = cos(sl), sn = sin(sl), ux = px / pr, uy = py / pr;
    const Nx = ux * cs + uy * sn, Ny = uy * cs - ux * sn; // Normale: Senkrechte, um die Steigung gekippt
    const Tx = -Ny, Ty = Nx;
    const vx = c.vx - c.w * oy, vy = c.vy + c.w * ox, vn = vx * Nx + vy * Ny, vt = vx * Tx + vy * Ty;
    const wet = isWater(b, th);
    if (!q.p.hit) { q.p.hit = true; c.touch = max(c.touch ?? 0, -vn); if (-vn > q.p.d.tol * (wet ? 1.6 : 1)) hits.push({ p: q.p, v: -vn, s: max(-vn, hypot(c.vx, c.vy)) }); else if (-vn > 1) hits.push({ p: q.p, v: -vn, soft: true }); }
    n++;
    const w0 = q.leg ? 9 : wet ? 5 : 20, z = q.leg ? 1.1 : 0.8;
    let k = c.mass * w0 * w0 * 0.5, d = c.mass * w0 * z;
    if (q.leg) { q.p.comp = min(pen, 0.6); if (pen > 0.6) k *= 4; }
    const Fn = max(0, k * pen - d * vn);
    const Ft = -clamp(c.mass * (wet ? 1 : 14) * vt, -0.85 * Fn, 0.85 * Fn);
    const Fx = Nx * Fn + Tx * Ft, Fy = Ny * Fn + Ty * Ft;
    fx += Fx; fy += Fy; tq += ox * Fy - oy * Fx;
  }
  c.contacts = n;
  return { fx, fy, tq, n };
}

const OUT = { ax: 0, ay: 0 };

/** Ein Zeitschritt. ctl: { throttle, acc } mit acc = gewünschte Drehbeschleunigung. */
export function step(c, dt, ctl, near, hits) {
  c.syncCom();
  const b = c.body, r = hypot(c.x, c.y), ux = c.x / r, uy = c.y / r, alt = r - b.R;
  const nx = cos(c.dir), ny = sin(c.dir), sx = -ny, sy = nx;
  const rho = density(b, alt), p = pressure(b, rho);
  let fx = 0, fy = 0, tq = 0;
  // Schub
  let tF = 0;
  for (const { e, F } of c.burn(dt, ctl.throttle, p)) { tF += F; tq -= ((e.x + e.d.w / 2) * CELL - c.cx) * F; }
  fx += tF * nx; fy += tF * ny;
  OUT.ax = fx / c.mass; OUT.ay = fy / c.mass;
  // Luft
  const v = hypot(c.vx, c.vy);
  if (rho > 0 && v > 0.05) {
    const vn = c.vx * nx + c.vy * ny, vs = c.vx * sx + c.vy * sy, k = 0.5 * rho * v;
    const fn = -k * vn * (vn > 0 ? c.cdaT : c.cdaB), fs = -k * vs * c.cdaS;
    fx += fn * nx + fs * sx; fy += fn * ny + fs * sy;
    const len = (c.box.y1 - c.box.y0) * CELL;
    tq += (c.cpy - c.cy) * fs * 0.55 - k * c.w * c.cdaS * len * len * 0.3;
    for (const h of c.chutes) if (h.dep > 0 && h.chute >= 2 && h.chute < 4) {
      const kk = k * h.d.chute * h.dep, f = kk / (1 + kk * dt / c.mass) * 1;
      const Fx = -f * c.vx, Fy = -f * c.vy, lx = (h.x + h.d.w / 2) * CELL - c.cx, ly = (h.y + h.d.h) * CELL - c.cy;
      const ox = lx * sx + ly * nx, oy = lx * sy + ly * ny;
      fx += Fx; fy += Fy;
      tq += clamp((ox * Fy - oy * Fx) * 0.5, -c.I * 6, c.I * 6) - c.I * c.w * 2.2;
    }
  }
  c.gee = hypot(fx, fy) / c.mass / 9.81;
  if (near) { const k = contact(c, dt, hits); fx += k.fx; fy += k.fy; tq += k.tq; } else c.contacts = 0;
  const g = b.mu / (r * r);
  c.vx += (fx / c.mass - g * ux) * dt; c.vy += (fy / c.mass - g * uy) * dt;
  c.x += c.vx * dt; c.y += c.vy * dt;
  c.w += (tq / c.I + ctl.acc) * dt;
  if (abs(c.w) > 6) c.w = 6 * sign(c.w);
  c.dir = wrapPi(c.dir + c.w * dt);
  c.rho = rho; c.tF = tF;
  return OUT;
}

/** Gleichgewichtstemperatur der angeströmten Seite. */
export const heatTemp = (b, rho, v) => (b.atmo ? b.atmo.T : 250) + (rho > 0 ? 0.72 * rho ** 0.125 * v ** 1.1 : 0);
