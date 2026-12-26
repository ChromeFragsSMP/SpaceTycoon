// Zu Fuß und im Rover unterwegs. Beide bewegen sich auf der echten Geländelinie.
import { surface, slope, biomeId } from '../data/bodies.js';
import { clamp, wrapPi } from '../core/util.js';

const { abs, sqrt, min, max, sign } = Math;

/** Eine Person im Raumanzug. */
export class Walker {
  constructor(body, th, who) {
    this.body = body; this.th = th; this.who = who; this.h = 0; this.vx = 0; this.vy = 0; this.face = 1;
    this.jet = 1; this.air = body.evaLimit ?? 900; this.airMax = this.air; this.step = 0; this.ground = true; this.anim = 0; this.act = 0;
  }
  get g() { return this.body.mu / (this.body.R + surface(this.body, this.th)) ** 2; }
  /** ctl: { x: -1..1, jump, jet } */
  update(dt, ctl) {
    const b = this.body, g = this.g, sl = slope(b, this.th, 1);
    this.air = max(0, this.air - dt); this.anim += dt; this.act = max(0, this.act - dt);
    const vmax = clamp(2.1 + 2.4 * (1 - g / 9.81), 2.1, 4.2), acc = this.ground ? 14 : 2.5;
    if (this.act > 0) ctl = { x: 0 };
    if (ctl.x) this.face = sign(ctl.x);
    const want = (ctl.x ?? 0) * vmax * (this.ground ? clamp(1 - sl * sign(ctl.x || 1) * 0.9, 0.25, 1.25) : 1);
    if (this.ground || ctl.x) this.vx += clamp(want - this.vx, -acc * dt, acc * dt);
    if (this.ground && ctl.jump) { this.vy = min(4.2, sqrt(2 * g * clamp(4.5 - g * 0.38, 1.1, 4.2))); this.ground = false; this.vx *= 1.15; }
    const s0 = surface(b, this.th);
    this.th = wrapPi(this.th + this.vx * dt / b.R);
    const s1 = surface(b, this.th);
    if (this.ground) {
      this.step += this.vx * dt;
      // Fällt der Boden schneller weg als man selbst, hebt man ab
      const drop = s0 - s1; if (drop > abs(this.vx) * dt * 0.9 + 0.5 * g * dt * dt + 0.03) { this.ground = false; this.h = drop; this.vy = 0; } else this.h = 0;
      this.jet = min(1, this.jet + dt * 0.25);
    } else {
      const up = ctl.jet && this.jet > 0 ? min(g * 2 + 1.2, 9) : 0; if (up) this.jet = max(0, this.jet - dt * 0.16);
      this.jetOn = up > 0;
      this.vy = clamp(this.vy + (up - g) * dt, -14, 5.5);
      this.h += this.vy * dt - (s1 - s0);
      if (this.h <= 0) { this.land = -this.vy; this.h = 0; this.vy = 0; this.ground = true; this.jetOn = false; }
      if (this.h > 60) this.vy = min(this.vy, 0);
    }
    this.tilt = sl;
  }
  get biome() { return biomeId(this.body, this.th); }
}

/** Der „Käfer“: vier Räder, ordentlich Federweg, springt auf kleinen Monden gern. */
export class Rover {
  constructor(body, th) { this.body = body; this.th = th; this.v = 0; this.h = 0; this.vy = 0; this.rot = slope(body, th, 1.6); this.wr = 0; this.ground = true; this.spin = 0; this.squash = 0; this.odo = 0; }
  update(dt, ctl) {
    const b = this.body, g = b.mu / (b.R + surface(b, this.th)) ** 2, sl = slope(b, this.th, 1.5), grip = clamp(0.35 + g * 0.5, 0.35, 3.2), top = clamp(9 + g * 2.2, 9, 19);
    const s0 = surface(b, this.th);
    if (this.ground) {
      const push = (ctl.x ?? 0) * grip * (sign(ctl.x) === sign(this.v) || abs(this.v) < 0.5 ? clamp(1 - abs(this.v) / top, 0, 1) : 1.8);
      this.v += (push - g * Math.sin(sl) * 0.7) * dt; if (!ctl.x) this.v -= clamp(this.v, -grip * 0.5 * dt, grip * 0.5 * dt); if (ctl.brake) this.v -= clamp(this.v, -grip * 1.6 * dt, grip * 1.6 * dt);
    }
    const d = this.v * dt; this.th = wrapPi(this.th + d / b.R); this.odo += abs(d); this.spin += d / 0.42;
    const s1 = surface(b, this.th), rate = (s1 - s0) / dt;
    if (this.ground) {
      // Kuppe schneller als der freie Fall: abheben
      if (rate < this.vy - g * dt * 1.3 - 0.02 && abs(this.v) > 1.5) { this.ground = false; this.h = max(0, this.h); } else { this.vy = rate; this.h = 0; }
      const n = slope(b, this.th, 1.5); this.rot += wrapPi(n - this.rot) * min(1, dt * 14);
    }
    if (!this.ground) {
      this.vy -= g * dt; this.h += this.vy * dt - (s1 - s0); this.rot += this.wr * dt;
      if (ctl.x) this.wr += clamp(-ctl.x * 0.8 - this.wr, -2 * dt, 2 * dt); else this.wr *= 1 - dt;
      if (this.h <= 0) { this.squash = clamp((rate - this.vy) * 0.12, 0, 0.5); this.h = 0; this.ground = true; this.vy = rate; this.wr = 0; }
    }
    this.squash = max(0, this.squash - dt * 1.6);
  }
}
