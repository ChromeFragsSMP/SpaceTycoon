// Schönheitsfehler aus dem Blindtest (playtest-reports/summary-runde1.md, P21 bis P26), soweit sie ohne Browser prüfbar sind
import test from 'node:test';
import assert from 'node:assert/strict';
import { fmtMoney, menge, rng } from '../js/core/util.js';
import { newState } from '../js/game/state.js';
import { Game } from '../js/game/game.js';
import { makePerson } from '../js/data/people.js';

test('P21: Eins ist keine Mehrzahl', () => { assert.equal(menge(1, 'Probe', 'Proben'), '1 Probe'); assert.equal(menge(0, 'Probe', 'Proben'), '0 Proben'); assert.equal(menge(11, 'Probe', 'Proben'), '11 Proben'); });

test('P26: Ab 100 Mio. € sind kleine Ausgaben auf dem Konto noch zu sehen', () => { assert.notEqual(fmtMoney(213), fmtMoney(212.7)); assert.equal(fmtMoney(212.7), '212,7\u00a0Mio.\u00a0€'); assert.equal(fmtMoney(1250), '1,25\u00a0Mrd.\u00a0€'); });

test('P26: Kein Spruch steht auf zwei Ausweisen, solange der Vorrat reicht', () => {
  for (let seed = 1; seed <= 40; seed++) { const g = new Game(newState(seed)); g.S.money = 1e6; while (g.S.crew.length < 14) g.hire(); assert.equal(new Set(g.S.crew.map((p) => p.bio)).size, 14, 'Saat ' + seed); g.hire(); assert.ok(g.S.crew[14].bio); }
});
test('P26: Der Zufall läuft gleich weiter, Namen und Gesichter bleiben je Saat dieselben', () => {
  const a = rng(7), b = rng(7), p = makePerson(a, 1), q = makePerson(b, 1, new Set(), [p.bio]); assert.notEqual(p.bio, q.bio); assert.deepEqual({ ...p, bio: '' }, { ...q, bio: '' }); assert.equal(a(), b());
});
