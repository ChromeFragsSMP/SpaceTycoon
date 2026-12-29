// Flugplanung: Transferfenster, Einschuss, Kurskorrektur. Liefert Manöverknoten { t, pro, rad }.
import { Orbit, predict, lambert } from './orbit.js';
import { bodyRel } from '../data/bodies.js';
import { DAY, wrapPi, wrapTau, clamp } from '../core/util.js';

const { sqrt, hypot, atan2, acos, abs, max, min, PI, sign } = Math;

/** Zerlegt eine Geschwindigkeitsänderung in "in Flugrichtung" und "nach außen". */
export function toNode(s, dvx, dvy, t) {
  const v = hypot(s.vx, s.vy), px = s.vx / v, py = s.vy / v;
  let rx = -py, ry = px; if (rx * s.x + ry * s.y < 0) { rx = -rx; ry = -ry; }
  return { t, pro: dvx * px + dvy * py, rad: dvx * rx + dvy * ry };
}
export function fromNode(s, n) {
  const v = hypot(s.vx, s.vy), px = s.vx / v, py = s.vy / v;
  let rx = -py, ry = px; if (rx * s.x + ry * s.y < 0) { rx = -rx; ry = -ry; }
  return { t: n.t, dvx: n.pro * px + n.rad * rx, dvy: n.pro * py + n.rad * ry };
}
export const nodeDv = (n) => hypot(n.pro, n.rad);

const captureDv = (b, vinf, rp) => sqrt(vinf * vinf + 2 * b.mu / rp) - sqrt(b.mu / rp);

/** Kreisbahn an Apoapsis oder Periapsis. */
export function planCirc(body, orb, ut, at = 'ap') {
  const t = at === 'ap' ? orb.nextAp(ut) : orb.nextPe(ut);
  if (t === null) return null;
  const s = orb.at(t), r = hypot(s.x, s.y), v = hypot(s.vx, s.vy);
  return { t, pro: sqrt(body.mu / r) - v, rad: 0 };
}

/** Ändert an einem Bahnpunkt den gegenüberliegenden Radius. */
export function planRadius(body, orb, t, rOther) {
  const s = orb.at(t), r = hypot(s.x, s.y), h = (s.x * s.vy - s.y * s.vx) / r;
  const v = sqrt(2 * body.mu * rOther / (r * (r + rOther))) * sign(h);
  const tx = -s.y / r, ty = s.x / r;
  return toNode(s, tx * v - s.vx, ty * v - s.vy, t);
}

/** Wie nah kommt die Bahn dem Ziel? b ist der vorzeichenbehaftete Stoßparameter, fast linear in der Geschwindigkeit. */
export function aim(body, s, t, target, node = null, tMax = Infinity) {
  const list = predict(body, s, t, { patches: 5, node, tMax });
  for (const p of list) if (p.body === target) {
    const o = p.orb, v2 = o.mu / -o.a, vi = v2 > 1 ? sqrt(v2) : 0;
    return { enc: true, t: p.t0, rp: o.rp, dir: o.dir, vinf: vi, b: vi ? o.dir * o.h / vi : o.dir * o.rp, patch: p, list };
  }
  let best = null;
  for (const p of list) if (p.body === target.par) {
    const o = p.orb, t1 = min(p.t1, p.t0 + (o.a > 0 ? o.T : 3e8), tMax);
    const A = {}, B = {}, dist = (x) => { o.at(x, A); bodyRel(target, x, B); return hypot(A.x - B.x, A.y - B.y); };
    const n = 160; let bt = p.t0, bd = Infinity;
    for (let i = 0; i <= n; i++) { const x = p.t0 + (t1 - p.t0) * i / n, d = dist(x); if (d < bd) { bd = d; bt = x; } }
    let lo = max(p.t0, bt - (t1 - p.t0) / n), hi = min(t1, bt + (t1 - p.t0) / n);
    for (let i = 0; i < 40; i++) { const m1 = lo + (hi - lo) * 0.382, m2 = lo + (hi - lo) * 0.618; if (dist(m1) < dist(m2)) hi = m2; else lo = m1; }
    bt = (lo + hi) / 2; bd = dist(bt);
    const cr = (A.x - B.x) * (A.vy - B.vy) - (A.y - B.y) * (A.vx - B.vx), vr = hypot(A.vx - B.vx, A.vy - B.vy);
    if (!best || bd < abs(best.b)) best = { enc: false, t: bt, rp: bd, dir: sign(cr) || 1, vinf: vr, b: bd * (sign(cr) || 1), list };
  }
  return best;
}

const bFor = (target, rp, vinf) => sqrt(rp * rp + (vinf > 1 ? 2 * rp * target.mu / (vinf * vinf) : 0));

/**
 * Verfeinert eine Geschwindigkeitsänderung (Vektor zum Zeitpunkt tn), bis das Ziel mit Periapsis rp getroffen wird.
 * Schrittweise kleinste nötige Änderung (Newton mit numerischem Gradienten).
 */
export function refine(body, orb, tn, dv, target, rp, { side = 0, iter = 16, maxStep = 60 } = {}) {
  const s = orb.at(tn);
  const at = (x, y) => aim(body, { x: s.x, y: s.y, vx: s.vx + x, vy: s.vy + y }, tn, target);
  let x = dv.x, y = dv.y, a = at(x, y), best = null;
  if (!a) return null;
  for (let i = 0; i < iter; i++) {
    const sd = side || (a.enc ? a.dir : sign(a.b) || 1), want = sd * bFor(target, rp, a.vinf), err = want - a.b;
    const q = a.enc ? abs(a.rp - rp) / rp + (sd !== a.dir ? 5 : 0) : 10 + abs(a.b) / target.soi;
    if (!best || q < best.q) best = { q, x, y, a };
    if (a.enc && a.dir === sd && abs(a.rp - rp) < rp * 0.004) break;
    const e = clamp(abs(err) / 4e6, 0.02, 0.6), ax = at(x + e, y), ay = at(x, y + e);
    if (!ax || !ay) break;
    const gx = (ax.b - a.b) / e, gy = (ay.b - a.b) / e, g2 = gx * gx + gy * gy;
    if (!(g2 > 0)) break;
    let k = err / g2; const len = abs(k) * sqrt(g2); if (len > maxStep) k *= maxStep / len;
    // Dämpfung: Schritt halbieren, bis es besser wird
    let ok = false;
    for (let j = 0; j < 6; j++) {
      const n = at(x + gx * k, y + gy * k);
      if (n && abs((side || (n.enc ? n.dir : sign(n.b) || 1)) * bFor(target, rp, n.vinf) - n.b) < abs(err) * 0.98) { x += gx * k; y += gy * k; a = n; ok = true; break; }
      k *= 0.45;
    }
    if (!ok) break;
  }
  if (!best) return null;
  return { x: best.x, y: best.y, q: best.q, aim: best.a, node: toNode(s, best.x, best.y, tn) };
}

function search2(f, a, b, na, nb, tries = 60) {
  let best = { c: Infinity };
  for (let i = 0; i <= na; i++) for (let j = 0; j <= nb; j++) {
    const x = a[0] + (a[1] - a[0]) * i / na, y = b[0] + (b[1] - b[0]) * j / nb, c = f(x, y);
    if (c < best.c) best = { c, x, y };
  }
  if (!Number.isFinite(best.c)) return null;
  let dx = (a[1] - a[0]) / na, dy = (b[1] - b[0]) / nb;
  for (let i = 0; i < tries; i++) {
    let hit = false;
    for (const [ux, uy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const x = clamp(best.x + ux * dx, a[0], a[1]), y = clamp(best.y + uy * dy, b[0], b[1]), c = f(x, y);
      if (c < best.c) { best = { c, x, y }; hit = true; }
    }
    if (!hit) { dx /= 2; dy /= 2; }
  }
  return best;
}

/** Transfer zu einem Trabanten des aktuellen Körpers (Erde → Mond), auch aus dem Anflug heraus (Jupiter → Europa). */
export function planChild(body, orb, ut, child, rp, { lead = 40 } = {}) {
  const A = {}, B = {}, closed = orb.a > 0 && orb.ra < body.soi;
  const cost = (t, tof, span) => {
    orb.at(t, A); bodyRel(child, t + tof, B);
    const l = lambert(body.mu, A, B, tof, 1), d1 = hypot(l.v1x - A.vx, l.v1y - A.vy), vi = hypot(l.v2x - B.vx, l.v2y - B.vy);
    // Bahnen durch die Atmosphäre oder den Boden vermeiden
    const o = new Orbit(body.mu, A.x, A.y, l.v1x, l.v1y, t);
    const x = o.rp < body.R + body.safeAlt ? o.nextAt(body.R + body.safeAlt, t, false) : null;
    return d1 + captureDv(child, vi, rp) + (x !== null && x < t + tof ? 1e5 : 0) + (t - ut) / span * 3;
  };
  let b;
  if (closed) {
    const T = orb.T, syn = 1 / abs(1 / T - 1 / child.period);
    const W = min(max(syn, T) * 1.05, 6 * child.period, max(T * 40, child.period * 1.2));
    const tH = PI * sqrt(((orb.a + child.a) / 2) ** 3 / body.mu);
    b = search2((t, f) => cost(t, f, W), [ut + lead, ut + lead + W], [tH * 0.45, tH * 1.7], T < child.period / 3 ? 64 : 40, 18);
  } else {
    // Im Anflug: Ankunftszeit fein abtasten, denn der Mond muss dann gerade dort sein
    const tp = orb.nextPe(ut) ?? orb.nextAt(child.a, ut, true); if (!tp) return null;
    const left = tp - ut, n = clamp(Math.ceil(left * 0.7 / child.period * 14), 40, 420);
    b = search2((t, ta) => (ta - t < left * 0.05 ? 1e9 : cost(t, ta - t, left)), [ut + lead, ut + lead + left * 0.35], [ut + left * 0.72, ut + left * 1.42], 4, n);
    if (b && Number.isFinite(b.c)) b.y -= b.x;
  }
  if (!b || b.c > 5e4) return null;
  orb.at(b.x, A); bodyRel(child, b.x + b.y, B);
  const l = lambert(body.mu, A, B, b.y, 1);
  return refine(body, orb, b.x, { x: l.v1x - A.vx, y: l.v1y - A.vy }, child, rp);
}

/** Einschuss auf eine Fluchtbahn mit vorgegebener Restgeschwindigkeit (Vektor im System des Mutterkörpers). */
function eject(body, orb, tWish, vx, vy) {
  const vi = hypot(vx, vy), psi = atan2(vy, vx);
  let t = tWish, s, r;
  for (let k = 0; k < 4; k++) { // Radius am Zündpunkt hängt bei elliptischen Bahnen vom Zeitpunkt ab
    s = orb.at(t); r = hypot(s.x, s.y);
    const e = 1 + r * vi * vi / body.mu, nu = acos(-1 / e), want = psi - orb.dir * nu, cur = atan2(s.y, s.x);
    const rate = orb.h / (r * r);
    let d = k ? wrapPi((want - cur) * orb.dir) : wrapTau((want - cur) * orb.dir);
    t += d / rate;
  }
  s = orb.at(t); r = hypot(s.x, s.y);
  const v = sqrt(vi * vi + 2 * body.mu / r) * orb.dir, tx = -s.y / r, ty = s.x / r;
  return { t, x: tx * v - s.vx, y: ty * v - s.vy };
}

/** Transfer zu einem Nachbarn im selben System (Erde → Mars, Io → Europa). Sucht das nächste günstige Startfenster. */
export function planSibling(body, orb, ut, target, rp, { aero = false } = {}) {
  const P = body.par, r0 = orb.a, syn = 1 / abs(1 / body.period - 1 / target.period);
  const tH = PI * sqrt(((body.a + target.a) / 2) ** 3 / P.mu), A = {}, B = {}, v0 = sqrt(body.mu / r0);
  const span = min(syn * 1.05, 4 * max(body.period, target.period));
  // aero: Zur Erde bremst die Luft. Zu schnell darf die Ankunft trotzdem nicht sein, sonst verglüht die Kapsel.
  const cost = (t, tof) => {
    bodyRel(body, t, A); bodyRel(target, t + tof, B);
    const l = lambert(P.mu, A, B, tof, 1);
    const vi = hypot(l.v1x - A.vx, l.v1y - A.vy), va = hypot(l.v2x - B.vx, l.v2y - B.vy);
    return sqrt(vi * vi + 2 * body.mu / r0) - v0 + (aero ? 0.15 : 1) * captureDv(target, va, rp) + (aero ? max(0, va - 4200) * 1.5 : 0) + (t - ut) / span * 45;
  };
  const b = search2(cost, [ut + orb.T * 0.5, ut + orb.T * 0.5 + span], [tH * 0.5, tH * 1.6], 110, 24);
  if (!b) return null;
  // Der Weg aus der Einflusssphäre dauert; Fenster entsprechend vorziehen
  bodyRel(body, b.x, A); bodyRel(target, b.x + b.y, B);
  const l = lambert(P.mu, A, B, b.y, 1), vx = l.v1x - A.vx, vy = l.v1y - A.vy, vi = hypot(vx, vy);
  const tEsc = body.soi / max(vi, 50) * 0.5;
  let best = null;
  // Eigene Monde sollen nicht im Weg stehen: notfalls ein paar Stunden später starten
  for (let k = 0; k < 9; k++) {
    const e = eject(body, orb, max(ut + 30, b.x - tEsc) + k * 0.2 * DAY, vx, vy);
    const r = refineEject(body, orb, e, target, rp, b.x + b.y * 1.35);
    if (!r) continue;
    const clean = !r.aim?.list?.some((p) => p.body.par === body);
    if (clean && r.q < 1 && !r.late) return r;
    if (!best || r.c < best.c) best = r;
  }
  return best;
}

/** tMax: Treffer danach gehören zu einem späteren Umlauf um die Sonne und dauern Jahre zu lange. */
function refineEject(body, orb, e, target, rp, tMax) {
  let best = null;
  // Mehrere Zündzeitpunkte um den Idealwert, dann jeweils Feinschliff
  for (const f of [0, -0.015, 0.015, -0.035, 0.035, -0.06, 0.06]) {
    const t = e.t + f * orb.T, s = orb.at(t), r = hypot(s.x, s.y), s1 = orb.at(e.t);
    const v = hypot(s1.vx + e.x, s1.vy + e.y) * orb.dir, dv = { x: -s.y / r * v - s.vx, y: s.x / r * v - s.vy };
    const res = refine(body, orb, t, dv, target, rp, { iter: 14, side: target.gas ? 1 : 0 });
    if (res) { const late = !(res.aim?.t < tMax), c = res.q + nodeDv(res.node) / 400 + (late ? 5 : 0); if (!best || c < best.c) best = { ...res, c, late }; }
    if (best && best.q < 0.02 && !best.late && f !== 0) break;
  }
  return best;
}

/** Rückweg vom Trabanten zum Mutterkörper mit Periapsis rp (Mond → Erde). */
export function planParent(body, orb, ut, rp) {
  const P = body.par, vA = sqrt(2 * P.mu * rp / (body.a * (body.a + rp))), vi = max(body.vOrb - vA, 5);
  const s = {}; let best = null;
  const t0 = ut + max(30, orb.T * 0.05);
  for (let k = 0; k < 3; k++) {
    const tx = t0 + k * orb.T * 0.33 + body.soi / vi * 0.6;
    bodyRel(body, tx, s);
    const e = eject(body, orb, t0 + k * orb.T * 0.33, -s.vx / body.vOrb * vi, -s.vy / body.vOrb * vi);
    const r = refinePe(body, orb, e, P, rp);
    if (r && (!best || r.q * 200 + nodeDv(r.node) < best.q * 200 + nodeDv(best.node))) best = r;
  }
  return best;
}

/** Periapsis am Mutterkörper einstellen. */
function refinePe(body, orb, e, P, rp) {
  const s = orb.at(e.t);
  const at = (x, y) => {
    const l = predict(body, { x: s.x, y: s.y, vx: s.vx + x, vy: s.vy + y }, e.t, { patches: 2 }), p = l.find((q) => q.body === P);
    return p ? { h: p.orb.dir * sqrt(p.orb.rp), p } : null;
  };
  let x = e.x, y = e.y, a = at(x, y), g = 0;
  while (!a && g++ < 12) { x *= 1.04; y *= 1.04; a = at(x, y); }
  if (!a) return null;
  const want = sqrt(rp);
  for (let i = 0; i < 20; i++) {
    const err = want - a.h; if (abs(err) < want * 0.0008) break;
    const d = 0.05, ax = at(x + d, y), ay = at(x, y + d); if (!ax || !ay) break;
    const gx = (ax.h - a.h) / d, gy = (ay.h - a.h) / d, g2 = gx * gx + gy * gy; if (!(g2 > 0)) break;
    let k = err / g2; const len = abs(k) * sqrt(g2); if (len > 25) k *= 25 / len;
    let ok = false;
    for (let j = 0; j < 6; j++) { const n = at(x + gx * k, y + gy * k); if (n && abs(want - n.h) < abs(err)) { x += gx * k; y += gy * k; a = n; ok = true; break; } k *= 0.5; }
    if (!ok) break;
  }
  return { x, y, q: abs(a.p.orb.rp - rp) / rp, node: toNode(s, x, y, e.t), patch: a.p };
}

/** Kleine Korrektur unterwegs. */
export function planCorrection(body, orb, t, target, rp) {
  if (target === body) { // Periapsis am aktuellen Körper
    const s = orb.at(t), f = (x, y) => new Orbit(body.mu, s.x, s.y, s.vx + x, s.vy + y, t);
    let x = 0, y = 0, o = f(0, 0);
    const sgn = o.dir, want = sgn * sqrt(rp);
    for (let i = 0; i < 25; i++) {
      const c = o.dir * sqrt(o.rp), err = want - c; if (abs(err) < sqrt(rp) * 5e-4) break;
      const d = 0.02, ox = f(x + d, y), oy = f(x, y + d), gx = (ox.dir * sqrt(ox.rp) - c) / d, gy = (oy.dir * sqrt(oy.rp) - c) / d, g2 = gx * gx + gy * gy;
      let k = err / g2; const len = abs(k) * sqrt(g2); if (len > 30) k *= 30 / len;
      x += gx * k; y += gy * k; o = f(x, y);
    }
    return { x, y, q: abs(o.rp - rp) / rp, node: toNode(s, x, y, t) };
  }
  return refine(body, orb, t, { x: 0, y: 0 }, target, rp, { iter: 20, maxStep: 40 });
}

