// Landegebiete: „Landen Sie an der Polkappe des Mars“ (js/game/gebiete.js, landeBei in js/game/reise.js)
import test from 'node:test';
import assert from 'node:assert/strict';
import { BODIES, BODY_LIST, biomeId, isWater } from '../js/data/bodies.js';
import { gebiete, landestelle } from '../js/game/gebiete.js';
import { newSandbox } from '../js/game/state.js';
import { expedition, homeward, landeBei, trial } from '../js/game/reise.js';
import { wrapPi } from '../js/core/util.js';
import { onPad, fly, preset } from './hilfe.js';

const run = (it) => { let s; do s = it.next(); while (!s.done); return s.value; }, S = newSandbox(1);
/** Schiff in die niedrige Umlaufbahn setzen */
const oben = (rak, b, ph, dir = 1) => { const f = onPad(preset(rak).rows), c = f.craft, r = b.R + b.lowOrbit, v = Math.sqrt(b.mu / r); f.stage(); Object.assign(c, { landed: null, body: b, x: r * Math.cos(ph), y: r * Math.sin(ph), vx: -v * Math.sin(ph) * dir, vy: v * Math.cos(ph) * dir, rail: null }); return f; };

test('Jedes Gebiet jedes Himmelskörpers hat eine Landestelle, und sie liegt darin', () => {
  let n = 0; for (const b of BODY_LIST) for (const g of gebiete(b)) { const th = landestelle(S, b, g.id); assert.equal(biomeId(b, th), g.id, `${b.id} ${g.id}`); if (g.id !== 'kraken') assert.ok(!isWater(b, th), `${b.id} ${g.id} im See`); n++; }
  assert.ok(n > 35, String(n)); assert.deepEqual(gebiete(BODIES.erde), []); assert.deepEqual(gebiete(BODIES.jupiter), []); assert.deepEqual(gebiete(BODIES.deimos), [], 'nur eine Gegend, keine Wahl');
});
test('Steht dort schon etwas, hält KONRAD Abstand', () => { const b = BODIES.mars, th = landestelle(S, b, 'polkappe'), T = newSandbox(1); T.bases.push({ body: 'mars', th }); T.ships.push({ body: 'mars', landed: { th: th + 400 / b.R } }); const neu = landestelle(T, b, 'polkappe'); assert.equal(biomeId(b, neu), 'polkappe'); for (const x of [th, th + 400 / b.R]) assert.ok(Math.abs(wrapPi(neu - x)) * b.R > 150); });
test('Von der Rampe zur Polkappe des Mars und wieder heim, vorher durchgerechnet', () => {
  const b = BODIES.mars, th = landestelle(S, b, 'polkappe'), f = onPad(preset('marsvogel').rows), r = run(trial(f, b, { th, base: false })); assert.ok(r.down && r.back && r.spare > 200, JSON.stringify(r));
  assert.equal(fly(f, 'Reise', expedition(f, b, { th, base: false, guard: true, at: r.at })), null); assert.ok(f.craft.landed); assert.equal(biomeId(b, f.craft.th), 'polkappe'); assert.equal(fly(f, 'Heim', homeward(f)), null); assert.ok(f.craft.landed && f.craft.body.id === 'erde');
});
test('Ohne Luft auf wenige Meter, in dichter Luft trotz verglühter Stufen ins Gebiet', () => {
  for (const [id, g, dir, m] of [['mond', 'pol', 1, 150], ['merkur', 'caloris', -1, 150], ['venus', 'tessera', 1, 2000], ['venus', 'vulkan', -1, 2000], ['titan', 'kraken', 1, 2000]]) { const b = BODIES[id]; if (!b.biomes[g]) { assert.fail(`${id}: ${Object.keys(b.biomes)}`); } const th = landestelle(S, b, g), f = oben('mondfalke', b, 0.3, dir); assert.equal(fly(f, 'L', landeBei(f, th, true)), null, id); assert.ok(f.craft.landed, id); assert.equal(biomeId(b, f.craft.th), g, id); const weg = Math.abs(wrapPi(f.craft.th - th)) * b.R; assert.ok(weg < m, `${id} ${g}: ${Math.round(weg)} m daneben`); }
});
