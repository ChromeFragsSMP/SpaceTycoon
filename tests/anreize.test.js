// Abwesenheit, Ausbaustufen, Vorschau, Neugründung (Stellschrauben in js/data/anreize.js)
import test from 'node:test';
import assert from 'node:assert/strict';
import { newSandbox, newState } from '../js/game/state.js';
import { Game } from '../js/game/game.js';
import { BODIES } from '../js/data/bodies.js';
import { ABWESEND } from '../js/data/anreize.js';
import { kern } from '../js/konto/abgleich.js';
import { DAY } from '../js/core/util.js';

const T0 = 1.8e12, H = 3600e3, mitSat = (S = newState(7)) => { const g = new Game(S); g.addSat(BODIES.erde, 'P'); g.lebenszeichen(T0); return g; };
const nahe = (a, b, d = 1e-9) => assert.ok(Math.abs(a - b) <= d, `${a} statt ${b}`);

test('Abwesenheit: Ertrag ist Einnahme je Sekunde mal Zeit, höchstens acht Stunden', () => {
  const g = mitSat(), k = g.S.money, jeStunde = g.tagesertrag * ABWESEND.tageJeStunde, r = g.lebenszeichen(T0 + 2 * H); nahe(r.eur, 2 * jeStunde); nahe(g.S.money, k + r.eur); assert.equal(r.weg, 7200);
  const q = g.lebenszeichen(T0 + 50 * H); assert.equal(q.weg, 48 * 3600); assert.equal(q.zeit, 8 * 3600); nahe(q.eur, 8 * jeStunde);
});
test('Abwesenheit: nie doppelt, negative Zeit zählt null, unter einer Minute nichts', () => {
  const g = mitSat(); assert.ok(g.lebenszeichen(T0 + H)); const k = g.S.money; assert.equal(g.lebenszeichen(T0 + H), null); assert.equal(g.lebenszeichen(T0 + H + 59e3), null); assert.equal(g.lebenszeichen(T0 - 9 * H), null); assert.equal(g.lebenszeichen(T0 - 9 * H + 30e3), null); assert.equal(g.S.money, k);
  let summe = 0; g.S.zuletzt = T0; for (let i = 1; i <= 600; i++) summe += g.lebenszeichen(T0 + i * 1000)?.eur ?? 0; assert.equal(summe, 0, 'wer spielt, sammelt nichts an');
});
test('Abwesenheit: alter Stand ohne Zeitstempel, kaputter Zeitstempel, Sandbox und Agentur ohne Einnahmen', () => {
  for (const z of [undefined, null, 'x', NaN]) { const g = mitSat(); g.S.zuletzt = z; assert.equal(g.lebenszeichen(T0), null); assert.equal(g.S.zuletzt, T0); }
  assert.equal(mitSat(newSandbox(7)).lebenszeichen(T0 + H), null); const g = new Game(newState(7)); g.lebenszeichen(T0); assert.equal(g.lebenszeichen(T0 + H), null); assert.equal(g.S.money, 26);
});
test('Abwesenheit: Kalender, Fristen und Vorräte stehen still; der Tagesertrag stimmt mit dem laufenden Spiel überein', () => {
  const g = mitSat(), vor = JSON.stringify({ ...g.S, money: 0, stats: 0, zuletzt: 0 }); g.lebenszeichen(T0 + 5 * H); assert.equal(JSON.stringify({ ...g.S, money: 0, stats: 0, zuletzt: 0 }), vor);
  const e = g.tagesertrag, k = g.S.money; g.advance(DAY); nahe(g.S.money - k, e, e * 0.01);
});
test('Abwesenheit: Der Zeitstempel allein ist für das Konto kein Fortschritt', () => { const S = newState(7), t = JSON.stringify(S); S.zuletzt = T0; assert.equal(kern(JSON.stringify(S)), kern(t)); });
