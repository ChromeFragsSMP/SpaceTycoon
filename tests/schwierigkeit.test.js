// Schwierigkeit: Leicht, Mittel, Schwer (js/data/wirtschaft.js, GRADE)
import test from 'node:test';
import assert from 'node:assert/strict';
import { newSandbox, newState, migrate } from '../js/game/state.js';
import { Game } from '../js/game/game.js';
import { rollOffers } from '../js/game/contracts.js';
import { GRADE, auftragsfaktor, gehalt, praemie, satPay, setzeGrad } from '../js/data/wirtschaft.js';
import { STORY, STORY_BY } from '../js/data/story.js';
import { designCost } from '../js/sim/vessel.js';
import { preset } from './hilfe.js';

const alle = Object.keys(GRADE), S = (g) => newState(7, g);
test('Prämien: am Anfang gleich, ab dem Mond je Stufe weniger, und ausgezahlt wird, was angekündigt ist', () => {
  assert.deepEqual(alle.map((g) => praemie(S(g), STORY_BY.orbit)), [14, 14, 11.2]); assert.deepEqual(alle.map((g) => praemie(S(g), STORY_BY.mond)), [35, 21, 15.8]);
  for (const id of alle) { const g = new Game(S(id)), m = []; g.on('etappe', (x) => m.push(x.eur)); const vor = g.S.money, soll = praemie(g.S, STORY_BY.mond); g.milestone('mond'); assert.ok(Math.abs(g.S.money - vor - soll) < 1e-9); assert.deepEqual(m, [soll]); assert.equal(g.S.fp, STORY_BY.mond.fp); }
});
test('Aufträge: Erde, Ferne und Lieferungen', () => {
  assert.deepEqual(alle.map((g) => auftragsfaktor(S(g), { kind: 'probe', body: 'mond' })), [1, 0.6, 0.45]); assert.deepEqual(alle.map((g) => auftragsfaktor(S(g), { kind: 'hoehe' })), [1, 1, 0.8]); assert.deepEqual(alle.map((g) => auftragsfaktor(S(g), { kind: 'fracht', body: 'mond' })), [1, 1, 1]);
  const mittel = (g) => { const s = S(g); s.done.orbit = 1; s.tech = ['stufen', 'sonden']; let n = 0, sum = 0; for (let i = 0; i < 400; i++) { s.offers = []; for (const c of rollOffers(s)) if (c.kind === 'sat' && c.body === 'mond') { n++; sum += c.eur; } } return sum / n; }; const [l, m, h] = alle.map(mittel); assert.ok(Math.abs(m / l - 0.6) < 0.03 && Math.abs(h / l - 0.45) < 0.03, [l, m, h].join());
});
test('Wechsel: Angebote werden umgerechnet, Vereinbartes und Kasse bleiben', () => {
  const s = S('leicht'); s.contracts = [{ id: 'a', kind: 'probe', body: 'mond', eur: 26 }]; s.offers = [{ id: 'b', kind: 'probe', body: 'mond', eur: 20 }, { id: 'c', kind: 'hoehe', eur: 5 }]; setzeGrad(s, 'schwer'); assert.deepEqual([s.grad, s.money, s.contracts[0].eur, ...s.offers.map((o) => o.eur)], ['schwer', 26, 26, 9, 4]); setzeGrad(s, 'leicht'); assert.deepEqual(s.offers.map((o) => o.eur), [20, 5]); setzeGrad(s, 'unfug'); assert.equal(s.grad, 'leicht');
});
test('Startgeld, Gehälter und Satelliten', () => { assert.deepEqual(alle.map((g) => S(g).money), [26, 26, 20]); assert.deepEqual(alle.map((g) => gehalt(S(g))), [0.01, 0.01, 0.02]); assert.deepEqual(alle.map((g) => satPay(S(g), { rate: 1, ut: 0 }, 0)), [2, 2, 1]); });
test('Ältere und kaputte Spielstände laufen als „Leicht“ weiter, die Sandbox immer', () => { const alt = S('schwer'); delete alt.grad; assert.equal(migrate(alt).grad, 'leicht'); for (const x of ['xyz', 'toString', 3]) assert.equal(migrate({ ...S('mittel'), grad: x }).grad, 'leicht'); assert.equal(migrate({ ...S('mittel') }).grad, 'mittel'); const b = newSandbox(7); b.grad = 'schwer'; assert.equal(migrate(b).grad, 'leicht'); });
test('Auch „Schwer“ geht auf: Bis zur Marsbasis reicht das Geld allein aus Etappen, jede mit einer eigenen Rakete aus dem Regal', () => {
  for (const g of alle) { const s = S(g); let kasse = s.money, tief = kasse; for (const m of STORY.slice(0, STORY.findIndex((x) => x.id === 'marsbasis') + 1)) { if (m.id === 'autark') continue; kasse -= designCost(preset(m.tip ?? 'huepfer').rows); tief = Math.min(tief, kasse); kasse += praemie(s, m); } assert.ok(tief > 8, `${g}: ${tief.toFixed(1)}`); }
});
