// Raketenmodell: Teile, Verbindungen, Stufen, Masse, Treibstoff. Kennt weder Himmelskörper noch Bildschirm.
import { PARTS, CELL } from '../data/parts.js';
import { G0 } from '../core/util.js';

const overlap = (a0, a1, b0, b1) => Math.min(a1, b1) - Math.max(a0, b0);

export function makePart(row) {
  const [id, x, y, flip] = row, d = PARTS[id];
  if (!d) return null;
  return { d, x, y, flip: !!flip, fuel: d.fuel ?? 0, on: false, dep: 0, chute: 0, T: 290, load: d.load ?? null, dead: false, gone: false, comp: 0 };
}

const can = (p, side) => {
  if (p.flip) side = side === 'L' ? 'R' : side === 'R' ? 'L' : side;
  return p.d.att.includes(side);
};

/** Findet Verbindungen zwischen Teilen, die sich an passenden Kanten berühren. */
export function findLinks(parts) {
  const links = [];
  for (let i = 0; i < parts.length; i++) for (let j = i + 1; j < parts.length; j++) {
    const a = parts[i], b = parts[j], ad = a.d, bd = b.d;
    if (overlap(a.x, a.x + ad.w, b.x, b.x + bd.w) > 0) {
      if (a.y + ad.h === b.y && can(a, 'T') && can(b, 'B')) links.push({ a: j, b: i, v: true, cut: false }); // a sitzt auf b
      else if (b.y + bd.h === a.y && can(b, 'T') && can(a, 'B')) links.push({ a: i, b: j, v: true, cut: false });
    } else if (overlap(a.y, a.y + ad.h, b.y, b.y + bd.h) > 0) {
      if (a.x + ad.w === b.x && can(a, 'R') && can(b, 'L')) links.push({ a: i, b: j, v: false, cut: false });
      else if (b.x + bd.w === a.x && can(b, 'R') && can(a, 'L')) links.push({ a: j, b: i, v: false, cut: false });
    }
  }
  return links;
}

export class Vessel {
  /** parts: Teile-Instanzen oder Entwurfszeilen [id, x, y, gespiegelt] */
  constructor(parts, name = 'Rakete', links = null) {
    this.parts = parts.map((p) => (Array.isArray(p) ? makePart(p) : p)).filter(Boolean);
    this.links = links ?? findLinks(this.parts);
    this.name = name;
    this.rebuild();
  }

  /** Verbindungen, Stufen, Hülle und Luftwiderstand neu bestimmen. Nach jeder Strukturänderung nötig. */
  rebuild() {
    const P = this.parts, n = P.length;
    this.adj = Array.from({ length: n }, () => []);
    for (const l of this.links) if (!l.cut && !P[l.a].dead && !P[l.b].dead) { this.adj[l.a].push([l.b, l]); this.adj[l.b].push([l.a, l]); }
    let root = P.findIndex((p) => !p.dead && p.d.crew);
    if (root < 0) root = P.findIndex((p) => !p.dead && p.d.probe);
    this.root = root;
    this.controlled = root >= 0;
    if (root < 0) root = P.findIndex((p) => !p.dead);
    for (const p of P) { p.seg = -1; p.up = -1; }
    this.segs = [];
    if (root >= 0) {
      this.segs.push({ i: 0, parent: -1, depth: 0, dec: -1 });
      P[root].seg = 0;
      // Breitensuche: Ein Trenner beginnt immer einen neuen Abschnitt, den er beim Zünden mitnimmt.
      const q = [root];
      for (let k = 0; k < q.length; k++) for (const [j] of this.adj[q[k]]) {
        if (P[j].seg >= 0) continue;
        P[j].up = q[k];
        if (P[j].d.dec) { this.segs.push({ i: this.segs.length, parent: P[q[k]].seg, depth: this.segs[P[q[k]].seg].depth + 1, dec: j }); P[j].seg = this.segs.length - 1; }
        else P[j].seg = P[q[k]].seg;
        q.push(j);
      }
    }
    for (const s of this.segs) { s.parts = P.filter((p) => p.seg === s.i); s.tanks = s.parts.filter((p) => p.d.fuel && !p.d.eng?.solid); s.engines = s.parts.filter((p) => p.d.eng); s.leaf = !this.segs.some((o) => o.parent === s.i); }
    this.live = P.filter((p) => !p.dead && p.seg >= 0);
    this.massProps();
    this.shape();
  }

  /** Teile, die nicht mehr mit der Steuerung verbunden sind, gruppiert. */
  takeLoose() {
    const P = this.parts, groups = [], seen = new Set();
    P.forEach((p, i) => {
      if (p.dead || p.seg >= 0 || seen.has(i)) return;
      const g = [i]; seen.add(i);
      for (let k = 0; k < g.length; k++) for (const [j] of this.adj[g[k]]) if (!seen.has(j)) { seen.add(j); g.push(j); }
      groups.push(g);
    });
    if (!groups.length) return [];
    // Vor dem Bau der Trümmer merken, was bleibt: Die neuen Vessel nummerieren ihre Teile neu durch.
    const stay = new Set(P.filter((p) => !p.dead && p.seg >= 0));
    const res = groups.map((g) => {
      const map = new Map(g.map((i, k) => [i, k]));
      const links = this.links.filter((l) => !l.cut && map.has(l.a) && map.has(l.b)).map((l) => ({ ...l, a: map.get(l.a), b: map.get(l.b) }));
      return new Vessel(g.map((i) => P[i]), this.name, links);
    });
    this.compact((p) => stay.has(p));
    return res;
  }

  /** Entfernt Teile endgültig aus dem Modell. */
  compact(keep) {
    const map = new Map(); const np = [];
    this.parts.forEach((p, i) => { if (keep(p)) { map.set(i, np.length); np.push(p); } });
    this.links = this.links.filter((l) => !l.cut && map.has(l.a) && map.has(l.b)).map((l) => ({ ...l, a: map.get(l.a), b: map.get(l.b) }));
    this.parts = np;
    this.rebuild();
  }

  partMass(p) { return p.d.m + p.fuel + (p.load ? p.d.lm ?? 0 : 0); }

  massProps() {
    let m = 0, cx = 0, cy = 0;
    for (const p of this.live) { const pm = this.partMass(p); m += pm; cx += pm * (p.x + p.d.w / 2); cy += pm * (p.y + p.d.h / 2); }
    if (!m) { this.mass = 1; this.cx = this.cy = 0; this.I = 1; return; }
    this.mass = m; this.cx = cx / m * CELL; this.cy = cy / m * CELL;
    let I = 0;
    for (const p of this.live) {
      const pm = this.partMass(p), dx = (p.x + p.d.w / 2) * CELL - this.cx, dy = (p.y + p.d.h / 2) * CELL - this.cy;
      I += pm * (dx * dx + dy * dy + ((p.d.w * CELL) ** 2 + (p.d.h * CELL) ** 2) / 12);
    }
    this.I = I;
  }

  /** Hüllpunkte für den Bodenkontakt, Widerstandsflächen, Abmessungen. */
  shape() {
    const pts = [];
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9, wheel = 0, fins = 0;
    const top = new Map(), bot = new Map(), row = new Map();
    this.live.forEach((p) => {
      const { w, h, poly } = p.d;
      x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x + w); y0 = Math.min(y0, p.y); y1 = Math.max(y1, p.y + h);
      wheel += p.d.wheel ?? 0;
      for (const [px, py] of poly ?? [[0, 0], [w, 0], [w, h], [0, h]]) pts.push({ x: (p.x + (p.flip ? w - px : px)) * CELL, y: (p.y + py) * CELL, p });
      if (p.d.side && p.d.w <= 3 && !p.d.dec) { if (p.d.fin) fins += p.d.fin; return; }
      for (let c = p.x; c < p.x + w; c++) {
        if (!top.has(c) || top.get(c).y < p.y) top.set(c, p);
        if (!bot.has(c) || bot.get(c).y > p.y) bot.set(c, p);
      }
      for (let r = p.y; r < p.y + h; r++) row.set(r, Math.max(row.get(r) ?? 0, w));
    });
    this.box = { x0, x1, y0, y1 };
    this.hull = convexHull(pts);
    this.wheel = wheel;
    const share = (map, cd) => {
      const cnt = new Map(); let s = 0;
      for (const p of map.values()) cnt.set(p, (cnt.get(p) ?? 0) + 1);
      for (const [p, n] of cnt) { p[cd === 'cdT' ? 'expT' : 'expB'] = n / p.d.w; s += n / p.d.w * Math.PI / 4 * (p.d.w * CELL) ** 2 * p.d[cd]; }
      return s;
    };
    for (const p of this.live) p.expT = p.expB = 0;
    this.cdaT = share(top, 'cdT'); this.cdaB = share(bot, 'cdB');
    let as = 0, my = 0;
    for (const [r, w] of row) { const a = CELL * w * CELL * 0.75; as += a; my += a * (r + 0.5) * CELL; }
    for (const p of this.live) if (p.d.fin) { const a = p.d.fin * 1.7; as += a; my += a * (p.y + p.d.h * 0.35) * CELL; }
    this.cdaS = as; this.cpy = as ? my / as : 0; this.fins = fins;
    this.chutes = this.live.filter((p) => p.d.chute);
    this.legs = this.live.filter((p) => p.d.leg);
    this.crewMax = this.live.reduce((s, p) => s + (p.d.crew ?? 0), 0);
    this.slots = this.live.reduce((s, p) => s + p.d.slots, 0);
  }

  // ---------- Triebwerke ----------
  blocked(e) {
    const i = this.parts.indexOf(e);
    return this.adj[i].some(([j, l]) => l.v && l.a === i && !this.parts[j].dead);
  }
  hasFuel(e) { return e.d.eng.solid ? e.fuel > 0.01 : this.segs[e.seg].tanks.some((t) => t.fuel > 0.01); }
  burning(throttle) { return this.live.some((p) => p.on && (p.d.eng.solid || throttle > 0) && this.hasFuel(p)); }

  /** Schub in N und Durchsatz in kg/s bei Umgebungsdruck p (1 = Meereshöhe). */
  thrust(throttle, p) {
    let F = 0, flow = 0;
    for (const e of this.live) if (e.on && this.hasFuel(e)) {
      const g = e.d.eng, k = g.solid ? 1 : throttle;
      F += Math.max(g.fv * 0.03, g.fv - (g.fv - g.fs) * p) * k; flow += g.fv / (g.iv * G0) * k;
    }
    return { F, flow };
  }

  /** Verbrennt dt Sekunden lang Treibstoff. Liefert die Schubkräfte pro Triebwerk. */
  burn(dt, throttle, p) {
    const res = [];
    for (const e of this.live) {
      e.fire = 0;
      if (!e.on || !this.hasFuel(e)) continue;
      const g = e.d.eng, k = g.solid ? 1 : throttle;
      if (k <= 0) continue;
      const need = g.fv / (g.iv * G0) * k * dt;
      let got;
      if (g.solid) { got = Math.min(need, e.fuel); e.fuel -= got; }
      else {
        const ts = this.segs[e.seg].tanks; let sum = 0;
        for (const t of ts) sum += t.fuel;
        got = Math.min(need, sum);
        const f = sum > 0 ? 1 - got / sum : 0;
        for (const t of ts) t.fuel *= f;
      }
      const F = Math.max(g.fv * 0.03, g.fv - (g.fv - g.fs) * p) * k * (got / need);
      e.fire = k * (got / need);
      res.push({ e, F });
    }
    if (res.length) this.massProps();
    return res;
  }

  /** Treibstoff eines Abschnitts als Anteil 0..1. */
  segFuel(s) {
    let f = 0, c = 0;
    for (const p of s.parts) if (p.d.fuel) { f += p.fuel; c += p.d.fuel; }
    return c ? f / c : 0;
  }
  get fuel() { return this.live.reduce((s, p) => s + p.fuel, 0); }
  get fuelMax() { return this.live.reduce((s, p) => s + (p.d.fuel ?? 0), 0); }

  // ---------- Stufung ----------
  spent(s) { return !s.engines.length ? !s.tanks.some((t) => t.fuel > 1) : s.engines.every((e) => !this.hasFuel(e)); }

  /** Was passiert beim nächsten Druck auf "Stufe"? */
  plan() {
    const engs = this.live.filter((p) => p.d.eng), ready = engs.filter((e) => !e.on && this.hasFuel(e) && !this.blocked(e));
    const running = engs.some((e) => e.on && this.hasFuel(e));
    if (!running && ready.length) return { type: 'zuenden', engines: ready };
    const leaves = this.segs.filter((s) => s.depth > 0 && s.leaf);
    if (leaves.length) {
      const sp = leaves.filter((s) => this.spent(s) && s.engines.length);
      const deep = Math.max(...leaves.map((s) => s.depth));
      const drop = sp.length ? sp : leaves.filter((s) => s.depth === deep);
      // Trenner ohne eigenes Triebwerk, die zum selben Bauteil führen, gleich mitnehmen
      const mates = leaves.filter((s) => !drop.includes(s) && !s.engines.length && s.parts.length === 1 && drop.some((d) => d.parent === s.parent));
      return { type: 'trennen', segs: [...drop, ...mates] };
    }
    if (this.chutes.some((c) => c.chute === 0)) return { type: 'schirme' };
    return null;
  }

  /** Löst einen Trenner und kappt seine Verbindung zur Steuerungsseite. */
  cutAt(i) {
    const P = this.parts, up = P[i].up;
    if (up < 0) return;
    for (const l of this.links) if (!l.cut && ((l.a === i && P[l.b].seg === P[up].seg) || (l.b === i && P[l.a].seg === P[up].seg))) l.cut = true;
  }

  /** Führt plan() aus. Liefert abgetrennte Teilfahrzeuge. */
  stage(pl = this.plan()) {
    if (!pl) return null;
    if (pl.type === 'zuenden') { for (const e of pl.engines) e.on = true; return { ...pl, loose: [] }; }
    if (pl.type === 'schirme') { for (const c of this.chutes) if (c.chute === 0) c.chute = 1; return { ...pl, loose: [] }; }
    const before = new Set(this.live.filter((p) => p.d.eng && this.blocked(p)));
    for (const s of pl.segs) this.cutAt(s.dec);
    this.rebuild();
    const loose = this.takeLoose();
    const lit = this.live.filter((p) => before.has(p) && !this.blocked(p) && !p.on);
    for (const e of lit) e.on = true;
    return { ...pl, loose, engines: lit };
  }

  clone() {
    return new Vessel(this.parts.map((p) => ({ ...p })), this.name, this.links.map((l) => ({ ...l })));
  }
}

function convexHull(pts) {
  const p = [...pts].sort((a, b) => a.x - b.x || a.y - b.y);
  if (p.length < 3) return p;
  const cr = (o, a, b) => (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x);
  const half = (arr) => { const h = []; for (const q of arr) { while (h.length > 1 && cr(h[h.length - 2], h[h.length - 1], q) <= 0) h.pop(); h.push(q); } h.pop(); return h; };
  return [...half(p), ...half(p.reverse())];
}

/** Stufenrechnung für die Montagehalle: Geschwindigkeitsvorrat, Schubverhältnis, Brenndauer. */
export function analyze(vessel, g = 9.81) {
  const v = vessel.clone(), out = [];
  for (let guard = 0; guard < 24; guard++) {
    // Läuft schon etwas (im Flug), zählt das als erste Stufe
    const running = guard === 0 && v.live.some((p) => p.on && p.d.eng && v.hasFuel(p));
    const pl = v.plan();
    if (!running && (!pl || pl.type === 'schirme')) break;
    if (!running) v.stage(pl);
    let dv = 0, dvs = 0, time = 0;
    const m0 = v.mass, F0 = v.thrust(1, 1).F, Fv = v.thrust(1, 0).F, eng = v.live.filter((p) => p.on && p.d.eng && v.hasFuel(p)).map((p) => ({ id: p.d.id, x: p.x, y: p.y }));
    for (let k = 0; k < 40; k++) {
      let F = 0, Fs = 0, fl = 0, t = Infinity;
      const need = new Map();
      for (const e of v.live) if (e.on && v.hasFuel(e)) {
        const q = e.d.eng, mf = q.fv / (q.iv * G0);
        F += q.fv; Fs += q.fs; fl += mf;
        if (q.solid) t = Math.min(t, e.fuel / mf); else need.set(e.seg, (need.get(e.seg) ?? 0) + mf);
      }
      if (!fl) break;
      for (const [s, mf] of need) t = Math.min(t, v.segs[s].tanks.reduce((a, b) => a + b.fuel, 0) / mf);
      const a = v.mass;
      v.burn(t, 1, 0);
      for (const p of v.live) if (p.fuel < 0.02) p.fuel = 0;
      v.massProps();
      const lnm = Math.log(a / v.mass);
      dv += F / fl * lnm; dvs += Fs / fl * lnm; time += t;
      if (v.segs.some((s) => s.leaf && s.depth > 0 && s.engines.some((e) => e.on) && v.spent(s))) break;
    }
    if (dv > 0) out.push({ dv, dvs, time, m0, m1: v.mass, twr0: F0 / (m0 * g), twrV: Fv / (m0 * g), eng });
  }
  return { stages: out, dv: out.reduce((s, x) => s + x.dv, 0), end: v };
}

export const designCost = (rows) => rows.reduce((s, r) => s + (PARTS[r[0]]?.cost ?? 0), 0);
export const partsValue = (parts) => parts.reduce((s, p) => s + (p.dead ? 0 : p.d.cost), 0);
