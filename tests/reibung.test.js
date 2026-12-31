// Reibungspunkte aus dem Blindtest (playtest-reports/summary-runde1.md, P27 bis P34), soweit sie ohne Browser prüfbar sind
import test from 'node:test';
import assert from 'node:assert/strict';
import { DAY } from '../js/core/util.js';
import { newState, newSandbox } from '../js/game/state.js';
import { Game } from '../js/game/game.js';
import { Mission, salvage } from '../js/game/mission.js';
import { Flight } from '../js/sim/flight.js';
import { Craft } from '../js/sim/craft.js';
import { BODIES, LAUNCH_THETA } from '../js/data/bodies.js';
import { GEHALT, KASSE_FREI, giveBackFee, satPay } from '../js/data/wirtschaft.js';
import { preset } from './hilfe.js';

const spiel = (geld = 26) => { const S = newState(7); S.money = geld; return new Game(S); };
const auftrag = (o) => ({ id: 'a', kind: 'probe', client: 'Museum', title: 'Steine', text: '', eur: 20, fp: 5, due: 1e12, icon: 'stein', goal: { type: 'proben', samples: 'mond', n: 2 }, ...o });

test('P29: Gehälter laufen mit der Zeit, auch beim Vorspulen, und stehen in der Statistik', () => {
  const g = spiel(100), n = g.S.crew.length; g.advance(100 * DAY);
  assert.ok(Math.abs(100 - g.S.money - n * GEHALT * 100) < 1e-6, String(g.S.money)); assert.ok(Math.abs(g.S.stats.ausgegeben - n * GEHALT * 100) < 1e-6);
});
test('P29: Am Gehalt geht keine Agentur zugrunde, auch nicht auf der längsten Reise', () => {
  for (const geld of [26, KASSE_FREI + 0.01, KASSE_FREI, 4]) { const g = spiel(geld); g.advance(3000 * DAY); assert.ok(g.S.money >= Math.min(geld, KASSE_FREI) - 1e-9, `${geld} wurde ${g.S.money}`); }
});
test('P29: Die Sandbox kennt weder Gehalt noch Entschädigung', () => {
  const g = new Game(newSandbox(7)), vor = g.S.money; g.S.contracts.push(auftrag({ due: 50 * DAY })); g.advance(100 * DAY); assert.equal(g.S.money, vor); assert.equal(g.S.stats.ausgegeben, 0);
});
test('P29: Zurückgeben kostet ein Zehntel, nie mehr als da ist', () => {
  const g = spiel(50), c = auftrag(); g.S.contracts.push(c); assert.equal(giveBackFee(c), 2); assert.equal(g.giveBack('a'), 2); assert.equal(g.S.money, 48); assert.equal(g.S.contracts.length, 0); assert.equal(g.giveBack('a'), 0); assert.equal(g.S.money, 48);
  const h = spiel(1); h.S.contracts.push(auftrag()); assert.equal(h.giveBack('a'), 1); assert.equal(h.S.money, 0);
});
test('P29: Verfallen lassen ist nicht billiger als zurückgeben, lässt aber den Notgroschen stehen', () => {
  const g = spiel(50); g.S.crew = []; g.S.contracts.push(auftrag({ due: 5 * DAY })); g.advance(10 * DAY); assert.equal(g.S.contracts.length, 0); assert.equal(g.S.money, 48); assert.match(g.S.news.map((n) => n.text ?? n.t ?? '').join(' '), /verfallen.*Entschädigung/);
  const h = spiel(7); h.S.crew = []; h.S.contracts.push(auftrag({ due: 5 * DAY })); h.advance(10 * DAY); assert.equal(h.S.money, KASSE_FREI);
});
test('P29: Jede Probe zählt nur für einen Auftrag, der eiligste kommt zuerst', () => {
  const g = spiel(); g.S.contracts.push(auftrag({ id: 'b', due: 9e11 }), auftrag({ id: 'a', due: 8e11 }));
  g.check('proben', { ids: ['mond.mondstaub', 'mond.mondstaub', 'mond.mondstaub'] }); assert.deepEqual(g.S.contracts.map((c) => [c.id, c.have]), [['b', 1]]);
  g.check('proben', { ids: ['mars.rostsand', 'mond.mondstaub'] }); assert.equal(g.S.contracts.length, 0);
});
test('P29: Ein Satellit hat sich nach etwa drei Monaten bezahlt gemacht', () => {
  const g = spiel(1000); g.S.crew = []; g.addSat(BODIES.erde, 'Piepser'); const s = g.S.sats[0]; g.advance(95 * DAY);
  assert.ok(s.got > 7 && s.got < 12, String(s.got)); assert.ok(satPay(g.S, s, g.S.ut) < satPay(g.S, s, s.ut));
});

test('P32: Die angekündigte Bergungssumme ist die ausgezahlte, nah mehr als fern', () => {
  const wert = (dth) => { const g = spiel(), m = Mission.launch(g, preset('huepfer').rows, 'Hüpfer', [g.S.crew[0].id]), c = m.f.craft; m.left = 'erde'; c.placeOn(BODIES.erde, LAUNCH_THETA + dth); const w = salvage(c), vor = g.S.money, r = m.recover(); assert.ok(r); assert.ok(g.S.money - vor >= w.val - 1e-9); assert.ok(Math.abs(r.value - w.val) < 1e-9, `${r.value} statt ${w.val}`); return w.val; };
  assert.ok(wert(0.02) > wert(0.6));
});

test('P33: Die Fähigkeit „Flug“ dreht die Rakete von Hand schneller, KONRAD merkt nichts davon', () => {
  const dreh = (stufe, hand) => { const c = new Craft(preset('huepfer').rows, 'T'); c.placeOn(BODIES.erde, LAUNCH_THETA); c.crew = ['a']; const f = new Flight(c, 0); if (stufe) f.pilot = () => stufe; if (hand) f.ctl.turn = 1; else { f.ctl.sas = 'halten'; f.ctl.hold = c.dir + 1; } f.steer(c); return f.ctl.acc; };
  assert.ok(Math.abs(dreh(3, true) / dreh(1, true) - 1.2) < 1e-9); assert.equal(dreh(0, true), dreh(1, true)); assert.equal(dreh(5, false), dreh(1, false));
  const g = spiel(), p = g.S.crew[0]; p.skill.flug = 4; const m = Mission.launch(g, preset('huepfer').rows, 'Hüpfer', [p.id]); assert.equal(m.f.pilot(), 4);
});
