// Reiseziele: Starttag statt Warten im All, Punktlandung an der Basis, Andocken an der Station, Besatzung samt Fracht.
import test from 'node:test';
import assert from 'node:assert/strict';
import { BODIES } from '../js/data/bodies.js';
import { Game } from '../js/game/game.js';
import { newSandbox } from '../js/game/state.js';
import { Mission } from '../js/game/mission.js';
import { landingSpot } from '../js/game/base.js';
import { design, prove } from '../js/game/planer.js';
import { expedition, homeward, trial } from '../js/game/reise.js';
import { DAY } from '../js/core/util.js';
import { onPad, fly, preset } from './hilfe.js';

const run = (it) => { let s; do s = it.next(); while (!s.done); return s.value; };
/** Zeit am Boden und Zeit in der Umlaufbahn bis zum Verlassen des Startplaneten */
const clock = (f) => { const t = { from: f.ut, up: 0, burn: 0 }, b = f.craft.body; f.on('abheben', () => { t.up ||= f.ut; }); f.on('zuendung', () => { if (t.up && f.craft.body === b) t.burn = f.ut; }); f.on('soi', () => { t.left ||= f.ut; }); return t; };

test('KONRAD wartet am Boden auf den Starttag und verlässt die Umlaufbahn dann ohne Umwege', () => {
  for (const [id, to, ut] of [['mondfalke', 'mond', 0], ['mondfalke', 'mond', 3e6], ['marsvogel', 'mars', 3.3e7]]) {
    const f = onPad(preset(id).rows, 'T', ut), t = clock(f); let said = false; f.on('gleich', () => { said = f.craft.landed; });
    assert.equal(fly(f, 'Reise', expedition(f, BODIES[to])), null); assert.ok(said, 'Countdown am Boden');
    let orbit = 0; const g = onPad(preset(id).rows, 'T', ut); g.on('auto-schritt', (s) => { if (/^(Berechne|Suche)/.test(s) && !g.craft.landed) orbit ||= g.ut; if (/^Einschuss/.test(s)) t.go ||= g.ut; }); assert.equal(fly(g, 'Reise', expedition(g, BODIES[to])), null);
    assert.ok(t.up - ut > 0.5 * DAY, `${to}: gewartet ${(t.up - ut) / DAY} Tage`); assert.ok(t.go - orbit < 3600, `${to}: im All ${(t.go - orbit) / 60} Minuten`);
    if (to === 'mars') { const h = clock(f); assert.equal(fly(f, 'Heim', homeward(f)), null); assert.ok(h.up - h.from > 5 * DAY, 'auch der Heimweg wartet am Boden'); assert.equal(f.craft.body.id, 'erde'); }
  }
});

test('Punktlandung neben der eigenen Basis, vorher durchgerechnet, dann heim', () => {
  const g = new Game(newSandbox(3)), b = g.foundBase(BODIES.mond, 1.1, 'Heimweh'), m = Mission.launch(g, preset('mondfalke').rows, 'F', [g.S.crew[0].id]), th = landingSpot(g.S, b), r = run(trial(m.f, BODIES.mond, { th }));
  assert.ok(r.back && r.at > m.f.ut, JSON.stringify(r)); assert.equal(fly(m.f, 'Reise', expedition(m.f, BODIES.mond, { th, guard: true, at: r.at })), null);
  assert.equal(m.baseHere(), b); assert.ok(m.moveIn(b, g.S.crew[0].id)); assert.ok(m.moveOut(b, g.S.crew[0].id)); assert.equal(fly(m.f, 'Heim', homeward(m.f)), null); assert.ok(m.f.craft.landed && m.f.craft.body.id === 'erde');
});

test('Stationen über Erde und Mond: anlegen, umsteigen, heimkehren', () => {
  for (const [pid, to] of [['kiebitz', 'erde'], ['mondfalke', 'mond']]) {
    const g = new Game(newSandbox(4)), B = BODIES[to], orbit = { a: B.R + B.lowOrbit * 1.2 }; g.foundStation(B, orbit, 'Erste'); const st = g.foundStation(B, { a: orbit.a * 1.02 }, 'Zweite'), who = g.S.crew[0].id, m = Mission.launch(g, preset(pid).rows, 'S', [who]);
    const r = run(trial(m.f, B, { station: st.a })); assert.ok(r.there && r.orbitBack, to + JSON.stringify(r));
    assert.equal(fly(m.f, 'Reise', expedition(m.f, B, { dock: () => m.dock(st), at: r.at })), null); assert.equal(m.docked, st); assert.equal(m.stationHere(), st, 'die gewählte, nicht die erste');
    assert.ok(m.moveIn(st, who) && m.moveOut(st, who)); assert.equal(fly(m.f, 'Heim', homeward(m.f)), null); assert.ok(m.f.craft.landed && m.f.craft.body.id === 'erde', to);
  }
});

test('KONRAD entwirft Raketen mit drei Personen und Fracht zugleich', () => {
  const S = newSandbox(1); for (const [to, land, load] of [['erde', true, 'station'], ['mond', false, 'station'], ['mond', true, 'basis']]) {
    const job = { to, land, seats: 3, load }, r = run(design(S, job)); assert.ok(r.rows, `${to} ${load}: ${JSON.stringify(r)}`); for (const id of ['adler', 'schirmg', load]) assert.ok(r.rows.some((x) => x[0] === id), id); assert.ok(run(prove(r.rows, job, 0)).ok);
  }
});

test('Drei Leute gründen eine Mondstation, ziehen ein, das Schiff kehrt mit dem Rest heim', () => {
  const g = new Game(newSandbox(5)), r = run(design(g.S, { to: 'mond', land: false, seats: 3, load: 'station' })), who = g.S.crew.slice(0, 3).map((p) => p.id), m = Mission.launch(g, r.rows, 'N', who);
  assert.equal(fly(m.f, 'Reise', expedition(m.f, BODIES.mond, { down: false })), null); const st = m.deployStation('Nest'); assert.ok(st); for (const id of who.slice(1)) assert.ok(m.moveIn(st, id));
  assert.equal(st.crew.length, who.length - 1); assert.equal(fly(m.f, 'Heim', homeward(m.f)), null); assert.ok(m.f.craft.landed && m.f.craft.body.id === 'erde' && m.f.craft.crew.length === 1);
});
