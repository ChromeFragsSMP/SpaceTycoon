// Ganze Reisen mit Probeflug: Reicht es für hin und zurück, und hält sich KONRAD daran?
import test from 'node:test';
import assert from 'node:assert/strict';
import { BODIES } from '../js/data/bodies.js';
import { analyze } from '../js/sim/vessel.js';
import { goHome, ascend, transfer } from '../js/sim/autopilot.js';
import { expedition, trial } from '../js/game/reise.js';
import { onPad, fly, preset } from './hilfe.js';

const probe = (f, id, o) => { const it = trial(f, BODIES[id], o); let s; do s = it.next(); while (!s.done); return s.value; };

test('Vom Start bis zur Marslandung, Stillstand, dann heim auf Wunsch', () => {
  const f = onPad(preset('marsvogel').rows), r = probe(f, 'mars');
  assert.ok(r.back && r.spare > 40, `Vorhersage ${JSON.stringify(r)}`); assert.ok(f.craft.landed && f.ut === 0, 'der Probeflug rührt das echte Schiff nicht an');
  assert.equal(fly(f, 'Reise', expedition(f, BODIES.mars, { guard: true })), null);
  assert.ok(f.craft.landed && f.craft.body.id === 'mars' && !f.auto); const left = analyze(f.craft).dv;
  for (let i = 0; i < 300; i++) f.update(1 / 30); assert.ok(f.craft.landed && !f.auto && analyze(f.craft).dv === left, 'wartet ab');
  assert.equal(fly(f, 'Rückflug', goHome(f)), null); assert.ok(f.craft.landed && f.craft.body.id === 'erde' && f.craft.controlled);
});

test('Probeflug erkennt, was nicht geht', () => {
  const k = probe(onPad(preset('kiebitz').rows), 'mond'); assert.ok(!k.there && k.why);
  const t = probe(onPad(preset('albatros').rows), 'titan'); assert.ok(t.down && !t.back && t.orbitBack, 'vom Titan kommt er nicht wieder hoch');
  const p = probe(onPad(preset('packesel').rows), 'mond'); assert.ok(p.down && !p.back && !p.orbitBack, 'Frachter bleiben am Ziel');
});

test('Reicht der Rest nicht für die Rückkehr, bleibt KONRAD in der Umlaufbahn', () => {
  const f = onPad(preset('mondfalke').rows); assert.equal(fly(f, 'Start', ascend(f)), null); assert.equal(fly(f, 'Reise', transfer(f, BODIES.mond)), null);
  for (const p of f.craft.live) if (p.d.fuel && !p.d.eng) p.fuel *= 0.5; f.craft.massProps();
  assert.match(fly(f, 'Reise', expedition(f, BODIES.mond, { guard: true })) ?? '', /bleibe in der Umlaufbahn/); assert.ok(!f.craft.landed && !f.over);
  assert.equal(fly(f, 'Rückflug', goHome(f)), null); assert.ok(f.craft.landed && f.craft.body.id === 'erde');
});

test('Unterbrochene Reise geht dort weiter, wo sie abbrach', () => {
  for (const cut of ['Neige in', 'Einschuss', 'Unterwegs']) {
    const f = onPad(preset('mondfalke').rows); f.run('Reise', expedition(f, BODIES.mond)); let n = 0;
    for (; f.auto && !f.auto.step.startsWith(cut) && n < 4e4; n++) f.update(1 / 30); for (let i = 0; i < 20; i++) f.update(1 / 30); assert.ok(f.auto, cut); f.abortAuto();
    assert.equal(fly(f, 'Reise', expedition(f, BODIES.mond)), null, cut); assert.ok(f.craft.landed && f.craft.body.id === 'mond', cut);
  }
});

test('Heimweg vom Jupiter, der das Schwerefeld des Mondes streift', () => {
  const f = onPad(preset('albatros').rows); assert.equal(fly(f, 'Reise', expedition(f, BODIES.jupiter)), null); assert.equal(f.craft.body.id, 'jupiter');
  assert.equal(fly(f, 'Rückflug', goHome(f)), null); assert.ok(f.craft.landed && f.craft.body.id === 'erde');
});
