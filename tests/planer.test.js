// KONRADs Konstruktionsbüro: Was er auf den Tisch stellt, muss fliegen, bezahlbar und erforscht sein.
import test from 'node:test';
import assert from 'node:assert/strict';
import { design, prove } from '../js/game/planer.js';
import { newSandbox, newState } from '../js/game/state.js';
import { PARTS } from '../js/data/parts.js';
import { hasPart } from '../js/data/techs.js';
import { designCost } from '../js/sim/vessel.js';
import { hits, isWhole } from '../js/game/assembly.js';
import { preset } from './hilfe.js';

const run = (it) => { let s; do s = it.next(); while (!s.done); return s.value; };
const sound = (S, r, note) => { assert.ok(r.rows, `${note}: ${JSON.stringify(r)}`); assert.ok(isWhole(r.rows), note + ': lose Teile'); assert.ok(r.rows.every((x) => hasPart(S, PARTS[x[0]])), note + ': unerforscht'); r.rows.forEach((a, i) => r.rows.forEach((b, j) => { if (j > i) assert.ok(!hits(a, b), `${note}: ${a} steckt in ${b}`); })); };

test('Mit den ersten Teilen kommt KONRAD in den Weltraum und in die Umlaufbahn, aber nicht zum Mond', () => {
  const S = newState(1); for (const to of ['raum', 'erde']) { const r = run(design(S, { to, land: true, seats: 1 })); sound(S, r, to); assert.ok(r.cost < S.money, 'bezahlbar'); }
  assert.ok(!run(design(S, { to: 'mond', land: true, seats: 1 })).rows);
});

test('Mond und Mars mit Rückflug, günstiger als die Werksraketen', () => {
  const S = newSandbox(1); for (const [to, ref] of [['mond', 'mondfalke'], ['mars', 'marsvogel']]) { const job = { to, land: true, seats: 1 }, r = run(design(S, job)); sound(S, r, to); assert.ok(r.spare >= 100, 'Reserve'); assert.ok(r.cost <= designCost(preset(ref).rows)); assert.ok(run(prove(r.rows, job, 0)).ok); }
});

test('Fracht: Die Basis kommt heil auf den Mond, der Satellit in die Umlaufbahn', () => {
  const S = newSandbox(1); for (const [to, land, load] of [['mond', true, 'basis'], ['erde', false, 'sat']]) { const r = run(design(S, { to, land, seats: 0, load })); sound(S, r, load); assert.ok(r.rows.some((x) => x[0] === load)); }
});
