// Spielregeln: eine kleine Karriere vom ersten Hüpfer bis zur Mondbasis.
import test from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../js/game/game.js';
import { newState, newSandbox, load, save, wipe, exportText, importText, packCraft, unpackCraft } from '../js/game/state.js';
import { Mission } from '../js/game/mission.js';
import * as B from '../js/game/base.js';
import { MODULES } from '../js/data/modules.js';
import { TECHS } from '../js/data/techs.js';
import { STORY, awardsFor, achievements } from '../js/data/story.js';
import { BODIES, surface } from '../js/data/bodies.js';
import { ascend, transfer, land, goHome } from '../js/sim/autopilot.js';
import { DAY } from '../js/core/util.js';
import { rollOffers } from '../js/game/contracts.js';
import { preset, fly } from './hilfe.js';

const fresh = () => new Game(newState(7));
const run = (m, name, gen) => fly(m.f, name, gen);

test('Erster Flug: Etappen, Messungen, Bergung', () => {
  const g = fresh(), S = g.S, m0 = S.money, who = S.crew[0].id;
  const m = Mission.launch(g, preset('huepfer').rows, 'Hüpfer', [who]);
  assert.ok(m && S.money < m0);
  assert.equal(g.person(who).at, 'flug');
  assert.ok(m.measure() > 0, 'Messung am Boden');
  assert.equal(m.measure(), 0, 'zweite Messung bringt nichts');
  m.f.ctl.throttle = 1; m.f.ctl.sas = 'oben'; m.f.stage();
  for (let t = 0; t < 900 && !(m.f.craft.landed && m.f.ut > 30); t += 1 / 30) { m.f.update(1 / 30); if (m.f.craft.vv < 0) { for (const h of m.f.craft.chutes) if (!h.chute) h.chute = 1; m.f.setWarp(10); } }
  assert.ok(S.done.alt1 && S.done.space, 'Etappen: ' + Object.keys(S.done));
  const r = m.recover();
  assert.ok(r.value > 1.5 && r.crew.length === 1);
  assert.equal(g.person(who).at, 'erde');
  assert.ok(S.money > m0 + 8, 'Geld ' + S.money); assert.ok(S.fp >= 14, 'FP ' + S.fp);
});

test('Satellit aussetzen bringt Geld und Karten', () => {
  const g = fresh(), S = g.S; S.tech.push('sonden');
  const m = Mission.launch(g, preset('postbote').rows, 'Postbote');
  assert.equal(run(m, 'Start', ascend(m.f)), null);
  assert.ok(S.done.orbit); const mass = m.f.craft.mass;
  assert.ok(m.deploySat()); assert.ok(m.f.craft.mass < mass - 300); assert.ok(S.done.sat && S.sats.length === 1);
  const a = S.money; g.advance(50 * DAY); assert.ok(S.money > a + 1.2, 'Einnahmen ' + (S.money - a));
  assert.equal(S.scan.erde, 1);
  m.f.ut = S.ut; m.leave(); assert.equal(S.ships.length, 1);
});

test('Mondlandung, Aussteigen, Proben, Heimkehr', () => {
  const g = fresh(), S = g.S, who = S.crew[1].id;
  const m = Mission.launch(g, preset('mondfalke').rows, 'Mondfalke', [who]);
  for (const [n, x] of [['Start', () => ascend(m.f)], ['Transfer', () => transfer(m.f, BODIES.mond)], ['Landung', () => land(m.f)]]) assert.equal(run(m, n, x()), null, n);
  assert.ok(S.done.mond && S.visited.mond);
  const w = m.exit(); assert.ok(w);
  for (let i = 0; i < 60 * 240 && w.pack.length < 4; i++) { if (m.near()) m.pick(); m.stepOut(1 / 30, { x: 1, jump: i % 50 === 0 }); }
  assert.ok(w.pack.length >= 4, 'gefunden: ' + w.pack.length);
  assert.ok(m.flag()); assert.equal(m.enter(), false, 'zu weit weg');
  for (let i = 0; i < 60 * 300 && Math.abs(m.gap()) > m.reach(); i++) m.stepOut(1 / 30, { x: -1 });
  assert.ok(m.enter()); assert.ok(m.f.craft.samples.length >= 4);
  assert.equal(run(m, 'Heim', goHome(m.f)), null);
  const fp = S.fp, r = m.recover();
  assert.ok(r.samples.length >= 4 && S.fp > fp); assert.ok(S.done.mondproben);
});

test('Mondbasis: Bausatz aufstellen, bauen, produzieren', () => {
  const g = fresh(), S = g.S; S.tech = TECHS.map((t) => t.id); S.money = 400;
  const m = Mission.launch(g, preset('packesel').rows, 'Packesel');
  const goal = 0.52; // Südpol
  for (const [n, x] of [['Start', () => ascend(m.f)], ['Transfer', () => transfer(m.f, BODIES.mond)], ['Landung', () => land(m.f, goal)]]) assert.equal(run(m, n, x()), null, n);
  const b = m.deployBase('Eiskante'); assert.ok(b && S.done.mondbasis);
  const c = m.f.craft, off = c.agl; assert.ok(Math.abs(off) < 2.5, 'Schiff steht nicht mehr am Boden: ' + off);
  assert.ok(B.iceOf(b) > 0, 'kein Eis am Pol');
  assert.equal(B.build(S, b, 'solar', 1, 0), null); assert.equal(B.build(S, b, 'solar', -1, 0), null); assert.equal(B.build(S, b, 'solar', 2, 0), null);
  assert.equal(B.why(S, b, 'quartier', 1, 0) !== null, true); assert.equal(B.build(S, b, 'quartier', 0, 1), null);
  b.res.material = 40;
  for (const [id, x, y] of [['eis', 3, 0], ['gewaechs', 0, 2], ['solar', 4, 0], ['solar', 5, 0], ['labor', 1, 1]]) assert.equal(B.build(S, b, id, x, y), null, id);
  assert.equal(g.order(b, 'crew', S.crew.slice(0, 3).map((p) => p.id)) !== null, true, 'Quartier ist noch im Bau');
  g.advance(8 * DAY);
  assert.equal(g.order(b, 'crew', S.crew.map((p) => p.id)), null); const x = g.hire(); assert.ok(x); assert.equal(g.order(b, 'crew', [x.id]), null);
  g.advance(6 * DAY); assert.equal(b.crew.length, 4);
  const w0 = b.res.wasser + b.res.vorrat; g.advance(30 * DAY);
  assert.ok(b.res.vorrat > 0.1, 'Vorräte ' + b.res.vorrat); assert.ok(b.res.wasser + b.res.vorrat > w0); assert.ok(S.done.autark, 'Selbstversorger');
  assert.ok(B.canRemove(b, 5, 0)); assert.ok(!B.canRemove(b, 0, 1));
  m.f.ut = S.ut; m.leave();
  const ship = S.ships[0], c2 = unpackCraft(ship, S.ut); assert.ok(Math.abs(c2.r - BODIES.mond.R - surface(BODIES.mond, c2.th)) < 12);
});

test('Dauerauftrag: ohne ihn wird gehungert, mit ihm nicht', () => {
  for (const abo of [false, true]) {
    const g = fresh(), S = g.S; S.money = 900; S.crew = []; // ohne Belegschaft keine Gehälter: hier zählt nur die Lieferung
    const b = g.foundBase(BODIES.mond, 1.2, 'Speisekammer'); b.abo = abo; b.crew.push('x', 'y');
    let low = 1e9; for (let i = 0; i < 30; i++) { g.advance(10 * DAY); low = Math.min(low, b.res.vorrat); }
    assert.equal(low > 0, abo, `Vorrat ${low}`); assert.equal(S.stats.ausgegeben > 0, abo);
  }
});

test('Spielstand übersteht Speichern, Text und Neustart', () => {
  const g = fresh(), S = g.S; S.tech.push('sonden');
  const m = Mission.launch(g, preset('postbote').rows, 'Postbote'); run(m, 'Start', ascend(m.f)); m.leave();
  const T = importText(exportText(S)); assert.deepEqual(T, JSON.parse(JSON.stringify(S)));
  const g2 = new Game(T); g2.advance(3 * DAY);
  const m2 = Mission.resume(g2, T.ships[0]); assert.equal(m2.f.craft.body.id, 'erde'); assert.ok(m2.stable()); assert.ok(m2.hasLoad('satellit'));
  assert.equal(importText('Quatsch'), null);
  const p = packCraft(m2.f.craft, T.ut); assert.equal(p.parts.length, m2.f.craft.parts.length);
});

test('Verlust: Besatzung überlebt und kommt zurück', () => {
  const g = fresh(), S = g.S, who = S.crew[0].id, m = Mission.launch(g, preset('huepfer').rows, 'Hüpfer', [who]);
  m.f.destroy('Test'); assert.equal(m.ended, 'verloren'); assert.equal(g.person(who).at, 'erholung');
  g.advance(3 * DAY); assert.equal(g.person(who).at, 'erde');
});

test('Daten sind in sich stimmig', () => {
  for (const t of TECHS) for (const r of t.req) { const q = TECHS.find((x) => x.id === r); assert.ok(q, t.id + ' → ' + r); assert.ok(q.x < t.x, t.id + ' steht nicht rechts von ' + r); }
  for (const m of Object.values(MODULES)) if (m.tech) assert.ok(TECHS.some((t) => t.id === m.tech), m.id);
  for (const s of STORY) if (s.tip) assert.ok(preset(s.tip), s.id);
  const S = newState(3); S.done = Object.fromEntries(STORY.map((s) => [s.id, 1])); S.tech = TECHS.map((t) => t.id);
  for (let i = 0; i < 300; i++) for (const c of rollOffers(S, 5)) { assert.ok(c.title && c.text && c.eur > 0 && c.due > 0, JSON.stringify(c)); assert.ok(!/undefined|NaN/.test(c.title + c.text), c.title + c.text); }
});

test('Sandbox: Geld und Technik ohne Grenze, gewonnen ist sie mit allen Erfolgen', () => {
  const g = new Game(newSandbox(3)), S = g.S, m0 = S.money; assert.equal(S.tech.length, TECHS.length); assert.equal(S.offers.length, 0);
  assert.ok(g.spend(5000, 'Prüfung') && g.hire()); g.earn(7, 'Prüfung'); g.advance(80 * DAY); assert.equal(S.money, m0); assert.equal(S.offers.length, 0, 'keine Aufträge'); assert.equal(S.awards.reich, undefined);
  let won = 0; g.on('alles', () => won++); for (const s of STORY) g.milestone(s.id); assert.equal(won, 0); for (const a of awardsFor(S)) g.award(a.id);
  assert.equal(won, 1); assert.deepEqual(achievements(S), { done: 35, total: 35 });
});

test('Sandbox und normales Spiel überschreiben einander nicht', () => {
  const a = newState(1), b = newSandbox(2); a.money = 12; save(a); save(b); assert.equal(load().money, 12); assert.ok(load(true).sandbox);
  wipe(true); assert.equal(load(true), null); assert.equal(load().money, 12); wipe(); assert.equal(importText(exportText(b)).sandbox, true);
});
