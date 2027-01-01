// Lange Rechnungen auf eigenem Strang: Was als Paket verschickt wird, muss bis zur letzten Stelle dasselbe ergeben wie die Rechnung am echten Schiff.
import test from 'node:test';
import assert from 'node:assert/strict';
import { BODIES } from '../js/data/bodies.js';
import { ascend } from '../js/sim/autopilot.js';
import { design, prove } from '../js/game/planer.js';
import { trial } from '../js/game/reise.js';
import { ARBEIT } from '../js/game/rechenwerk.js';
import { newSandbox, packCraft } from '../js/game/state.js';
import { onPad, fly, preset } from './hilfe.js';

const zuEnde = (it) => { let s; do s = it.next(); while (!s.done); return s.value; }, versandt = (art, angaben) => structuredClone(zuEnde(ARBEIT[art](...structuredClone(angaben))));

test('Reiseprüfung vom Startplatz und aus der Umlaufbahn', () => {
  const pad = onPad(preset('mondfalke').rows), oben = onPad(preset('mondfalke').rows), klein = onPad(preset('kiebitz').rows); assert.equal(fly(oben, 'Start', ascend(oben)), null);
  for (const [f, ziel, wahl] of [[pad, 'mond', { down: true, th: null, base: false, station: null }], [oben, 'mond', { down: true, th: 0.4, base: true, station: null }], [oben, 'mond', { down: false, th: null, base: false, station: null }], [klein, 'mond', { down: true, th: null, base: false, station: null }]])
    assert.deepEqual(versandt('reise', [packCraft(f.craft, f.ut), ziel, wahl]), structuredClone(zuEnde(trial(f, BODIES[ziel], wahl))));
});
test('Probeflug und Entwurf', () => {
  const rows = preset('mondfalke').rows, job = { to: 'mond', land: true }, S = newSandbox(1), auftrag = { to: 'mond', land: true, seats: 1 };
  assert.deepEqual(versandt('probe', [rows, job, 0]), structuredClone(zuEnde(prove(rows, job, 0)))); assert.deepEqual(versandt('entwurf', [S, auftrag]), structuredClone(zuEnde(design(S, auftrag))));
});
