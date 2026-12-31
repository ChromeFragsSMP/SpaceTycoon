// Bahnmechanik in der Ebene: Kepler-Bahnen, Wechsel der Einflusssphären, Bahnvorhersage, Lambert-Problem.
import { TAU } from '../core/util.js';
import { bodyRel } from '../data/bodies.js';

const { sqrt, sin, cos, abs, hypot, atan2, sinh, cosh, asinh, acosh, acos, asin, floor, min, max } = Math;

export class Orbit {
  /** Bahn aus Ort und Geschwindigkeit zum Zeitpunkt t. */
  constructor(mu, x, y, vx, vy, t) {
    this.mu = mu;
    const r = hypot(x, y), v2 = vx * vx + vy * vy, rv = x * vx + y * vy, h = x * vy - y * vx;
    this.dir = h < 0 ? -1 : 1; // 1 = in Richtung der Planeten
    this.h = abs(h);
    let a = -mu / (v2 - 2 * mu / r);
    const lim = 1e6 * r;
    if (!Number.isFinite(a)) a = -lim;
    if (abs(a) > lim) a = a > 0 ? lim : -lim;
    const ex = ((v2 - mu / r) * x - rv * vx) / mu, ey = ((v2 - mu / r) * y - rv * vy) / mu;
    let e = hypot(ex, ey);
    this.a = a;
    if (a > 0) {
      e = min(e, 1 - 1e-12);
      if (e < 1e-9) { e = 0; this.w = atan2(y, x); } else this.w = atan2(ey, ex);
      this.n = sqrt(mu / (a * a * a));
      this.T = TAU / this.n;
      const es = rv / sqrt(mu * a), ec = 1 - r / a;
      const E = e ? atan2(es, ec) : 0;
      this.tp = t - (E - es) / this.n;
      this.b = a * sqrt(1 - e * e);
      this.ra = a * (1 + e);
    } else {
      e = max(e, 1 + 1e-12);
      this.w = atan2(ey, ex);
      const A = -a;
      this.n = sqrt(mu / (A * A * A));
      this.T = Infinity;
      const es = rv / sqrt(mu * A), H = asinh(es / e);
      this.tp = t - (es - H) / this.n;
      this.b = A * sqrt(e * e - 1);
      this.ra = Infinity;
    }
    this.e = e;
    this.rp = a * (1 - e);
    this.cw = cos(this.w); this.sw = sin(this.w);
  }

  /** Zustand zum Zeitpunkt t. */
  at(t, out = {}) {
    const { a, e, n, b, cw, sw, dir } = this;
    let px, py, vx, vy;
    if (a > 0) {
      let dt = t - this.tp;
      dt -= Math.round(dt / this.T) * this.T;
      const E = solveE(n * dt, e), s = sin(E), c = cos(E), r = a * (1 - e * c), k = n * a / r;
      px = a * (c - e); py = b * s; vx = -k * a * s; vy = k * b * c;
    } else {
      const A = -a, H = solveH(n * (t - this.tp), e), s = sinh(H), c = cosh(H), r = A * (e * c - 1), k = n * A / r;
      px = A * (e - c); py = b * s; vx = -k * A * s; vy = k * b * c;
    }
    py *= dir; vy *= dir;
    out.x = px * cw - py * sw; out.y = px * sw + py * cw;
    out.vx = vx * cw - vy * sw; out.vy = vx * sw + vy * cw;
    return out;
  }

  /** Zeit zwischen Periapsis und Radius r (positiv), NaN wenn nie erreicht. */
  dtRadius(r) {
    const { a, e, n } = this;
    if (a > 0) {
      const c = (1 - r / a) / e;
      if (!(c >= -1 && c <= 1)) return NaN;
      const E = acos(c);
      return (E - e * sin(E)) / n;
    }
    const c = (1 + r / -a) / e;
    if (!(c >= 1)) return NaN;
    const H = acosh(c);
    return (e * sinh(H) - H) / n;
  }

  /** Nächster Zeitpunkt ab t, an dem Radius r auf- (out) oder absteigend gekreuzt wird; null wenn nie. */
  nextAt(r, t, out) {
    const d = this.dtRadius(r);
    if (Number.isNaN(d)) return null;
    let x = this.tp + (out ? d : -d);
    if (this.a > 0) { x += Math.ceil((t - x) / this.T) * this.T; if (x < t) x += this.T; return x; }
    return x >= t ? x : null;
  }

  nextPe(t) {
    if (this.a > 0) { let x = this.tp + Math.ceil((t - this.tp) / this.T) * this.T; if (x < t) x += this.T; return x; }
    return this.tp >= t ? this.tp : null;
  }
  nextAp(t) {
    if (!(this.a > 0)) return null;
    const h = this.tp + this.T / 2;
    return h + Math.ceil((t - h) / this.T) * this.T;
  }

  /** Punkt der Bahn bei wahrer Anomalie nu (für die Karte). */
  point(nu, out = {}) {
    const p = this.a * (1 - this.e * this.e), r = p / (1 + this.e * cos(nu)), th = this.w + this.dir * nu;
    out.x = r * cos(th); out.y = r * sin(th); out.r = r;
    return out;
  }
  nuAtRadius(r) {
    const p = this.a * (1 - this.e * this.e);
    return acos(min(1, max(-1, (p / r - 1) / this.e)));
  }
  /** Winkel im Raum, unter dem die Periapsis liegt. */
  get peAngle() { return this.w; }
}

function solveE(M, e) {
  if (e === 0) return M;
  let E = M + (M < 0 ? -0.85 : 0.85) * e;
  if (abs(M) < 0.1 && e > 0.9) E = M < 0 ? -Math.cbrt(6 * -M) : Math.cbrt(6 * M);
  for (let i = 0; i < 24; i++) {
    const s = e * sin(E), c = e * cos(E), f = E - s - M, f1 = 1 - c;
    let d = -f / f1;
    d = -f / (f1 + 0.5 * d * s);
    if (!Number.isFinite(d)) d = 0.1;
    d = d > 1 ? 1 : d < -1 ? -1 : d;
    E += d;
    if (abs(d) < 1e-13) break;
  }
  return E;
}

function solveH(M, e) {
  if (M === 0) return 0;
  const sg = M < 0 ? -1 : 1; M = abs(M);
  let H = asinh(M / e);
  if (M < 0.3 && e < 1.3) H = max(H, min(Math.cbrt(6 * M / e), M / (e - 1 + 1e-9)));
  for (let i = 0; i < 40; i++) {
    const f = e * sinh(H) - H - M, d = f / (e * cosh(H) - 1);
    H -= d > 2 ? 2 : d < -2 ? -2 : d;
    if (abs(d) < 1e-13 * (1 + H)) break;
  }
  return sg * H;
}

// ---------- Wechsel der Einflusssphäre ----------
const S1 = {}, S2 = {};

/** Wann dringt die Bahn in die Einflusssphäre des Trabanten c ein? */
function encounter(body, orb, c, t0, t1) {
  const lo = c.a - c.soi, hi = c.a + c.soi;
  if (orb.ra < lo || orb.rp > hi) return null;
  const vmax = sqrt(max(0, 2 * (body.mu / max(orb.rp, lo) - body.mu / (2 * orb.a)))) + c.vOrb;
  const dLo = orb.rp >= lo ? 0 : orb.dtRadius(lo);
  let dHi = orb.ra <= hi ? orb.T / 2 : orb.dtRadius(hi);
  if (Number.isNaN(dHi)) dHi = orb.T / 2;
  const legs = [];
  if (orb.a > 0) {
    const whole = dLo === 0 && dHi === orb.T / 2;
    let k = floor((t0 - orb.tp) / orb.T) - 1;
    const kEnd = min(k + 60, Number.isFinite(t1) ? floor((t1 - orb.tp) / orb.T) + 1 : k + 60);
    if (whole) legs.push([t0, min(t1, t0 + 12 * orb.T)]);
    else for (; k <= kEnd; k++) {
      const p = orb.tp + k * orb.T;
      if (dLo === 0) legs.push([p - dHi, p + dHi]);
      else if (dHi === orb.T / 2) legs.push([p + dLo, p + orb.T - dLo]);
      else legs.push([p - dHi, p - dLo], [p + dLo, p + dHi]);
    }
  } else if (dLo === 0) legs.push([orb.tp - dHi, orb.tp + dHi]);
  else legs.push([orb.tp - dHi, orb.tp - dLo], [orb.tp + dLo, orb.tp + dHi]);

  const dist = (t) => { orb.at(t, S1); bodyRel(c, t, S2); return hypot(S1.x - S2.x, S1.y - S2.y) - c.soi; };
  const dMin = c.soi * 0.004 / vmax;
  for (const [la, lb] of legs) {
    let a = max(la, t0); const b = min(lb, t1);
    if (a >= b) continue;
    let f = dist(a);
    if (f <= c.soi * 1e-6) {
      // Schon drin oder genau am Rand: nur zählen, wenn es hineingeht
      const f2 = dist(a + dMin * 0.5);
      if (f2 < f) return a;
      while (f <= c.soi * 1e-6 && a < b) { a += dMin; f = dist(a); }
    }
    for (let i = 0; i < 6000 && a < b; i++) {
      const nx = min(b, a + max(f / vmax, dMin)), g = dist(nx);
      if (g <= 0) {
        let p = a, q = nx;
        for (let j = 0; j < 60 && q - p > 1e-4; j++) { const m = (p + q) / 2; if (dist(m) > 0) p = m; else q = m; }
        return q;
      }
      if (nx >= b) break;
      a = nx; f = g;
    }
  }
  return null;
}

/**
 * Nächstes Ereignis auf einer antriebslosen Bahn.
 * type: 'boden' (Atmosphäre oder Geländenähe), 'aus' (verlässt die Einflusssphäre), 'ein' (betritt die von body), 'nix'
 */
export function nextEvent(body, orb, t0, tMax = Infinity) {
  let best = { type: 'nix', t: tMax };
  orb.at(t0, S1);
  const r0 = hypot(S1.x, S1.y), out = S1.x * S1.vx + S1.y * S1.vy > 0;
  if (body.par) {
    if (r0 >= body.soi * (1 - 1e-9) && out) return { type: 'aus', t: t0 };
    if (orb.ra > body.soi) { const t = orb.nextAt(body.soi, t0, true); if (t !== null && t < best.t) best = { type: 'aus', t }; }
  }
  const fl = body.R + body.safeAlt;
  if (orb.rp < fl) {
    if (r0 <= fl * (1 + 1e-12) && !out) return { type: 'boden', t: t0 };
    const t = orb.nextAt(fl, t0, false);
    if (t !== null && t < best.t) best = { type: 'boden', t };
  }
  let reach = false;
  for (const c of body.children) {
    if (orb.ra < c.a - c.soi || orb.rp > c.a + c.soi) continue;
    reach = true;
    const cap = best.t === Infinity ? t0 + (orb.a > 0 ? orb.T * 6 : 40 * c.period) : best.t;
    const t = encounter(body, orb, c, t0, cap);
    if (t !== null && t < best.t) best = { type: 'ein', t, body: c };
  }
  // Begegnungen später als der Suchhorizont: dann erneut prüfen
  if (best.t === Infinity && reach) best = { type: 'nix', t: t0 + (orb.a > 0 ? orb.T * 6 : 1e7) };
  return best;
}

/** Rechnet einen Zustand beim Wechsel der Einflusssphäre um. */
export function crossSOI(body, ev, s) {
  if (ev.type === 'aus') {
    bodyRel(body, ev.t, S2);
    return { body: body.par, x: s.x + S2.x, y: s.y + S2.y, vx: s.vx + S2.vx, vy: s.vy + S2.vy };
  }
  bodyRel(ev.body, ev.t, S2);
  return { body: ev.body, x: s.x - S2.x, y: s.y - S2.y, vx: s.vx - S2.vx, vy: s.vy - S2.vy };
}

/**
 * Verkettete Kepler-Bahnen ab einem Zustand.
 * node: optionales Manöver { t, dvx, dvy }.
 */
export function predict(body, s, t0, { patches = 4, node = null, tMax = Infinity } = {}) {
  const list = [];
  let cur = { x: s.x, y: s.y, vx: s.vx, vy: s.vy }, t = t0, nd = node;
  for (let i = 0; i < patches; i++) {
    const orb = new Orbit(body.mu, cur.x, cur.y, cur.vx, cur.vy, t);
    const lim = nd ? nd.t : tMax;
    const ev = nextEvent(body, orb, t, lim);
    if (nd && ev.t >= nd.t) {
      const m = orb.at(nd.t);
      list.push({ body, orb, t0: t, t1: nd.t, end: 'knoten' });
      cur = { x: m.x, y: m.y, vx: m.vx + nd.dvx, vy: m.vy + nd.dvy };
      t = nd.t; nd = null; i--;
      if (list.length > patches + 2) break;
      continue;
    }
    const p = { body, orb, t0: t, t1: ev.t, end: ev.type, next: ev.body };
    list.push(p);
    if (ev.type !== 'aus' && ev.type !== 'ein') break;
    const m = orb.at(ev.t), n = crossSOI(body, ev, m);
    body = n.body; cur = n; t = ev.t;
  }
  return list;
}

/** Lässt einen Zustand antriebslos bis t1 laufen. Hält vor Boden/Atmosphäre an. */
export function coast(body, s, t0, t1) {
  let cur = { body, x: s.x, y: s.y, vx: s.vx, vy: s.vy }, t = t0;
  for (let i = 0; i < 400; i++) {
    const orb = new Orbit(cur.body.mu, cur.x, cur.y, cur.vx, cur.vy, t);
    const ev = nextEvent(cur.body, orb, t, t1);
    const m = orb.at(ev.t);
    if (ev.type === 'boden') return { ...m, body: cur.body, t: ev.t, end: 'boden' };
    if (ev.type === 'nix') { if (ev.t >= t1) return { ...orb.at(t1), body: cur.body, t: t1, end: 'nix' }; cur = { ...m, body: cur.body }; t = ev.t; continue; }
    cur = crossSOI(cur.body, ev, m); t = ev.t;
  }
  return { ...cur, t: t1, end: 'nix' };
}

// ---------- Lambert (nach Izzo, ohne Mehrfachumläufe) ----------
function tofX(x, lam) {
  const y = sqrt(1 - lam * lam * (1 - x * x));
  if (x > 0.6 && x < 1.4) {
    const eta = y - lam * x, z = 0.5 * (1 - lam - x * eta);
    let c = 1, sum = 1;
    for (let j = 0; j < 80; j++) { c *= (3 + j) * (1 + j) / (2.5 + j) * z / (j + 1); sum += c; if (abs(c) < 1e-14) break; }
    return (eta ** 3 * (4 / 3) * sum + 4 * lam * eta) / 2;
  }
  const a = 1 / (1 - x * x);
  if (a > 0) {
    const al = 2 * acos(x); let be = 2 * asin(sqrt(lam * lam / a)); if (lam < 0) be = -be;
    return a * sqrt(a) * ((al - sin(al)) - (be - sin(be))) / 2;
  }
  const al = 2 * acosh(x); let be = 2 * asinh(sqrt(-lam * lam / a)); if (lam < 0) be = -be;
  return -a * sqrt(-a) * ((be - sinh(be)) - (al - sinh(al))) / 2;
}

/** Bahn von p1 nach p2 in der Flugzeit tof. Umlaufsinn dir. Liefert Start- und Endgeschwindigkeit. */
export function lambert(mu, p1, p2, tof, dir = 1) {
  const r1 = hypot(p1.x, p1.y), r2 = hypot(p2.x, p2.y), c = hypot(p2.x - p1.x, p2.y - p1.y), s = (r1 + r2 + c) / 2;
  let th = atan2(p1.x * p2.y - p1.y * p2.x, p1.x * p2.x + p1.y * p2.y) * dir;
  if (th < 0) th += TAU;
  let lam = sqrt(max(0, 1 - c / s)); if (th > Math.PI) lam = -lam;
  const T = sqrt(2 * mu / (s * s * s)) * tof;
  let lo = -0.99999, hi = 1.2;
  while (tofX(hi, lam) > T && hi < 1e6) { lo = hi; hi *= 2; }
  for (let i = 0; i < 50; i++) { const m = (lo + hi) / 2; if (tofX(m, lam) > T) lo = m; else hi = m; }
  const x = (lo + hi) / 2, y = sqrt(1 - lam * lam * (1 - x * x));
  const g = sqrt(mu * s / 2), rho = (r1 - r2) / c, sg = sqrt(max(0, 1 - rho * rho));
  const vr1 = g * ((lam * y - x) - rho * (lam * y + x)) / r1, vr2 = -g * ((lam * y - x) + rho * (lam * y + x)) / r2;
  const vt = g * sg * (y + lam * x), v1 = vt / r1, v2 = vt / r2;
  const u1 = { x: p1.x / r1, y: p1.y / r1 }, u2 = { x: p2.x / r2, y: p2.y / r2 };
  return {
    v1x: vr1 * u1.x - dir * v1 * u1.y, v1y: vr1 * u1.y + dir * v1 * u1.x,
    v2x: vr2 * u2.x - dir * v2 * u2.y, v2y: vr2 * u2.y + dir * v2 * u2.x,
  };
}


/** Sekunden bis zum Boden für ein Schiff c, das schon in Bodennähe rechnet. Dort nennt predict() keine brauchbare Zeit mehr, weil seine Grenze
 *  bereits unterschritten ist. Im freien Fall ohne Luftwiderstand gerechnet, am offenen Schirm mit dem jetzigen Tempo. NaN: Es geht nicht hinunter. */
export function fallTime(c) {
  const r = Math.hypot(c.x, c.y), h = Math.max(0, c.agl ?? c.alt), v = c.vv; if (v < 0 && c.chutes?.some((p) => p.dep > 0)) return h / -v;
  const quer = Math.max(0, c.speed ** 2 - v * v), g = c.body.mu / (r * r) - quer / r; return g > 0.05 ? (v + Math.sqrt(v * v + 2 * g * h)) / g : NaN;
}
