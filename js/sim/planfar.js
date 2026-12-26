// Fernreisen: Flucht von einem Mond aus dem System seines Planeten, freie Transfers auf der Sonnenbahn.
import { Orbit, predict, lambert } from './orbit.js';
import { bodyRel } from '../data/bodies.js';
import { refine, toNode, nodeDv } from './planner.js';
import { clamp, wrapTau, TAU } from '../core/util.js';

const { sqrt, hypot, atan2, acos, cos, sin, PI, abs, max } = Math;

/**
 * Einschuss aus der Umlaufbahn um einen Mond, der das Planetensystem in Richtung des Ziels verlässt.
 * Nutzt den Schwung des Mondes: Zündung, wenn dessen Flugrichtung passt.
 */
export function planMoonEscape(moon, orb, ut, target) {
  const P = moon.par, S = P.par, A = {}, B = {};
  // Wunsch: Restgeschwindigkeit gegenüber dem Planeten für einen Hohmann-Transfer
  const rP = P.a, rT = target.a, aT = (rP + rT) / 2;
  const dvS = sqrt(S.mu * (2 / rP - 1 / aT)) - P.vOrb, vi = max(abs(dvS), 60), sg = dvS < 0 ? -1 : 1;
  const vNeed = sqrt(vi * vi + 2 * P.mu / moon.a); // Geschwindigkeit am Ort des Mondes, tangential
  const rel = max(vNeed - moon.vOrb, 20);
  // Asymptote: Fluchtbahn startet tangential am Mondort (Periapsis)
  const e = 1 + moon.a * vi * vi / P.mu, nu = acos(-1 / e);
  let best = null;
  for (let k = 0; k < 24; k++) {
    const t0 = ut + 60 + k / 24 * moon.period;
    const thM = moon.ph + moon.n * t0, vP = P.ph + P.n * t0 + PI / 2, out = thM + nu; // Richtung der Asymptote
    const miss = abs(((out - (vP + (sg < 0 ? PI : 0))) % TAU + TAU + PI) % TAU - PI);
    if (!best || miss < best.miss) best = { miss, t0 };
  }
  const t = best.t0, thV = moon.ph + moon.n * t + PI / 2, psi = thV;
  // Einschuss um den Mond
  let tb = t, s, r;
  for (let k = 0; k < 4; k++) {
    s = orb.at(tb); r = hypot(s.x, s.y);
    const e1 = 1 + r * rel * rel / moon.mu, n1 = acos(-1 / e1), want = psi - orb.dir * n1, cur = atan2(s.y, s.x), rate = orb.h / (r * r);
    let d = wrapTau((want - cur) * orb.dir); if (k && d > PI) d -= TAU;
    tb += d / rate;
  }
  s = orb.at(tb); r = hypot(s.x, s.y);
  const v = sqrt(rel * rel + 2 * moon.mu / r) * orb.dir, tx = -s.y / r, ty = s.x / r;
  bodyRel(P, tb, A); bodyRel(S, tb, B);
  return { node: toNode(s, tx * v - s.vx, ty * v - s.vy, tb) };
}

/** Freier Transfer zu einem Körper, während man selbst um dessen Mutterkörper kreist. Beliebige Ausgangsbahn. */
export function planLambertTo(body, orb, ut, target, rp) {
  const A = {}, B = {}, s0 = orb.at(ut), r0 = hypot(s0.x, s0.y), tH = PI * sqrt(((r0 + target.a) / 2) ** 3 / body.mu);
  let best = null;
  const span = Math.min(1.1 / abs(1 / (orb.a > 0 ? orb.T : 1e12) - 1 / target.period), target.period * 1.3);
  for (let i = 0; i <= 90; i++) {
    const t = ut + 600 + span * i / 90; orb.at(t, A);
    for (let j = 0; j <= 30; j++) {
      const tof = tH * (0.35 + 1.4 * j / 30); bodyRel(target, t + tof, B);
      const l = lambert(body.mu, A, B, tof, 1), d1 = hypot(l.v1x - A.vx, l.v1y - A.vy), va = hypot(l.v2x - B.vx, l.v2y - B.vy);
      const c = d1 + va * 0.12 + (t - ut) / span * 30;
      if (!best || c < best.c) best = { c, t, tof, dv: { x: l.v1x - A.vx, y: l.v1y - A.vy } };
    }
  }
  if (!best) return null;
  return refine(body, orb, best.t, best.dv, target, rp, { iter: 24, maxStep: 80 });
}
/** Kurskorrektur mit vorgegebener Ankunftszeit: Lambert zum Ziel, dann Feinschliff. */
export function planArrive(body, orb, t, target, rp, tArr) {
  const A = orb.at(t), B = {}; let best = null;
  const span = tArr - t;
  for (let i = -12; i <= 12; i++) {
    const tof = span * (1 + i * 0.012); bodyRel(target, t + tof, B);
    for (const dir of [1, -1]) {
      const l = lambert(body.mu, A, B, tof, dir), d = hypot(l.v1x - A.vx, l.v1y - A.vy);
      if (!best || d < best.d) best = { d, dv: { x: l.v1x - A.vx, y: l.v1y - A.vy } };
    }
  }
  return refine(body, orb, t, best.dv, target, rp, { iter: 20, maxStep: 60 });
}
export { predict, Orbit, clamp, cos, sin, nodeDv };
