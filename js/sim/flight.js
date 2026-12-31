// Flugsimulation: ein gesteuertes Fahrzeug samt Trümmern. Unabhängig von Bildschirm und Spielstand,
// darum laufen ganze Missionen auch in den Tests.
import { Craft, step, heatTemp } from './craft.js';
import { nextEvent, crossSOI, Orbit } from './orbit.js';
import { density, surface, biomeId, isWater, flatSpot } from '../data/bodies.js';
import { CELL } from '../data/parts.js';
import { Emitter, clamp, wrapPi } from '../core/util.js';
import { zufall } from '../core/takt.js';

const { cos, sin, hypot, abs, max, min, atan2, sign, sqrt, PI } = Math;
export const TICK = 1 / 60;
export const WARP_PHYS = [1, 2, 4];
export const WARP_FALL = [1, 2, 4, 10, 50];
export const WARP_RAIL = [1, 5, 10, 50, 100, 1e3, 1e4, 1e5, 1e6, 1e7];

export class Flight extends Emitter {
  constructor(craft, ut = 0) {
    super();
    this.craft = craft; this.ut = ut; this.debris = [];
    this.ctl = { throttle: 0, turn: 0, sas: 'halten', hold: null, acc: 0 };
    this.warp = 1; this.warpEnd = null; this.warpBase = 1;
    this.node = null; this.target = null; this.auto = null;
    this.acc = 0; this.n = 0; this.burnDv = { x: 0, y: 0 };
    this.over = false; this.launchUt = ut; this.maxAlt = 0;
    this.lastWarpTotal = 1;
  }

  // ---------- Abfragen ----------
  get phys() {
    const c = this.craft;
    if (!c || this.over) return false;
    if (c.burning(this.ctl.throttle)) return true;
    if (c.landed) return false;
    return c.alt < c.body.safeAlt;
  }
  get thrusting() { return !!this.craft?.burning(this.ctl.throttle); }
  warps() {
    if (!this.phys) return WARP_RAIL;
    return this.thrusting || this.craft.agl < 250 ? WARP_PHYS : WARP_FALL;
  }
  /** Höchster Zeitraffer, bei dem man der Bahn noch folgen kann. */
  maxWarp() {
    const c = this.craft;
    if (!c || c.landed) return 1e6;
    const o = c.orbit(this.ut);
    return clamp(o.a > 0 ? o.T / 1.5 : 6 * c.r / c.speed, 10, 1e7);
  }
  setWarp(w) { this.warp = w; this.warpEnd = null; }
  stopWarp() { this.warp = 1; this.warpEnd = null; }
  warpTo(t) { if (t <= this.ut + 0.05) return; if (this.warpEnd !== t) { this.warpEnd = t; this.warpBase = max(1, (t - this.ut) / 2.6); } }

  // ---------- Zeit ----------
  update(real) {
    if (this.over || !this.craft) { this.tickDebris(min(real, 0.05)); this.ut += real; this.emit('zeit', real); return; }
    const t0 = this.ut;
    real = min(real, 0.1);
    if (this.phys) {
      let w = this.warpEnd ? min((this.warpEnd - this.ut) / 0.5 + 1, 50) : this.warp;
      const list = this.warps();
      w = clamp(w, 1, list[list.length - 1]);
      this.lastWarpTotal = w;
      this.acc = min(this.acc + real * w, 1.2);
      while (this.acc >= TICK && this.phys && !this.over) { this.acc -= TICK; this.tick(); if (this.warpEnd && this.ut >= this.warpEnd) this.stopWarp(); }
      if (!this.phys) this.acc = 0;
    } else {
      this.runAuto();
      if (!this.phys && !this.over) this.rails(real);
    }
    const dt = this.ut - t0;
    if (dt > 0) this.emit('zeit', dt);
  }

  runAuto() {
    if (!this.auto) return;
    let res;
    try { res = this.auto.gen.next(); } catch (e) { console.error(e); res = { done: true, value: 'Fehler im Flugprogramm' }; }
    if (res.done) { const a = this.auto; this.auto = null; this.stopWarp(); this.emit('auto-ende', { name: a.name, error: typeof res.value === 'string' ? res.value : null }); }
  }

  /** Ein Physikschritt von 1/60 s. */
  tick() {
    this.runAuto();
    const c = this.craft, ctl = this.ctl;
    if (!c || this.over) return;
    if (c.landed) {
      if (!c.burning(ctl.throttle)) return;
      this.liftoff();
    }
    c.rail = null; c.age += TICK;
    const near = c.alt < c.body.maxTerr + 60 && c.agl < 30 + abs(c.vv) * 0.1;
    const n = near ? 4 : 1, hits = [];
    c.rho = density(c.body, c.alt);
    this.steer(c);
    for (let i = 0; i < n; i++) {
      const a = step(c, TICK / n, ctl, near, hits);
      this.burnDv.x += a.ax * TICK / n; this.burnDv.y += a.ay * TICK / n;
      if (hits.length && this.impact(c, hits)) return;
    }
    this.ut += TICK; this.n++;
    this.maxAlt = max(this.maxAlt, c.alt);
    this.gadgets(c, TICK);
    if (this.n % 6 === 0) this.thermal(c, 0.1);
    this.rest(c, near);
    this.zones(c);
    if (c.body.gas && c.alt < -40e3) this.destroy('Vom Druck zerquetscht');
    if (c.body.star && c.alt < c.body.R * 0.4) this.destroy('In der Sonne verglüht');
    if (this.n % 2 === 0) this.tickDebris(TICK * 2);
    this.soiCheck(c);
  }

  /** Lageregelung: Handsteuerung, Halten, Ausrichtung an der Bahn. */
  steer(c) {
    const ctl = this.ctl, am = c.turnRate(ctl.throttle, c.rho ?? 0);
    if (!c.controlled) { ctl.acc = 0; return; }
    if (ctl.turn) {
      const lim = 1.1, hand = 1 + 0.1 * ((this.pilot?.() ?? 1) - 1); // Fähigkeit „Flug“: nur von Hand, KONRADs Vorausrechnung bleibt für alle gleich
      ctl.acc = abs(c.w) > lim && sign(c.w) === sign(ctl.turn) ? 0 : ctl.turn * am * hand;
      ctl.hold = null;
      if (ctl.sas !== 'halten' && ctl.sas !== 'aus') { ctl.sas = 'halten'; this.emit('sas'); }
      return;
    }
    if (ctl.sas === 'aus') { ctl.acc = 0; return; }
    let want = this.wantDir(c);
    if (want === null) { if (ctl.hold === null) ctl.hold = wrapPi(c.dir + c.w * abs(c.w) / (2 * am)); want = ctl.hold; }
    // Nah am Boden hängend am Schirm oder auf dem Boden: nicht gegen die Physik kämpfen
    if (c.contacts > 0 && !this.thrusting) { ctl.acc = clamp(-c.w * 2, -am, am); ctl.hold = null; return; }
    const err = wrapPi(want - c.dir), wd = sign(err) * min(sqrt(1.3 * am * abs(err)), 1, abs(err) * 2.4);
    ctl.acc = clamp((wd - c.w) / 0.12, -am, am);
  }

  wantDir(c) {
    const s = this.ctl.sas;
    if (s === 'pro' || s === 'retro') { if (c.speed < 0.5) return c.th; return atan2(c.vy, c.vx) + (s === 'retro' ? PI : 0); }
    if (s === 'oben') return c.th;
    if (s === 'unten') return c.th + PI;
    if (s === 'knoten' && this.node) { const d = this.nodeVec(); return d ? atan2(d.y, d.x) : null; }
    if (s === 'ziel') return this.ctl.dir ?? null;
    return null;
  }

  /** Geschwindigkeitsänderung des Knotens als Vektor. */
  nodeVec(node = this.node) {
    if (!node) return null;
    const s = this.craft.orbit(this.ut).at(node.t), v = hypot(s.vx, s.vy), px = s.vx / v, py = s.vy / v;
    // radial positiv = von der Bahnmitte weg
    let rx = -py, ry = px; if (rx * s.x + ry * s.y < 0) { rx = -rx; ry = -ry; }
    return { x: node.pro * px + node.rad * rx, y: node.pro * py + node.rad * ry };
  }

  gadgets(c, dt) {
    for (const p of c.legs) { const want = c.legsOut ? 1 : 0; if (p.dep !== want) p.dep = clamp(p.dep + sign(want - p.dep) * dt / 1.2, 0, 1); }
    for (const h of c.chutes) {
      if (h.chute === 0 || h.chute === 4) continue;
      const v = c.speed, q = 0.5 * c.rho * v * v, agl = c.alt - surface(c.body, c.th);
      if (h.chute === 1 && c.rho > 0.0015 && v < 1250 && agl < 9000 && c.vv < 5) { h.chute = 2; this.emit('schirm', { p: h, voll: false }); }
      if (h.chute === 2) {
        const area = c.chutes.reduce((s, x) => s + (x.chute && x.chute < 4 ? x.d.chute : 0), 0), g = c.body.mu / (c.r * c.r);
        // Gerefft: gerade so weit offen, dass höchstens 8 g wirken
        h.dep = min(0.03, h.dep + dt * 0.03, 78 * c.mass / (q * area + 1));
        const vf = sqrt(2 * c.mass * g / (max(1e-4, density(c.body, max(0, c.alt - agl))) * area));
        if (q < 8e3 && agl < 30 * vf + 5 * v) { h.chute = 3; this.emit('schirm', { p: h, voll: true }); }
      }
      if (h.chute === 3) { h.dep = min(1, h.dep + dt * 0.55); if (c.contacts > 0 && v < 3) { h.chute = 4; } }
    }
    for (const h of c.chutes) if (h.chute === 4 && h.dep > 0) h.dep = max(0, h.dep - dt * 0.5);
  }

  thermal(c, dt) {
    const v = c.speed, Te = heatTemp(c.body, c.rho, v), Ta = c.body.atmo ? c.body.atmo.T : 250;
    const nose = c.vx * cos(c.dir) + c.vy * sin(c.dir) > 0;
    c.heat = Te; let hot = 0;
    const dead = [];
    for (const p of c.live) {
      const ex = nose ? p.expT : p.expB, want = Ta + (Te - Ta) * (p.d.side ? 0.62 : ex > 0.3 ? 1 : 0.42);
      p.T += (want - p.T) * dt / (p.d.shield ? 9 : 7);
      hot = max(hot, p.T / p.d.maxT);
      if (p.T > p.d.maxT) dead.push(p);
    }
    c.hot = hot;
    if (dead.length) this.kill(c, dead, 'Überhitzung');
  }

  /** Aufprall auswerten. true = Fahrzeug existiert nicht mehr. */
  impact(c, hits) {
    const hard = hits.filter((h) => !h.soft);
    if (!hard.length) { for (const h of hits) this.emit('stoss', { c, v: h.v }); hits.length = 0; return false; }
    const v = max(...hard.map((h) => h.v)), s = Math.round(max(...hard.map((h) => h.s))); // v entscheidet über den Schaden, s ist das Tempo wie auf der Anzeige
    hits.length = 0;
    if (v > 55) {
      this.kill(c, [...c.live], `Aufprall mit ${s} m/s`);
    } else {
      const mass = c.mass, ps = [...new Set(hard.map((h) => h.p))];
      const f = 1 - clamp(0.12 + ps.reduce((s, p) => s + c.partMass(p), 0) / mass * 0.5, 0, 0.8);
      c.vx *= f; c.vy *= f;
      this.kill(c, ps, `Aufprall mit ${s} m/s`);
    }
    return this.over || c !== this.craft;
  }

  kill(c, parts, why) {
    const root = c.controlled ? c.parts[c.root] : null, oldx = c.ucx, oldy = c.ucy;
    for (const p of parts) if (!p.dead) { p.dead = true; const q = c.at(p.x + p.d.w / 2, p.y + p.d.h / 2); this.emit('explosion', { ...q, vx: c.vx, vy: c.vy, size: Math.sqrt(p.d.w * p.d.h) * CELL, fuel: p.fuel, main: c === this.craft }); }
    if (c === this.craft && root?.dead) { this.destroy(why, c); return; }
    c.rebuild();
    this.spill(c, oldx, oldy);
    if (c === this.craft) this.emit('schaden', { parts: parts.map((p) => p.d.name), why });
  }

  destroy(why, c = this.craft) {
    if (this.over) return;
    this.over = true; this.auto = null;
    const pos = { x: c.x, y: c.y };
    for (const p of c.live) if (!p.dead) { p.dead = true; const q = c.at(p.x + p.d.w / 2, p.y + p.d.h / 2); this.emit('explosion', { ...q, vx: c.vx * 0.3, vy: c.vy * 0.3, size: 1.5, fuel: p.fuel, main: true }); }
    this.emit('zerstoert', { why, c, ...pos });
  }

  /** Lose Teile werden zu Trümmern. */
  spill(c, ox, oy, push = 0) {
    const loose = c.takeLoose();
    const out = [];
    for (const v of loose) {
      const d = Craft.split(v, c, ox, oy);
      d.landed = null;
      if (push) {
        const nx = cos(c.dir), ny = sin(c.dir), side = d.cx - c.cx;
        if (abs(side) > 0.8) { const s = sign(side) * 3.2; d.vx += -ny * s; d.vy += nx * s; d.w += sign(side) * 0.12; }
        else { d.vx -= nx * push; d.vy -= ny * push; d.w += (zufall() - 0.5) * 0.04; }
      }
      this.debris.push(d); out.push(d);
    }
    if (c === this.craft) c.syncCom();
    while (this.debris.length > 26) this.debris.shift();
    return out;
  }

  // ---------- Bedienung ----------
  stage() {
    const c = this.craft;
    if (!c || this.over) return null;
    const pl = c.plan();
    if (!pl) return null;
    const ox = c.ucx, oy = c.ucy;
    const m0 = c.mass;
    if (pl.type === 'trennen') {
      const before = new Set(c.live.filter((p) => p.d.eng && c.blocked(p)));
      for (const s of pl.segs) c.cutAt(s.dec);
      c.rebuild();
      const out = this.spill(c, ox, oy, 1.6);
      const lit = c.live.filter((p) => before.has(p) && !c.blocked(p) && !p.on);
      for (const e of lit) e.on = true;
      const md = out.reduce((s, d) => s + d.mass, 0), nx = cos(c.dir), ny = sin(c.dir), k = min(0.8, 1.6 * md / m0);
      if (pl.segs.length && c.parts.length) { c.vx += nx * k * 0.5; c.vy += ny * k * 0.5; }
      if (c.landed) { this.settle(c); }
      c.rail = null;
      this.emit('trennung', { out, lit });
      return { type: 'trennen', out, lit };
    }
    const res = c.stage(pl);
    this.emit(pl.type === 'zuenden' ? 'zuendung' : 'schirme-scharf', res);
    return res;
  }

  /** Wirft bestimmte Abschnitte ab, auch wenn sie noch Treibstoff haben. */
  dropSegs(segs) {
    const c = this.craft, ox = c.ucx, oy = c.ucy;
    for (const s of segs) c.cutAt(s.dec);
    c.rebuild(); const out = this.spill(c, ox, oy, 1.6); c.rail = null;
    this.emit('trennung', { out, lit: [] });
    return out;
  }

  /** Startet ein Programm des Bordrechners. */
  run(name, gen) { this.stopWarp(); this.auto = { name, gen, step: '' }; this.emit('auto-start', { name }); }
  /** keep: Der Schub bleibt, wo er ist. Wer im Aufstieg übernimmt, soll nicht vom Himmel fallen. */
  abortAuto(keep = false) { if (!this.auto) return; const lit = this.thrusting; this.auto = null; if (!keep) this.ctl.throttle = 0; this.stopWarp(); this.ctl.sas = 'halten'; this.ctl.hold = null; this.emit('auto-ende', { abort: true, keep, lit }); }

  /** Nach Abwurf im Stand: neu absetzen lassen statt in der Luft zu hängen. */
  settle(c) { c.landed = null; c.rail = null; c.rest = 0; }

  /** Umgekippt? Dann mit der Winde aufrichten, auf der nächsten ebenen Stelle. */
  get tipped() { const c = this.craft; return !!c?.landed && abs(c.tilt) > 0.5; }
  upright() {
    if (!this.tipped) return false; const c = this.craft; if (c.legs.length) { c.legsOut = true; for (const p of c.legs) p.dep = 1; }
    c.placeOn(c.body, flatSpot(c.body, c.th, 110)); this.ctl.throttle = 0; this.ctl.sas = 'halten'; this.ut += 4 * 3600; this.emit('aufgerichtet', { c }); return true;
  }

  liftoff() {
    const c = this.craft;
    for (const h of c.chutes) if (h.chute === 4) { h.chute = 0; h.dep = 0; }
    const from = c.landed;
    c.landed = null; c.rest = 0; c.touch = 0; c.lift = { ut: this.ut, th: from.th };
    this.emit('abheben', { c, body: c.body, th: from.th });
  }

  rest(c, near) {
    if (!near || !c.contacts || this.thrusting) { c.rest = 0; return; }
    if (c.speed < 0.25 && abs(c.w) < 0.05) c.rest += TICK; else c.rest = 0;
    if (c.rest > 0.8) {
      c.landed = { th: c.th, r: c.r, tilt: c.tilt }; c.vx = c.vy = c.w = 0; c.rail = null;
      this.ctl.throttle = 0;
      this.emit('gelandet', { c, body: c.body, th: c.th, biome: biomeId(c.body, c.th), wasser: isWater(c.body, c.th), kippt: abs(c.tilt) > 0.9 });
    }
  }

  zones(c) {
    if (!c.body.atmo) return;
    const inside = c.alt < c.body.atmo.h;
    if (c.inAtmo === undefined) c.inAtmo = inside;
    else if (inside !== c.inAtmo) { c.inAtmo = inside; this.emit(inside ? 'atmosphaere' : 'weltraum', { c, body: c.body }); }
  }

  soiCheck(c) {
    const b = c.body, r = c.r;
    if (b.par && r >= b.soi) return this.cross(c, { type: 'aus', t: this.ut });
    for (const k of b.children) {
      if (abs(r - k.a) > k.soi) continue;
      const th = k.ph + k.n * this.ut, d = hypot(c.x - k.a * cos(th), c.y - k.a * sin(th));
      if (d < k.soi) return this.cross(c, { type: 'ein', t: this.ut, body: k });
    }
  }

  cross(c, ev) {
    const from = c.body, s = crossSOI(c.body, ev, c);
    Object.assign(c, { body: s.body, x: s.x, y: s.y, vx: s.vx, vy: s.vy, rail: null });
    c.inAtmo = undefined;
    for (const d of this.debris) d.gone = true;
    this.debris = [];
    this.emit('soi', { c, body: s.body, from });
  }

  /** Antriebslos auf der Kepler-Bahn, exakt und beliebig schnell. */
  rails(real) {
    const c = this.craft;
    let w = this.warpEnd ? clamp((this.warpEnd - this.ut) / 0.35, 1, this.warpBase) : min(this.warp, this.maxWarp());
    this.lastWarpTotal = w;
    let left = real * w;
    if (this.warpEnd) left = min(left, this.warpEnd - this.ut);
    if (w <= 1.01) { if (!c.landed) { this.steer(c); c.w += this.ctl.acc * real; c.dir = wrapPi(c.dir + c.w * real); } this.gadgets(c, real); }
    else if (!c.landed) { c.w = 0; const d = this.wantDir(c); if (d !== null) c.dir = wrapPi(c.dir + clamp(wrapPi(d - c.dir), -real * 2.5, real * 2.5)); if (this.debris.length) this.debris = []; }
    if (c.landed) {
      const l = c.landed; c.x = l.r * cos(l.th); c.y = l.r * sin(l.th); this.ut += left;
      for (const p of c.live) p.T += (290 - p.T) * min(1, left / 30);
    } else {
      for (let i = 0; i < 6 && left > 1e-9; i++) {
        if (!c.rail) { c.rail = new Orbit(c.body.mu, c.x, c.y, c.vx, c.vy, this.ut); c.ev = nextEvent(c.body, c.rail, this.ut); }
        const t1 = min(this.ut + left, c.ev.t);
        c.rail.at(t1, c); left -= t1 - this.ut; this.ut = t1;
        if (t1 < c.ev.t) break;
        if (c.ev.type === 'nix') { c.ev = nextEvent(c.body, c.rail, this.ut + 1e-3); continue; }
        if (c.ev.type === 'boden') {
          // knapp unter die Grenze setzen, ab hier rechnet die Physik
          c.rail.at(t1 + 0.02, c); c.rail = null; this.ut += 0.02;
          if (!this.auto) this.stopWarp(); this.zones(c); this.emit('nah', { c, body: c.body }); break;
        }
        this.cross(c, c.ev);
        if (!this.auto) this.stopWarp();
        break;
      }
      for (const p of c.live) p.T += (260 - p.T) * min(1, real * w / 40);
      this.zones(c); this.maxAlt = max(this.maxAlt, c.alt);
    }
    if (this.warpEnd && this.ut >= this.warpEnd - 1e-6) this.stopWarp();
    if (w <= 1.01) this.tickDebris(real);
  }

  tickDebris(dt) {
    if (!this.debris.length) return;
    const c = this.craft, n = max(1, Math.ceil(dt / TICK)), h = dt / n;
    for (const d of this.debris) {
      if (d.landed || d.gone) continue;
      d.age += dt;
      const far = hypot(d.x - c.x, d.y - c.y);
      if (far > 12e3 || d.age > 240) { d.gone = true; continue; }
      const near = d.alt < d.body.maxTerr + 40 && d.alt - surface(d.body, d.th) < 60;
      const hits = [], m = near ? 3 : 1;
      for (let i = 0; i < n * m && !d.gone; i++) {
        step(d, h / m, { throttle: 0, acc: 0 }, near, hits);
        const hard = hits.filter((x) => !x.soft);
        if (hard.length) {
          const v = max(...hard.map((x) => x.v));
          if (v > 30) { this.kill(d, [...d.live], ''); d.gone = true; } else { for (const x of hard) if (!x.p.dead) this.kill(d, [x.p], ''); d.vx *= 0.6; d.vy *= 0.6; if (!d.live.length) d.gone = true; }
        }
        hits.length = 0;
      }
      if (!d.gone && d.contacts && d.speed < 0.3 && abs(d.w) < 0.08) { d.rest += dt; if (d.rest > 1) d.landed = { th: d.th, r: d.r }; } else d.rest = 0;
    }
    this.debris = this.debris.filter((d) => !d.gone && d.live.length);
  }

  /** Bahnvorhersage-Werte für die Anzeige */
  get orbitInfo() {
    const c = this.craft, o = c.orbit(this.ut);
    return { ap: o.ra - c.body.R, pe: o.rp - c.body.R, tAp: o.nextAp(this.ut), tPe: o.nextPe(this.ut), e: o.e, T: o.T, o };
  }
}

