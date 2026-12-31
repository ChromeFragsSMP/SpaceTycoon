// Funde der zweiten Blindrunde (playtest-reports/summary.md, P35 bis P49), soweit sie ohne Browser prüfbar sind
import test from 'node:test';
import assert from 'node:assert/strict';
import { newState } from '../js/game/state.js';
import { Game } from '../js/game/game.js';
import { Mission } from '../js/game/mission.js';
import { BODIES, LAUNCH_THETA } from '../js/data/bodies.js';
import { rocksNear } from '../js/game/rocks.js';
import { land } from '../js/sim/autopilot.js';
import { preset, fly } from './hilfe.js';

const amMond = (saat = 7) => { const g = new Game(newState(saat)); g.S.money = 1e3; const m = Mission.launch(g, preset('mondfalke').rows, 'Mondfalke', [g.S.crew[0].id]), c = m.f.craft; m.left = 'mond'; c.placeOn(BODIES.mond, 1.4); g.live = m; const w = m.exit(); return { g, m, c, w }; };
/** Zum nächsten Stein gehen und ihn aufheben */
const sammle = (m) => { const w = m.walk, b = w.body, r = rocksNear(b, w.th, 400, m.g.S.taken?.[b.id]).filter((x) => !x.wet).sort((p, q) => Math.abs(p.th - w.th) - Math.abs(q.th - w.th))[0]; assert.ok(r, 'kein Stein weit und breit'); w.th = r.th; w.act = 0; return m.pick(); };

test('P36: Ist das Schiff voll, bleibt der Stein liegen, statt beim Einsteigen zu verschwinden', () => {
  const { m, c, w } = amMond(), voll = []; m.on('voll', (d) => voll.push(d)); assert.equal(c.slots, 6);
  for (let i = 0; i < 4; i++) assert.ok(sammle(m)); w.th = c.th; assert.equal(m.drop(), 4); for (let i = 0; i < 2; i++) assert.ok(sammle(m));
  const vorher = Object.keys(m.g.S.taken.mond).length; assert.equal(sammle(m), null); assert.equal(voll[0].schiff, true); assert.equal(voll[0].slots, 6); assert.equal(Object.keys(m.g.S.taken.mond).length, vorher, 'der Stein liegt noch da');
  w.th = c.th; let d = null; m.on('einsteigen', (x) => { d = x; }); assert.ok(m.enter()); assert.equal(d.left, 0); assert.equal(c.samples.length, 6);
});
test('P36: Ein Fundstück ist ein Einzelstück und kommt auch ins volle Schiff', () => {
  const { m, c, w } = amMond(); c.samples.push(...Array(6).fill('mond.mondstaub')); w.pack.push('fund.mond'); w.th = c.th; assert.ok(m.enter()); assert.equal(c.samples.length, 7); assert.ok(c.samples.includes('fund.mond')); assert.equal(m.room(), 0);
});

test('P48: Gemeldet wird die härteste Berührung, nicht das letzte Nachfedern', () => {
  const g = new Game(newState(7)); g.S.money = 1e3; const m = Mission.launch(g, preset('mondfalke').rows, 'Mondfalke', [g.S.crew[0].id]), c = m.f.craft, b = BODIES.mond; m.left = 'erde'; c.placeOn(b, 1.4); c.landed = null; const r = Math.hypot(c.x, c.y), k = (r + 6) / r; c.x *= k; c.y *= k; c.vx = c.vy = 0; c.legsOut = true; for (const p of c.legs) p.dep = 1; m.f.ctl.throttle = 0; m.f.ctl.sas = 'oben';
  let v = 0; for (let i = 0; i < 60 * 40 && !c.landed && !m.f.over; i++) { if (!c.contacts && !c.touch) v = c.speed; m.f.update(1 / 60); } assert.ok(c.landed, 'nicht gelandet'); assert.ok(v > 3, String(v)); assert.ok(Math.abs(m.lastHit - v) < 1, `gemeldet ${m.lastHit}, wirklich ${v}`);
});
test('P48: „Federleicht“ gibt es für sanftes Aufsetzen, und nur dafür', () => {
  const auf = (v) => { const g = new Game(newState(7)); g.S.money = 1e3; const m = Mission.launch(g, preset('mondfalke').rows, 'M', [g.S.crew[0].id]), c = m.f.craft; c.placeOn(BODIES.mond, 1.4); c.touch = v; m.touchdown({ body: BODIES.mond, biome: 0, wasser: false, kippt: false }); return !!g.S.awards.feder || g.S.awards.feder === 0; };
  assert.equal(auf(0.8), true); assert.equal(auf(1.4), false); assert.equal(auf(0), false);
});

test('P49: Neuladen beim Spaziergang lässt die Person stehen, wo sie war, samt Beutel', () => {
  const { g, m, c, w } = amMond(); c.samples.push('mond.kreep'); sammle(m); sammle(m); const beutel = [...w.pack]; w.th = c.th + 40 / c.body.R; w.air = 500;
  const S = JSON.parse(JSON.stringify({ ...g.S, flight: m.snapshot() })), g2 = new Game(S), ship = S.flight; assert.deepEqual(ship.samples, ['mond.kreep', ...beutel], 'nichts geht verloren, auch wenn ein alter Stand den Beutel nicht kennt');
  const n = Mission.resume(g2, ship); assert.ok(n.walk); assert.ok(Math.abs(n.gap() - 40) < 0.01); assert.equal(n.walk.air, 500); assert.deepEqual(n.walk.pack, beutel); assert.deepEqual(n.f.craft.samples, ['mond.kreep']); assert.equal(n.canExit(), false);
});
test('P49: Wer im Schiff saß, sitzt nach dem Neuladen im Schiff', () => { const { g, m, c, w } = amMond(); w.th = c.th; m.enter(); assert.equal(Mission.resume(g, m.snapshot()).walk, null); });

test('Mondlandung mit KONRAD meldet ein ehrliches Aufsetztempo', () => {
  const g = new Game(newState(7)); g.S.money = 1e3; const m = Mission.launch(g, preset('mondfalke').rows, 'M', [g.S.crew[0].id]), c = m.f.craft, b = BODIES.mond, r = b.R + 30e3; Object.assign(c, { body: b, landed: null, x: r, y: 0, vx: 0, vy: Math.sqrt(b.mu / r), rail: null }); m.left = 'erde'; assert.equal(fly(m.f, 'Landung', land(m.f)), null); assert.ok(m.lastHit > 0 && m.lastHit < 6, String(m.lastHit)); void LAUNCH_THETA;
});
