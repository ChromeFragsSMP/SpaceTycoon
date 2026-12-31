// Reibungspunkte der zweiten Blindrunde (playtest-reports/summary.md, P55 bis P66), soweit ohne Browser prüfbar
import test from 'node:test';
import assert from 'node:assert/strict';
import { newState, migrate } from '../js/game/state.js';
import { Game } from '../js/game/game.js';
import { Mission, WHERE } from '../js/game/mission.js';
import { trial } from '../js/game/reise.js';
import { rollOffers } from '../js/game/contracts.js';
import { eisorte } from '../js/game/base.js';
import { BODIES } from '../js/data/bodies.js';
import { DAY } from '../js/core/util.js';
import { preset } from './hilfe.js';

test('P56: Eine Messung im nahen Weltraum klingt nicht nach Umlaufbahn', () => {
  assert.doesNotMatch(WHERE.nah, /Orbit|Umlauf/); const S = newState(7); S.done.alt1 = S.done.space = S.done.orbit = 1; let nah = null; for (let i = 0; i < 200 && !nah; i++) { S.offers = []; rollOffers(S); nah = S.offers.find((c) => c.goal.where === 'nah'); } assert.ok(nah, 'kein Messauftrag im Angebot'); assert.match(nah.text, /nahen Weltraum.*Umlaufbahn ist dafür nicht nötig/);
  const alt = newState(7); alt.contracts = [{ id: 1, title: 'x', text: 'Benutzen Sie das Thermometer im niedrigen Orbit um die Erde.', goal: {}, due: 9 }]; assert.match(migrate(alt).contracts[0].text, /im nahen Weltraum um die Erde/);
});
test('P61: Der Probeflug nennt die Flugdauer, und sie stimmt mit der Ankunft überein', () => {
  const g = new Game(newState(7)); g.S.money = 1e3; const m = Mission.launch(g, preset('mondfalke').rows, 'M', [g.S.crew[0].id]); const it = trial(m.f, BODIES.mond); let r; do r = it.next(); while (!r.done); const t = r.value; assert.ok(t.down && t.back, t.why ?? ''); assert.ok(t.hin > 0.5 * DAY && t.hin < 3 * DAY, String(t.hin / DAY)); assert.ok(t.heim > 0.3 * DAY && t.heim < 12 * DAY, String(t.heim / DAY));
});
test('P63: Vor dem Mangel kommt eine Warnung, solange ein Linienflug noch rechtzeitig käme, und nur einmal', () => {
  const g = new Game(newState(7)), S = g.S; S.money = 100; const p = S.crew[0]; p.at = 'b1';
  const b = { id: 'b1', name: 'Heimweh', body: 'mond', th: 0.3, biome: 'x', crew: [p.id], grid: { '0,0': { m: 'zentrale', t: 0 } }, res: { material: 1, vorrat: 3, wasser: 0, erz: 0, treibstoff: 0 }, orders: [], samples: [], log: [], known: 0, storm: 0, ev: 1e12 }; S.bases.push(b); S.tick = S.ut;
  const texte = []; g.on('news', (n) => texte.push([n.kind, n.text, b.res.vorrat])); for (let i = 0; i < 4000 && b.res.vorrat > 0; i++) { S.tick += DAY / 4; g.baseDay(b, 0.25, () => {}); }
  const warn = texte.filter((t) => t[0] === 'warn' && /reichen noch/.test(t[1])); assert.equal(warn.length, 1, JSON.stringify(texte)); const tage = +/noch (\d+) Tage?/.exec(warn[0][1])[1]; assert.ok(tage >= g.orderDays(b), warn[0][1]); assert.ok(warn[0][2] > 0);
});
test('P63: Das Spiel weiß, wo auf dem Mond Eis liegt', () => { assert.deepEqual(eisorte('mond'), ['Südpol']); assert.deepEqual(eisorte('venus'), []); });
