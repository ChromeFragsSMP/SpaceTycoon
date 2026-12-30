// Cockpit: alles, was sich ohne Grafikkarte prüfen lässt.
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync, readdirSync } from 'node:fs';
import { obstacle, autopilotStatus, STATUS, makeState } from '../js/ego/bridge.js';
import { SWAY, canopyTilt, rollGoal, attitude } from '../js/ego/autopilot.js';
import { Mind, NEXT, SEATS } from '../js/ego/crew.js';
import { Pace, lens } from '../js/ego/pace.js';
import { patch } from '../js/ego/starfield.js';
import { Quaternion, Vector3 } from '../js/ego/vendor/three.js';

const RAD = Math.PI / 180, free = { webgl: true, coarse: false, width: 1400, height: 800, walking: false, over: false, crew: 2 };

test('Der Umschalter nennt den Grund, wenn das Cockpit geschlossen bleibt', () => {
  assert.equal(obstacle(free), null);
  for (const x of [{ webgl: false }, { coarse: true, width: 844, height: 390 }, { width: 600 }, { walking: true }, { over: true }, { crew: 0 }]) assert.ok(obstacle({ ...free, ...x }).length > 10, JSON.stringify(x));
  assert.match(obstacle({ ...free, webgl: false }), /WebGL/); assert.match(obstacle({ ...free, coarse: true, width: 390, height: 844 }), /Tablet/);
  // iPad mini, Air und Pro in beiden Lagen, die Höhe um die Leisten von Safari gekürzt
  for (const [width, height] of [[744, 1050], [1133, 650], [820, 1100], [1180, 720], [1024, 1290], [1366, 940]]) assert.equal(obstacle({ ...free, coarse: true, width, height }), null, `${width}`);
});

test('Autopilot meldet STANDBY, ENGAGED und DOCKING', () => {
  assert.equal(autopilotStatus({ auto: false, station: true, sameBody: true }), STATUS.frei); assert.equal(autopilotStatus({ auto: true }), STATUS.auto);
  assert.equal(autopilotStatus({ auto: true, station: true, sameBody: true, landed: false }), STATUS.dock); assert.equal(autopilotStatus({ auto: true, station: true, sameBody: false }), STATUS.auto);
});

test('Die Kanzel schaut am Boden zum Horizont und bleibt immer eine saubere Drehung', () => {
  const q = new Quaternion(), ahead = new Vector3(), up = new Vector3(), th = 0.7, radial = new Vector3(Math.cos(th), Math.sin(th), 0);
  attitude(th, 0, canopyTilt(0, 30000), q); ahead.set(0, 0, -1).applyQuaternion(q); up.set(0, 1, 0).applyQuaternion(q);
  assert.ok(Math.abs(Math.asin(ahead.dot(radial)) / RAD - 5) < 0.01, 'fünf Grad über dem Horizont'); assert.ok(up.dot(radial) > 0.95, 'oben ist oben');
  assert.ok(canopyTilt(1e6, 30000) < canopyTilt(0, 30000));
  for (let i = 0; i < 40; i++) { attitude(i * 0.3, i * 0.2, i * 0.04, q); assert.ok(Math.abs(q.length() - 1) < 1e-6); }
  assert.equal(rollGoal(1.57, 0, 9), 0); assert.equal(rollGoal(-1.57, 0, 9), Math.PI); assert.equal(rollGoal(0.1, 0, 9), 9);
});

test('Kein Schwanken über ein Grad und zwei Zentimeter', () => { assert.ok(SWAY.angle < RAD); assert.ok(SWAY.move < 0.02); });

test('Die Besatzung wechselt ihre Beschäftigung und hält sich bei Schub fest', () => {
  let n = 1; const m = new Mind(() => (n = (n * 16807) % 2147483647) / 2147483647), seen = new Set();
  for (let i = 0; i < 6000; i++) seen.add(m.update(0.1, 0));
  for (const s of ['ruhe', 'tippen', 'schalter', 'fenster', 'spieler']) assert.ok(seen.has(s), s);
  assert.ok(!seen.has('halten')); assert.equal(m.update(0.1, 0.9), 'halten'); for (let i = 0; i < 40; i++) m.update(0.1, 0); assert.notEqual(m.state, 'halten');
  for (const x of Object.values(NEXT)) for (const [to] of x.to) assert.ok(NEXT[to]); assert.equal(SEATS.length, 4);
});

test('Zähe Bilder senken die Stufe, ein Stromsparmodus nicht auf Dauer', () => {
  const run = (cost) => { const p = new Pace(0); let tier = 0, t = 0, low = 0; while (t < 40) { const d = cost[tier]; t += d; tier = p.step(d, tier); low = Math.max(low, tier); } return { tier, low }; };
  assert.deepEqual(run([1 / 60, 1 / 60, 1 / 60, 1 / 60]), { tier: 0, low: 0 }); assert.equal(run([0.05, 0.03, 0.016, 0.01]).tier, 2); assert.equal(run([0.9, 0.7, 0.4, 0.2]).tier, 3);
  assert.deepEqual(run([1 / 30, 1 / 30, 1 / 30, 1 / 30]), { tier: 0, low: 3 }); assert.equal(new Pace(1).step(30, 1), 1, 'Reiter im Hintergrund zählt nicht');
});

test('Kein zweiter Takt: Im Cockpit ruft niemand requestAnimationFrame', () => {
  const dir = new URL('../js/ego/', import.meta.url); for (const f of readdirSync(dir).filter((x) => x.endsWith('.js'))) assert.ok(!/requestAnimationFrame|setAnimationLoop/.test(readFileSync(new URL(f, dir), 'utf8')), f);
});

test('Der Datenvorrat der Brücke ist fest angelegt', () => {
  const s = makeState(); assert.ok(s.route.points.length >= 4); assert.deepEqual(Object.keys(s.route.points[0]).sort(), ['kind', 'name', 't', 'x', 'y']); assert.ok(Array.isArray(s.crew)); assert.equal(s.auto.status, STATUS.frei);
});

test('Eingriffe in Shader von Three.js finden ihre Zeile', () => {
  assert.equal(patch('a b c', 'b', 'x'), 'a x c'); assert.throws(() => patch('a', 'b', 'x'), /fehlt/);
  const src = readFileSync(new URL('../js/ego/vendor/three.js', import.meta.url), 'utf8'); for (const line of ['0.0, 65504.0 )', 'gl_FragColor = texture2D( tDiffuse, vUv );', 'gl_PointSize = size;', '#include <fog_fragment>', '#include <fog_vertex>']) assert.ok(src.includes(line), line);
});

test('Hochkant weitet sich der Blick, quer bleibt er', () => {
  assert.equal(lens(70, 1.6), 70); assert.equal(lens(70, 1.2), 70); const tall = lens(70, 0.75); assert.ok(tall > 80 && tall <= 92, String(tall)); assert.ok(lens(26, 0.75) < 45 && lens(26, 0.75) > 26); assert.ok(lens(70, 1.1) > 70 && lens(70, 1.1) < tall);
});
