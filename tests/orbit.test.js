import test from 'node:test';
import assert from 'node:assert/strict';
import { Orbit, lambert, predict, coast, nextEvent } from '../js/sim/orbit.js';
import { BODIES, bodyRel } from '../js/data/bodies.js';
import { rng } from '../js/core/util.js';

const E = BODIES.erde;
const near = (a, b, tol, msg) => assert.ok(Math.abs(a - b) <= tol, `${msg ?? ''} ${a} statt ${b}`);

test('Kepler-Bahn liefert den Ausgangszustand und stimmt mit numerischer Integration überein', () => {
  const rand = rng(7);
  for (let k = 0; k < 60; k++) {
    const r = E.R * (1.2 + rand() * 3), v = Math.sqrt(E.mu / r) * (0.3 + rand() * 1.6), a = rand() * 6.28, th = rand() * 6.28;
    let s = { x: r * Math.cos(th), y: r * Math.sin(th), vx: v * Math.cos(a), vy: v * Math.sin(a) };
    const o = new Orbit(E.mu, s.x, s.y, s.vx, s.vy, 100);
    const b = o.at(100);
    near(b.x, s.x, 1e-2); near(b.y, s.y, 1e-2); near(b.vx, s.vx, 1e-5); near(b.vy, s.vy, 1e-5);
    if (o.rp < E.R * 0.4) continue;
    // Leapfrog zum Vergleich
    const dt = 0.05, n = 4000;
    const acc = (x, y) => { const q = -E.mu / Math.hypot(x, y) ** 3; return [q * x, q * y]; };
    let [ax, ay] = acc(s.x, s.y); s = { ...s };
    for (let i = 0; i < n; i++) {
      s.vx += ax * dt / 2; s.vy += ay * dt / 2; s.x += s.vx * dt; s.y += s.vy * dt;
      [ax, ay] = acc(s.x, s.y); s.vx += ax * dt / 2; s.vy += ay * dt / 2;
    }
    const c = o.at(100 + n * dt);
    near(c.x, s.x, 5, `e=${o.e}`); near(c.y, s.y, 5, `e=${o.e}`);
  }
});

test('Senkrechter Wurf ohne Seitwärtsbewegung bleibt numerisch stabil', () => {
  const o = new Orbit(E.mu, 0, -E.R - 1000, 0, -400, 0);
  const s = o.at(5);
  near(s.x, 0, 1); near(-s.y - E.R, 1000 + 2000 - 0.5 * 9.75 * 25, 5);
});

test('Lambert trifft das Ziel, auch bei genau 180 Grad', () => {
  for (const ang of [0.6, 1.8, Math.PI, 3.6, 5]) for (const f of [0.6, 1, 1.7]) {
    const p1 = { x: 4e5, y: 0 }, p2 = { x: 9e5 * Math.cos(ang), y: 9e5 * Math.sin(ang) }, tof = 2500 * f;
    const l = lambert(E.mu, p1, p2, tof, 1);
    const s = new Orbit(E.mu, p1.x, p1.y, l.v1x, l.v1y, 0).at(tof);
    near(s.x, p2.x, 2, `Winkel ${ang}`); near(s.y, p2.y, 2, `Winkel ${ang}`);
  }
});

test('Vorhersage erkennt den Mond und den Rückweg in die Erdsphäre', () => {
  const M = BODIES.mond, r1 = E.R + 45e3, a = (r1 + M.a) / 2, tof = Math.PI * Math.sqrt(a ** 3 / E.mu);
  const m = bodyRel(M, tof), th = Math.atan2(m.y, m.x) + Math.PI - 0.02;
  const v = Math.sqrt(E.mu * (2 / r1 - 1 / a));
  const s = { x: r1 * Math.cos(th), y: r1 * Math.sin(th), vx: -v * Math.sin(th), vy: v * Math.cos(th) };
  const p = predict(E, s, 0, { patches: 4 });
  assert.equal(p[0].end, 'ein'); assert.equal(p[0].next, M);
  assert.equal(p[1].body, M);
  // Energieerhaltung beim Übergang: Position beim Eintritt genau auf dem Rand
  const q = p[1].orb.at(p[1].t0);
  near(Math.hypot(q.x, q.y), M.soi, 50);
});

test('Freiflug bis zum Zeitpunkt ist unabhängig von der Schrittweite', () => {
  const r = E.R + 60e3, v = Math.sqrt(E.mu / r) * 1.1;
  const s0 = { x: r, y: 0, vx: 0, vy: v };
  const one = coast(E, s0, 0, 50000);
  let s = { ...s0, body: E }, t = 0;
  for (let i = 0; i < 500; i++) { s = coast(s.body, s, t, t + 100); t += 100; }
  near(s.x, one.x, 5); near(s.y, one.y, 5);
});

test('Bahn unterhalb der Atmosphäre meldet Bodenkontakt', () => {
  const r = E.R + 60e3, v = Math.sqrt(E.mu / r) * 0.9;
  const o = new Orbit(E.mu, r, 0, 0, v, 0);
  const ev = nextEvent(E, o, 0);
  assert.equal(ev.type, 'boden');
  const q = o.at(ev.t);
  near(Math.hypot(q.x, q.y), E.R + E.safeAlt, 1);
});
