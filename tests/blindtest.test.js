// Funde der Blindtester (playtest-reports/summary-runde1.md, Runde 2026-12-31), soweit sie Regeln betreffen. Die Oberfläche prüft browser/blindtest.spec.js.
import test from 'node:test';
import assert from 'node:assert/strict';
import { newState } from '../js/game/state.js';
import { Game } from '../js/game/game.js';
import { Mission } from '../js/game/mission.js';
import { rollOffers } from '../js/game/contracts.js';
import { design, padFlight } from '../js/game/planer.js';
import { expedition, homeward, reserve, trial } from '../js/game/reise.js';
import { advice, lander, owners } from '../js/game/assembly.js';
import { fallTime } from '../js/sim/orbit.js';
import { ascend, hop } from '../js/sim/autopilot.js';
import { stack, PRESETS } from '../js/data/presets.js';
import { BODIES, LAUNCH_THETA } from '../js/data/bodies.js';
import { fly, onPad, preset } from './hilfe.js';

const run = (g) => { let r; do r = g.next(); while (!r.done); return r.value; };
const MOND = ['tankbau', 'stufen', 'messtechnik', 'sonden', 'vakuum', 'landetechnik'];
/** Die Rakete aus Bericht P02: 6,82 Mio. €, am Ende bleiben je nach Tag 20 bis 60 m/s */
const KNAPP = stack([['foehn', [['flosse', 0]]], ['tm8', [['dr', 1], ['dr', 5], ['boeller', 0, 1], ['nases', 8, 1]]], 'tm4', 'dm', 'zephir', ['tm4', [['beins', 0], ['thermo', 3, 0, true]]], 'dm', 'spatz', 'schirm']);

test('P01: Eine Messung, für die ein Auftrag zahlt, ist als solche zu erkennen, auch am bekannten Ort', () => {
  const g = new Game(newState(3)), m = Mission.launch(g, preset('kiebitz').rows, 'K', ['p1'].filter((id) => g.person(id))); const c = m.f.craft, wo = m.where();
  const kennt = () => m.instruments().find((i) => i.id === 'thermo'); m.measure(); assert.ok(kennt().done); assert.equal(kennt().fp, 0); assert.equal(kennt().job, null);
  g.S.contracts.push({ id: 'cx', title: 'Messung', client: 'X', eur: 4, fp: 3, due: 1e12, goal: { sci: 'thermo', body: c.body.id, where: wo } }); assert.equal(kennt().job.id, 'cx');
  let d = null; m.on('messung', (x) => { d = x; }); const geld = g.S.money; m.measure(); assert.equal(d.sum, 0); assert.equal(d.jobs, 1); assert.equal(g.S.money, geld + 4); assert.equal(kennt().job, null);
});

test('P02: Was KONRAD auf der Rampe zusagt, hält er in der Mondumlaufbahn auch', () => {
  let zusagen = 0; for (const ut of [3000, 40247, 45568, 56210]) {
    const f = padFlight(KNAPP, 'Knapp', ut), r = run(trial(f, BODIES.mond, {})); if (!r.back) continue; zusagen++;
    assert.equal(fly(f, 'hin', expedition(f, BODIES.mond, { guard: true, at: r.at })), null, 'umgekehrt trotz Zusage, Tag ' + ut); assert.ok(f.craft.landed); assert.equal(fly(f, 'heim', homeward(f)), null, 'nicht heimgekommen, Tag ' + ut); assert.equal(f.craft.body.id, 'erde');
  }
  assert.ok(zusagen >= 3);
});
test('P02: Wo Schirm und Triebwerk zugleich bremsen, verlangt KONRAD mehr Reserve, auf der Rampe stets mehr als oben', () => {
  for (const b of Object.values(BODIES).filter((x) => x.landable)) assert.ok(reserve(b, true) > reserve(b, true, true), b.id); assert.ok(reserve(BODIES.mars, true, true) > 100); assert.ok(reserve(BODIES.mond, true, true) < 20); assert.equal(reserve(BODIES.mars, false), reserve(BODIES.mond, false));
});

test('P02, P08: KONRADs Mondrakete hat Luft im Tank und das Thermometer an der Landestufe, gleich an welchem Tag', () => {
  const S = newState(1); S.tech = [...MOND]; for (const ut of [3000, 8321, 56210]) {
    const r = run(design(S, { to: 'mond', land: true, seats: 1, load: null }, ut)); assert.ok(r.spare >= 100, `Tag ${ut}: ${r.spare} m/s`);
    const i = r.rows.findIndex((x) => x[0] === 'thermo'); assert.ok(i >= 0, 'kein Thermometer'); assert.ok(lander(r.rows).has(owners(r.rows)[i])); assert.deepEqual(advice(r.rows), []);
  }
});

test('P04: Ein Messgerät an einer unteren Stufe wird beanstandet, es sei denn, oben sitzt noch eines', () => {
  const unten = KNAPP.map((r) => [...r]), tm8 = unten.find((r) => r[0] === 'tm8'); unten.push(['kamera', 2, tm8[2] + 7, false]);
  assert.match(advice(unten).join(), /„Kamera“ sitzt an einer unteren Stufe/); const zephir = unten.findIndex((r) => r[0] === 'zephir'), oben = unten[zephir + 1]; assert.equal(oben[0], 'tm4');
  assert.deepEqual(advice([...unten, ['kamera', -3, oben[2] + 3, true]]), []); for (const p of PRESETS) assert.ok(!advice(p.rows).some((t) => /unteren Stufe/.test(t)), p.name);
});

test('P13: „Vier neue Angebote“ sind vier, auch wenn alle vier Plätze schon belegt sind', () => {
  for (let k = 0; k < 40; k++) for (const done of [{}, { space: 1, orbit: 1 }]) {
    const S = newState(k); S.done = { ...done }; S.contracts = []; rollOffers(S); S.contracts = S.offers; rollOffers(S);
    assert.equal(S.offers.length, 4, `Saat ${k}`); const t = [...S.contracts, ...S.offers].map((c) => c.text); assert.equal(new Set(t).size, t.length, 'doppelter Auftrag');
  }
});

test('P14: Wer KONRAD im Aufstieg ablöst, behält den Schub. Im All bleibt es beim Abschalten', () => {
  const f = onPad(preset('huepfer').rows); f.run('Hüpfer', hop(f)); for (let i = 0; i < 300; i++) f.update(1 / 30); assert.ok(f.thrusting && f.phys); let e = null; f.on('auto-ende', (x) => { e = x; });
  f.abortAuto(true); assert.equal(f.ctl.throttle, 1); assert.ok(e.keep && e.lit); f.update(1 / 30); assert.ok(f.thrusting); f.run('Hüpfer', hop(f)); f.update(1 / 30); f.abortAuto(); assert.equal(f.ctl.throttle, 0);
});

test('P15: Die Zeit bis zum Boden stimmt auch dann, wenn das Schiff schon in Bodennähe rechnet', () => {
  const f = onPad(preset('huepfer').rows), c = f.craft; f.run('Hüpfer', hop(f)); let gesagt = null, seit = 0;
  for (let i = 0; i < 6e4 && !(f.phys && c.vv < -50 && c.alt < 32e3 && !c.landed); i++) f.update(1 / 30); f.abortAuto(); assert.ok(f.phys); gesagt = fallTime(c); assert.ok(gesagt > 15 && gesagt < 300, `bei ${c.alt} m: ${gesagt} s`);
  while (!c.landed && !f.over && seit < 900) { f.update(1 / 30); seit += 1 / 30; } assert.ok(seit > gesagt * 0.8, `gesagt ${gesagt}, gedauert ${seit}`); // Luft bremst, länger dauert es immer
  const um = onPad(preset('kiebitz').rows); assert.equal(fly(um, 'Umlauf', ascend(um)), null); assert.ok(Number.isNaN(fallTime(um.craft)) || fallTime(um.craft) > 600);
});

test('P17: Forschungspunkte für die erste Landung und die erste Flagge werden angesagt', () => {
  const g = new Game(newState(3)), who = g.S.crew[0].id, m = Mission.launch(g, preset('huepfer').rows, 'H', [who]), c = m.f.craft, l = []; m.on('erstlandung', (x) => l.push(['landung', x.fp])); m.on('flagge', (x) => l.push(['flagge', x.fp]));
  c.placeOn(BODIES.mond, LAUNCH_THETA); m.left = 'mond'; const vor = g.S.fp, fpEtappen = []; g.on('fp', (x) => fpEtappen.push(x)); m.touchdown({ body: BODIES.mond, biome: 0, wasser: false, kippt: false }); assert.ok(m.exit(who)); m.walk.ground = true; m.flag(); m.walk.th += 50 / BODIES.mond.R; m.flag();
  assert.deepEqual(l, [['landung', 8], ['flagge', 5], ['flagge', 0]]); assert.equal(g.S.fp - vor, fpEtappen.reduce((s, x) => s + x.fp, 0));
});
