// Regressionstests für Fehler in Regeln, Kasse und Spielstand. Die Nummern stehen in BUGS.md.
import test from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../js/game/game.js';
import { newSandbox, newState, parse, shipNow } from '../js/game/state.js';
import { Mission } from '../js/game/mission.js';
import * as B from '../js/game/base.js';
import { expedition, homeward } from '../js/game/reise.js';
import { capture, land } from '../js/sim/autopilot.js';
import { BODIES } from '../js/data/bodies.js';
import { DAY, wrapPi } from '../js/core/util.js';
import { preset } from './hilfe.js';

const spiel = (o = {}) => new Game({ ...newState(12345), ...o });
const start = (g, id, crew = ['a1'], gaeste = []) => Mission.launch(g, preset(id).rows, 'Prüfling', crew, gaeste);
const umlauf = (m, k = 'erde', h = 120e3) => { const b = BODIES[k], r = b.R + h; Object.assign(m.f.craft, { body: b, landed: null, x: r, y: 0, vx: 0, vy: Math.sqrt(b.mu / r), rail: null }); m.left = 'erde'; };
const abstellen = (m, k, th = 1) => { m.f.craft.placeOn(BODIES[k], th); m.left = k; };
/** Einmal durch den Browserspeicher und zurück */
const text = (o) => JSON.parse(JSON.stringify(o));
const mondbasis = (g, wohnen = true) => { const b = B.makeBase(g.S, BODIES.mond, 1, 'Heimweh'); if (wohnen) b.grid['0,1'] = { m: 'quartier', t: 0 }; return b; };
const einziehen = (g, b, ids) => { for (const id of ids) { g.person(id).at = b.id; b.crew.push(id); } };

test('B01: Start absagen und Bergen buchen nur einmal', () => {
  const g = spiel(), vorher = g.S.money, m = start(g, 'huepfer');
  assert.equal(m.scrub(), true); assert.equal(g.S.money, vorher); assert.equal(m.scrub(), false); assert.equal(m.recover(), null); assert.equal(g.S.money, vorher);
  const h = spiel(), n = start(h, 'huepfer'); n.left = 'erde'; assert.ok(n.recover()); const stand = [h.S.money, h.person('a1').trips];
  assert.equal(n.recover(), null); assert.equal(n.scrub(), false); assert.deepEqual([h.S.money, h.person('a1').trips], stand);
});

test('B02: Wer alles Geld für Personal ausgibt, sitzt nicht für immer fest', () => {
  const g = spiel(); while (g.hire()); assert.ok(g.S.money < 3.1, 'reicht nicht einmal für den Hüpfer');
  assert.equal(g.rescueBudget(30), true); assert.ok(start(g, 'huepfer'), 'jetzt reicht es für einen Start');
  // Kein Goldesel: Die nächste Sammlung lässt auf sich warten
  g.S.money = 0; assert.equal(g.rescueBudget(30), false); g.advance(31 * DAY); assert.ok(g.S.money >= 6);
});

test('B03: Gestrandete Besatzung ohne Geld bekommt Hilfe', () => {
  const g = spiel({ money: 50 }), m = start(g, 'kiebitz'); umlauf(m); m.leave(); g.S.money = 0.5;
  const s = g.S.ships[0]; assert.ok(g.rescue(s), 'das Geld reicht noch nicht'); assert.equal(g.rescueBudget(30), true);
  assert.equal(g.rescue(s), null); assert.equal(g.person('a1').at, 'erholung');
});

test('B04: Ein ausgeschöpftes Bohrloch bleibt nach Sichern, Laden und Übernehmen ausgeschöpft', () => {
  const g = spiel({ money: 500 }), m = start(g, 'mondfalke'); abstellen(m, 'mond'); m.drills = 3;
  assert.equal(Mission.resume(g, text(m.snapshot())).drills, 3); m.leave(); assert.equal(Mission.resume(g, text(g.S.ships[0])).drills, 3);
});

test('B05: Ein mitgenommenes Fundstück liegt nach dem Übernehmen nicht noch einmal da', () => {
  const g = spiel({ money: 500 }), m = start(g, 'mondfalke'); abstellen(m, 'mond'); m.held = { mond: true }; m.leave();
  assert.deepEqual(Mission.resume(g, text(g.S.ships[0])).held, { mond: true });
});

test('B06: Angedockt bleibt angedockt, auch nach Sichern, Laden und Übernehmen', () => {
  const g = spiel({ money: 500 }), m = start(g, 'kiebitz'); umlauf(m); const st = g.foundStation(BODIES.erde, { a: BODIES.erde.R + 130e3 }, 'Nest');
  assert.equal(m.dock(st), null); assert.equal(Mission.resume(g, text(m.snapshot())).docked, st);
  m.leave(); assert.equal(Mission.resume(g, text(g.S.ships[0])).docked, st);
  const h = spiel({ money: 500 }), n = start(h, 'kiebitz'); umlauf(n); assert.equal(Mission.resume(h, text(n.snapshot())).docked, null);
});

test('B07: Wer auf Expedition ist, lässt sich nicht gleichzeitig heimholen oder ins Schiff setzen', () => {
  const g = spiel({ money: 500 }); g.hire(); g.hire(); const b = mondbasis(g), ids = g.S.crew.slice(0, 4).map((p) => p.id); einziehen(g, b, ids); b.grid['1,0'] = { m: 'garage', t: 0 };
  assert.equal(g.expedition(b, Object.keys(BODIES.mond.biomes)[0]), true); const fort = b.trip.crew[0], da = ids.find((id) => !b.trip.crew.includes(id)), geld = g.S.money;
  assert.equal(g.recall(b, fort), false); assert.equal(g.person(fort).at, b.id); assert.equal(g.S.money, geld); assert.ok(b.crew.includes(fort));
  const m = start(g, 'mondfalke', [g.S.crew[4].id]); abstellen(m, 'mond', b.th); assert.equal(m.moveOut(b, fort), false); assert.ok(b.crew.includes(fort));
  assert.equal(g.recall(b, da), true); assert.equal(g.person(da).at, 'erde');
  g.advance(20 * DAY); assert.equal(b.trip, null); assert.equal(g.recall(b, fort), true, 'nach der Rückkehr geht es wieder');
});

test('B08: In eine Basis ziehen nie mehr Leute ein, als Betten da sind', () => {
  const g = spiel({ money: 500 }), b = mondbasis(g, false); assert.equal(B.beds(b), 2);
  assert.equal(g.order(b, 'crew', ['a1', 'a2']), null); const m = start(g, 'mondfalke', ['a3']); abstellen(m, 'mond', b.th);
  assert.equal(m.moveIn(b, 'a3'), false, 'beide Betten sind für den Linienflug vergeben'); assert.deepEqual(m.f.craft.crew, ['a3']); g.advance(5 * DAY); assert.equal(b.crew.length, 2);
  const st = g.foundStation(BODIES.mond, { a: BODIES.mond.R + 60e3 }, 'Nest'); st.crew.push('x', 'y', 'z'); assert.equal(m.moveIn(st, 'a3'), false);
});

test('B09: Ein bewohntes Quartier lässt sich nicht unter den Bewohnern wegreißen', () => {
  const g = spiel({ money: 500 }), b = mondbasis(g); einziehen(g, b, ['a1', 'a2', 'a3']); assert.equal(B.remove(b, 0, 1), false); assert.ok(b.grid['0,1']);
  b.crew.pop(); assert.equal(B.remove(b, 0, 1), true, 'für zwei genügt die Zentrale');
});

test('B10: Zwei Gäste belegen zwei Plätze, und niemand sitzt in zwei Raketen zugleich', () => {
  const g = spiel({ money: 500 }), con = { id: 'c1', title: 'Zwei Gäste', goal: { guest: 'orbit', body: 'erde', n: 2 }, eur: 10, fp: 1, due: 1e9 }; g.S.contracts = [con];
  const m = start(g, 'mondfalke', ['a1'], ['c1']); assert.equal(m.f.craft.crew.filter((x) => x === 'gast:c1').length, 2); g.live = m; assert.deepEqual(g.bookable(), [], 'schon unterwegs');
  umlauf(m); m.meta.orbit.push('erde'); m.leave(); g.live = null; assert.deepEqual(g.bookable(), []);
  const n = Mission.resume(g, g.S.ships[0]); g.live = n; assert.deepEqual(g.bookable(), []); n.f.craft.placeOn(BODIES.erde, 0.2); const geld = g.S.money, r = n.recover(); assert.deepEqual(r.guests, ['c1']); assert.ok(Math.abs(g.S.money - geld - r.value - 10) < 1e-9, 'der Auftrag wird genau einmal bezahlt');
});

test('B11: Beschädigte Spielstände werden repariert statt das Spiel anzuhalten', () => {
  const roh = (o) => JSON.stringify({ ...newState(1), ...o });
  for (const o of [{ bases: null }, { stats: null }, { set: null }, { ships: {} }, { money: null }, { ut: null, tick: null }, { money: 'viel' }, { contracts: 'c1' }, { done: null }]) {
    const S = parse(roh(o)); assert.ok(S, JSON.stringify(o)); const g = new Game(S); g.advance(30 * DAY); assert.ok(Number.isFinite(S.money) && Number.isFinite(S.ut) && S.ut > 0, JSON.stringify(o));
  }
  assert.equal(parse('{"crew":3}'), null); assert.equal(parse('kein JSON'), null);
  const S = newState(1); S.money = 7; assert.deepEqual(parse(JSON.stringify(S)), S, 'ein heiler Stand bleibt, wie er ist');
});

test('B12: Wer von der Station wegfliegt, hat abgelegt und tankt dort nicht aus der Ferne', () => {
  const g = spiel({ money: 500 }), m = start(g, 'kiebitz'); umlauf(m); const st = g.foundStation(BODIES.erde, { a: BODIES.erde.R + 130e3 }, 'Nest'); m.dock(st); m.f.update(0.1); assert.equal(m.docked, st, 'antriebslos bleibt sie dran');
  m.f.stage(); m.f.ctl.throttle = 1; assert.ok(m.f.thrusting, 'Triebwerk läuft'); m.f.update(0.1); assert.equal(m.docked, null);
});

test('B22: Wer in keinem Flug und keinem Haus steht, gilt nicht ewig als unterwegs', () => {
  const S = newState(1), [a, b, c] = S.crew; a.at = 'flug'; b.at = 'flug'; c.at = 'erholung'; c.back = 5 * DAY; S.ships.push({ crew: [b.id] });
  const T = parse(JSON.stringify(S)); assert.deepEqual(T.crew.map((p) => p.at), ['erde', 'flug', 'erholung']);
});

/** Rakete ab Werk, frei auf einer Kreisbahn, Nase gegen die Flugrichtung */
const imUmlauf = (id, k, h, v = 1) => { const g = new Game(newSandbox(3)), m = Mission.launch(g, preset(id).rows, 'Test', [g.S.crew[0].id]), b = BODIES[k], r = b.R + h; Object.assign(m.f.craft, { body: b, landed: null, x: r, y: 0, vx: 0, vy: v * Math.sqrt(b.mu / r), dir: -Math.PI / 2, rail: null }); m.left = 'erde'; return m.f; };
const fliege = (f, gen, je) => { let zu = null; f.on('auto-ende', (e) => { zu = e; }); f.run('Test', gen); for (let t = 0; f.auto && !f.over && t < 1500; t += 1 / 60) { f.update(1 / 60); je?.(); } assert.ok(!f.over, 'das Schiff ist noch da'); assert.ok(!f.auto, 'das Programm kommt zum Ende'); return zu.error; };

test('B24: KONRAD zündet Feststofftriebwerke erst, wenn die Rakete ausgerichtet ist, und wartet ihren Brennschluss ab', () => {
  let brennt = false, f = imUmlauf('kiebitz', 'erde', 90e3); const wache = () => { brennt ||= f.auto?.step === 'Warte auf den Zündzeitpunkt' && f.craft?.burning(0); };
  assert.equal(fliege(f, expedition(f, BODIES.mars, {}), wache), null); assert.equal(f.craft.body.id, 'mars'); assert.ok(!brennt, 'beim Warten brennt nichts');
  f = imUmlauf('kiebitz', 'mond', 20e3, 1.6); assert.equal(fliege(f, capture(f)), null); assert.equal(f.craft.body.id, 'mond');
  f = imUmlauf('kiebitz', 'mond', 20e3); assert.match(fliege(f, land(f)) ?? '', /Feststofftriebwerke/); assert.ok(f.craft.orbit(f.ut).rp > BODIES.mond.R + 5e3, 'bleibt in der Umlaufbahn');
});

test('B25: Geht beim Landen ein Seitentank aus, reicht der Bremsweg trotzdem', () => {
  for (const [id, ziel] of [['marsvogel', 'kallisto'], ['albatros', 'mars']]) { const f = imUmlauf(id, 'erde', 90e3); assert.equal(fliege(f, expedition(f, BODIES[ziel], {})), null, `${id} nach ${ziel}`); assert.equal(f.craft.body.id, ziel); assert.ok(f.craft.landed); }
});

test('B26: Wer der Erde ohne Treibstoff entflieht, wartet nicht ewig auf den Wiedereintritt', () => {
  const f = imUmlauf('huepfer', 'erde', 90e3); assert.match(fliege(f, expedition(f, BODIES.neptun, {})), /Treibstoff alle/); assert.match(fliege(f, homeward(f)) ?? '', /Treibstoff/);
});

test('B27: Bei einer Basis zu landen heißt neben ihr zu landen, auch mit Fallschirm und schwachem Triebwerk', () => {
  // von: Von der Erde her ist die erste Stufe schon fort, aus der Marsumlaufbahn mit vollen Tanks hängt die Rakete schwer und träge am Schirm.
  for (const [id, von, ziel, th] of [['marsvogel', 'erde', 'mars', 0.4], ['marsvogel', 'mars', 'mars', 1.9], ['mondfalke', 'erde', 'mars', 3.3], ['albatros', 'erde', 'mars', 1.9], ['packesel', 'erde', 'mars', 5.1], ['mondfalke', 'erde', 'mond', 0.4], ['albatros', 'erde', 'kallisto', 1.9]]) {
    const g = new Game(newSandbox(3)), b = BODIES[ziel], basis = B.makeBase(g.S, b, th, 'Heimweh'), platz = B.landingSpot(g.S, basis), f = imUmlauf(id, von, BODIES[von].lowOrbit), wo = `${id} auf ${ziel} bei ${th}`;
    assert.equal(fliege(f, expedition(f, b, { th: platz })), null, wo); assert.ok(f.craft.landed, wo + ': steht nicht'); const weit = Math.abs(wrapPi(f.craft.th - th)) * b.R; assert.ok(weit < 250, `${wo}: ${Math.round(weit)} m neben der Basis`);
  }
});

test('Gegenproben: Fracht, Schiffe und Zeit vermehren sich nicht', () => {
  const g = spiel({ money: 900, tech: ['sonden'] }), m = start(g, 'postbote', []); umlauf(m); assert.ok(m.deploySat()); assert.equal(m.deploySat(), null); assert.equal(Mission.resume(g, text(m.snapshot())).loads().length, 0);
  m.leave(); m.leave(); assert.equal(g.S.ships.length, 1); const s = g.S.ships[0]; assert.equal(g.rescue(s), null); assert.ok(g.rescue(s)); assert.equal(g.S.ships.length, 0);
  const h = spiel({ money: -5 }); assert.equal(start(h, 'huepfer'), null); assert.equal(h.hire(), null); assert.equal(h.S.money, -5);
  const k = spiel({ money: 90 }), n = start(k, 'kiebitz'); umlauf(n, 'erde', 60e3); n.leave(); k.advance(4000 * DAY); const w = shipNow(k.S.ships[0], k.S.ut); assert.ok(Math.abs(Math.hypot(w.x, w.y) - BODIES.erde.R - 60e3) < 1);
});
