// Ganze Missionen vom Start bis zur Landung, geflogen vom Bordrechner.
import test from 'node:test';
import assert from 'node:assert/strict';
import { PRESETS } from '../js/data/presets.js';
import { PARTS } from '../js/data/parts.js';
import { Vessel, analyze } from '../js/sim/vessel.js';
import { BODIES } from '../js/data/bodies.js';
import { ascend, transfer, land, goHome } from '../js/sim/autopilot.js';
import { onPad, fly, preset } from './hilfe.js';
import { Flight } from '../js/sim/flight.js';
import { packCraft, unpackCraft } from '../js/game/state.js';

test('Fertigraketen sind vollständig verbunden und haben Schub', () => {
  for (const p of PRESETS) {
    const v = new Vessel(p.rows);
    assert.equal(v.parts.length, p.rows.length, p.name + ': unbekanntes Teil');
    assert.deepEqual(v.parts.filter((q) => q.seg < 0).map((q) => q.d.id), [], p.name + ': lose Teile');
    const a = analyze(v);
    assert.ok(a.stages[0].twr0 > 1.15, `${p.name}: Schubverhältnis ${a.stages[0].twr0}`);
    assert.ok(v.controlled, p.name + ': ohne Steuerung');
  }
  for (const d of Object.values(PARTS)) assert.ok(d.w > 0 && d.h > 0 && d.cost > 0 && d.desc, d.id);
});

test('Hüpfer: hoch, runter, am Schirm heil gelandet', () => {
  const f = onPad(preset('huepfer').rows);
  f.ctl.throttle = 1; f.ctl.sas = 'oben'; f.stage();
  const n = f.craft.live.length;
  let peak = 0;
  for (let t = 0; t < 900 && !(f.craft.landed && f.ut > 30) && !f.over; t += 1 / 30) {
    f.update(1 / 30); peak = Math.max(peak, f.craft.alt);
    if (!f.thrusting && f.craft.vv < 0) { for (const h of f.craft.chutes) if (!h.chute) h.chute = 1; f.setWarp(10); }
  }
  assert.ok(peak > 35e3, 'Gipfel ' + peak);
  assert.ok(f.craft.landed, 'nicht gelandet');
  assert.equal(f.craft.live.length, n, 'Teile verloren');
});

test('Kiebitz: Umlaufbahn und Rückkehr', () => {
  const f = onPad(preset('kiebitz').rows);
  assert.equal(fly(f, 'Start', ascend(f)), null);
  const o = f.craft.orbit(f.ut);
  assert.ok(o.rp > BODIES.erde.R + 35e3, 'Bahn zu niedrig');
  assert.equal(fly(f, 'Heim', goHome(f)), null);
  assert.ok(f.craft.landed && f.craft.body.id === 'erde');
});

test('Mondfalke: Mondlandung und zurück', () => {
  const f = onPad(preset('mondfalke').rows);
  assert.equal(fly(f, 'Start', ascend(f)), null);
  assert.equal(fly(f, 'Transfer', transfer(f, BODIES.mond)), null);
  assert.equal(fly(f, 'Landung', land(f)), null);
  assert.equal(f.craft.body.id, 'mond');
  assert.ok(Math.abs(f.craft.tilt) < 0.3);
  assert.equal(fly(f, 'Heim', goHome(f)), null);
  assert.ok(f.craft.landed && f.craft.body.id === 'erde' && f.craft.controlled);
});

test('Umgekippt am Hang: aufrichten, dann starten', () => {
  const f = onPad(preset('mondfalke').rows), c = f.craft;
  c.placeOn(BODIES.mond, 0.7); c.dir = c.th + 2.1; c.landed.tilt = 2.1;
  assert.ok(f.tipped);
  assert.ok(f.upright());
  assert.ok(!f.tipped && Math.abs(c.tilt) < 0.2 && c.landed, `Neigung ${c.tilt}`);
  assert.equal(fly(f, 'Umlaufbahn', ascend(f)), null);
  assert.ok(f.craft.orbit(f.ut).rp > BODIES.mond.R + 5e3);
});

test('Packesel: trifft einen vorgegebenen Landeplatz auf dem Mond', () => {
  const f = onPad(preset('packesel').rows), goal = 0.8;
  assert.equal(fly(f, 'Start', ascend(f)), null);
  assert.equal(fly(f, 'Transfer', transfer(f, BODIES.mond)), null);
  assert.equal(fly(f, 'Landung', land(f, goal)), null);
  const miss = Math.abs(f.craft.th - goal) * BODIES.mond.R;
  assert.ok(miss < 400, 'Abweichung ' + miss.toFixed(0) + ' m');
});

test('Marsvogel: Marslandung und zurück', () => {
  const f = onPad(preset('marsvogel').rows);
  for (const [n, g] of [['Start', () => ascend(f)], ['Transfer', () => transfer(f, BODIES.mars)], ['Landung', () => land(f)], ['Heim', () => goHome(f)]]) assert.equal(fly(f, n, g()), null, n);
  assert.ok(f.craft.landed && f.craft.body.id === 'erde');
});

test('Abgeworfene Stufen sind wirklich weg, auch nach dem Speichern', () => {
  const f = onPad(preset('mondfalke').rows), c = f.craft, trennungen = []; f.on('trennung', ({ out }) => trennungen.push(out.map((d) => d.live.map((p) => p.d.id).join())));
  f.ctl.throttle = 1; f.stage(); for (let i = 0; i < 90; i++) f.update(1 / 30);
  while (c.plan()?.type === 'trennen') { f.stage(); for (let i = 0; i < 30; i++) f.update(1 / 30); }
  assert.ok(trennungen.length >= 2, 'mehrere Trennungen'); assert.equal(c.parts.length, c.live.length, 'keine Karteileichen');
  const alle = trennungen.flat(); assert.equal(new Set(alle).size, alle.length, 'keine Stufe fällt zweimal ab: ' + alle.join(' | '));
  const d = unpackCraft(packCraft(c, f.ut), f.ut); assert.deepEqual(d.live.map((p) => p.d.id), c.live.map((p) => p.d.id)); assert.ok(Math.abs(d.mass - c.mass) < 1);
});

test('Mitten im Abstieg gesichert: KONRAD landet nach dem Laden trotzdem heil', () => {
  const f = onPad(preset('mondfalke').rows);
  assert.equal(fly(f, 'Start', ascend(f)), null); assert.equal(fly(f, 'Transfer', transfer(f, BODIES.mond)), null);
  f.run('Landung', land(f)); while (f.auto && !(f.phys && f.craft.agl < 150)) f.update(1 / 30);
  assert.ok(!f.craft.landed && f.craft.vv < -5, 'noch im Sinkflug');
  const g = new Flight(unpackCraft(JSON.parse(JSON.stringify(packCraft(f.craft, f.ut))), f.ut), f.ut); // Triebwerk aus, wie nach dem Neuladen
  assert.equal(fly(g, 'Landung', land(g)), null); assert.ok(g.craft.landed && Math.abs(g.craft.tilt) < 0.35, 'steht aufrecht');
});
