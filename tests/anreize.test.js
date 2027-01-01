// Abwesenheit, Ausbaustufen, Vorschau, Neugründung (Stellschrauben in js/data/anreize.js)
import test from 'node:test';
import assert from 'node:assert/strict';
import { ansehen, exportText, importText, migrate, neugruendung, newSandbox, newState } from '../js/game/state.js';
import { Game } from '../js/game/game.js';
import { BODIES } from '../js/data/bodies.js';
import * as B from '../js/game/base.js';
import { auftragsfaktor, praemie, satPay, stationPay } from '../js/data/wirtschaft.js';
import { SAMPLES } from '../js/data/samples.js';
import { ABWESEND, ANSEHEN, AUSBAU } from '../js/data/anreize.js';
import { MODULES } from '../js/data/modules.js';
import { TECHS, wayTo } from '../js/data/techs.js';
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

// ---------- Ausbaustufen ----------
/** Agentur mit n fertigen Modulen einer Sorte, verteilt auf so viele Mondbasen wie nötig */
const ausgebaut = (id, n) => { const S = newState(7), g = new Game(S); for (let r = n, k = 0; r > 0; k++) { const b = B.makeBase(S, BODIES.mond, k * 0.3, 'B' + k); for (let i = 0; i < 14 && r > 0; i++, r--) b.grid[`${i % 7 + 1},${i < 7 ? 1 : 2}`] = { m: id, t: 0 }; b.grid['0,1'] = { m: 'reaktor', t: 0 }; b.grid['0,2'] = { m: 'reaktor', t: 0 }; b.grid['0,3'] = { m: 'reaktor', t: 0 }; b.res.erz = 5; b.res.wasser = 5; } return g; };
test('Ausbau: ×2 bei 5, 15, 40 und 100 Stück, vorher nichts', () => {
  assert.deepEqual(AUSBAU.ab, [5, 15, 40, 100]); for (const [n, mal, rest] of [[1, 1, 4], [2, 1, 3], [4, 1, 1], [5, 2, 10], [14, 2, 1], [15, 4, 25], [40, 8, 60], [100, 16, 0], [120, 16, 0]]) { const a = B.ausbau(ausgebaut('mine', n).S, 'mine'); assert.deepEqual([a.n, a.mal, a.rest], [n, mal, rest]); assert.ok(a.anteil >= 0 && a.anteil <= 1); }
});
test('Ausbau: Ertrag doppelt, Verbrauch gleich, Anzeige und Betrieb stimmen überein, Lager wird nicht überfüllt', () => {
  for (const [id, r, q] of [['mine', 'erz', null], ['schmelze', 'material', 'erz'], ['raffinerie', 'treibstoff', 'wasser']]) { const a = ausgebaut(id, 39), b = ausgebaut(id, 40), x = a.S.bases[0], y = b.S.bases[0], ra = B.report(a.S, x), rb = B.report(b.S, y); assert.ok(Math.abs(rb.day[r] / ra.day[r] - 2) < 1e-9, id); if (q) assert.ok(Math.abs(rb.day[q] - ra.day[q]) < 1e-9, id + ' Verbrauch'); const v = y.res[r]; B.step(b.S, y, 0.01, () => {}); assert.ok(Math.abs(y.res[r] - v - rb.day[r] * 0.01) < 1e-6, id + ' Betrieb'); for (let i = 0; i < 300; i++) B.step(b.S, y, 1, () => {}); assert.ok(y.res[r] <= B.capacity(y) + 1e-9 || r === 'material', id + ' Lager'); }
  for (const id of ['helium', 'hotel', 'labor']) { const k = id === 'labor' ? 'fp' : 'money', wert = (n) => { const g = ausgebaut(id, n); return B.report(g.S, g.S.bases[0])[k]; }; assert.ok(Math.abs(wert(40) / wert(39) - 2) < 1e-9, id); } const p = (n) => { const g = ausgebaut('solar', n); return B.report(g.S, g.S.bases[0]).gen; }; assert.ok(p(40) > p(39)); assert.equal(B.ausbau(ausgebaut('quartier', 30).S, 'quartier').mal, 1, 'Betten verdoppeln sich nicht'); assert.equal(B.ausbau(ausgebaut('mine', 2).S, 'zentrale').mal, 1);
});
test('Ausbau: wird je Stufe einmal gefeiert, im Bau befindliche Module zählen noch nicht', () => {
  const g = ausgebaut('mine', 5), b = g.S.bases[0], k = Object.keys(b.grid).find((x) => b.grid[x].m === 'mine'); b.grid[k].t = 0.5; const l = []; g.on('ausbau', (e) => l.push([e.id, e.n, e.mal])); g.S.ut = g.S.tick; g.pruefAusbau(); assert.deepEqual(l, []); b.grid[k].t = 0; g.pruefAusbau(); g.pruefAusbau(); assert.deepEqual(l, [['mine', 5, 2]]); delete b.grid[k]; g.pruefAusbau(); b.grid[k] = { m: 'mine', t: 0 }; g.pruefAusbau(); assert.equal(l.length, 1);
});

// ---------- Vorschau ----------
test('Vorschau: nennt das nächste gesperrte Modul mit Forschung, Kosten und Fortschritt', () => {
  const S = newState(7), b = B.makeBase(S, BODIES.mond, 0.3, 'X'), a = B.vorschau(S, b); assert.ok(MODULES[a.id].tech); assert.equal(a.kosten, a.weg.reduce((s, t) => s + t.cost, 0)); assert.equal(a.anteil, 0); S.fp = a.kosten / 2; assert.ok(Math.abs(B.vorschau(S, b).anteil - 0.5) < 1e-9); S.fp = a.kosten + 9; const v = B.vorschau(S, b); assert.equal(v.anteil, 1); assert.equal(v.fehlt, 0);
  for (const m of Object.values(MODULES).filter((x) => x.tech && !(x.only && !x.only.includes('mond')) && !(x.ice && B.iceOf(b) <= 0))) { const w = wayTo(S, [m.tech]); assert.ok(w.reduce((s, t) => s + t.cost, 0) >= a.kosten, m.id + ' wäre näher'); }
  let n = 0; for (let x; (x = B.vorschau(S, b)) && n < 30; n++) S.tech.push(...x.weg.map((t) => t.id)); assert.ok(n > 3 && n < 30); assert.equal(B.vorschau(S, b), null);
  const M = newState(7), mars = B.makeBase(M, BODIES.mars, 0.3, 'Y'); M.tech = TECHS.map((t) => t.id).filter((t) => t !== 'helium'); assert.equal(B.vorschau(M, mars), null, 'Was hier nie gebaut werden kann, wird nicht versprochen');
});

// ---------- Neugründung ----------
const reicheAgentur = (eur) => { const S = newState(7, 'mittel'), g = new Game(S); g.addSat(BODIES.erde, 'P'); S.tech = ['tourismus']; S.stats.starts = 9; S.stats.verdient = eur; S.money = 77; S.awards.erstflug = 5; S.designs.push({ name: 'Eigenbau', rows: [] }); S.hints.hallo = 1; S.set.ton = 0.2; S.done.orbit = 9; return g; };
test('Neugründung: Formel, Schwelle und Anzeige des nächsten Punkts', () => {
  for (const eur of [0, 1, 299, 300, 301, 1200, 5000]) { const S = reicheAgentur(eur).S, a = ansehen(S); assert.equal(a.gesamt, Math.floor(ANSEHEN.k * Math.sqrt(eur / ANSEHEN.mass) + 1e-9)); assert.equal(a.offen, eur >= 300, String(eur)); const T = reicheAgentur(a.ziel + 1e-6).S; assert.equal(ansehen(T).gesamt, Math.max(ANSEHEN.ab, a.gesamt + 1)); }
  const s = newSandbox(7); s.stats.verdient = 1e6; assert.equal(ansehen(s).offen, false); assert.equal(neugruendung(s), null); assert.equal(neugruendung(reicheAgentur(299).S), null);
});
test('Neugründung: Ansehen kommt einmal, Lebensertrag zählt weiter, Erstattungen zählen nicht', () => {
  const S = reicheAgentur(300).S, N = neugruendung(S); assert.deepEqual(N.neu, { punkte: 10, mal: 1, erstattet: 0 }); assert.equal(ansehen(N).gewinn, 0); assert.equal(neugruendung(N), null, 'zweimal hintereinander bringt nichts');
  N.stats.verdient = 1200; assert.equal(ansehen(N).gewinn, 10); const M = neugruendung(N); assert.equal(M.neu.punkte, 20); assert.equal(M.neu.mal, 2);
  const g = reicheAgentur(299); g.erstatte(500, 'Start abgesagt'); assert.equal(ansehen(g.S).offen, false); g.earn(1, 'Prämie'); assert.equal(ansehen(g.S).offen, true);
});
test('Neugründung: was geht, was bleibt, und der neue Stand ist gültig', () => {
  const S = reicheAgentur(1200).S, N = neugruendung(S); for (const k of ['awards', 'designs', 'stats', 'hints', 'set', 'grad']) assert.deepEqual(N[k], S[k], k); for (const k of ['tech', 'sats', 'bases', 'ships', 'stations', 'contracts']) assert.equal(N[k].length, 0, k); assert.equal(N.money, 26); assert.equal(N.fp, 0); assert.deepEqual(N.done, {}); assert.equal(S.money, 77, 'der alte Stand bleibt unberührt'); assert.deepEqual(migrate(JSON.parse(JSON.stringify(N))), N); assert.deepEqual(importText(exportText(N)), N);
});
test('Neugründung: der Faktor wirkt auf jede Einnahme genau einmal', () => {
  const lauf = (punkte) => { const g = new Game(newState(7)), S = g.S; S.neu.punkte = punkte; S.tech = ['tourismus']; const r = {}; g.addSat(BODIES.erde, 'P'); r.sat = satPay(S, S.sats[0], 0); S.stations.push({ id: 's1', body: 'erde', lvl: 2, crew: ['x'], known: 0 }); r.station = stationPay(S, S.stations[0]); S.stations.length = 0; r.etappe = praemie(S, { id: 'mond', eur: 35 }); r.auftrag = auftragsfaktor(S, { kind: 'foto', body: 'mond' }); r.fracht = auftragsfaktor(S, { kind: 'fracht', body: 'mond' });
    let k = S.money; const v = g.deliver(['mond.staub', 'mond.basalt'].filter((x) => SAMPLES[x]).concat(Object.keys(SAMPLES).slice(0, 1))); r.probe = S.money - k; assert.ok(Math.abs(v.reduce((s, x) => s + x.eur, 0) - r.probe) < 1e-9, 'Abrechnung zeigt, was gezahlt wird'); const b = B.makeBase(S, BODIES.mond, 1, 'H'); b.grid['0,1'] = { m: 'reaktor', t: 0 }; b.grid['1,0'] = { m: 'hotel', t: 0 }; b.grid['2,0'] = { m: 'quartier', t: 0 }; b.crew.push(S.crew[0].id); b.res.vorrat = 5; r.basis = B.report(S, b).money; r.betrieb = B.step(S, b, 0.5, () => {}).money; r.tag = g.tagesertrag + S.crew.length * 0.01; return r; };
  const a = lauf(0), b = lauf(10); for (const k of Object.keys(a)) { assert.ok(a[k] > 0, k); assert.ok(Math.abs(b[k] / a[k] - 1.5) < 0.02, `${k}: ${b[k] / a[k]}`); }
});
